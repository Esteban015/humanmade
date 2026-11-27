// Consulta on-chain (solo lectura, testnet) y genera docs/deployment/testnet-evidence.json (datos publicos).
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
const RAW = "docs/deployment/raw/";
const rd = (f) => readFileSync(f, "utf8");
const J = (f) => JSON.parse(rd(f));
const RPC = "https://soroban-testnet.stellar.org/";
const HZ = "https://horizon-testnet.stellar.org";
const PASS = "Test SDF Network ; September 2015";
const rpc = async (method, params) => {
  const r = await (await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) })).json();
  if (r.error) throw new Error(JSON.stringify(r.error)); return r.result;
};
const net = await rpc("getNetwork");
if (net.passphrase !== PASS) throw new Error("ABORT: no es testnet");
const stellar = (...a) => execFileSync("stellar", a, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const keyAddr = (n) => stellar("keys", "address", n).trim();
const dep = J(RAW + "deploy.json"), seed = J(RAW + "seed.json"), pur = J(RAW + "purchase.json");
const CID = dep.contractId, SAC = dep.sac;
const view = (fn, ...args) => JSON.parse(stellar("contract", "invoke", "--id", CID, "--network", "testnet", "--source", "humanmade-deployer", "--send=no", "--", fn, ...args));
const sacBal = (addr) => JSON.parse(stellar("contract", "invoke", "--id", SAC, "--network", "testnet", "--source", "humanmade-deployer", "--send=no", "--", "balance", "--id", addr));
const txh = (f) => (rd(RAW + f).match(/Signing transaction: ([0-9a-f]{64})/g) || []).pop().split(" ").pop();
const aliases = ["deployer", "creator", "buyer", "outsider", "pauper"];
const addrs = Object.fromEntries(aliases.map((a) => [a, keyAddr("humanmade-" + a)]));
// pauper payment tx via Horizon
const pz = await (await fetch(`${HZ}/accounts/${addrs.pauper}/transactions?order=asc&limit=5`)).json();
const pauperPay = pz._embedded.records.find((t) => t.operation_count === 1 && t.source_account === addrs.pauper)?.hash ?? null;
const txs = {
  upload: txh("upload.err"), deploy: txh("deploy.err"),
  register_work: seed.txRegister, declare_consent: seed.txConsent, publish_terms: seed.txPublish, purchase: pur.txPurchase,
  pauper_funding_payment: pauperPay,
};
const txInfo = {};
for (const [k, h] of Object.entries(txs)) {
  if (!h) { txInfo[k] = { hash: null, note: "no obtenido" }; continue; }
  const t = await rpc("getTransaction", { hash: h, xdrFormat: "json" });
  const url = `https://stellar.expert/explorer/testnet/tx/${h}`;
  const code = (await fetch(url, { method: "GET" })).status; // la web es SPA: 200 tambien para hashes inexistentes; la verificacion real es la API
  const ar = await fetch(`https://api.stellar.expert/explorer/testnet/tx/${h}`); const indexed = ar.status === 200 && (await ar.json()).hash === h;
  txInfo[k] = { hash: h, status: t.status, ledger: t.ledger, createdAtUnix: Number(t.createdAt), createdAtUtc: new Date(Number(t.createdAt) * 1000).toISOString(),
    feeChargedStroops: t.resultJson?.fee_charged ?? null, stellarExpert: url, stellarExpertWebHttp: code, stellarExpertApiIndexed: indexed };
}
const events = (await rpc("getEvents", { startLedger: txInfo.deploy.ledger, filters: [{ type: "contract", contractIds: [CID] }], xdrFormat: "json", pagination: { limit: 200 } })).events
  .map((e) => ({ ledger: e.ledger, txHash: e.txHash, contractId: e.contractId, topics: e.topicJson, data: e.valueJson }));
const inst = JSON.parse(stellar("ledger", "entry", "fetch", "contract-data", "--contract", CID, "--instance", "--network", "testnet", "--output", "json").split("\n")[0]).entries[0];
const settings = JSON.parse(stellar("network", "settings", "--network", "testnet", "--output", "json")).updated_entry.find((e) => e.state_archival).state_archival;
const latest = await rpc("getLatestLedger");
const nativeHz = async (a) => (await (await fetch(`${HZ}/accounts/${a}`)).json()).balances.find((b) => b.asset_type === "native").balance;
const balances = {};
for (const a of aliases) balances[a] = { address: addrs[a], sacBalanceStroops: String(sacBal(addrs[a])), horizonNativeXLM: await nativeHz(addrs[a]) };
const lic = view("get_license", "--license_id", pur.licenseId);
const evidence = {
  generatedAtUtc: new Date().toISOString(),
  network: { name: "testnet", passphrase: net.passphrase, rpc: RPC, protocolVersion: net.protocolVersion, latestLedger: latest.sequence },
  contract: { id: CID, wasmHash: dep.wasmHash, wasmSha256Approved: dep.wasmHash, deployer: addrs.deployer, interfaceVersion: view("interface_version"), paymentToken: view("payment_token"), admin: view("admin"),
    stellarExpert: `https://stellar.expert/explorer/testnet/contract/${CID}`, stellarExpertWebHttp: (await fetch(`https://stellar.expert/explorer/testnet/contract/${CID}`)).status, stellarExpertApiIndexed: ((await (await fetch(`https://api.stellar.expert/explorer/testnet/contract/${CID}`)).json()).contract === CID) },
  sac: { id: SAC, asset: "native (XLM)", onchainName: "native" },
  ttl: { constantsLedgers: { DAY: 17280, TTL_THRESHOLD: 518400, TTL_EXTEND_TO: 1555200 }, networkStateArchival: settings,
    instance: { lastModifiedLedger: inst.lastModifiedLedgerSeq, liveUntilLedger: inst.liveUntilLedgerSeq, remainingLedgersAtQuery: inst.liveUntilLedgerSeq - latest.sequence,
      approxDaysRemaining: Number(((inst.liveUntilLedgerSeq - latest.sequence) * 5 / 86400).toFixed(2)) } },
  addresses: addrs,
  transactions: txInfo,
  demo: { workId: seed.workId, licenseId: pur.licenseId, contentHashSha256: seed.contentHash, termsHash: seed.termsHash, termsVersion: seed.termsVersion, priceStroops: seed.priceStroops, termsJsonFile: seed.termsFile, aiTrainingAllowed: false },
  state: { work: view("get_work", "--work_id", seed.workId), terms: view("get_terms", "--work_id", seed.workId, "--version", "1"),
    listings: view("list_listings", "--start", "0", "--limit", "20"), license: lic,
    counters: { work_count: view("work_count"), owner_work_count_creator: view("owner_work_count", "--owner", addrs.creator), buyer_license_count_buyer: view("buyer_license_count", "--buyer", addrs.buyer), work_license_count: view("work_license_count", "--work_id", seed.workId),
      licenses_of_buyer: view("licenses_of_buyer", "--buyer", addrs.buyer, "--start", "0", "--limit", "20"), find_license: view("find_license", "--work_id", seed.workId, "--buyer", addrs.buyer, "--version", "1") } },
  financialReconciliation: { ...pur, formula: "deltaCreator == price; deltaBuyer == -(price + fee_charged); fee_charged from RPC getTransaction resultJson.fee_charged" },
  balancesNow: balances,
  events,
};
const rpcFee = txInfo.purchase.feeChargedStroops;
evidence.financialReconciliation.feeChargedRpc = rpcFee;
evidence.financialReconciliation.feeRpcEqualsHorizon = rpcFee === pur.horizonFeeCharged;
writeFileSync("docs/deployment/testnet-evidence.json", JSON.stringify(evidence, null, 2));
console.log("evidencia escrita; eventos:", events.length, "tx http:", Object.values(txInfo).map((t) => t.stellarExpertApiIndexed).join(","), "contract http:", evidence.contract.stellarExpertApiIndexed);
