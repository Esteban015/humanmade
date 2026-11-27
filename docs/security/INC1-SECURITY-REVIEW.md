# HumanMade: revisión de seguridad del contrato `license-registry` (INC1-SEC-01)

Fecha: 2026-11-27. Revisor: security-reviewer (agente de IA, independiente de BC). Solo testnet.
**Esto es una revisión por un agente de IA, no una auditoría. No garantiza ausencia de vulnerabilidades.**

Alcance: `contracts/license-registry/src/lib.rs` (665 líneas), `src/test.rs` (1489), `Cargo.toml` (raíz y crate), `Cargo.lock`, contra `CONTRACT-INTERFACE.md` v0.2.1 y `THREAT-MODEL.md`. Wasm de referencia (dato del ORC, no re-verificado por mí): sha256 `5ca0cdbf...8300f0`, 18 485 bytes.

## Veredicto

**Estado de ejecución: PASS. Veredicto de gate G2 (seguridad): GO.** No hay hallazgos Críticos ni Altos. Hay 0 Medios, 3 Bajos, 4 Info. Ningún hallazgo bloquea G2; los Bajos se recomiendan antes del pitch o como deuda explícita.

## Comandos ejecutados (todos no destructivos)

- Lectura de `lib.rs`, `test.rs` (secciones auth, constructor, purchase, TTL), manifiestos y `Cargo.lock`.
- `cargo audit --version`: **no instalado** (`no such command: audit`). No se instaló. Por lo tanto **no hay auditoría de advisories**; queda como hueco explícito (C22 parcial).
- Búsqueda de secretos/mainnet (Grep) sobre el repo sin `target`, `.git`, `node_modules`: patrón de clave Stellar `S[A-Z2-7]{55}`: **0 coincidencias**. Las menciones de `mainnet`/`Public Global`/`SECRET` están solo en documentos de política, el hook, `.claude/` y `app/src/config/network.test.ts` (test que rechaza mainnet); **ninguna en `contracts/` ni en scripts**. Un primer intento de grep por Bash lo bloqueó el hook de guardia (patrón de endpoint en la propia regex); lo rehice con la herramienta Grep.
- No re-ejecuté `cargo test`, `clippy` ni el build: me baso en lo verificado por el ORC (59/0/0, fmt y clippy limpios).
- Raven: una consulta a `stellarDocs.search_docs` sobre el código de error del SAC por balance insuficiente **no devolvió** el valor del código (solo páginas del CLI y Horizon). El `#10` es la observación de BC en el test env, **no confirmada** por doc oficial.

## Hallazgos

### I1-SEC-01 (Baja) Colisión de códigos de error: `Error(Contract, #10)` del SAC se ve como `VersionMismatch` (10)
- **Código:** `lib.rs:483-487` (el `transfer` del SAC propaga su error), `lib.rs:98` (`VersionMismatch = 10`); evidencia de BC en `test.rs:709-727`.
- **Respuesta al punto específico: es solo UX/diagnóstico del FE, no hay riesgo explotable.**
  - Integridad de fondos: la falla del SAC revierte toda la invocación; sin licencia, sin índices, sin evento y sin cambio de saldos (`test.rs:694-706`, `assert_nothing_changed` y `events().is_empty()`). El código numérico no altera ningún camino de ejecución on-chain.
  - Explotación: el `payment_token` es inmutable y fijado en el constructor; un tercero no puede hacer que el contrato devuelva un código arbitrario. No hay forma de convertir un fallo de pago en una licencia ni en un cobro.
  - Efecto real: un FE que mapee por número mostraría "los términos cambiaron" a un comprador sin fondos, probablemente con reintento o recarga de términos en bucle. Es engañoso, no inseguro.
  - La colisión es general, no solo `#10`: cualquier código del SAC en 1..17 (trustline ausente, cuenta no autorizada, etc.) se confunde con un error propio.
