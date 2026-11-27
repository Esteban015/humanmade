// Pruebas no destructivas del hook guard-commands.mjs (dueño: orchestrator).
// Solo alimenta el JSON de PreToolUse al hook y verifica el código de salida; no ejecuta ningún comando.
// Uso: node .claude/hooks/guard-commands.test.mjs
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HOOK = join(dirname(fileURLToPath(import.meta.url)), "guard-commands.mjs");

// [comando, esperado: "block" | "allow" | "ask", motivo]
const CASES = [
  // --- Falsos positivos corregidos (Inc 3, I2-SEC-03) ---
  ["node -e \"const o={key:1}; console.log(o.key);\"", "allow", "JS member access o.key;"],
  ["node -e \"if (x.key) f(x.key)\"", "allow", "JS member access x.key)"],
  ["node -e \"m.set(k, entry.key); return a.key, b\"", "allow", "JS member access entry.key)"],
  ["cat app/.env.example", "allow", ".env.example sin secretos"],
  ["grep -n VITE_ app/.env.example", "allow", "grep sobre .env.example"],
  // --- Bloqueos que se mantienen: material de claves ---
  ["cat server.key", "block", "leer archivo .key"],
  ["cat server.key; echo done", "block", "leer .key seguido de ;"],
  ["type C:\\certs\\id.pem", "block", "ruta Windows a .pem"],
  ["cp ~/secrets/client.p12 .", "block", "copiar .p12 con ruta"],
  ["openssl rsa -in priv.pem -text", "block", "openssl sobre .pem"],
  ["base64 wallet.pfx > out.txt", "block", "codificar .pfx"],
  ["less ./keys/dev.key", "block", "ruta relativa a .key"],
  ["stellar keys show humanmade-creator", "block", "imprimir secret key"],
  ["stellar keys secret humanmade-buyer", "block", "imprimir secret key"],
  ["cat ~/.config/stellar/identity/x.toml", "block", "keystore de Stellar"],
  // --- Bypass reportados por INC3-SEC-02 (I3-SEC-01): deben bloquearse ---
  ["sed -n p id.key; echo x", "block", "sed sobre .key seguido de ;"],
  ["awk 1 id.key; echo x", "block", "awk sobre .key seguido de ;"],
  ["grep . x.pem)", "block", "grep sobre .pem seguido de )"],
  ["node -e \"require('fs').readFileSync('id.key')\"", "block", "nombre de clave entre comillas"],
  ["python -c \"open('certs/a.pem').read()\"", "block", "ruta de clave entre comillas"],
  ["Select-String -Path srv.pfx -Pattern x", "block", "Select-String sobre .pfx"],
  // --- Sin regresión de los falsos positivos ---
  ["node -e \"const a = x.key; f(b.key, c)\"", "allow", "JS member access con espacio previo"],
  // --- .env real sigue bloqueado ---
  ["cat .env", "block", ".env"],
  ["cat app/.env.local", "block", ".env.local"],
  ["get-content .env.production", "block", ".env.production"],
  // --- Mainnet y destructivos siguen bloqueados ---
  ["stellar contract deploy --network mainnet --wasm a.wasm", "block", "mainnet flag"],
  ["curl https://horizon.stellar.org/accounts", "block", "Horizon mainnet"],
  ["git reset --hard HEAD~1", "block", "git destructivo"],
  ["git push --force origin master", "block", "force push"],
  ["npm install -g foo", "block", "instalación global"],
  ["rm -rf /", "block", "borrado amplio"],
  // --- Permitidos normales ---
  ["stellar keys address humanmade-creator", "allow", "dirección pública"],
  ["npm run build", "allow", "build"],
  ["cargo test --workspace", "allow", "tests"],
];

let fail = 0;
for (const [command, expected, why] of CASES) {
  const r = spawnSync(process.execPath, [HOOK], {
    input: JSON.stringify({ tool_name: "Bash", tool_input: { command } }),
    encoding: "utf8",
  });
  const got = r.status === 2 ? "block" : /"permissionDecision":"ask"/.test(r.stdout) ? "ask" : r.status === 0 ? "allow" : `exit${r.status}`;
  const ok = got === expected;
  if (!ok) fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  [${expected.padEnd(5)} -> ${got.padEnd(5)}]  ${why}`);
}
console.log(`\n${CASES.length - fail}/${CASES.length} PASS`);
process.exit(fail ? 1 : 0);
