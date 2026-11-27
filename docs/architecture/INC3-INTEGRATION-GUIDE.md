# Guía de integración del frontend para Inc 3 (INC2-SA-01)

Versión 1.1 (INC3-SA-01: añade §10 a §14 y reemplaza las reglas 2 a 4 de §2) · 2026-11-27 · Autor: solution-architect. Solo testnet. **No cambia la interfaz**: `CONTRACT-INTERFACE.md` v0.2.1 sigue FROZEN (esta tarea solo aplica un parche documental a §10.3, ver su §0.2). Si esta guía y `CONTRACT-INTERFACE.md` difieren, manda `CONTRACT-INTERFACE.md`.

Convenciones: **[E]** evidencia verificada (código generado, SDK 17.4.0 en `app/node_modules`, reportes de Inc 2). **[H]** hipótesis a confirmar en Inc 3 con un test. Los fragmentos de código son **bocetos de referencia** (no están compilados ni ejecutados); las firmas que usan sí se verificaron contra `lib/esm/**/*.d.ts` del SDK y contra `app/src/contract/src/client.ts`.

Fuentes: `app/src/contract/**`, `app/src/config/network.ts`, `docs/deployment/{CONTRACTS,TESTNET-DEPLOYMENT}.md`, `docs/qa/INC2-TESTNET-REPORT.md` (+ `docs/qa/evidence/G3/`), `CONTRACT-INTERFACE.md` §3, §5, §6, §10.

---

## 1. Bindings: ubicación, uso y regeneración

- Ubicación [E]: `app/src/contract/index.ts` (a mano) y `app/src/contract/src/{client,types,index}.ts` (generados, `// @ts-nocheck`, no editar).
- Uso [E]:
  ```ts
  import { createLicenseRegistryClient, TESTNET_CONTRACT_ID, Error as HmError } from '../contract'
  const client = createLicenseRegistryClient({ contractId, rpcUrl, publicKey, signTransaction })
  ```
  `createLicenseRegistryClient` fija la passphrase de testnet; `contractId` y `rpcUrl` por defecto son `TESTNET_CONTRACT_ID` y `https://soroban-testnet.stellar.org/`. En la app pasar siempre los valores de `getNetworkConfig()` (sec. 2). `publicKey` y `signTransaction` solo hacen falta para escrituras; las lecturas funcionan sin ellos (el SDK usa una cuenta nula para simular).
- Superficie [E]: 23 métodos + `__constructor`; `Error` es un objeto `{1..17: {message: 'Nombre'}}`, **no** un enum numérico con código en el valor. Tipos: `Work`, `TermsVersion`, `License`, `Listing`, eventos tipados (`parseEvent`, `...EventFilter`). `set_active` (P1) **no existe** en el contrato desplegado.
- Regeneración: `bash scripts/stellar/gen-bindings.sh` (solo lectura on-chain; usa `npx --no-install @stellar/stellar-sdk generate` desde `app/`). Detalle y fallbacks en `TESTNET-DEPLOYMENT.md` §6.
- **Ownership**: BC genera/regenera `app/src/contract/` (Inc 2). FE solo **consume** (Inc 3+): no editar archivos generados ni ejecutar el script. Si hay que regenerar (nuevo deploy tras reset de testnet, cambio de interfaz), FE pide la tarea al orquestador, que la secuencia sin concurrencia con FE. `app/src/contract/index.ts` lo mantiene BC junto con la generación.
- Una regeneración tras un redeploy cambia `TESTNET_CONTRACT_ID` en `index.ts`; el valor operativo para FE es `VITE_CONTRACT_ID` y ambos deben coincidir (comprobación de arranque, sec. 2).

## 2. Configuración pública (sin secretos)

`app/src/config/network.ts` [E] exporta `getNetworkConfig()` / `loadNetworkConfig(env)`. Lanza `Error` si la passphrase no es exactamente la de testnet, si el host RPC no está en la allowlist (`soroban-testnet.stellar.org`, `localhost`, `127.0.0.1`) o si no es https (http solo en localhost).

| Variable | Valor testnet | Notas |
|---|---|---|
| `VITE_NETWORK_PASSPHRASE` | `Test SDF Network ; September 2015` | Comparación exacta |
| `VITE_RPC_URL` | `https://soroban-testnet.stellar.org/` | |
| `VITE_CONTRACT_ID` | `CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV` | `loadNetworkConfig` lo acepta vacío: **FE debe fallar al arrancar si está vacío** |
| `VITE_SAC_ID` | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` | SAC de XLM nativo. Idem: no vacío. Es la clave de la regla del #10 (sec. 4.2) |

Reglas:
1. Solo variables `VITE_*` públicas. Nunca claves secretas, seeds ni credenciales en `.env*`, código ni docs. El FE no necesita ningún secreto: solo la wallet del usuario firma.
2. Validación de arranque (SEC-06/07, CONTRACT-INTERFACE §10.2/§10.6). **Reemplazada por la normativa de §10** (allowlist estricta, comparación con constantes desplegadas, fail-closed). Resumen previo: (a) `loadNetworkConfig`; (b) `VITE_CONTRACT_ID` y `VITE_SAC_ID` con formato `C...` válido (`StrKey.isValidContract`); (c) `getNetwork` del RPC devuelve la passphrase de testnet; (d) `client.payment_token()` == `VITE_SAC_ID`; (e) `client.interface_version()` == `2`. Si algo falla, la app se bloquea con un mensaje; no continúa en modo degradado.
3. **Resuelta (INC3-SA-01)**: la referencia a `scripts/stellar/deployments/testnet.json` se corrigió en CONTRACT-INTERFACE §8.7/§10.2 (parche §0.3). Fuente de ids: `docs/deployment/CONTRACTS.md` y `docs/deployment/testnet-evidence.json`; en runtime se compara con constantes compiladas (§10).
4. **Resuelta (INC3-SA-01)**: FE crea `app/.env.example` con el contenido exacto de §10.1 (el archivo vive en `app/`, ownership de FE).
5. Dirección de explorador: `https://stellar.expert/explorer/testnet/tx/<hash>` y `.../contract/<id>` [E]. Aviso de Inc 2: la SPA devuelve HTTP 200 aunque el hash no exista; no usar ese 200 como prueba de indexación.

## 3. Métodos por vista P0

