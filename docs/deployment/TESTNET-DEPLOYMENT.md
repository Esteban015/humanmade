# Despliegue en Stellar Testnet (Incremento 2)

Solo testnet. Sin mainnet, sin fondos reales, sin secretos en el repo. Ejecutado el 2026-11-27 por blockchain-engineer con Stellar CLI 30.0.1. Datos machine-readable: `testnet-evidence.json`; ids: `CONTRACTS.md`. Salidas crudas de los comandos: `raw/` (solo datos publicos).

## 1. Scripts (`scripts/stellar/`, bash / Git Bash)
Orden: `check-env.sh`, `setup-identities.sh`, `deploy.sh`, `seed-demo.sh`, `demo-purchase.sh`, `query-evidence.sh`.
Todos validan antes de operar que la red `testnet` del CLI tiene el RPC `https://soroban-testnet.stellar.org/` y la passphrase `Test SDF Network ; September 2015`, y que `getNetwork` del RPC devuelve esa passphrase. `deploy.sh` ademas exige sha256 del WASM = `5ca0cdbf...8300f0`. `deploy.sh`, `seed-demo.sh` y `demo-purchase.sh` son idempotentes (si hay estado en `raw/*.json` no repiten; `FORCE=1` para repetir). `seed-demo.sh` acepta `RESUME_WORK_ID=<n>` para reanudar tras un fallo posterior a `register_work` y `declare_consent`.

Nota de ejecucion honesta: `setup-identities.sh`, `deploy.sh` y `demo-purchase.sh` se ejecutaron tal cual. `seed-demo.sh` fallo en `publish_terms` en su primera corrida (ver abajo); se corrigio el script y se reanudo con `RESUME_WORK_ID=1`. Por eso la ruta "registrar + consentir" completa del script corregido no se volvio a ejecutar de punta a punta (`bash -n` OK), aunque cada comando fue ejecutado en la corrida original.

## 2. Resultados reales

### Entorno (BC-01)
- Identidades creadas con `stellar keys generate humanmade-<rol> --network testnet --fund` (deployer, creator, buyer, outsider, pauper). El CLI las guardo en `C:\Users\Esteban\.config\stellar\identity\*.toml`, **fuera del repo**; no hay `.stellar/` dentro del repo. No se uso ningun comando que revele secretos ni se leyo ese directorio.
- pauper: tras Friendbot (10 000 XLM) envio 9 996 XLM a deployer con `stellar tx new payment --source-account humanmade-pauper --destination <deployer> --asset native --amount 99960000000 --network testnet` (tx `fda99230c7431679e8a0c8b00f64fe37fe74a0f67985c01eaaee41ab9ad9139a`, ledger 5950748). Saldo SAC resultante: `39999900` stroops (3.99999 XLM): cubre fees y reserva pero no el precio (10 XLM).
- SAC nativo: `stellar contract id asset --asset native --network testnet` = `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`. Confirmado on-chain por simulacion: `name` = `"native"`, `symbol` = `"native"`, `decimals` = `7`, `balance` responde. No se desplego SAC duplicado.
- TTL (`stellar network settings --network testnet --output json`, seccion `state_archival`): `max_entry_ttl` = 3 110 400 ledgers, `min_persistent_ttl` = 120 960, `min_temporary_ttl` = 720. Contrato (`lib.rs`): `DAY` = 17 280 ledgers (a ~5 s por ledger), `TTL_THRESHOLD` = 30*DAY = 518 400 ledgers (~30 d), `TTL_EXTEND_TO` = 90*DAY = 1 555 200 ledgers (~90 d). 1 555 200 < 3 110 400 (max ~180 d) y 518 400 > 120 960: **sin incompatibilidad**. Tras el deploy la instancia tiene `liveUntilLedgerSeq` = 7505954 (`lastModifiedLedgerSeq` 5950795; ~90 dias restantes al consultar). La condicion del security review ("TTL de 90 dias aceptado") se cumple para la instancia. El TTL de las entradas persistentes se extiende en cada escritura (`put`); no se verifico individualmente cada una.