- **Mitigación recomendada (no requiere cambio de contrato):** FE decide por el **contrato emisor**, no por el número: (a) pre-chequear `balance(buyer) >= price` contra el SAC antes de simular; (b) ante un fallo de simulación, identificar el emisor desde los eventos de diagnóstico y atribuir el error al SAC si el `contract id` es el del token; (c) mensajes distintos según emisor. Dueño: FE.
- **Cambio de contrato (opcional, decide SA):** pre-chequear `token.balance(&buyer) < price` y devolver un error nuevo (p. ej. `InsufficientFunds = 18`) cubre solo ese caso, agrega una llamada cruzada y costo a cada compra, y **no** resuelve el resto de errores del SAC. Mi recomendación: **no cambiar** el contrato v0.2.1; documentar la regla "decidir por emisor" en CONTRACT-INTERFACE §5/§8 y en la guía de errores del FE. Un error nuevo es cambio de interfaz (SA).
- **Dueño:** FE (mitigación), SA (documentar y decidir si hay error nuevo).

### I1-SEC-02 (Baja) Los tests de auth demuestran rechazo solo con `is_err()`, sin código de error ni árbol negativo completo
- **Código:** `test.rs:971, 1023, 1052, 1080, 1089-1091, 1107-1108, 1131-1139, 151`.
- **Evaluación:** los tests **sí** usan `mock_auths` con árboles exactos (`MockAuth`/`MockAuthInvoke` con `sub_invokes` del `transfer(buyer, owner, PRICE)` del SAC, `test.rs:977-1005`), prueban el caso positivo con ese árbol y que `env.auths()` registra al comprador como sujeto (`:1003-1004`, `:1121-1122`), y los negativos verifican estado intacto (conteos y saldos). Eso hace creíble el rechazo. Pero ninguno afirma el **error de auth** (`Error(Auth, InvalidAction)`): un `is_err()` también pasaría si el rechazo viniera de otra causa. Concretamente `purchase_auth_bound_to_args_rejects_different_price` (`:1057-1081`) no distingue falla de auth de `PriceMismatch` (`PRICE+1 != terms.price`); como `require_auth` va primero (`lib.rs:397`) es auth, pero el test no lo demuestra. Faltan además: `publish_terms` y `register_work` con auth de un tercero y árbol exacto (solo hay "sin auth" para ellos, `:1131-1139`; el caso de tercero está cubierto para `declare_consent` y por `NotOwner` en `only_owner_can_publish`), y el test del constructor (`:143-154`) solo exige `is_err()` (el host rechaza invocar `__constructor` directamente, pero no se afirma el motivo). **C8 (replay) no tiene test**; queda cubierto indirectamente por `AlreadyLicensed` (`test.rs:797-825`) y por el nonce del host.
- **Explotable:** no. Es una debilidad de evidencia.
- **Mitigación:** afirmar el error exacto (`unwrap_err()` y comparar con `soroban_sdk::Error::from_type_and_code(ScErrorType::Auth, ScErrorCode::InvalidAction)`), añadir tercero+árbol para `publish_terms`/`register_work`, y un test de reuso de la misma auth tras su consumo si el test env lo permite; si no, documentar C8 como verificado en simulación testnet. **Dueño:** BC.

### I1-SEC-03 (Baja) TTL/archivado: C14 no verificado, y `bump_*` falla si hay entradas archivadas
- **Código:** `lib.rs:171-186`, `:493-537`; `test.rs:1156-1336` (la propia nota en `:1336` asume restauración por footprint).
- **Observaciones:** (a) los tests prueban extensión y no-op sobre umbral, y que `bump_*` sobre inexistentes falla, pero **no hay test que expire el TTL y compruebe que `LicenseKey`/`WorkByHash`/contadores no se leen como ausentes** (C14, SEC-12 c). Una entrada archivada que no se restaura hace fallar la transacción en el host (no la lee como `None`), por lo que `AlreadyLicensed`/`DuplicateContent`/contadores no deberían resetearse [H, comportamiento esperado del protocolo; no confirmado por Raven ni por test]. (b) `TTL_EXTEND_TO = 90*DAY = 1 555 200` ledgers: no falló en el test env; el límite real de testnet debe verse en el primer deploy (SEC-12 a). (c) `bump_work` no extiende las entradas `LicenseOfWork`/`LicenseOfBuyer`/contadores de compradores, que dependen de `bump_license`: licencias muy viejas pueden requerir restauración manual. Sin pérdida de datos (restaurables), solo fricción.
- **Explotable:** no. **Dueño:** BC (test o verificación en testnet), FE (usar el flujo de restauración de la simulación).