Regla general [E]: cada método devuelve `Promise<AssembledTransaction<T>>`; con `simulate: true` (por defecto) la simulación ya corrió al resolver la promesa.
- **Lectura** = leer `tx.result` tras la simulación. No firmar, no enviar, no cuesta fee. Los métodos con retorno `Result<T, Error>` devuelven `Ok`/`Err` (`isOk()`, `unwrap()`, `unwrapErr()`); los que devuelven `Array`, `number`, `bigint`, `Option` devuelven el valor directo. `signAndSend` sobre una lectura lanza `NoSignatureNeeded` salvo `force: true` (no usarlo).
- **Escritura** = `register_work`, `declare_consent`, `publish_terms`, `purchase` (y `bump_*`, sin auth; no se usan desde la UI P0). Requieren `publicKey` + `signTransaction` y el flujo de sec. 5.
- Tipos [E]: `u64`/`i128` -> `bigint` (ids, precios, timestamps `created_at`, `purchased_at`, `consent_declared_at`); `u32` -> `number` (versiones, posiciones, contadores, `ledger`); `Option<u64>` -> `bigint | null` (`Work.consent_declared_at`); `BytesN<32>` -> `Uint8Array`/`Buffer`; `Address` -> string `G...`. Nunca convertir precios a `number`; formatear stroops a XLM con aritmética `bigint` (1 XLM = 10_000_000 stroops; 10 XLM = `100000000n`). Literales: `10n`, no `10`. `work_id: bigint` incluso para `work_license_count`.
- Paginación (CONTRACT-INTERFACE §5.2): `MAX_PAGE = 20`; el contrato **aplica clamp**, no devuelve error. `limit = 0` -> vacío. Índices por posición (`works_of_owner`, `licenses_of_buyer`, `licenses_of_work`): `start` es una posición 0-based (`number`), avanzar `start += items.length`, total con `*_count`. `list_listings(start: bigint, limit: number)`: `start` es un **work id** (desde 1; `0` se trata como 1), devuelve solo listados y puede devolver páginas con huecos o vacías aunque existan obras posteriores: avanzar con `start_next = start + BigInt(limit_pedido)` hasta `start > work_count()`, no cortar por página vacía. Nunca asumir que se recibió `limit`.

| Vista | Lecturas (simulación) | Escrituras (firmadas) | Notas |
|---|---|---|---|
| Marketplace | `list_listings(start, 20)`, `work_count()` | | Cada `Listing = {work, terms}`. Mostrar `terms.price` (bigint), título, descripción como texto (SEC-05). Con 2 obras en testnet: obra 1 (evidencia alterada, ver sec. 9/10) y obra 2 |
| Detalle de obra | `get_listing(work_id)` (WorkNotFound/NotPublished/WorkInactive), `get_terms(work_id, version)`, `payment_token()`, `find_license(work_id, buyer, version)`, `work_license_count(work_id)` | | Aquí se ejecuta la verificación de §10.1 (sec. 5, paso 2). Mostrar aviso de §10.5 si `work.consent_ai_training_allowed != terms.ai_training_allowed` |
| Publicar / registrar | `owner_work_count(owner)`, `works_of_owner(owner, start, 20)`, `get_work` | `register_work(owner, content_hash, title, description)` -> `bigint`; `declare_consent(owner, work_id, rights_declared, ai_training_allowed)`; `publish_terms(owner, work_id, expected_version, terms_hash, price, terms_uri)` -> `number` | Orden obligatorio: registrar -> consentir -> publicar. `expected_version = work.current_version + 1` y el mismo valor dentro del JSON canónico (§10.1). `terms_uri = ""` en P0 (el CLI exigía `'""'`; el cliente TS acepta `""` [H]). SHA-256 de contenido y términos en el navegador (`crypto.subtle`) |
| Compra | `get_listing`, `get_terms`, `find_license`, `balance` del SAC (sec. 4.3) | `purchase(buyer, work_id, terms_version, expected_price, expected_terms_hash)` -> `bigint` (license_id) | Flujo completo en sec. 5 y 6 |
| Mis licencias | `buyer_license_count(buyer)`, `licenses_of_buyer(buyer, start, 20)`, `get_license(license_id)`, `get_work` | | `License.ledger` ubica la tx para "ver transacción" (§10.4). Alcance durable = `License.ai_training_allowed` |
| Panel del creador | `owner_work_count`, `works_of_owner`, `get_work`, `get_terms`, `work_license_count(work_id)`, `licenses_of_work(work_id, start, 20)`, `get_license` | `publish_terms` (nueva versión), `declare_consent` | Mostrar ingresos como suma de `price_paid` de las licencias, no del saldo |

Fuera de las vistas: `admin()` (siempre `null`), `interface_version()` (arranque), `bump_*` (mantenimiento de TTL, sin auth; no se necesitan en la demo: TTL ~90 días [E]).

## 4. Manejo de errores

### 4.1 Códigos 1..17 (mensaje al usuario)

Mapear por el **código** `n` extraído de `Error(Contract, #n)` (regex del SDK: `/Error\(Contract, #(\d+)\)/`, sobre `tx.simulation.error` o el mensaje de la excepción) solo después de aplicar la regla de emisor (4.2). `unwrapErr().message` trae el **nombre** del enum de HumanMade, no el código.

| # | Nombre | Dónde ocurre | Mensaje al usuario (ES) | Reintentar |
|---|---|---|---|---|
| 1 | WorkNotFound | todas las que reciben `work_id` | "No se encontró la obra." | No |
| 2 | LicenseNotFound | `get_license`, `bump_license` | "No se encontró la licencia." | No |
| 3 | DuplicateContent | `register_work` | "Ya registraste este archivo. Cada archivo se registra una vez por titular." | No (otro archivo) |
| 4 | InvalidPrice | `publish_terms` | "El precio debe ser mayor que cero." | Sí, corrigiendo |
| 5 | ConsentRequired | `declare_consent`, `publish_terms` | "Debes declarar que tienes los derechos y fijar el consentimiento antes de publicar." | Sí, tras declarar |
| 6 | NotOwner | `declare_consent`, `publish_terms` | "Solo el titular de la obra puede hacer esto. Conecta la cuenta titular." | No (cambiar cuenta) |
| 7 | NotPublished | `get_listing`, `purchase` | "Esta obra aún no tiene términos publicados." | No |
| 8 | WorkInactive | `get_listing`, `purchase` (solo con `set_active`, P1) | "Esta obra ya no está disponible." | No |
| 9 | SelfPurchase | `purchase` | "No puedes comprar tu propia obra." | No |
| 10 | VersionMismatch | `purchase` | "El titular publicó una versión nueva de los términos. Revisa la nueva versión antes de comprar." (recargar listing) | Sí, tras recargar y revisar. **Colisión con el SAC: ver 4.2** |
| 11 | PriceMismatch | `purchase` | "El precio cambió. Revisa el nuevo precio antes de comprar." | Sí, tras recargar |
| 12 | TermsHashMismatch | `purchase` | "Los términos no coinciden con lo que viste. No se cobró nada; recarga la página." (tratar como alerta de integridad) | Sí, tras recargar |
| 13 | AlreadyLicensed | `purchase` | "Ya tienes una licencia de esta versión." (enlazar a Mis licencias) | No |
| 14 | InvalidInput | `register_work`, `publish_terms` | "Algún dato es inválido (título hasta 100 bytes, descripción hasta 280, hash no vacío)." | Sí, corrigiendo |
| 15 | TooManyVersions | `publish_terms` | "Esta obra alcanzó el máximo de 32 versiones." | No |
| 16 | VersionNotFound | `get_terms` | "No existe esa versión de los términos." | No |
| 17 | StaleVersion | `publish_terms` | "Los términos cambiaron desde otra pestaña o sesión. Recarga y vuelve a publicar." | Sí, tras recargar |

