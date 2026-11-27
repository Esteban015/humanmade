# SETUP: entorno de desarrollo (Windows 11, VS Code)

Solo testnet. Sin secretos en el repo. Verificado el 2026-11-27 (INC0B-SA-01).

## 1. Requisitos y estado detectado

| Requisito | Versión detectada | Estado |
|---|---|---|
| rustup | 1.29.3 | OK |
| rustc / cargo | 1.100.0 (mínimo documentado: 1.84) | OK |
| Stellar CLI | 30.0.1 | OK |
| Node.js / npm | v25.9.0 / 11.12.1 | OK (ver nota) |
| git | 2.52.0.windows.1 | OK |
| Target Rust `wasm32v1-none` | no instalado (solo `x86_64-pc-windows-msvc`) | **FALTA** |

Nota Node: v25 no es LTS. Si Vite, Vitest o Playwright fallan por la versión, usar Node 22 LTS (lo instala el usuario).

## 2. Comando pendiente (ejecutarlo el usuario)

Fuente: https://developers.stellar.org/docs/build/smart-contracts/getting-started/setup ("Install the target", requiere Rust >= 1.84).

```powershell
rustup target add wasm32v1-none
rustup target list --installed
```

El target se instala por toolchain: si se cambia de toolchain o se corre `rustup update`, repetir la verificación.

## 3. Instalación desde cero (solo si algo faltara en otra máquina)

Comandos oficiales; no ejecutarlos si la herramienta ya figura OK arriba.

- **Rust (rustup-init para Windows):** descargar `rustup-init.exe` desde https://www.rust-lang.org/tools/install (x86_64-pc-windows-msvc) y ejecutarlo. Requiere Visual Studio C++ Build Tools (el instalador lo indica). Luego `rustup target add wasm32v1-none`.
- **Stellar CLI** (https://developers.stellar.org/docs/tools/cli/install-cli):
  ```powershell
  winget install --id Stellar.StellarCLI
  ```
  Alternativa desde fuente: `cargo install --locked stellar-cli`.
- **Node.js:** instalador oficial de https://nodejs.org (LTS recomendado).

## 4. Red testnet

| Dato | Valor (fuente: `stellar network ls --long` y https://developers.stellar.org/docs/networks) |
|---|---|
| Nombre en el CLI | `testnet` (ya configurada) |
| RPC | `https://soroban-testnet.stellar.org/` |
| Passphrase | `Test SDF Network ; September 2015` |
| Fondeo | Friendbot (`stellar keys generate <alias> --network testnet --fund`) |
| Activo de pago P0 | XLM nativo vía SAC. Id derivado localmente: `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` (`stellar contract id asset --asset native --network testnet`; pendiente de confirmación on-chain) |

XLM de testnet no tiene valor real. Nunca configurar ni usar mainnet.

## 5. Identidades de prueba (propuesto, lo ejecuta el dueño de la tarea)

```powershell
stellar keys generate hm-deployer --network testnet --fund
stellar keys generate hm-creator  --network testnet --fund
stellar keys generate hm-buyer    --network testnet --fund
stellar keys address hm-deployer
```
Las claves privadas quedan en el config del CLI del usuario. No copiarlas al repo, a `.env` ni a los docs. Solo se comparten direcciones públicas (`G...`).

## 6. Verificación rápida

```powershell
rustc --version; cargo --version; stellar --version; node --version; npm --version
rustup target list --installed   # debe incluir wasm32v1-none
```

## 7. Variables del frontend (públicas, sin secretos)

Se definirán en `app/.env.example` (dueño: frontend-engineer) con prefijo `VITE_`: red, RPC URL, passphrase, contract id del registro y del SAC. El contract id se obtiene del despliegue testnet de BC.

## 8. Notas de Windows
- Usar PowerShell o Git Bash; no se requiere WSL ni Docker.
- Rutas con espacios: usar comillas.
- Si `cargo` compila lento por antivirus, excluir `target/` (decisión del usuario).

## 9. Convenciones del contrato y APIs de SDK 30 confirmadas

- Crate/package `license-registry`, wasm `license_registry.wasm`, struct `LicenseRegistry`, ruta `contracts/license-registry/` [E: verificado en `Cargo.toml` y `src/lib.rs`].
- APIs soroban-sdk 30 confirmadas por BC leyendo las fuentes del SDK [E]: `register_stellar_asset_contract_v2` (tests), `#[contractevent]`, `#[contracterror]`, `extend_ttl(&key, threshold, extend_to)`, `__constructor` + `env.register(Type, (args,))`. Detalle en `docs/architecture/CONTRACT-INTERFACE.md` §8.
- Bindings TS: `npx @stellar/stellar-sdk generate --contract-id <C...> --network testnet --output-dir app/src/contract --overwrite` [E: README js-stellar-sdk]. `stellar contract bindings typescript` está Deprecated en CLI 30.0.1 [E: `--help` y docs oficiales] y queda como fallback.