### I1-SEC-04 (Info) Control de acceso e integridad del titular: correcto
- `register_work` (`lib.rs:264`), `declare_consent` (`:316`), `publish_terms` (`:346`), `purchase` (`:397`): `require_auth` del sujeto correcto **como primera sentencia**, antes de leer estado. `declare_consent` y `publish_terms` además exigen `work.owner == owner` (`:318`, `:348`, `NotOwner`). El destino del pago es `work.owner` leído de storage y el monto es `terms.price` de storage (`:483-487`), no parámetros; `expected_price` solo se compara (`:417`). No existe función que reescriba `License`, `TermsVersion` ni `owner`/`content_hash` de un `Work`: `put` sobre `Work` solo ocurre en `declare_consent` (campos de consentimiento) y `publish_terms` (`current_version`). Sin transferencia de titularidad. El `admin` solo se guarda y se lee (`:652`); ninguna función lo usa para autorizar (C17 cumplido).
- Hay una sola dirección de control posible por obra, el titular declarado; "titular" sigue siendo una declaración no verificada (SEC-03 del modelo, limitación aceptada).

### I1-SEC-05 (Info) `purchase`: orden, atomicidad, duplicados y manipulación
- Orden §6 verificado en el código: validaciones (`:398-426`), efectos (`:428-479`), `transfer` al final (`:481-487`). Un solo `transfer`, sin `try_transfer`, así que un fallo del SAC aborta y revierte efectos y evento (evidencia `test.rs:694-706`, `:730`). El host impide reentrancia y el token es fijo, por lo que el `transfer` final no abre una ventana.
- Versión/precio/hash: `terms_version == current_version`, `expected_price == terms.price`, `expected_terms_hash == terms.terms_hash` (`:408-422`), los tres obligatorios; un `publish_terms` intercalado cambia `current_version` y la compra falla con `VersionMismatch` sin cobro (`test.rs:777-795`).
- Duplicados: clave `(work_id, buyer, version)` (`:423-426`); nueva versión permitida (`test.rs:797-825`). Otro comprador no queda bloqueado.
- Autocompra por dirección (`:405`); límite conocido: wash trading con segunda cuenta (SEC-11, aceptado).
- Activo de pago: `payment_token` solo se escribe en el constructor (`:242-253`) y no hay función que lo cambie. Un nuevo despliegue con otro token sigue siendo riesgo del titular de esa copia (SEC-06), mitigado en FE.
- Constructor: Soroban solo lo ejecuta al desplegar; no es invocable de nuevo (test `:143-154`, con la salvedad de I1-SEC-02). Sin auth en el constructor por diseño: quien despliega elige token y admin.
- Aritmética: el contador `next_id` usa `checked_add`+`expect` (`:190`), los `seq` también (`:297, 459, 465`), `overflow-checks = true` en release (`Cargo.toml` raíz). No hay sumas de `i128`. `work.current_version + 1` (`:361`) está protegida por `>= MAX_VERSIONS` previo (`:358`). `page_ids` usa `saturating_add` (`:224`) y `i += 1 < end <= count` no desborda; `list_listings` evita `limit_eff - 1` con `limit_eff == 0` (`:575`). Un contador al máximo falla limpio (`test.rs:262-276`). Overflow de `WorkCount` aborta y no corrompe estado.

### I1-SEC-06 (Info) `bump_*` sin auth: costo y abuso
- `lib.rs:493-537`. No mutan ningún dato salvo TTL; quien las llama paga la tarifa y el rent. `bump_instance` y `bump_license` son de costo constante; `bump_work` itera como máximo `MAX_VERSIONS = 32` (`:504-508`), acotado por el titular (no por terceros). No permiten acortar TTL ni cambiar estado. Griefing: nulo, el atacante paga. Cualquiera puede mantener vivas obras ajenas (incluido spam): es el comportamiento esperado y se asume.