Los límites son bytes, no caracteres (`MAX_TITLE = 100`, `MAX_DESCRIPTION = 280`, `MAX_TERMS_URI = 200`); validar con `TextEncoder` antes de simular. Errores que **no** son `Error(Contract, #n)`: overflow de contadores (trap del VM, inalcanzable, §5.3), `Error(Auth, InvalidAction)` (auth ausente o ajena: nunca ocurre si firma la wallet del `buyer`/`owner` correcto; mostrar mensaje genérico), presupuesto/recursos. Texto genérico: "No se pudo completar la operación. Intenta de nuevo." sin mostrar el XDR en la UI (se loguea).

### 4.2 La colisión del #10 (regla normativa, §10.3)

**Hecho [E]** (INC2-QA-01 §4, evidencia `docs/qa/evidence/G3/neg-6-pauper-insufficient.txt` vs `neg-2a-...`): el balance insuficiente del SAC es `Error(Contract, #10)`, igual que `VersionMismatch`. `purchase` lo propaga sin cambiar el código; `simulateTransaction` devuelve el mismo `HostError: Error(Contract, #10)` en ambos casos. **El código y el texto del error no bastan.**

**Trampa del cliente generado [E]**: `AssembledTransaction.result` hace `parseError` por regex sobre el mensaje y devuelve `Err({message: 'VersionMismatch'})` también para el `#10` del SAC. Si la UI lee `result.unwrapErr().message` sin más, un comprador sin fondos verá "versión desactualizada".

**Regla** (aplicar siempre que `purchase` falle en simulación o en `getTransaction`):
1. Obtener los diagnostic events: `tx.simulation.events` (simulación fallida; es `xdr.DiagnosticEvent[]` ya decodificado en SDK 17.4.0 [E]) o `getTransactionResponse.diagnosticEventsXdr` (tx incluida).
2. Quedarse con los eventos de tipo `error` (topic[0] = símbolo `error`).
3. Si **algún** evento `error` tiene `contract_id == VITE_SAC_ID` -> "Fondos insuficientes" (sin tabla de HumanMade).
4. Si todos los `error` tienen `contract_id == VITE_CONTRACT_ID` -> tabla 4.1.
5. Sin eventos o emisor indeterminado -> mensaje genérico. **Nunca** "VersionMismatch" por defecto.
6. No usar el último evento `error` (siempre es de HumanMade: "contract call failed", "VM call trapped" con `{"error":{"contract":10}}`) ni el texto.

Boceto (validar la extracción de topic/contract id con un test de unidad sobre fixtures de `docs/qa/evidence/G3/`; las propiedades del XDR siguen el `.d.ts` de 17.4.0: `ev.event.contractId?.value`, `ev.event.type`, `ev.event.body.v0.topics`) [H en la forma exacta de topic[0]]:
```ts
import { StrKey, scValToNative } from '@stellar/stellar-sdk'

export type ErrorOrigin = 'sac' | 'humanmade' | 'unknown'
export function classifyErrorOrigin(events: readonly DiagnosticEventLike[], cfg: { contractId: string; sacId: string }): ErrorOrigin {
  const origins = new Set<string>()
  for (const ev of events) {
    const e = ev.event
    if (e.type.name !== 'diagnostic') continue            // [H] nombre del enum según EnumValue
    if (scValToNative(e.body.v0.topics[0]) !== 'error') continue
    if (!e.contractId) continue
    origins.add(StrKey.encodeContract(e.contractId.value))
  }
  if (origins.has(cfg.sacId)) return 'sac'
  if (origins.size > 0 && [...origins].every((id) => id === cfg.contractId)) return 'humanmade'
  return 'unknown'
}
```
Casos de prueba mínimos (G4): pauper (3.99999 XLM) sobre la obra 2 (10 XLM) -> `sac`; comprador con fondos sobre una obra con versión vigente distinta -> `humanmade` + #10; sin eventos -> `unknown`.

### 4.3 Precheck de fondos (complementa la regla, no la sustituye)

Orden (§10.3): (1) leer `balance(buyer)` del SAC; (2) simular `purchase`; (3) `required = price + fee_tx + RESERVE_MARGIN`; (4) si `balance < required` -> "Fondos insuficientes" mostrando requerido y disponible, **sin firmar**; (5) si no, firmar.
- `balance` no está en los bindings (son los de HumanMade). Leerlo con `new Contract(VITE_SAC_ID).call('balance', new Address(buyer).toScVal())` simulado vía `new rpc.Server(rpcUrl)` + `scValToNative` -> `bigint` (i128) [H en el boceto; la función `balance` del SAC sí responde, probada por CLI en Inc 2 [E]].
- `fee_tx` = `BigInt(tx.built.fee)` (comisión máxima del sobre ya ensamblado con la simulación; `tx.simulation.minResourceFee` es la parte de recursos) [E por `.d.ts`]. `RESERVE_MARGIN = 20_000_000n`.
- Si la simulación falla por fondos, no hay `fee_tx`: el fallo ya es "Fondos insuficientes" por la regla 4.2. Un prefiltro previo `balance < price + RESERVE_MARGIN` evita simular en vano.
- Cuenta sin fondear: `getAccount` falla (cuenta inexistente en testnet) al construir la tx de escritura; mensaje "Tu cuenta no existe en testnet. Fondéala con Friendbot." (no es error del contrato).
- Referencia real [E]: la compra v1 costó fee 2 653 836 stroops (~0,27 XLM) además de los 100 000 000 del precio; el pauper tiene 39 999 900 stroops.
- TC-86 (saldo exacto `P + fee + RESERVE_MARGIN - 1`) está **NOT RUN**: pasa a G4.

## 5. Flujo wallet -> firma -> envío (AssembledTransaction)

Verificado en `lib/esm/contract/{assembled_transaction,sent_transaction}.{js,d.ts}` de 17.4.0 [E]: `simulate` corre al construir; `sign({force?, signTransaction?})` exige `publicKey` y una función `signTransaction`; `send(watcher?)` y `signAndSend({force?, signTransaction?, watcher?})` devuelven `SentTransaction<T>` con `sendTransactionResponse`, `getTransactionResponse` y `getTransactionResponseAll`. `MethodOptions.timeoutInSeconds` (por defecto 300) rige tanto el `maxTime` de la tx como el tope del polling.

