#!/usr/bin/env bash
# Upload + deploy del WASM aprobado en testnet. Idempotente: si ya hay deploy registrado, no repite (FORCE=1 para redeploy tras reset de red).
source "$(dirname "$0")/_common.sh"
require_testnet
bash scripts/stellar/check-env.sh >/dev/null
OUT="$RAW/deploy.json"
if [ -f "$OUT" ] && [ -z "${FORCE:-}" ]; then echo "Ya desplegado (ver $OUT). FORCE=1 para repetir."; cat "$OUT"; exit 0; fi
SAC="$(stellar contract id asset --asset native --network $NET)"
# confirma que el SAC existe on-chain (name == native)
[ "$(view "$SAC" name | tr -d '"')" = "native" ] || { echo "ABORT: SAC no responde" >&2; exit 2; }
DEPLOYER="$(addr humanmade-deployer)"
echo "== upload"
stellar contract upload --wasm "$WASM" --source humanmade-deployer --network "$NET" >"$RAW/upload.out" 2>"$RAW/upload.err"
cat "$RAW/upload.err"; cat "$RAW/upload.out"
WASM_HASH="$(tail -n1 "$RAW/upload.out" | tr -d '[:space:]')"
echo "== deploy (constructor: admin=None, payment_token=$SAC)"
stellar contract deploy --wasm-hash "$WASM_HASH" --source humanmade-deployer --network "$NET" -- --payment_token "$SAC" >"$RAW/deploy.out" 2>"$RAW/deploy.err"
cat "$RAW/deploy.err"; cat "$RAW/deploy.out"
CID="$(tail -n1 "$RAW/deploy.out" | tr -d '[:space:]')"
node -e 'const [c,w,s,d]=process.argv.slice(1);require("fs").writeFileSync(process.argv[5],JSON.stringify({contractId:c,wasmHash:w,sac:s,deployer:d},null,2))' "$CID" "$WASM_HASH" "$SAC" "$DEPLOYER" "$OUT"
echo "== verificacion"
echo "interface_version: $(view "$CID" interface_version)"
echo "payment_token:     $(view "$CID" payment_token)"
echo "admin:             $(view "$CID" admin)"