### I1-SEC-07 (Info) Exposición de datos, dependencias y secretos
- **Datos:** on-chain solo `content_hash`, título (<=100 B), descripción (<=280 B), `terms_uri` (<=200 B), direcciones y precios (`lib.rs:265-267, 355`). Sin datos personales por diseño; el usuario puede escribirlos (SEC-14, aviso en FE). `consent_declared_at` se sobrescribe en `declare_consent` (`:324`), pero cada `TermsVersion` y `License` guardan su copia inmutable (`:370-371`, `:442-443`): la prueba duradera es la licencia, no `Work.consent` (SEC-09 sigue como tarea de FE).
- **Dependencias:** único crate directo `soroban-sdk = "30.0.0"` (`Cargo.lock` resuelve 30.0.0, checksum registrado), perfil release con `overflow-checks`, `panic=abort`, `lto`. `cargo audit` no está instalado, por lo que **no se auditaron advisories** de las dependencias transitivas. Es una versión de SDK que mi checklist no cubría (escrito contra SDK 29): los nombres de API usados compilan y pasan los 59 tests (ORC).
- **Secretos y mainnet:** ver sección de comandos; sin claves ni referencias de mainnet en `contracts/`.
- **Costo/límites (C13, SEC-04):** no se midieron presupuestos ni footprint (no hay tests de budget). Por diseño, `purchase` toca un número constante de entradas (instancia, `Work`, `Terms`, `LicenseKey`, `License`, 2 índices, 2 contadores, más SAC) y las consultas están acotadas a 20 (`MAX_PAGE`), lo que resuelve SEC-01 y SEC-04 estructuralmente. La verificación del límite real de lecturas de `list_listings` con 20 obras en testnet queda pendiente (no es de seguridad crítica).

## Estado de SEC-01..SEC-14 (modelo de amenazas)

| ID | Estado | Evidencia |
|---|---|---|
| SEC-01 índices sin tope (Media) | **Cerrado en contrato** | claves por elemento + contadores (`lib.rs:162-169`), `MAX_PAGE=20` (`:15, 223`), tests `test.rs:1345-1412` |
| SEC-02 hash no verificable / versión (Media) | **Parcial.** Versión: cerrado (`expected_version`, `lib.rs:361`, `StaleVersion`, `test.rs:501`). Hash vs JSON: limitación aceptada, depende de FE (C20) | |
| SEC-03 squatting/spam (Media) | **Abierto, limitación inherente aceptada** (unicidad por `(owner, hash)`, `lib.rs:271`); mitigaciones de FE | |
| SEC-04 `list_listings` (Baja) | **Mitigado en contrato** (tope 20, `lib.rs:574`; `test.rs:1444`); medición real en testnet pendiente | |
| SEC-05 strings en FE (Baja) | Pendiente FE (límites de longitud en contrato, `lib.rs:265, 355`); `terms_uri` aún se almacena | |
| SEC-06 `payment_token` (Baja) | Contrato: inmutable. Pendiente FE (C21) | |
| SEC-07 solo testnet (Baja) | Sin referencias en contratos. FE/scripts no revisados en esta tarea | |
| SEC-08 `.gitignore`/identidades (Baja) | Sin claves en el repo. `.gitignore` no revisado en esta tarea | |
| SEC-09 consentimiento mutable (Baja) | Mitigado en contrato (snapshot en terms y licencia); resto FE | |
| SEC-10 tests sin `mock_all_auths` (Info) | **Cumplido con reservas**, ver I1-SEC-02 | |
| SEC-11 wash trading (Info) | Aceptado | |
| SEC-12 TTL (Baja) | **Parcial**, ver I1-SEC-03 | |
| SEC-13 dependencias (Baja) | **Parcial**: lockfile fijo; `cargo audit` no disponible | |
| SEC-14 exposición de datos (Baja) | Sin cambios de contrato; aviso de FE pendiente | |

## Controles C1..C17

