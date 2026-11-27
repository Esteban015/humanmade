#!/usr/bin/env node
// HumanMade: PreToolUse guard for the Bash and PowerShell tools.
// Owner: orchestrator. Defense in depth, NOT an infallible security boundary
// (obfuscation, scripts written to disk and then executed, aliases, etc. can evade it).
// Exit 0 = allow (or JSON "ask"); exit 2 = block (stderr goes back to the model).
import { readFileSync } from "node:fs";

let payload;
try {
  payload = JSON.parse(readFileSync(0, "utf8") || "{}");
} catch {
  process.stderr.write("guard-commands: invalid hook input; blocked (fail-closed).\n");
  process.exit(2);
}

const tool = payload.tool_name || "";
if (tool !== "Bash" && tool !== "PowerShell") process.exit(0);

const raw = String(payload.tool_input?.command ?? "");
// Normalize: lowercase, drop quotes/backticks/carets (PS and cmd escapes), collapse whitespace.
const cmd = raw.toLowerCase().replace(/[`^"']/g, "").replace(/\s+/g, " ");

/** @type {[RegExp, string][]} */
const BLOCK = [
  // Destructive git
  [/\bgit\b[^|;&]*\breset\b[^|;&]*--hard\b/, "git reset --hard"],
  [/\bgit\b[^|;&]*\bclean\b[^|;&]*\s-[a-z]*[fdx]/, "destructive git clean"],
  [/\bgit\b[^|;&]*\bpush\b[^|;&]*(--force\b|--force-with-lease\b|\s-[a-z]*f\b|\s\+\S)/, "force push"],
  [/--no-verify\b/, "--no-verify (skipping hooks)"],
  [/\bgit\b[^|;&]*\b(checkout|restore)\b[^|;&]*\s(--\s+)?\.(\s|$)/, "discarding working-tree changes"],
  [/\bgit\b[^|;&]*\bbranch\b[^|;&]*\s-[a-z]*d\b.*\b(main|master)\b/, "deleting a protected branch"],
  [/\bgit\b[^|;&]*\bconfig\b[^|;&]*--(global|system)\b/, "modifying global git config"],
  // Mainnet / real funds
  [/--network[\s=]+(mainnet|public|pubnet)\b/, "mainnet network flag"],
  [/(\s)-n\s+(mainnet|public|pubnet)\b/, "mainnet network flag (-n)"],
  [/\bnetwork\b[^|;&]*\buse\b[^|;&]*\b(mainnet|public|pubnet)\b/, "switching the default network to mainnet"],
  [/public global stellar network/, "mainnet network passphrase"],
  [/\bhorizon\.stellar\.org\b/, "mainnet Horizon endpoint"],
  [/mainnet\.(sorobanrpc|stellar)|soroban-rpc\.mainnet|rpc\.mainnet|mainnet\.stellar\.validationcloud/, "mainnet RPC endpoint"],
  [/stellar_network=(mainnet|public|pubnet)/, "mainnet env var"],
  // Secrets
  [/\bkeys\s+(show|secret)\b/, "printing a Stellar secret key"],
  [/(^|[\s\/\\])\.env(\.(?!example\b)[a-z0-9_-]+)?(\s|$|[|;&>)])/, "accessing a .env file (only .env.example is allowed)"],
  // Key files. Narrowed in Inc 3 (I2-SEC-03): a JS member access such as `x.key;` or `obj.key)` is not a file.
  // (a) path-like token (contains / \ or ~) ending in a key extension, any terminator;
  [/[\/\\~][^\s|;&<>()]*\.(pem|key|p12|pfx)(\s|$|[|;&<>)])/, "accessing private key material (path)"],
  // (b) bare filename followed by whitespace, end of command, pipe, & or redirect;
  [/(^|[\s=<>])[a-z0-9_.-]+\.(pem|key|p12|pfx)(\s|$|[|&<>])/, "accessing private key material"],
  // (c) a read/copy/encode verb applied to a bare key filename, even when followed by ; or ).
  //     Verb list widened after INC3-SEC-02 (I3-SEC-01). Interpreters (node, python) are NOT listed here on purpose,
  //     so JS such as `const a = x.key;` stays allowed; quoted key filenames are caught by QUOTED_KEY_FILE below.
  [/\b(cat|type|get-content|gc|less|more|head|tail|cp|copy|copy-item|mv|move|base64|xxd|od|hexdump|openssl|scp|curl|wget|sed|awk|gawk|grep|egrep|fgrep|rg|findstr|select-string|sls|strings|dd|nl|sort|uniq|cut|tac|rev|bat|vi|vim|nano|notepad|code|gpg|ssh-keygen|ssh-add|certutil|iconv|tar|zip|7z|tee|install|rsync)\b[^|;&]*\s[a-z0-9_.-]+\.(pem|key|p12|pfx)\b/, "reading or copying private key material"],
  [/[\\\/]\.config[\\\/]stellar\b|\bidentity[\\\/][a-z0-9_-]+\.toml\b/, "accessing the Stellar identity store"],
  [/[\\\/]\.claude[\\\/](settings(\.local)?\.json|\.credentials)|\botel_exporter_otlp_headers\b/, "accessing global Claude Code config or OTEL credentials"],
  [/\b(printenv|env)\s*$|\bget-childitem\s+env:|\bgci\s+env:|\bls\s+env:|\bdir\s+env:|\bset\s*$/, "dumping environment variables"],
  // Global config / OS dependencies
  [/\bnpm\b[^|;&]*\b(install|i|add)\b[^|;&]*\s(-g|--global)\b/, "global npm install"],
  [/\bnpm\b[^|;&]*\bconfig\b[^|;&]*\s(-g|--global)\b/, "global npm config"],
  [/\b(winget|choco|scoop)\b[^|;&]*\binstall\b/, "OS dependency install"],
  [/\bwsl\b[^|;&]*--install\b|\bdocker\b[^|;&]*\binstall\b/, "WSL/Docker install"],
  [/\bsetx\b|\[environment\]::setenvironmentvariable\(.*(user|machine)/, "persistent global environment change"],
  [/--dangerously-skip-permissions|bypasspermissions/, "permission bypass"],
];

/** @type {[RegExp, string][]} */
const ASK = [
  [/\bgit\b[^|;&]*\bpush\b/, "git push requires explicit user authorization"],
  [/\bgit\b[^|;&]*\bcommit\b/, "git commit requires explicit user authorization"],
  // Any custom RPC URL that is not testnet/futurenet/local
  [/--rpc-url[\s=]+(?![^\s]*(testnet|futurenet|localhost|127\.0\.0\.1))\S+/, "non-testnet RPC URL"],
];

// Broad recursive deletes: inspect each simple command's arguments.
const DANGEROUS_TARGET = /^(\/|\/\*|~|~\/|~\/\*|\.|\.\/|\.\/\*|\.\.|\.\.\/|\*|\.git|\.git\/|[a-z]:\\?|[a-z]:\/|[a-z]:\\\*|\$home|\$env:userprofile|\$env:homepath|docs|docs\/|\.claude|\.claude\/)$/;
function broadDelete(c) {
  for (const seg of c.split(/&&|\|\||[;|]/)) {
    const t = seg.trim().split(" ");
    const verb = t[0];
    const isRm = verb === "rm" && t.some((a) => /^-[a-z]*r/.test(a) || a === "--recursive");
    const isPs = /^(remove-item|ri|rmdir|rd|del|erase)$/.test(verb) && t.some((a) => /^-r(ecurse)?$/.test(a) || a === "/s");
    if ((isRm || isPs) && t.slice(1).some((a) => !a.startsWith("-") && DANGEROUS_TARGET.test(a.replace(/,$/, "")))) return true;
  }
  return false;
}
// git commit -n (= --no-verify): evaluated with quoted text removed so commit messages don't trigger it.
const unquoted = raw.toLowerCase().replace(/"[^"]*"|'[^']*'/g, " ").replace(/\s+/g, " ");
if (/\bgit\b[^|;&]*\bcommit\b[^|;&]*\s-(?!-)[a-z]*n[a-z]*(\s|$)/.test(unquoted)) {
  process.stderr.write("HumanMade guard: blocked (git commit -n skips hooks).\n");
  process.exit(2);
}

// Key filename inside a quoted string literal (e.g. readFileSync('id.key'), open("a/b.pem")), evaluated on the raw
// command because `cmd` drops quotes. A JS member access such as x.key is never quoted, so it is not affected.
const QUOTED_KEY_FILE = /["'`][^"'`\s]*\.(pem|key|p12|pfx)["'`]/;
if (QUOTED_KEY_FILE.test(raw.toLowerCase())) {
  process.stderr.write(
    "HumanMade guard: blocked (quoted private key filename). Policy: testnet only, no destructive git, no secrets, no global config. See docs/orchestration/HARDENING-REPORT.md.\n"
  );
  process.exit(2);
}

if (broadDelete(cmd)) {
  process.stderr.write("HumanMade guard: blocked (broad recursive delete). See docs/orchestration/HARDENING-REPORT.md.\n");
  process.exit(2);
}

for (const [re, why] of BLOCK) {
  if (re.test(cmd)) {
    process.stderr.write(
      `HumanMade guard: blocked (${why}). Policy: testnet only, no destructive git, no secrets, no global config. See docs/orchestration/HARDENING-REPORT.md.\n`
    );
    process.exit(2);
  }
}

for (const [re, why] of ASK) {
  if (re.test(cmd)) {
    process.stdout.write(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: "ask",
          permissionDecisionReason: `HumanMade guard: ${why}.`,
        },
      })
    );
    process.exit(0);
  }
}

process.exit(0);
