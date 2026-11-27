#!/usr/bin/env bash
# Valida entorno: CLI, red testnet exacta, WASM aprobado.
source "$(dirname "$0")/_common.sh"
stellar --version | head -1
require_testnet
[ -f "$WASM" ] || { echo "Falta $WASM: stellar contract build --package license-registry" >&2; exit 2; }
sha="$(sha256sum "$WASM" | cut -d' ' -f1)"
echo "wasm sha256: $sha"
[ "$sha" = "$APPROVED_WASM_SHA256" ] || { echo "ABORT: sha256 no coincide con el aprobado ($APPROVED_WASM_SHA256)" >&2; exit 2; }
echo "OK wasm aprobado"
