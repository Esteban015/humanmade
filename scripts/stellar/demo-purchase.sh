#!/usr/bin/env bash
# Buyer compra la licencia de la obra sembrada. Registra balances antes/despues (SAC.balance, stroops). Idempotente.
source "$(dirname "$0")/_common.sh"
require_testnet
D="$RAW/deploy.json"; S="$RAW/seed.json"; OUT="$RAW/purchase.json"
[ -f "$S" ] || { echo "Falta $S: ejecutar seed-demo.sh" >&2; exit 2; }
if [ -f "$OUT" ] && [ -z "${FORCE:-}" ]; then echo "Ya comprado ($OUT)"; cat "$OUT"; exit 0; fi
CID=$(node -p 'require("./'$D'").contractId'); SAC=$(node -p 'require("./'$D'").sac')
WORK_ID=$(node -p 'require("./'$S'").workId'); THASH=$(node -p 'require("./'$S'").termsHash')
BUYER=$(addr humanmade-buyer); CREATOR=$(addr humanmade-creator)
bal() { view "$SAC" balance --id "$1" | tr -d '"'; }
B0=$(bal "$BUYER"); C0=$(bal "$CREATOR"); echo "inicial buyer=$B0 creator=$C0"
echo "== purchase"
LID=$(stellar contract invoke --id "$CID" --source humanmade-buyer --network "$NET" -- purchase --buyer "$BUYER" --work_id "$WORK_ID" --terms_version 1 --expected_price "$PRICE" --expected_terms_hash "$THASH" 2>"$RAW/purchase.err" | tr -d '"')
TX=$(grep -o 'Signing transaction: [0-9a-f]*' "$RAW/purchase.err" | awk '{print $3}' | tail -n1)
cat "$RAW/purchase.err" | tail -8; echo "license_id=$LID tx=$TX"
B1=$(bal "$BUYER"); C1=$(bal "$CREATOR"); echo "final buyer=$B1 creator=$C1"
node scripts/stellar/rpc.mjs tx "$TX" > "$RAW/purchase-tx-rpc.json"
curl -s "https://horizon-testnet.stellar.org/transactions/$TX" > "$RAW/purchase-tx-horizon.json"
node -e '
const [b0,c0,b1,c1,price,lid,tx]=process.argv.slice(1);
const rpc=JSON.parse(require("fs").readFileSync(process.argv[8],"utf8"));
const hz=JSON.parse(require("fs").readFileSync(process.argv[9],"utf8"));
const fee=BigInt(hz.fee_charged);
const dC=BigInt(c1)-BigInt(c0), dB=BigInt(b1)-BigInt(b0);
const ok = dC===BigInt(price) && dB===-(BigInt(price)+fee);
require("fs").writeFileSync(process.argv[10],JSON.stringify({licenseId:lid,txPurchase:tx,rpcStatus:rpc.status,rpcLedger:rpc.ledger,horizonFeeCharged:hz.fee_charged,horizonLedger:hz.ledger,
 balances:{buyerBefore:b0,buyerAfter:b1,creatorBefore:c0,creatorAfter:c1},deltaCreator:dC.toString(),deltaBuyer:dB.toString(),reconciles:ok},null,2));
console.log("rpc status",rpc.status,"ledger",rpc.ledger,"fee_charged(horizon)",hz.fee_charged,"deltaCreator",dC.toString(),"deltaBuyer",dB.toString(),"RECONCILE",ok)' "$B0" "$C0" "$B1" "$C1" "$PRICE" "$LID" "$TX" "$RAW/purchase-tx-rpc.json" "$RAW/purchase-tx-horizon.json" "$OUT"