| Control | Estado | Evidencia |
|---|---|---|
| C1 auth del titular (NM) | Cumplido con reserva | `test.rs:1084-1141`; `is_err()` sin código (I1-SEC-02) |
| C2 cadena buyer->SAC (NM) | Cumplido | `test.rs:977-1054`: árbol exacto con `transfer(buyer, owner, PRICE)` |
| C3 atomicidad | Cumplido | `test.rs:694-706, 730` |
| C4 cobro exacto | Cumplido | `lib.rs:417, 483-487`; `price_must_be_positive` (`test.rs:452`) |
| C5 vinculación | Cumplido | `test.rs:747-795` |
| C6 inmutabilidad | Cumplido | revisión de código (I1-SEC-04) y `test.rs:858-878` |
| C7 anti duplicado | Cumplido | `test.rs:797-825` |
| C8 replay | **Sin test dedicado**; cubierto por nonce del host y `AlreadyLicensed` | |
| C9 autocompra/consentimiento | Cumplido | `test.rs:332-361, 827-856` |
| C10 hash duplicado | Cumplido | `test.rs:238-252` |
| C11 límites de input | Cumplido | `test.rs:197-236, 478` |
| C12 tope de versiones | Cumplido | `test.rs:501-552` |
| C13 peor caso de índices | **No medido** (sin tests de budget); costo constante por diseño | |
| C14 TTL/archivado | Parcial, ver I1-SEC-03 | |
| C15 eventos | Cumplido para el caso de fallo (sin eventos) y emisiones por función (tests de cada módulo) | |
| C16 overflow | Cumplido | `lib.rs:190`, `Cargo.toml`, `test.rs:262-276` |
| C17 sin admin | Cumplido | revisión de código |

## Resumen por severidad

- Críticas: 0. Altas: 0. Medias: 0.
- Bajas: I1-SEC-01 (colisión de códigos SAC/propios), I1-SEC-02 (tests de auth sin código de error ni C8), I1-SEC-03 (C14 TTL/archivado sin verificar).
- Info: I1-SEC-04, 05, 06, 07.

## Limitaciones de esta revisión

Revisión estática y por lectura de tests hecha por un agente de IA; no se ejecutó el wasm ni se probó en testnet, no hay `cargo audit`, no hay fuzzing ni verificación formal, y FE, scripts y `.gitignore` quedaron fuera de alcance. No se declara el contrato auditado ni libre de vulnerabilidades. Condición para el despliegue en testnet: confirmar en el primer deploy que el TTL de 90 días es aceptado y que `payment_token()` coincide con el SAC esperado.

## Revisión ronda 1 (INC1-SEC-02)

Fecha: 2026-11-27. Alcance: cambios de BC solo en `contracts/license-registry/src/test.rs`. Revisión de un agente de IA, no una auditoría.

**Verificación de integridad:** `sha256(lib.rs) = eed3048c1544a308516d1dbb3efbc7ec49b7e157a4d6050f58c5bdbd6ca4f350`, coincide con lo declarado por BC. No comparé contra el hash de la ronda anterior (no lo registré en la primera revisión); la primera revisión se hizo sobre el `lib.rs` del working tree y no veo diferencias en la lógica citada (líneas 397, 417, 483-487 intactas en la lectura de esta ronda). Corrí `cargo test --workspace` (no destructivo): `75 passed; 0 failed; 0 ignored`.

**Veredicto de la ronda: I1-SEC-02 queda CERRADO (con una recomendación menor no bloqueante). Estado PASS. Gate G2: GO** (sigue sin Críticas ni Altas; I1-SEC-01 e I1-SEC-03 siguen Bajas).

### Revisión por punto

