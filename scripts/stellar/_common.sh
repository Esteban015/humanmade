#!/usr/bin/env bash
# Funciones comunes. SOLO TESTNET. Sin secretos: las identidades las guarda el CLI fuera del repo.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"
export NET=testnet
EXPECTED_PASSPHRASE="Test SDF Network ; September 2015"
EXPECTED_RPC="https://soroban-testnet.stellar.org/"
WASM="target/wasm32v1-none/release/license_registry.wasm"
APPROVED_WASM_SHA256="5ca0cdbf9d2180b992fdc42e2f70dc0d532778813680105e144b62d0528300f0"
RAW="docs/deployment/raw"
# Evita que variables de entorno apunten a otra red
unset STELLAR_RPC_URL STELLAR_NETWORK_PASSPHRASE STELLAR_NETWORK STELLAR_ACCOUNT STELLAR_SECRET_KEY 2>/dev/null || true
ALIASES="humanmade-deployer humanmade-creator humanmade-buyer humanmade-outsider humanmade-pauper"
PRICE=100000000
mkdir -p "$RAW"

require_testnet() {
  local out
  out="$(stellar network ls --long)"
  echo "$out" | awk '/^Name: testnet/{f=1} f&&/RPC url:/{print;exit}' | grep -qF "RPC url: $EXPECTED_RPC" \
    || { echo "ABORT: RPC de 'testnet' no es $EXPECTED_RPC" >&2; exit 2; }
  echo "$out" | awk '/^Name: testnet/{f=1} f&&/Network passphrase:/{print;exit}' | grep -qF "Network passphrase: $EXPECTED_PASSPHRASE" \
    || { echo "ABORT: passphrase de 'testnet' inesperada" >&2; exit 2; }
  node scripts/stellar/rpc.mjs network | grep -qF "$EXPECTED_PASSPHRASE" \
    || { echo "ABORT: el RPC no reporta la passphrase testnet" >&2; exit 2; }
  echo "OK testnet validada (CLI config + RPC getNetwork)"
}
addr() { stellar keys address "$1"; }
# invoke de lectura (simulacion, sin enviar)
view() { local id="$1"; shift; stellar contract invoke --id "$id" --network "$NET" --source humanmade-deployer --send=no -- "$@"; }
