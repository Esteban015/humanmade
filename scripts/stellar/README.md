# scripts/stellar (solo testnet)

Requisitos: Stellar CLI 30.x, Node 18+, Git Bash, WASM compilado (`stellar contract build --package license-registry`, requiere `rustup target add wasm32v1-none`).
Orden: `check-env.sh`, `setup-identities.sh`, `deploy.sh`, `seed-demo.sh`, `demo-purchase.sh`, `query-evidence.sh` (ejecutar con `bash scripts/stellar/<script>`).
Cada uno valida la passphrase y el RPC de testnet antes de operar. Estado intermedio publico en `docs/deployment/raw/`; salida final en `docs/deployment/testnet-evidence.json`. Detalle y recuperacion tras reset: `docs/deployment/TESTNET-DEPLOYMENT.md`.
Nunca guardar ni mostrar claves: las identidades `humanmade-*` las guarda el CLI fuera del repo (`stellar keys address <alias>` solo muestra la publica).
Otros: `stellar contract restore --id <CONTRACT_ID> --source-account <alias> --network testnet`.
