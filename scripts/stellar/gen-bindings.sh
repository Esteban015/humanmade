#!/usr/bin/env bash
# Regenera los bindings TS en app/src/contract/src desde el contrato desplegado en testnet (solo lectura on-chain).
# Mecanismo oficial: @stellar/stellar-sdk generate (usa el SDK ya instalado en app/, sin dependencias nuevas).
# Se genera en un directorio temporal y solo se copia src/: el paquete propio del generador (package.json,
# tsconfig.json, README) se descarta para no duplicar el SDK; index.ts y client.test.ts (a mano) se conservan.
source "$(dirname "$0")/_common.sh"
require_testnet
CID=$(node -p 'require("./docs/deployment/raw/deploy.json").contractId')
TMP="$(mktemp -d)"
cd app
npx --no-install @stellar/stellar-sdk generate --contract-id "$CID" --network "$NET" --output-dir "$TMP/out" --contract-name LicenseRegistry --overwrite
rm -rf src/contract/src && mkdir -p src/contract/src
# El codigo generado no cumple verbatimModuleSyntax/erasableSyntaxOnly/noUnused del tsconfig del app (no se toca): se marca como generado.
for f in client.ts types.ts index.ts; do { echo "// @ts-nocheck (codigo generado por @stellar/stellar-sdk generate; no editar)"; cat "$TMP/out/src/$f"; } > "src/contract/src/$f"; done
rm -rf "$TMP"
echo "Bindings regenerados en app/src/contract/src (index.ts, client.ts, types.ts)"