Compra, paso a paso (boceto):
```ts
// 0. precondiciones: config validada (sec. 2), wallet conectada (address = buyer)
const client = createLicenseRegistryClient({ contractId, rpcUrl, publicKey: buyer, signTransaction: walletSign })

// 1. leer estado on-chain (lecturas)
const listing = (await client.get_listing({ work_id })).result.unwrap()   // Listing {work, terms}
const existing = (await client.find_license({ work_id, buyer, version: listing.terms.version })).result // bigint | null
if (existing !== null) return showAlreadyLicensed(existing)               // evita duplicar (sec. 6)

// 2. verificación de términos ANTES de pagar (§10.1): reconstruir el JSON canónico con datos del contrato,
//    SHA-256 y comparar: hash == terms.terms_hash, price == terms.price, ai == terms.ai_training_allowed, version == terms.version.
//    Falla -> pago deshabilitado con mensaje explícito. No se llama a purchase.

// 3. precheck de fondos (4.3)

// 4. construir + simular purchase con los valores ya verificados
const tx = await client.purchase({
  buyer, work_id,
  terms_version: listing.terms.version,       // number
  expected_price: listing.terms.price,        // bigint
  expected_terms_hash: listing.terms.terms_hash, // el que coincidió con el archivo off-chain
}, { timeoutInSeconds: 120 })
if (isSimulationFailed(tx)) return mapSimulationFailure(tx)   // regla 4.2 ANTES de tx.result; nada se firma
// requerido: required = price + BigInt(tx.built.fee) + RESERVE_MARGIN <= balance

// 5. firmar y enviar en dos pasos (permite guardar el hash antes de enviar)
await tx.sign()                                             // abre la wallet. UserRejectedError si cancela (sec. 7)
const hash = toHex(tx.signed!.hash())                       // hash() devuelve Uint8Array: convertir a hex
savePending({ hash, workId: work_id, buyer, version, maxTime: tx.signed!.timeBounds!.maxTime })
const sent = await tx.send(watcher)                         // sendTransaction + polling getTransaction

// 6. interpretar resultado (sec. 7)
const status = sent.getTransactionResponse!.status          // 'SUCCESS' | 'FAILED' (NOT_FOUND lanza TransactionStillPending)
if (status === 'SUCCESS') { const licenseId = sent.result.unwrap() /* bigint */ ; clearPending(hash); showReceipt(hash, licenseId) }
```
Notas:
- **Verificar antes de pagar**: la verificación de §10.1 (paso 2) debe correr sobre los datos leídos del contrato y el archivo/plantilla off-chain; los argumentos `expected_*` salen de ese mismo objeto verificado, **no** de un segundo `get_listing` hecho después. Así la firma queda atada a lo que el comprador vio (§6 del contrato: la auth cubre los args).
- Usar `sign()` + `send()` en lugar de `signAndSend()` cuando se quiera persistir el hash antes del envío; `signAndSend()` es equivalente si se pasa un `Watcher` con `onSubmitted(resp)` (da `resp.hash`) [E].
- `Watcher` (clase abstracta de `sent_transaction`): `onSubmitted?(sendTransactionResponse)` y `onProgress?(getTransactionResponse)` sirven para el estado "Enviada / Confirmando" de la UI.
- Polling [E]: `getTransaction` con backoff exponencial (1 s, x1.5) hasta `timeoutInSeconds`; sigue mientras la respuesta sea `NOT_FOUND`. No implementar un segundo bucle propio durante la misma espera; solo para re-entrada (sec. 6).
- Restauración de estado archivado: `MethodOptions.restore` (por defecto `false`) puede restaurar automáticamente; si la simulación devuelve `ExpiredStateError`, mostrar "Los datos de la obra necesitan renovarse; intenta de nuevo en unos minutos" y no activar `restore` en la UI P0 (no ocurre: TTL ~90 días [E]; TC-124 NOT RUN).
- Escrituras del creador (`register_work`, `declare_consent`, `publish_terms`): mismo flujo, pasos 4-6, con `owner` en lugar de `buyer`. Antes de `publish_terms`: `expected_version = work.current_version + 1` y ese valor va dentro del JSON canónico (§10.1); tras éxito, el hash que se guarda off-chain es el de ese JSON.
- Éxito: mostrar hash de la tx con enlace a `https://stellar.expert/explorer/testnet/tx/<hash>` (sec. 6) y `license_id`; guardar el hash en localStorage solo como comodidad (§10.4).

## 6. Transacciones pendientes, re-entrada y duplicados

1. **Persistir intención**: tras `sign()` y antes de `send()`, guardar en localStorage `{hash, workId, buyer, terms_version, maxTime, createdAt}` (clave por buyer+work+version). Es comodidad, no fuente de verdad (§10.4).
2. **Timeout** [E]: si el polling agota `timeoutInSeconds`, el SDK lanza `TransactionStillPendingError` (`SentTransaction.Errors.TransactionStillPending`). Es **estado desconocido**, no fallo: la tx puede aplicarse después. Mensaje: "Tu transacción fue enviada pero aún no se confirmó. No vuelvas a pagar; estamos comprobando." Mostrar el hash y el enlace de Stellar Expert.
3. **Re-entrada** (recargar la página, volver más tarde): al abrir el detalle o Mis licencias, si hay intención pendiente: (a) `find_license(work_id, buyer, version)` -> si devuelve `license_id`, la compra se aplicó: limpiar pendiente, mostrar recibo (**esta es la fuente de verdad**, no el hash); (b) si es `null`, `server.getTransaction(hash)`: `SUCCESS` -> releer `find_license`; `FAILED` -> caso "incluida y fallida" (sec. 7); `NOT_FOUND` -> seguir pendiente mientras `latestLedgerCloseTime <= maxTime` (campo de la respuesta; `maxTime` de `tx.timeBounds`, segundos Unix, string); si ya lo superó y sigue `NOT_FOUND`, la tx **expiró y ya no puede aplicarse** (re-chequear `find_license` una vez más) y se permite iniciar una compra nueva con una tx nueva.
4. **No repetir la compra mientras haya una pendiente**: el botón "Comprar" se deshabilita si existe intención pendiente no resuelta para (buyer, work, version) o si `find_license` devuelve un id. Respaldo on-chain [E]: una segunda compra de la misma versión falla con `#13 AlreadyLicensed` en simulación (sin cobro), y reenviar el mismo XDR no se reaplica (QA caso 8: `TRY_AGAIN_LATER` con el mismo hash, sin segunda licencia ni cobro). Aun así la UI no debe depender de ese respaldo.
5. Reenviar **el mismo XDR firmado** es seguro (mismo hash, la secuencia de cuenta lo frena [E]); crear **otra** tx para la misma compra mientras la primera sigue viva podría consumir otro `seq` y es lo que se evita con (4). Para `TRY_AGAIN_LATER`, esperar y reenviar el mismo `tx.signed` con `server.sendTransaction(tx.signed)`.
6. Enlaces: `https://stellar.expert/explorer/testnet/tx/<hash>`; sin hash recuperable, usar `.../contract/<VITE_CONTRACT_ID>` y mostrar `License.ledger` (§10.4). Para recuperar el hash de una licencia propia o ajena: `getEvents` por `startLedger = license.ledger`, `endLedger = license.ledger + 1` (§10.4).
7. Mientras el estado sea pendiente, ocultar/inhabilitar acciones de compra, no mostrar la licencia como adquirida y no navegar a un recibo.