### Deploy (BC-02)
- `stellar contract upload --wasm target/wasm32v1-none/release/license_registry.wasm --source humanmade-deployer --network testnet` devolvio wasm hash `5ca0cdbf9d2180b992fdc42e2f70dc0d532778813680105e144b62d0528300f0` (igual al aprobado). Tx upload `2fa60fc9017e9c0aedafeed7df5a102c1c6af95fdc13a837fa1980f17a40d813`, ledger 5950753, 2026-11-27T11:03:29Z.
- `stellar contract deploy --wasm-hash 5ca0cdbf...8300f0 --source humanmade-deployer --network testnet -- --payment_token CDLZFC3S...HGCYSC` (constructor v0.2.1; `admin` omitido = `None`, sin funciones privilegiadas). Contract id `CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV`. Tx deploy `cb6f7dcd8f6770dd73db0c1655c4ea8d2ee02cddbcc1f75d0cf1af972c25e3c3`, ledger 5950754, 2026-11-27T11:03:34Z. Los hashes salen de la linea `Signing transaction:` del CLI y se confirmaron con RPC `getTransaction` (SUCCESS).
- Verificacion (`--send=no`): `interface_version` = `2`; `payment_token` = `"CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC"`; `admin` = `null`. No hubo `bump_instance` adicional (el constructor ya extiende a 90 d).

### Happy path (BC-03)
- Contenido demo: `scripts/stellar/demo/demo-content.txt`, SHA-256 `159fc89fc64f0f3de6e2c0c183d5fddefa9579866999b3a81edff3f02cbd94ef`.
- `register_work` (creator): work_id 1, tx `23e06680af678214f0bb9b9957a7b16dbba73f8edd7a0e34f82e5a90b648f57f`, ledger 5950759.
- `declare_consent` (rights_declared=true, ai_training_allowed=false): tx `3fa2498333e565340c2fdd666ddb965ed4083b60c3709151e4d0a301ee92fa91`, ledger 5950760.
- JSON canonico (ARCHITECTURE 2.1) en `docs/deployment/demo-terms-work-1-v1.json`; `terms_hash` = SHA-256 del archivo = `1a7d162defa7b93802aad1ee7b794669a20c82e3a5aa370edc0e55cd32cb825b` (verificado con `sha256sum`). **Aviso:** `template_sha256` usa una plantilla demo (`scripts/stellar/demo/hm-license-template-demo.md`) porque `app/public/terms/hm-license-template-1.md` aun no existe en el repo. Es un hash de demo, no el del producto.
- `publish_terms` (expected_version=1, price=100000000, terms_uri vacio): version 1, tx `30dec47327f0400da51c2d82f2bb29f3c085f5300eac9fbb52063386ca64ecc7`, ledger 5950789. El primer intento fallo en el cliente (el CLI rechaza `--terms_uri ""`; nada se envio a la red); la forma correcta para un String vacio es `--terms_uri '""'`.
- `get_work`, `get_terms`, `list_listings` devuelven la obra 1 activa, `current_version`=1, precio 100000000 y el hash anterior (ver evidencia).
- `purchase` (buyer; version 1, precio esperado 100000000, hash esperado): license_id 1, tx `5b3d3175e5b879c12b1f635164c31a7ff90c9e4d479b3b789cb5fb0a981c0b06`, ledger 5950795, 2026-11-27T11:06:59Z, SUCCESS, `fee_charged` = 2653836 stroops (RPC `resultJson.fee_charged`, igual a Horizon).

### Conciliacion financiera (SAC.balance, stroops)
| | Antes | Despues | Delta |
|---|---|---|---|
| creator | 99997014663 | 100097014663 | +100000000 (exacto) |
| buyer | 100000000000 | 99897346164 | -102653836 = -(100000000 + 2653836 de fee) |

Ambas igualdades se cumplen exactamente (`reconciles: true`). Los saldos de cuenta nativa (Horizon) coinciden con el SAC.