1. **`Error(Context, InvalidAction)` (`test.rs:962-964`, helper `raw()` `:967-981`).**
   - Usar `try_invoke_contract::<R, soroban_sdk::Error>` conserva el tipo del error del host y permite comparar con `Error(Contract, #n)`; el test de replay (`:1322-1327`) lo demuestra distinguiendo `Error(Contract, #13)` de la falla de auth. Es mejor que `is_err()` y los negativos distinguen "auth" de "error de contrato".
   - Reserva: `Context/InvalidAction` es un código genérico del host; otras condiciones del host también pueden devolverlo, así que por sí solo no prueba que la causa sea la auth. Eso queda compensado porque **cada negativo tiene un control positivo con los mismos argumentos** (`:1050-1062`, `:1103-1104`, `:1221`, `:1259-1264`, `:1282-1287`, `:1302-1308`) y porque cada negativo verifica estado y saldos intactos (`nothing_bought`, `:1034-1039`). Que Context y no Auth sea lo que expone el test env es una observación de BC que no pude confirmar contra documentación (no consulté Raven en esta ronda); se acepta como [H] observada, no como comportamiento de red.
   - Mejora opcional (BC): además del código, afirmar que `env.events().all()` contiene el evento de diagnóstico de auth fallida, o reutilizar la misma aserción en testnet. No bloquea.
2. **Terceros con árbol exacto.** `register_work` (`:1247-1265`), `publish_terms` (`:1268-1288`) y `declare_consent` (`:1291-1309`): sin auth y con auth de un atacante con el árbol exacto se rechazan con el error de auth, el estado no cambia, y con la auth del titular pasan (sujeto en `env.auths()` es el titular). En `purchase` hay además: firmante ajeno, solo titular, obra distinta con mismo precio/versión/hash (`:1092-1105`, aísla la vinculación al `work_id`), `expected_price` distinto, y `transfer` con otro destino o monto (`:1118-1139`). Cierra la parte de C1, C2 y C4. Casos "otro `owner` como parámetro" siguen cubiertos por `NotOwner` en los módulos `register/consent/publish` (no se modificó).
3. **Replay (C8).** `:1314-1336`: (1) auth reinstalada, la auth pasa y frena `AlreadyLicensed` con código exacto, sin segundo cobro; (2) sin reinstalar, solo `is_err()` y se imprime el valor. Sigue habiendo un límite: la protección real contra reenvío de una tx o auth entry firmada es el nonce y la expiración de la auth entry más la secuencia de la cuenta, que el mock no ejercita. Se acepta como limitación del test env; debe verificarse en el smoke de testnet (reenviar la misma tx firmada). Recomendación menor: en (2) afirmar `auth_error()` en vez de `is_err()`.
4. **`OpenToken` (`:1141-1222`).** No introduce riesgo: el `#[contract]` está dentro de un módulo `#[cfg(test)]` (`lib.rs` solo declara `mod test` bajo `cfg(test)`), por lo que no entra al wasm de release ni a sus exports (el ORC debe confirmar que el wasm sigue teniendo 24 funciones y el mismo hash tras el cambio, ya que `lib.rs` no cambió). Falso positivo: improbable. Los tres negativos (sin auth, tercero, titular) solo pueden fallar por `buyer.require_auth()` porque el token no exige nada, y el control (d) prueba que, con la auth del comprador y los mismos argumentos, la compra tiene éxito, así que los argumentos no son la causa del rechazo. Es exactamente el aislamiento que faltaba. Nota: la firma `transfer(Env, Address, MuxedAddress, i128)` coincide con la interfaz SEP-41 que usa el contrato y su éxito en (d) lo confirma.
5. **I1-SEC-03 (TTL/archivado).** Se mantiene como limitación del test env, **no cerrado**: `test.rs:1529-1532` lo documenta explícitamente (el archivado no se simula, no se prueba que un contador archivado no se lea como 0). Sigue siendo Baja y se verifica en testnet. El supuesto de que una entrada archivada no restaurada hace fallar la tx y no se lee como ausente es [H] del protocolo, no confirmado por mí.

### Estado tras la ronda

| Hallazgo | Estado |
|---|---|
| I1-SEC-01 (colisión de códigos SAC) | Sin cambios, Baja, mitigación FE |
| I1-SEC-02 (tests de auth) | **Cerrado** (recomendaciones menores opcionales: evento de diagnóstico, `auth_error()` en replay (2)) |
| I1-SEC-03 (TTL/archivado) | Abierto, Baja, limitación del test env; verificar en testnet |
| C8 replay | Parcial: duplicado probado; nonce/secuencia a verificar en testnet |
| C13 costo | Sin medir (sin cambios) |