## 7. Cancelación, rechazo y fallo: cómo distinguirlos

Dónde se origina cada señal (SDK 17.4.0 [E]): `handleWalletError` convierte `{error:{code}}` devuelto por `signTransaction` en excepciones tipadas (`-1` `InternalWalletError`, `-2` `ExternalServiceError`, `-3` `InvalidClientRequestError`, `-4` `UserRejectedError`; otro código -> `Error('Unhandled error: ...')`). Los errores de red RPC vienen como excepciones de `sendTransaction`/simulación. El adaptador de wallet de FE **debe normalizar** cualquier rechazo/excepción de la wallet a `{error:{code,message}}` con esos códigos para que el SDK los tipe [H: depende de cómo reporte cada wallet la cancelación; verificar con la wallet elegida en R-DEP1].

| # | Caso | Señal | Mensaje al usuario | ¿Reintentar? | ¿Hay hash / fee? |
|---|---|---|---|---|---|
| 1 | El usuario cancela en la wallet | `UserRejectedError` (`AssembledTransaction.Errors.UserRejected`, código -4) en `sign()` | "Cancelaste la firma. No se envió nada ni se cobró." | Sí, a voluntad (no es un error) | No / No |
| 2 | La wallet rechaza o falla (bloqueada, red equivocada, cuenta distinta, error interno) | `InternalWalletError` (-1), `ExternalServiceError` (-2), `InvalidClientRequestError` (-3) en `sign()`; o `Unhandled error` | "La wallet no pudo firmar: {message}. Revisa que esté desbloqueada, en testnet y con la cuenta correcta." | Sí, tras corregir la causa | No / No |
| 2b | Error de programación del cliente | `NoSignerError`, `FakeAccountError`, `NotYetSimulatedError`, `NeedsMoreSignaturesError` | "Error interno. Reconecta la wallet." (loguear; es un bug a corregir) | Tras reconectar | No / No |
| 3 | La simulación falla (error de contrato) | `tx.simulation` con `error` (`rpc.Api.isSimulationError`); `tx.result` devuelve `Err` para `Error(Contract, #n)` o `signAndSend`/`sign` lanza `SimulationFailedError` ("Transaction simulation failed") | Regla 4.2 y tabla 4.1; fondos: "Fondos insuficientes" | Según tabla 4.1 | No hay tx / **No hay fee** (QA-04: la simulación fallida es gratis) |
| 4 | El envío es rechazado por la red | `SentTransaction.Errors.SendFailed` (`SendFailedError`) cuando `sendTransactionResponse.status != 'PENDING'`: `ERROR` con `errorResult` (txBAD_SEQ, txINSUFFICIENT_FEE, txTOO_LATE, txBAD_AUTH...), `TRY_AGAIN_LATER`, `DUPLICATE` | `txBAD_SEQ` o `txTOO_LATE`: "La transacción venció o quedó desfasada. Vuelve a intentarlo." `txINSUFFICIENT_FEE`: "La red está congestionada; intenta de nuevo." `TRY_AGAIN_LATER`: "La red está ocupada; reintentando." `DUPLICATE`: tratar como pendiente (sec. 6) | `txBAD_SEQ`/`txTOO_LATE`/`txINSUFFICIENT_FEE`: sí, con **tx nueva** (re-simular). `TRY_AGAIN_LATER`: reenviar el mismo XDR. `DUPLICATE`: no, esperar | Hash calculable de `tx.signed.hash()`; no se aplicó / **no se cobra fee** (rechazo previo a inclusión) [H en el fee de cada código] |
| 5 | Incluida pero FALLIDA | `sent.getTransactionResponse.status === 'FAILED'` (el SDK **no** lanza al enviar; `sent.result` lanza `Error('Transaction failed! Cannot parse result.')`). Revisar `resultXdr` y `diagnosticEventsXdr` | "La transacción se registró pero falló y no tuvo efecto. Se pudo cobrar la comisión de red (no el precio)." + hash y enlace | Sí, tras releer estado (`find_license`, saldo) y re-simular | **Sí hash / sí fee** (QA: 8 445, 6 502, 20 611 stroops en casos de auth ajena) |
| 6 | Timeout / no encontrada | `SentTransaction.Errors.TransactionStillPending` tras `timeoutInSeconds`; `getTransaction` -> `NOT_FOUND` | "Aún no se confirmó. No vuelvas a pagar; comprobamos el estado." (sec. 6) | **No** hasta resolver con `find_license`/`getTransaction`; sí si expiró (`maxTime` superado) | Sí hash / se desconoce |

Reglas de clasificación:
1. Evaluar en este orden: (1)(2) en `sign()` -> (3) en simulación -> (4) en `send()` -> (5) por `status` -> (6) por excepción. Nunca mostrar "éxito" sin `status === 'SUCCESS'`.
2. `UserRejectedError` nunca se muestra como error rojo ni se reintenta solo.
3. Todo mensaje con hash incluye el enlace de Stellar Expert testnet (sec. 6).
4. Una tx `FAILED` por `Error(Auth, InvalidAction)` indica que firmó una cuenta distinta del `buyer`/`owner` (QA casos 1b, 1d, 10): en el FE no debería ocurrir; mensaje genérico y registrar.
5. Al reintentar tras 4, 5 o 6 siempre re-simular y volver a validar términos/precio (la versión pudo cambiar).

## 8. Bloqueo R-DEP1 (NO resuelto)

