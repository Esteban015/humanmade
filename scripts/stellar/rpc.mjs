// Cliente RPC minimo de testnet (solo lectura). Uso: node rpc.mjs network | tx <hash> | events <ledger> <contractId>
const RPC = "https://soroban-testnet.stellar.org/";
const call = async (method, params) => {
  const r = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
  const j = await r.json();
  if (j.error) throw new Error(JSON.stringify(j.error));
  return j.result;
};
const [cmd, a, b] = process.argv.slice(2);
if (cmd === "network") console.log(JSON.stringify(await call("getNetwork")));
else if (cmd === "latest") console.log(JSON.stringify(await call("getLatestLedger")));
else if (cmd === "tx") console.log(JSON.stringify(await call("getTransaction", { hash: a, xdrFormat: "json" })));
else if (cmd === "events") console.log(JSON.stringify(await call("getEvents", { startLedger: Number(a), filters: [{ type: "contract", contractIds: [b] }], xdrFormat: "json", pagination: { limit: 100 } })));
else { console.error("uso: network|latest|tx <hash>|events <ledger> <contract>"); process.exit(1); }