### get_license(1)
`work_id` 1, `buyer` GCCSOCJFWQWUIILYPUNA3HX7MSQ5PR7EMOEWSMAMG7P7DQJQLODUR33E, `owner` GBI56T6KFJ6C4O7ASH3RGJAWIFDVSBJ73FGVO6PD5B2OSFSHOUBLSXUM, `terms_version` 1, `terms_hash` 1a7d162d...cb825b, `price_paid` 100000000, `ai_training_allowed` false, `consent_declared_at` 1795777444, `purchased_at` 1795777619, `ledger` 5950795, `buyer_seq` 0, `work_seq` 0. Contadores: `work_count` 1, `owner_work_count(creator)` 1, `buyer_license_count(buyer)` 1, `work_license_count(1)` 1, `licenses_of_buyer(buyer)` = [1], `find_license(1, buyer, 1)` = 1.

### Eventos (RPC getEvents, ledger de deploy en adelante)
`work_registered` (ledger 5950759; topics owner, work_id=1; data content_hash), `consent_declared` (5950760; topics work_id=1, owner; data ai_training_allowed=false), `terms_published` (5950789; topic work_id=1; data version 1, terms_hash, price 100000000), `license_purchased` (5950795; topics work_id=1, buyer; data license_id 1, owner, price_paid 100000000, terms_version 1, terms_hash). Detalle literal en `testnet-evidence.json`. El evento `transfer` del SAC se vio en la salida del CLI de la compra (no se guarda en el filtro por contrato del registry).

### Enlaces Stellar Expert
Formato: `https://stellar.expert/explorer/testnet/tx/<hash>` y `.../contract/<id>`. La web es una SPA que responde HTTP 200 incluso para un hash inexistente (probado con un hash de ceros), por lo que ese 200 **no** prueba indexacion. Verificacion real: `https://api.stellar.expert/explorer/testnet/tx/<hash>` devuelve el hash correcto para las 7 tx y `.../contract/<id>` devuelve el contrato (`stellarExpertApiIndexed: true` en la evidencia).

## 3. Estado dejado para QA
Obra 1 publicada (v1, 10 XLM); licencia 1 ya comprada por buyer (una segunda compra del mismo buyer con la misma version da `AlreadyLicensed`; QA puede usar outsider para otra compra exitosa o publicar una v2/obra nueva con creator). Saldos: buyer 99897346164, outsider 100000000000, pauper 39999900 stroops. No se ejecuto ningun escenario negativo.

## 4. Recuperar el entorno si testnet se reinicia
Un reset de testnet borra cuentas, WASM y contratos (los ids dejan de existir; el SAC nativo conserva su id derivado). Procedimiento:
1. `bash scripts/stellar/check-env.sh`.
2. Re-fondear identidades existentes: `stellar keys fund humanmade-<rol> --network testnet` (cada rol), o borrar la identidad local y volver a correr `setup-identities.sh`. El script no re-fondea identidades que ya existen.
3. `FORCE=1 bash scripts/stellar/deploy.sh`, luego `FORCE=1 bash scripts/stellar/seed-demo.sh`, `FORCE=1 bash scripts/stellar/demo-purchase.sh`, `bash scripts/stellar/query-evidence.sh`.
4. Actualizar `CONTRACTS.md` y el frontend con el nuevo contract id. Regenerar la evidencia pronto: los eventos del RPC tienen ventana de retencion limitada.
5. pauper: si se quiere recrear el saldo de fondos insuficientes, borrar la identidad local y re-ejecutar `setup-identities.sh`.

## 5. Limitaciones
- `template_sha256` del JSON de terminos es de una plantilla demo.
- Datos de testnet; no equivalen a una auditoria. Revision de seguridad: `docs/security/INC1-SECURITY-REVIEW.md`.