- `@creit.tech/stellar-wallets-kit` **2.8.0** (dependencia directa de `app/package.json`) arrastra **11 vulnerabilidades altas** (29 en total) en `npm audit`, vía sus transitivas (reown/walletconnect/coinbase). Fuente: `docs/orchestration/EXECUTION-STATE.md`. **Sigue siendo un bloqueador antes de integrar la wallet. No está resuelto.**
- Alternativa en evaluación: `@stellar/freighter-api`. **Decisión abierta para el usuario/SEC.** Esta guía no instala nada ni elige. Observación [E]: `app/node_modules/@stellar/freighter-api` (6.0.0) existe como **transitiva** del kit; **no** es dependencia directa de `app/package.json`. Que esté en `node_modules` no equivale a una decisión ni a que su versión esté auditada.
- Implicación de arquitectura: el contrato de integración con el resto del FE es solo `SignTransaction` del SDK (`(xdr, opts) => Promise<{signedTxXdr, signerAddress?, error?}>`, [E] en `contract/types.d.ts`). Mantener la wallet detrás de un adaptador `walletSign` de una sola función para que cambiar de kit a `freighter-api` no toque las vistas. El adaptador debe pasar `networkPassphrase` de testnet y `address` del usuario, y verificar que `signerAddress` coincide con el buyer/owner esperado.
- Sin wallet decidida, FE puede avanzar con lecturas (Marketplace, detalle, verificación de términos) y con tests del flujo usando un `signTransaction` falso en pruebas de unidad (sin presentarlo como transacción real).

## 9. Lecciones de QA-D-01: quién firma

- Incidente [E] (`INC2-TESTNET-REPORT.md` §2): el CLI `stellar` 30.0.1 **auto-firma** auth entries con cualquier identidad del keystore local cuya dirección coincida, aunque no sea `--source`. Dos tx "de atacante" (publish v2, consent) se confirmaron `SUCCESS` autorizadas por la clave del creator; la obra 1 quedó alterada (v2 `abab...`, ai=true).
- Regla para el FE: **solo firma la wallet del usuario** (`signTransaction` de la wallet conectada). El FE no contiene, lee, importa ni genera claves secretas, no usa `Keypair.fromSecret`, no firma con identidades de CLI ni con claves en `.env`, y no usa `basicNodeSigner`. Para QA/E2E: no usar el CLI como oráculo de pruebas negativas de auth con claves en el mismo keystore; usar el procedimiento build-only -> simulate -> `tx sign --sign-with-key` -> `tx send`.
- Cada operación firma con la cuenta que **corresponde** al rol: `purchase` -> buyer; `register_work`/`declare_consent`/`publish_terms` -> owner. Comparar `signerAddress` con el `buyer`/`owner` de los argumentos; si difiere, abortar antes de enviar.
- Estado demo [E]: **usar la obra 2** (terms v1, `terms_hash` `1cc70ae542e19ff8c77e71717e86a8f7fad3e4bddf4a13de6675a28766820791`, `price = 100000000n` (10 XLM), `ai_training_allowed = false`, sin compras, archivo `docs/deployment/demo-terms-work-2-v1.json`). **No usar la obra 1** (alterada por QA-D-01; no apta para la demo): el Marketplace de testnet la lista igual (`list_listings` devuelve 2). Para la demo, el FE o el guion deben apuntar a `work_id = 2` explícitamente o filtrar por la lista de ids de demo; no se debe ocultar la obra 1 con lógica de contrato. Nota de `template_sha256`: la obra 2 usa la plantilla demo (`scripts/stellar/demo/hm-license-template-demo.md`), no `app/public/terms/hm-license-template-1.md`; la verificación de §10.1 en el FE debe reproducir el JSON canónico de `demo-terms-work-2-v1.json` para que el hash coincida (decisión de qué plantilla usar: FE/BC con el orquestador).
- Cuentas de prueba públicas (CONTRACTS.md): creator `GBI56T6K...SXUM` (owner de las obras), buyer `GCCSOC...R33E` (ya tiene licencia 1), outsider `GD4WGS...JPFUS`, pauper `GBKF5E...S4RU4` (39 999 900 stroops: caso de fondos insuficientes también sobre la obra 2). Las claves privadas viven en el keystore del CLI, fuera del repo: el FE nunca las usa; en el navegador cada persona usa su wallet.

---

## Apéndice A. Checklist de aceptación de Inc 3 (verificable por QA)

1. Arranque bloquea con passphrase/RPC/ids vacíos, de mainnet o con `payment_token() != VITE_SAC_ID`.
2. `list_listings` pagina sin asumir páginas llenas; `bigint` en precios y ids (sin `number`).
3. Pago deshabilitado si falla la verificación de §10.1.
4. Fondos insuficientes (pauper) -> "Fondos insuficientes", nunca "VersionMismatch" (regla 4.2).
5. Cancelar en la wallet -> mensaje neutro, sin hash, sin fee.
6. Timeout -> estado pendiente con hash y enlace; recarga no habilita una segunda compra.
7. Éxito solo con `status === 'SUCCESS'`; hash y enlace Stellar Expert testnet visibles.
8. Ninguna clave secreta en el bundle ni en `.env*`.
9. (INC3-SA-01) Configuración fail-closed (§10), rutas u64 (§11), enlaces externos y texto plano (§12) y verificación de términos con el registro de plantillas (§14) cumplen sus casos de prueba.

---

## 10. Configuración y validación fail-closed (INC3-SA-01)

Fuentes verificadas [E]: `app/src/config/network.ts` (hoy acepta además `localhost`/`127.0.0.1` y `http` local; tipo `RawNetworkEnv`), `app/src/contract/index.ts` (la fábrica acepta `contractId`/`rpcUrl` arbitrarios), `StrKey.isValidContract` y `StrKey.isValidEd25519PublicKey` presentes en `@stellar/stellar-sdk` (`lib/esm/base/strkey.d.ts`). Ownership: los cambios de código son de FE (config) y de BC (`app/src/contract/index.ts`, que mantiene BC según §1); el SA solo los especifica.

### 10.1 Contenido exacto de `app/.env.example`

```
# Variables PUBLICAS de la app (Vite las incrusta en el bundle del navegador).
# NUNCA claves privadas, seeds ni credenciales en VITE_*: todo VITE_* es publico.
# Solo testnet. Fuente de los ids: docs/deployment/CONTRACTS.md
VITE_NETWORK_PASSPHRASE=Test SDF Network ; September 2015
VITE_RPC_URL=https://soroban-testnet.stellar.org/
VITE_CONTRACT_ID=CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV
VITE_SAC_ID=CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC
```
Nota: la passphrase contiene espacios y `;`. Vite lee el valor sin comillas hasta el fin de línea [H: confirmar con un test sobre `import.meta.env`; si falla, usar comillas dobles]. `.env.example` se versiona; los archivos de entorno reales quedan en `.gitignore` (orquestador).

### 10.2 Constantes desplegadas (anclaje contra el entorno)

FE crea `app/src/config/deployed.ts` con las constantes públicas copiadas de `docs/deployment/CONTRACTS.md`: `DEPLOYED_CONTRACT_ID`, `DEPLOYED_SAC_ID` (valores de §10.1) y `ALLOWED_RPC_URLS = ['https://soroban-testnet.stellar.org', 'https://soroban-testnet.stellar.org/']`. La app no lee `docs/` en runtime. Un redeploy exige editar esta constante y `VITE_*` a la vez (misma regla que `TESTNET_CONTRACT_ID`, §1).

