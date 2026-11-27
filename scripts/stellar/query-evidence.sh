#!/usr/bin/env bash
# Regenera docs/deployment/testnet-evidence.json desde la cadena (solo lectura).
source "$(dirname "$0")/_common.sh"
require_testnet
node scripts/stellar/query-evidence.mjs