## 6. Bindings TypeScript (INC2-BC-04)
Regenerar (solo lectura on-chain, sin firmar): `bash scripts/stellar/gen-bindings.sh`. Ejecuta `npx --no-install @stellar/stellar-sdk generate --contract-id <id de raw/deploy.json> --network testnet --output-dir <tmp> --contract-name LicenseRegistry --overwrite` desde `app/` y copia solo `src/` a `app/src/contract/src/` (`client.ts`, `types.ts`, `index.ts`). Fallback: `--wasm target/wasm32v1-none/release/license_registry.wasm` en lugar de `--contract-id`, o `stellar contract bindings typescript` (deprecado).
- El generador crea un paquete propio (`package.json` con `@stellar/stellar-sdk ^17.4.0` y `buffer`, `tsconfig.json`, README). **Se descarta**: los `.ts` los compila el app con su SDK 17.4.0 (una sola copia en `node_modules`, sin dependencias nuevas; `app/package.json` no se modifico).
- Los archivos generados llevan `// @ts-nocheck` porque no cumplen `verbatimModuleSyntax`, `erasableSyntaxOnly` ni `noUnused*` del tsconfig del app (que no se modifico).
- `app/src/contract/index.ts` (a mano) exporta los bindings y `createLicenseRegistryClient()` con la passphrase de testnet y el contract id; `client.test.ts` verifica sin red passphrase, contract id, 24 funciones del spec y errores 1..17.
- Verificado: `Work`, `TermsVersion`, `License`, `Listing` con los campos de v0.2.1; importes `price`, `price_paid`, `expected_price` como `bigint`; `Error` 1..17; funciones: 23 + `__constructor`. Eventos tipados: TermsPublished, WorkRegistered, ConsentDeclared, LicensePurchased. `npm run build` OK y `npx vitest run` 10/10.

## 7. Obra demo canonica para Inc 3 (INC2-BC-05)

La obra 1 quedo alterada por QA-D-01 (v2, hash placeholder `abab...`, ai=true): es **evidencia de test, no apta para la demo**. Su `seed.json` y logs se conservan intactos. El contrato rechaza `content_hash` repetido por owner (`DuplicateContent`), por eso la obra 2 usa un contenido nuevo ficticio sin datos personales (`scripts/stellar/demo/demo-content-canonical.txt`).

Comando ejecutado: `CONTENT_FILE=scripts/stellar/demo/demo-content-canonical.txt LABEL=canonical- TITLE="HumanMade canonical demo work" bash scripts/stellar/seed-demo.sh` (`CONTENT_FILE`, `LABEL` y `TITLE` son parametros nuevos; sin ellos el script se comporta como antes. Salida en `docs/deployment/raw/canonical-seed.json`).

| Dato | Valor |
|---|---|
| work_id | 2 (owner_seq 1) |
| content_hash | d9b819e991839d02e3899e6b3e0d9e8a2d90c91f2b259cc5d0e0b103f9a47e2c |
| terms_hash v1 | 1cc70ae542e19ff8c77e71717e86a8f7fad3e4bddf4a13de6675a28766820791 |
| terms file | docs/deployment/demo-terms-work-2-v1.json |
| precio | 100000000 stroops (10 XLM); terms_uri vacio |
| consentimiento | rights=true, ai_training_allowed=false |
| tx register_work | 7ad0e398db4c9f626abeaf51cebbf89b4408372c3ae2390fe5a5a4eb63582aad, ledger 5951894, SUCCESS |
| tx declare_consent | d78939ec294d2aff2c0c82287078849db1c01c6d44e4749824c16dbc470f7f79, ledger 5951895, SUCCESS |
| tx publish_terms | 7a969fe3eb1cd826230e7cf6bce6f9c4ffbaf2bcd8c4712c8b23cc0a9596f6a3, ledger 5951896, SUCCESS |

Estado: obra 2 activa, v1, **sin comprar** (reservada para la compra real de Inc 3). Estados verificados con `get_work`, `get_terms`, `get_listing` y `list_listings` (2 listings: obras 1 y 2); cada tx confirmada con RPC `getTransaction` = SUCCESS.