### 10.3 Algoritmo de validación (`validateConfig(env)`)

Función pura que devuelve `{ok:true, config}` o `{ok:false, errors}`; no lanza hacia la UI. Se exigen todas las condiciones:
1. `VITE_NETWORK_PASSPHRASE === 'Test SDF Network ; September 2015'` (comparación exacta, sin `trim`).
2. `VITE_RPC_URL` definida; `new URL()` válido; `protocol === 'https:'`; sin credenciales, query ni hash (`username`, `password`, `search`, `hash` vacíos); `url.href` pertenece a `ALLOWED_RPC_URLS` (con o sin `/` final). **Se eliminan `localhost`/`127.0.0.1` y `http` del código de producción**: la allowlist de `network.ts` pasa a ser la de §10.2. Si FE necesita un RPC local en tests, lo inyecta como parámetro de la función en el test, nunca desde `import.meta.env`.
3. `StrKey.isValidContract(VITE_CONTRACT_ID)` (56 caracteres, prefijo `C`, checksum) y `=== DEPLOYED_CONTRACT_ID`. Idem `VITE_SAC_ID` con `DEPLOYED_SAC_ID`. Vacío o con espacios -> inválido.
4. Pruebas en red (asíncronas, solo si 1 a 3 pasaron): `getNetwork` del RPC devuelve la passphrase de testnet; `payment_token() === VITE_SAC_ID`; `interface_version() === 2`.

**Fail-closed**: el resultado vive en un proveedor raíz (`ConfigGate`). Mientras no sea `ok` (incluido "validando"), no se monta ningún árbol que pueda crear un cliente con firma, no se conecta la wallet y no se llama a `signTransaction`. En fallo se renderiza una pantalla de error de configuración en español (claves `config.*`, §13) con el motivo corto, sin opción de continuar. Sin modo degradado.

### 10.4 I2-SEC-06: la fábrica del cliente

`createLicenseRegistryClient` **no debe aceptar** `contractId` ni `rpcUrl` arbitrarios. Cambio solicitado a BC (dueño de `app/src/contract/index.ts`; el orquestador lo secuencia sin concurrencia con FE): quitar ambos de `opts`; la fábrica los obtiene de `getValidatedConfig()` (lanza si la config no pasó §10.3) y mantiene la passphrase fija de testnet:
```ts
createLicenseRegistryClient(opts: { publicKey?: string; signTransaction?: SignTransaction }): Client
```
`TESTNET_CONTRACT_ID`/`TESTNET_RPC_URL` dejan de ser valores por defecto utilizables (un solo lugar de verdad: `DEPLOYED_*` de §10.2). Alternativa mínima si BC no llega antes de que FE consuma el cliente: FE nunca importa la fábrica directamente, solo un wrapper `getClient(publicKey?, signTransaction?)` en `app/src/config/` que pasa los valores validados, con una regla ESLint `no-restricted-imports` (o test por grep) que prohíbe importar la fábrica fuera del wrapper. Mismo tratamiento para `new rpc.Server(rpcUrl)` (balance del SAC, `getTransaction`): solo con `config.rpcUrl` validado.

## 11. Parámetros de URL y rutas

1. **Ninguna** query string ni hash puede alterar contrato, RPC, red, passphrase, SAC, wallet ni modo. El FE no lee `location.search`/`location.hash` para configuración; claves como `?contract=`, `?rpc=`, `?network=` no tienen efecto (se ignoran). Nada del URL se reenvía a `fetch`, a un `new URL(...)` de RPC ni al cliente.
2. Rutas con parámetro: `/obra/:workId` y `/licencia/:licenseId`. Validador único `parseU64Id(raw: string): bigint | null`: acepta solo `/^[1-9][0-9]{0,19}$/` y luego `BigInt(raw) <= 18446744073709551615n`; rechaza vacío, signo `+`/`-`, ceros a la izquierda (`007`), decimales, notación científica, espacios, hex, texto y overflow. `0` se rechaza (los ids empiezan en 1). Devuelve `bigint`, nunca `number`. Con `null`: pantalla "No encontrado" (`route.notFound`) sin llamar al contrato.
3. El id válido se usa solo como argumento `bigint` del cliente; nunca se interpola en HTML ni en otra URL. Rutas desconocidas: "No encontrado".
4. Casos mínimos de unidad: `'1'` -> `1n`; `'18446744073709551615'` -> ok; `'18446744073709551616'`, `'-1'`, `'0'`, `'007'`, `'1.5'`, `'1e3'`, `'0x10'`, `'abc'`, `''`, `' 1'` -> `null`; `?rpc=https://evil` y `#contract=C...` no cambian `getValidatedConfig()`.

## 12. Política de URLs externas y texto del creador (SEC-05)

1. **Enlaces externos generados**: solo `https://stellar.expert/explorer/testnet/` + una de:
   - `tx/<hash>` con `/^[0-9a-f]{64}$/` (normalizar a minúsculas antes de validar);
   - `contract/<C...>` con `StrKey.isValidContract`;
   - `account/<G...>` con `StrKey.isValidEd25519PublicKey`.
   Un único módulo `explorerUrl.{tx,contract,account}(value): string | null` las construye; devuelve `null` si el formato falla y la UI muestra el valor como texto sin enlace. Ningún otro componente concatena URLs externas.
2. Todo `<a>` externo lleva `target="_blank"` y `rel="noopener noreferrer"`.
3. **Texto del creador** (`title`, `description`, `terms_uri`, cualquier string leído del contrato): texto plano con el escape normal de React (`{texto}`). Prohibidos `dangerouslySetInnerHTML`, `innerHTML`, `insertAdjacentHTML` y cualquier renderer de Markdown/HTML sobre esos campos. `terms_uri` **no** se convierte en enlace ni se abre: en P0 se publica vacío; si no lo está, se muestra como texto con la etiqueta "URI declarada por el titular (no verificada)". Presentación con CSS (`white-space: pre-wrap`, truncado), no con HTML.
4. La plantilla de términos se muestra como texto preformateado (`<pre>` o párrafos por línea), sin renderer de Markdown; el FE no renderiza enlaces de la plantilla.
5. Comprobable: `grep -rn "dangerouslySetInnerHTML\|innerHTML" app/src` sin resultados, y test de unidad de `explorerUrl` con entradas inválidas (hash de 63 o 65 caracteres, mayúsculas, `C...` con checksum roto, `javascript:`).

## 13. i18n mínimo

