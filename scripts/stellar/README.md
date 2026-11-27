# scripts/stellar: comandos planeados (solo testnet, NO ejecutados aun)

Requisito previo (lo instala el usuario): `rustup target add wasm32v1-none`.

```bash
# Build (genera target/wasm32v1-none/release/license_registry.wasm)
stellar contract build --package license-registry

# Deploy (Inc 1; requiere identidad testnet creada fuera del repo; el constructor se define en Inc 1)
stellar contract deploy --wasm target/wasm32v1-none/release/license_registry.wasm \
  --source-account <identidad> --network testnet -- --payment_token <SAC_ID>

# Restore de entradas archivadas
stellar contract restore --id <CONTRACT_ID> --source-account <identidad> --network testnet

# Bindings TS (comando marcado Deprecated en CLI 30.0.1; FE evalua js-stellar-sdk CLI)
stellar contract bindings typescript --wasm <wasm> --output-dir <dir>
```

Nunca guardar claves en el repo. Ver `docs/SETUP.md`.
