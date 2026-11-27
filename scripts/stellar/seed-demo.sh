#!/usr/bin/env bash
# Creator: register_work + declare_consent + publish_terms (10 XLM). Idempotente (FORCE=1 para repetir).
source "$(dirname "$0")/_common.sh"
require_testnet
# Parametros: CONTENT_FILE (def. demo-content.txt), LABEL (prefijo de logs/seed en raw/, def. vacio), TITLE
CONTENT_FILE="${CONTENT_FILE:-scripts/stellar/demo/demo-content.txt}"; LABEL="${LABEL:-}"; TITLE="${TITLE:-HumanMade demo work}"
D="$RAW/deploy.json"; OUT="$RAW/${LABEL}seed.json"
[ -f "$D" ] || { echo "Falta $D: ejecutar deploy.sh" >&2; exit 2; }
if [ -f "$OUT" ] && [ -z "${FORCE:-}" ]; then echo "Ya sembrado ($OUT)"; cat "$OUT"; exit 0; fi
CID=$(node -p 'require("./'$D'").contractId'); SAC=$(node -p 'require("./'$D'").sac')
CREATOR=$(addr humanmade-creator)
CONTENT_HASH=$(sha256sum "$CONTENT_FILE" | cut -d' ' -f1)
txhash() { grep -o 'Signing transaction: [0-9a-f]*' "$1" | awk '{print $3}' | tail -n1; }
inv() { local log="$1"; shift; stellar contract invoke --id "$CID" --source humanmade-creator --network "$NET" -- "$@" 2>"$log"; }

if [ -n "${RESUME_WORK_ID:-}" ]; then WORK_ID="$RESUME_WORK_ID"; echo "reanudando work_id=$WORK_ID (register/consent ya hechos, logs en $RAW)"; else
echo "== register_work"
WORK_ID=$(inv "$RAW/${LABEL}register.err" register_work --owner "$CREATOR" --content_hash "$CONTENT_HASH" --title "$TITLE" --description "Fictional demo content for Stellar testnet. No personal data." | tr -d '"')
TX_REG=$(txhash "$RAW/${LABEL}register.err"); echo "work_id=$WORK_ID tx=$TX_REG"
echo "== declare_consent"
inv "$RAW/${LABEL}consent.err" declare_consent --owner "$CREATOR" --work_id "$WORK_ID" --rights_declared true --ai_training_allowed false >/dev/null
TX_CON=$(txhash "$RAW/${LABEL}consent.err"); echo "tx=$TX_CON"
fi
TX_REG=$(txhash "$RAW/${LABEL}register.err"); TX_CON=$(txhash "$RAW/${LABEL}consent.err")
TERMS_FILE=docs/deployment/demo-terms-work-$WORK_ID-v1.json
TERMS_HASH=$(node scripts/stellar/demo/make-terms.mjs "$CID" "$WORK_ID" "$CONTENT_HASH" "$CREATOR" 1 "$PRICE" "$SAC" false "$TERMS_FILE")
echo "terms_hash=$TERMS_HASH"
echo "== publish_terms"
VER=$(inv "$RAW/${LABEL}publish.err" publish_terms --owner "$CREATOR" --work_id "$WORK_ID" --expected_version 1 --terms_hash "$TERMS_HASH" --price "$PRICE" --terms_uri '""' | tr -d '"')
TX_PUB=$(txhash "$RAW/${LABEL}publish.err"); echo "version=$VER tx=$TX_PUB"
node -e 'const [w,c,t,v,r,cn,p,f,ch,cr]=process.argv.slice(1);require("fs").writeFileSync(process.argv[11],JSON.stringify({workId:w,contentHash:ch,creator:cr,termsHash:t,termsVersion:Number(v),priceStroops:"'$PRICE'",termsFile:f,txRegister:r,txConsent:cn,txPublish:p},null,2))' "$WORK_ID" "$CID" "$TERMS_HASH" "$VER" "$TX_REG" "$TX_CON" "$TX_PUB" "$TERMS_FILE" "$CONTENT_HASH" "$CREATOR" "$OUT"
echo "== consultas"
view "$CID" get_work --work_id "$WORK_ID"; view "$CID" get_terms --work_id "$WORK_ID" --version 1; view "$CID" list_listings --start 0 --limit 20