- `app/src/i18n/es.ts`: `export const es = { 'config.invalid': '...', 'route.notFound': '...', ... } as const` (claves planas con punto como namespace). `app/src/i18n/index.ts`: `export type TextKey = keyof typeof es` y `export function t(key: TextKey, params?: Record<string, string | number | bigint>): string`, que devuelve `es[key]` reemplazando `{nombre}` por `String(params[nombre])`. Sin librerías ni detección de idioma: la UI arranca y queda en español. Una clave inexistente es error de compilación.
- Mover aquí: mensajes de error 1..17 (§4.1), de wallet (§7), de configuración (§10), de rutas (§11) y los avisos de SEC-03 (autoría declarada) y SEC-05. `t()` devuelve `string`, nunca HTML; los parámetros se interpolan como texto.
- Códigos, nombres de enum, identificadores y hashes no se traducen. Otro idioma después = `en.ts` con el mismo tipo; fuera de P0.

## 14. Plantilla de términos, registro y reconstrucción

### 14.1 Archivos y registro de plantillas

Fuente normativa de la plantilla: `docs/architecture/terms/hm-license-template-1.md` (dueño SA). FE la copia **byte a byte** a `app/public/terms/hm-license-template-1.md` y copia la plantilla demo (`scripts/stellar/demo/hm-license-template-demo.md`) a `app/public/terms/hm-license-template-demo.md`. Ambas son inmutables: cambiar un byte cambia el hash; si cambia el texto es `template-2`, un archivo nuevo.

Registro (`app/src/terms/registry.ts`, mapa `template_sha256 -> archivo`):

| `template_sha256` | Archivo (en `/terms/`) | Uso |
|---|---|---|
| `cf30a3ff9c2405f8234e7cc36571dd2ed4eec5eb98c6b4268f8a467289e3cc92` | `hm-license-template-demo.md` | Obras 1 y 2 del demo (la demo usa la 2; la 1 está alterada, §9) |
| `1779cca243007472c25bc9c5d785aae74f52d408de329e0fab6660b0de53d078` | `hm-license-template-1.md` | Nuevas publicaciones desde la UI |

Reglas:
1. **Publicar**: la UI usa siempre `hm-license-template-1.md`, calcula su SHA-256 en el navegador y exige que coincida con la clave del registro; si no, bloquea la publicación.
2. **Verificar** (CONTRACT-INTERFACE §10.1): el contrato solo guarda `terms_hash`, así que el FE no sabe de antemano qué plantilla se usó. Para cada entrada del registro reconstruye el JSON con esa `template_sha256` y los datos on-chain, hashea y compara con `terms.terms_hash`; la que coincide es la de la versión. Si ninguna coincide: verificación fallida y pago deshabilitado.
3. Al cargar cada archivo, el FE calcula `SHA-256` sobre `await (await fetch(url)).arrayBuffer()` (bytes, no texto) y descarta la entrada si difiere de su clave. Solo URLs relativas del propio origen; nunca desde query ni desde datos on-chain.
4. **Fin de línea [E]**: la máquina de desarrollo tiene `core.autocrlf=true`; un checkout podría convertir LF en CRLF y cambiar el hash. Los archivos actuales están en LF (verificado). Petición al orquestador (dueño de `.gitattributes`): `app/public/terms/** -text`, `docs/architecture/terms/** -text`, `scripts/stellar/demo/*.md -text`. QA añade un test que compruebe los dos hashes del registro sobre `app/public/terms/`.

### 14.2 Algoritmo exacto de reconstrucción (idéntico a `scripts/stellar/demo/make-terms.mjs`)

Entradas (del contrato o de la config validada, nunca del URL): `template_sha256` (hex minúsculas, 64), `contract_id = VITE_CONTRACT_ID`, `work_id` (`bigint`), `content_hash` (`Work.content_hash` en hex minúsculas), `owner` (`Work.owner`, `G...`), `version` (`TermsVersion.version`, `number`), `price_stroops` (`TermsVersion.price`, `bigint`), `payment_asset = payment_token()` (igual a `VITE_SAC_ID`), `ai_training_allowed` (`boolean`).

1. Objeto con exactamente 10 claves: `ai_training_allowed`, `content_hash`, `contract_id`, `owner`, `payment_asset`, `price_stroops`, `schema`, `template_sha256`, `version`, `work_id`. Sin extras ni ausentes.
2. Tipos: `schema = "humanmade.terms/1"`; `work_id` y `price_stroops` como **string decimal** (`String(bigint)`); `version` como **número** JSON entero; `ai_training_allowed` como booleano JSON; el resto, string.
3. Claves en orden lexicográfico ascendente (el de `Array.prototype.sort()`), sin espacios ni saltos de línea (`JSON.stringify(obj)` sin indentación). Todos los valores son ASCII, así que no hay escapes que distingan de RFC 8785.
4. `terms_hash = SHA-256(UTF-8(json))` en hex minúsculas (navegador: `crypto.subtle.digest('SHA-256', new TextEncoder().encode(json))`). Comparar con `TermsVersion.terms_hash` (`BytesN<32>` a hex minúsculas).
5. Boceto:
```ts
const o = { schema: 'humanmade.terms/1', template_sha256, contract_id, work_id: String(work_id), content_hash,
  owner, version, price_stroops: String(price), payment_asset, ai_training_allowed }
const json = JSON.stringify(Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k as keyof typeof o]])))
```

### 14.3 Verificación ejecutada [E]

Script de solo lectura en Node (scratchpad del SA, `verify-terms.mjs`): construye el JSON de la obra 2 v1 con los datos de `docs/deployment/CONTRACTS.md` y la plantilla demo. Resultado: JSON idéntico byte a byte a `docs/deployment/demo-terms-work-2-v1.json`; `SHA-256 = 1cc70ae542e19ff8c77e71717e86a8f7fad3e4bddf4a13de6675a28766820791`, igual al hash on-chain (`COINCIDE: true`). El fixture de pruebas de FE usa estos valores (test de unidad `buildCanonicalTerms` con la obra 2). La obra 1 no sirve de fixture positivo (estado alterado, §9).

### 14.4 Instrucciones resumidas para FE

1. Copiar `docs/architecture/terms/hm-license-template-1.md` a `app/public/terms/hm-license-template-1.md` y `scripts/stellar/demo/hm-license-template-demo.md` a `app/public/terms/hm-license-template-demo.md`, sin alterar bytes (comprobar los dos SHA-256 de §14.1).
2. Crear `app/.env.example` (§10.1), `app/src/config/deployed.ts` (§10.2), `validateConfig` y `ConfigGate` (§10.3), `parseU64Id` (§11), `explorerUrl` (§12), `app/src/i18n/{es,index}.ts` (§13) y `app/src/terms/{registry,canonical}.ts` (§14).
3. Endurecer `network.ts` según §10.3 (quitar `localhost`/`127.0.0.1`/`http` y actualizar sus tests).
4. No editar `app/src/contract/**`: pedir al orquestador la tarea a BC de §10.4 (o usar el wrapper alternativo).
