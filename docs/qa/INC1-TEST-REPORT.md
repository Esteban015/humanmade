# HumanMade: reporte de pruebas del Inc 1, contrato (INC1-QA-02)

Fecha: 2026-11-27. Agente: qa-sdet. Alcance: validación independiente de `contracts/license-registry` contra CONTRACT-INTERFACE v0.2.1 FROZEN. Sin red, sin deploy, sin cambios en `contracts/**` ni `app/**`. Todo lo ejecutado es **simulado** (test env de `soroban-sdk` 30.0.0): no es evidencia de G3.

**[Historial INC1-QA-02] Estado: PASS. Veredicto de entonces: NO-GO (reemplazado por §9: GO).** Motivo: tres defectos Alta de **cobertura de pruebas** en TC de prioridad C (§7); el código no mostró defectos funcionales.

## 1. Código y artefactos revisados

| Artefacto | Valor |
|---|---|
| `lib.rs` | 665 líneas, sha256 `eed3048c1544a308516d1dbb3efbc7ec49b7e157a4d6050f58c5bdbd6ca4f350` |
| `test.rs` | 1489 líneas, sha256 `fb762ac99b0725279e3138ee025445de395af45ce2b29ff6cda6a9b6aac65bee` |
| WASM | `target/wasm32v1-none/release/license_registry.wasm`, 18 485 bytes, sha256 `5ca0cdbf9d2180b992fdc42e2f70dc0d532778813680105e144b62d0528300f0` (coincide con lo informado por el ORC) |
| Herramientas | `stellar 30.0.1`, `stellar-xdr 30.0.0`; `cargo audit` no instalado (N/V) |

## 2. Ejecuciones (salidas reales)

| # | Comando | Resultado |
|---|---|---|
| E1 | `cargo test --workspace -- --list` | 59 tests listados en 9 módulos: init 3, register 6, consent 6, publish 8, purchase 12, auth 8, ttl 10, pagination 4, reserved 2 |
| E2 | `cargo test --workspace` | `test result: ok. 59 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 2.86s` |
| E3 | `cargo test insufficient_funds_error_code -- --nocapture` | `OBSERVADO test env: SAC transfer sin fondos -> Ok(Error(Contract, #10))`; `OBSERVADO test env: purchase sin fondos -> Ok(VersionMismatch)`; `1 passed` |
| E4 | `cargo clippy --workspace --all-targets -- -D warnings` | limpio (`Finished`, sin warnings) |
| E5 | `stellar contract build` | `Build Complete`; 24 funciones exportadas; WASM 18 485 bytes |
| E6 | `app/`: `npx vitest run` | `Test Files 1 passed (1); Tests 7 passed (7)` (regresión FE sin cambios) |
| E7 | `rg "#\[ignore\]\|should_panic"` y `rg "\.remove\("` en `contracts/` | sin resultados |
| E8 | `rg "is_err\(\)"` en `test.rs` | 12 coincidencias (líneas 151, 271, 702, 734, 971, 1023, 1052, 1080, 1089, 1097, 1131, 1136), todas revisadas |

**Observación del SAC (E3).** En el test env el `transfer` del SAC sin fondos falla con `Error(Contract, #10)`. A través de `try_purchase` ese mismo error llega como `Err(Ok(Error::VersionMismatch))`: el código #10 colisiona con `VersionMismatch` y el tipo devuelto no distingue el emisor. Consecuencias: (1) el oráculo de TC-23/TC-112 ("no llega como `Err(Ok(Error::..))`") era **inalcanzable**; el TC admitía la colisión documentada, que es lo observado; (2) confirma que el FE debe decodificar `#10` por emisor (TC-44); (3) el emisor y el código en red siguen pendientes de TC-86 en testnet.

## 3. Verificaciones adicionales de QA (fuera del repo)

Para no modificar `contracts/**`, QA copió el crate a un directorio temporal del scratchpad (sin tocar el repo; mismos `Cargo.lock`, mismos binarios de dependencias) y ejecutó:

**Sondas** (3 tests descartables, `3 passed`) sobre el código real, para saber si los TC sin test se cumplen:

| Sonda | Resultado observado |
|---|---|
| `purchase` sin auth | `Err(Err(Abort))` (el rechazo de auth es distinguible de `Err(Ok(Error::X))`) |
| Sin auth y con precio erróneo | `Err(Err(Abort))`: la auth se evalúa antes que la validación (lib.rs:397) |
| TC-125: sub-invocación `transfer(B, X, P)`, `(B, A, P-1)`, `(B, A, P+1)` | las tres `Err(Err(Abort))`; saldo de B y X intactos, 0 licencias; la correcta -> `Ok(1)`; replay con la misma auth -> `Err(Ok(AlreadyLicensed))`, saldo sin cobro adicional |
| Atadura de la firma a los args, caso limpio (firma para la obra 1, llamada a la obra 2, todo lo demás válido) | `Err(Err(Abort))`; firma con otro precio y llamada con el precio válido -> `Err(Err(Abort))`; firma de X -> `Err(Err(Abort))` |
| Auth de X con `owner=A` en `register_work` y en `publish_terms` | `Err(Err(Abort))`; obra sin cambios |
| TC-11, 102, 117, 118 (precedencias) | todas conforme a §5.1/§6: `NotOwner` antes de `InvalidPrice`; `ConsentRequired` antes de `InvalidPrice`; `TooManyVersions` con v32 y `expected_version` 33 y 99; `InvalidPrice`/`InvalidInput`/`ConsentRequired` antes de `StaleVersion`; `NotPublished` con `terms_version=0`; `SelfPurchase` antes de `VersionMismatch`; `PriceMismatch` antes de `TermsHashMismatch`; `TermsHashMismatch` antes de `AlreadyLicensed`; `InvalidInput` antes de `DuplicateContent` |
| TC-03 multibyte (120 B), TC-119 vacíos, TC-20 hash cero, TC-34 `i128::MAX` con saldo 5 | `InvalidInput`; título y descripción vacíos aceptados; `TermsHashMismatch`; falla sin efecto (saldo 5, 0 licencias) |
| TC-110 con timestamps distintos (t1=100 consentimiento ai=true; publicar v1; t2=300 consentimiento ai=false; comprar v1; publicar v2) | licencia: `ai=true`, `consent_declared_at=100`; v2: `ai=false`, `consent_declared_at=300`. El código es correcto |

**Mutación** (mutantes sobre `lib.rs` de la copia, suite original de 59 tests):

| Mutante | Cambio | Resultado |
|---|---|---|
| M3 | quitar `buyer.require_auth()` de `purchase` (lib.rs:397) | **muerto**: 12 tests fallan (47 passed), pero todos son de camino feliz (`Error(Auth, InvalidAction)` por auth no raíz). Ninguno de los 4 tests negativos de auth de `purchase` lo detecta |
| M1 | `License.ai_training_allowed` copiado de `work.consent_ai_training_allowed` en vez de `terms` | **sobrevive**: 59 passed / 0 failed |
| M2 | `License.consent_declared_at` copiado de `work` en vez de `terms` | **sobrevive**: 59 passed / 0 failed |

Las sondas y los mutantes **no** convierten ningún TC en PASS (la tabla §4 sigue los tests del repo); informan si el defecto está en el código o en la cobertura.

## 4. Resultado por TC (63 aplicables al contrato)

Totales: **PASS 54** (37 completos + 17 parciales), **FAIL 0**, **BLOCKED 0**, **NOT RUN 9**. Detalle fila por fila con el nombre real de cada test: `TRACEABILITY-MATRIX.md` §E.1.

- NOT RUN (9): TC-11, TC-34, TC-102, TC-114, TC-117, TC-118, TC-124, TC-125, TC-127. Todos sin test en el repo (TC-124 por limitación declarada del test env).
- PASS (parcial) (17): TC-03, 04, 07, 09, 15, 16, 20, 23, 27, 31, 33, 100, 110, 112, 113, 119, 120.
- Prioridad C (35): 21 PASS completos, 13 PASS parciales (TC-04, 07, 09, 15, 16, 20, 23, 27, 31, 100, 110, 112, 120), 1 NOT RUN (TC-125).
- Prioridad A (28): 16 PASS completos, 4 PASS parciales (TC-03, 33, 113, 119), 8 NOT RUN (TC-11, 34, 102, 114, 117, 118, 124, 127).

Los 48 TC que no aplican al Inc 1 quedan **NOT RUN** por diseño: FE TC-40..56 (17, Vitest, G4), E2E/MAN TC-60..74 (17, G4/G5), TN TC-80..88 (9, requieren deploy en testnet: G3/G4/G5), proceso TC-90..94 (5, G5). La regresión actual del FE (`vitest` 7/7) no sustituye a TC-40..56.

## 5. Efectividad de los tests (revisión del código de `test.rs`)

| Aspecto | Hallazgo |
|---|---|
| Auth con `mock_auths` y árboles exactos | **Parcial.** `purchase` y `declare_consent` usan árbol exacto (éxito y fallo). `register_work` y `publish_terms` solo tienen el negativo sin auth. `mock_all_auths` vive solo en `T::new()` (test.rs:30) y cada test de auth lo sobrescribe por llamada (comprobado: la sonda sin auth falla). |
| Código de error de auth | **No.** Los rechazos de auth y fondos usan `is_err()` (12 usos). En `purchase` eso es insuficiente: las pruebas negativas de auth no distinguen el `require_auth` del contrato del `require_auth` del SAC (M3), y `purchase_auth_bound_to_args_rejects_different_price` es ambiguo porque `PRICE+1` falla también por `PriceMismatch`. Observado: el rechazo de auth es `Err(Err(Abort))`, así que `matches!(r, Err(Err(_)))` es un oráculo viable. |
| Saldos al stroop, ambos lados y contrato | **Sí** en el camino feliz (`valid_purchase_*`: B -P, A +P, contrato 0; `auth_*`: B). En los rechazos se verifican saldos de B y A (`assert_nothing_changed`) y el contrato no retiene fondos solo en el feliz. |
| Atomicidad | **Sí.** Compra fallida por saldo sin licencia, `LicenseKey`, índices, contadores ni evento; la siguiente compra obtiene id 1, `(0,0)`. Falta el tipo de error (I1-QA-06). |
| Duplicado | **Sí.** `AlreadyLicensed` sin cobro, otra versión y otro comprador permitidos. Falta la variante de replay con `mock_auths` idéntico (TC-120). |
| Inmutabilidad | **Parcial.** Licencia v1 intacta tras v2 y tras re-declaración; `Terms` v1 intacto. **No** se detecta que la licencia copie el consentimiento de otra fuente (M1, M2). Sin test de campos inmutables de `Work` (TC-127). |
| Eventos | **Parcial.** Se verifican los 4 eventos, pero contra las mismas structs que el contrato; el orden de topics coincide con §4 solo por lectura. |
| TTL | **Sí.** Constantes, extensión a 90 días en escrituras y compra, re-extensión bajo el umbral, no-op sobre el umbral, consultas sin extensión, `bump_*` por clave. Faltan `WorkLicenseCount` en `bump_work` y `bump_license` sin auth. Archivado: limitación del test env. |
| Paginación | **Sí.** `limit` 0, 1, 20, 21, 25, `u32::MAX`; `start` = count, count+1, `u32::MAX`; `list_listings` con `start` 0, huecos, > `WorkCount`, `u64::MAX` y `limit` 0. |

## 6. Verificación frente a los criterios de G2

| Criterio de G2 | Evidencia | Estado |
|---|---|---|
| `cargo test` en verde | E2: 59/59 | cumple |
| Tests de auth negativos | existen (8), con oráculo débil y sin TC-125 | **no cumple completo** (I1-QA-01, I1-QA-03) |
| Compra atómica | `insufficient_funds_fails_*`, `failed_purchase_leaves_counters_*` | cumple (tipo de error: I1-QA-06) |
| Compra duplicada rechazada | `duplicate_purchase_rejected_*` | cumple |
| Versión y precio aceptados verificados | `wrong_price_version_hash_*`, `new_version_after_buyer_accepted_*` | cumple |
| Licencias inmutables | `previous_licenses_immutable_*` | **cumple en parte** (M1, M2: I1-QA-02) |
| Revisión SEC sin Críticas/Altas | fuera del alcance de esta tarea (existe `docs/security/INC1-SECURITY-REVIEW.md`, no evaluado por QA) | pendiente del reporte SEC |
| QA valida cobertura | este reporte | **NO-GO** |

## 7. Defectos

Severidad: Crítica, Alta, Media, Baja, Info. **Sin defectos Críticos. Sin defectos funcionales del contrato.** Todos de cobertura. Estado: Abierto. Dueño BC salvo indicación. "Bloquea" = condición para el GO de G2.

### Bloqueantes (falta de cobertura de un criterio P0 de prioridad C)

**I1-QA-01 (Alta, TC-125, regla 1 y C2/C4).** No existe test del destino y monto del `transfer` en la cadena de auth. Pasos: `rg "TC-125\|transfer(B, X"` y revisión de `auth::*` (solo `transfer(buyer, owner, PRICE)` correcto). Corrección: añadir un test con `mock_auths` exacto y `sub_invokes` con (a) destino X, (b) monto P-1, (c) monto P+1, luego la correcta; aserta `Err(Err(_))`, saldos de B/A/X intactos y `buyer_license_count == 0`. Sonda QA: el contrato ya lo cumple. TC afectado: TC-125.

**I1-QA-02 (Alta, TC-110, TC-14, US-08/US-10, reglas 3 y 4).** Mutantes M1 y M2 sobreviven con 59/59 tests verdes: ningún test varía el timestamp ni el consentimiento entre publicación y compra. Corrección: un test con t1 < t2 < t3 distintos: consentimiento ai=true en t1, publicar v1; re-declarar ai=false en t2 sin publicar v2; B compra v1 -> `License.ai_training_allowed == true` y `consent_declared_at == t1` aunque `Work` diga `Some(t2)`/false; luego publicar v2 -> `Terms(2).consent_declared_at == t2` y `ai == false`, y X compra v2. La corrección se acepta cuando M1 y M2 mueren (QA los reaplica). TC afectados: TC-110, TC-13, TC-14, TC-24.

**I1-QA-03 (Alta, TC-27, TC-04, TC-07, TC-120, TC-26; G2 "tests de auth negativos").** (1) Los rechazos de auth y fondos usan `is_err()`: sustituir por `assert!(matches!(r, Err(Err(_))))` (el rechazo de auth observado es `Err(Err(Abort))`, distinto de `Err(Ok(Error::X))`) más el no-efecto. (2) TC-27(c) (`auth::purchase_auth_bound_to_args_rejects_different_price`) es ambiguo: con `PRICE+1` también falla `PriceMismatch`. Sustituirlo por el caso limpio: firmar para la obra 1 y llamar a la obra 2 (ambas válidas), o firmar con otro `terms_version` válido. (3) Los negativos de auth de `purchase` no detectan la ausencia de `buyer.require_auth()` (M3 solo muere por los tests de camino feliz): añadir "sin auth y con precio erróneo" -> `Err(Err(_))` (no `PriceMismatch`), que fija que la auth se evalúa antes que las validaciones. (4) Completar TC-04: `register_work` con auth solo de X y éxito con auth exacta de A; TC-07(b): `publish_terms(owner=A)` con auth de X y éxito con la exacta; TC-120: replay con `mock_auths` idéntico -> `Err(Ok(AlreadyLicensed))` sin cobro.

### No bloqueantes (corregir en la misma ronda; obligatorios antes de G5)

| ID | Sev | TC | Defecto | Corrección |
|---|---|---|---|---|
| I1-QA-04 | Media | TC-31 (C) | `data_model_invariants_*` usa 2 obras, 1 versión, solo compras válidas; el TC pide 3 obras, varias versiones, compras inválidas y re-declaraciones, y verificar `Terms(1..=cv)`, `WorkByHash` y conservación de saldos | Ampliar la secuencia |
| I1-QA-05 | Media | TC-09, 15, 16, 20, 100 (C) | Parciales: TC-09 sin no-efecto (`current_version==0`, `get_listing` -> `NotPublished`, sin evento); TC-15(b) consentimiento sin publicar no se distingue; TC-16 sin precedencia sobre `VersionMismatch`; TC-20 sin 1 bit ni ceros; TC-100 sin `u32::MAX`, `get_terms(1,2)`, evento | Completar los pasos |
| I1-QA-06 | Media | TC-23, 112 (C) | `insufficient_funds_fails_*` solo `is_err()`; `insufficient_funds_error_code_observed_*` solo imprime. El oráculo de TC-23/TC-112 es inalcanzable (colisión #10 observada). Dueños: QA (reformular el TC, requiere autorización sobre `TEST-CASES.md`), BC (test) | BC: asertar que el error de `try_purchase` es igual al de `tok().try_transfer(..)` directo (prueba que es el SAC por balance) y que no hay evento; QA: reescribir el oráculo como "el error es el del SAC y, por colisión, se decodifica por emisor" |
| I1-QA-07 | Media | TC-11, 102, 117, 118 (A) | Orden de validación sin test (NOT RUN). Sonda QA: correcto | Añadir los tests de precedencia |
| I1-QA-08 | Media | TC-34, 114, 124, 127 (A) | Sin test: `i128::MAX` con saldo bajo, coste constante, archivado (limitación del test env, se cubre en TN TC-87), campos inmutables de `Work` | Añadir TC-34 y TC-127; TC-114 si la API de coste lo permite; TC-124 en TN |
| I1-QA-09 | Baja | TC-33 (A) | Eventos esperados con las mismas structs del contrato; no-emisión en rechazos, `bump_*` y consultas sin asertar | Comparar nombre y topics contra valores literales de §4 |
| I1-QA-10 | Baja | TC-03, 107, 113, 119 (A) | TC-03 sin multibyte; TC-119 sin título/descripción vacíos; TC-113 sin `WorkLicenseCount` en `bump_work` ni `bump_license` sin auth; TC-107 sin no-cambio por cada rechazo | Completar |

### Mejoras deseables (no son defectos de un criterio P0)
- `register::work_counter_overflow_is_rejected` y `init::constructor_cannot_be_called_again` solo comprueban `is_err()`; son pruebas extra y no sustituyen un TC.
- El test `new_strict()` nunca se usa directamente: los tests de auth arrancan con `mock_all_auths` y lo sobrescriben. Funciona (verificado), pero un arranque estricto haría explícita la intención.
- `purchase::valid_purchase_*` compara `buyer_before - PRICE`: añadir el valor absoluto (7).

### Observaciones (Info)
- INFO-1: el código cumple §5.1/§6 literalmente, 24 funciones, errores 1..17, `transfer` al final, sin `remove`, `overflow-checks = true`.
- INFO-2: G2 exige además SEC GO; no lo evalúa QA.
- INFO-3: TC-23/TC-112 de `TEST-CASES.md` necesitan reescritura (QA-owner, fuera de los archivos autorizados en esta tarea).
- INFO-4: `cargo audit` no instalado (C22 queda N/V).

## 8. Veredicto

- **Estado de ejecución: PASS.**
- **Veredicto de gate G2 (QA): NO-GO.**
- **Faltantes para el GO:** (1) I1-QA-01, I1-QA-02, I1-QA-03 corregidos por BC con tests; (2) `cargo test --workspace` en verde con los tests nuevos y 0 ignorados; (3) QA reaplica los mutantes M1 y M2 (deben morir) y reejecuta TC-125, TC-27, TC-04, TC-07, TC-120, TC-110; (4) SEC GO de G2 (fuera de QA). Con eso y sin otros hallazgos, QA emite GO sin nueva revisión del código productivo (no se cambia `lib.rs`).
- Los TC de FE, E2E, testnet y proceso (48) siguen en NOT RUN: no forman parte de G2.

---

# 9. Revalidación INC1-QA-04 (tras INC1-BC-03)

Fecha: 2026-11-27. Agente: qa-sdet. Sin red, sin deploy, sin cambios en `contracts/**` ni `app/**`. Las secciones 1 a 8 son el reporte de INC1-QA-02 (veredicto NO-GO de entonces) y se conservan como historial; esta sección lo reemplaza.

**Estado de ejecución: PASS. Veredicto de gate G2 (QA): GO.** Condición externa: SEC GO de G2 (no lo evalúa QA).

## 9.1 Artefactos y ejecuciones (salidas reales)

| Artefacto | Valor |
|---|---|
| `lib.rs` | sha256 `eed3048c1544a308516d1dbb3efbc7ec49b7e157a4d6050f58c5bdbd6ca4f350` (idéntico a INC1-QA-02: sin cambios) |
| `test.rs` | 2289 líneas, sha256 `b4e8ea2d2fcbedc56fa251924e0bda123ce3d62cd5aca0b7e0ee490f6e43e9be` |
| WASM | 18 485 bytes, sha256 `5ca0cdbf9d2180b992fdc42e2f70dc0d532778813680105e144b62d0528300f0` (idéntico) |

| Comando | Resultado |
|---|---|
| `cargo test --workspace` | `test result: ok. 75 passed; 0 failed; 0 ignored; 0 measured` |
| `cargo fmt --check` | sin diferencias (sin salida) |
| `cargo clippy --workspace --all-targets -- -D warnings` | limpio |
| `stellar contract build` | `Build Complete`, WASM 18 485 bytes, sha256 anterior |
| `app/`: `npx vitest run` | 1 archivo, 7/7 |
| `rg "#\[ignore\]\|should_panic"` en `test.rs` | sin resultados; `is_err()` bajó de 12 a 11 usos: los de auth y fondos ahora comparan el error exacto; quedan constructor, overflow de contador, replay sin auth reinstalada y rechazos secundarios dentro de `tc31` (donde `check_invariants` verifica el no-efecto) |

## 9.2 Mutación (copia en el scratchpad, suite nueva de 75 tests; línea base 75/75 verdes)

| Mutante | Resultado |
|---|---|
| M1: `License.ai_training_allowed` desde `Work` | **muerto**: falla `gaps::license_copies_ai_flag_and_declared_at_from_accepted_version_not_from_work` (74 passed, 1 failed) |
| M2: `License.consent_declared_at` desde `Work` | **muerto**: mismo test (74/1) |
| M3: quitar `buyer.require_auth()` de `purchase` | **muerto**: 24 fallos (51 passed), **incluidos negativos de auth**: `auth::purchase_requires_buyer_auth_by_itself_even_if_token_does_not`, `auth::purchase_auth_bound_to_work_id`, `auth::purchase_auth_bound_to_expected_price` (antes ningún negativo lo detectaba) |
| M4 (extra): destino del `transfer` = comprador | muerto (9 fallos) |
| M5 (extra): monto `terms.price - 1` | muerto (11 fallos) |
| M7 (extra): sin chequeo `AlreadyLicensed` | muerto (4 fallos) |
| M8 (extra): sin `expected_price != terms.price` | muerto (3 fallos) |
| M9 (extra): `work_seq` copiado de `bseq` | muerto (3 fallos) |

## 9.3 Revisión de los tests nuevos (leídos línea por línea)

| TC | Test | Veredicto |
|---|---|---|
| 125 | `auth::transfer_destination_and_amount_are_covered_by_buyer_auth` | Verifica lo que dice: árbol del comprador con `purchase` correcto y `transfer` a X, P-1, P+1; cada uno `Error(Context, InvalidAction)` exacto, saldos de B, A y X y contadores intactos; la correcta cobra exactamente P. M4 y M5 mueren. |
| 110/14 | `gaps::license_copies_ai_flag_and_declared_at_from_accepted_version_not_from_work` | Correcto: t1<t2<t3, re-declaración sin v2, compra de v1; licencia `ai=true`, `declared_at=t1`, `purchased_at=t3`, `Work` en t2/false. Menor: no asierta v2 ni licencia 2 (no bloquea). |
| 27 | `auth::purchase_auth_bound_to_work_id`, `..._expected_price`, `..._signed_by_someone_else`, `..._signed_only_by_owner`, `..._without_sac_sub_invocation_auth`, `..._without_any_auth_..._with_auth_error` | Correcto. El caso (c) ya no es ambiguo: por `work_id` (obra 2 idéntica salvo la auth, con control positivo) y por precio (el error es de auth, no `PriceMismatch`, porque la auth se evalúa antes). Error exacto y no-efecto en todos. |
| 04, 07 | `auth::{register_work,publish_terms,declare_consent}_requires_exact_owner_auth` | Correcto: sin auth, auth de X y auth exacta del titular con éxito y sujeto registrado; estado intacto tras los rechazos. `NotOwner` de (c) sigue en `consent::*` y `publish::only_owner_can_publish`. |
| 120 | `auth::replay_with_identical_auth_is_rejected_without_second_charge` | Correcto: auth idéntica reinstalada -> `AlreadyLicensed` exacto, saldos y contadores sin cambio. La rama "sin reinstalar auth" solo asierta `is_err()` y se imprime: informativa. |
| 23, 112 | `gaps::purchase_without_funds_fails_with_same_error_as_direct_sac_transfer` | Cumple el oráculo reescrito: error crudo de `purchase` == error crudo del `transfer` directo; no fija el número; imprime la colisión. El no-efecto de saldos y evento sigue en `purchase::insufficient_funds_fails_*`. |
| 34 | `gaps::purchase_at_i128_max_price_fails_cleanly_for_lack_of_funds` | Correcto: error == error del SAC, saldos, contadores y `get_license` intactos. |
| 11, 102, 117, 118 | `gaps::tc11`, `tc102`, `tc117`, `tc118` | Cubren todas las precedencias del TC (incluido `TooManyVersions` antes de `StaleVersion` con 33, 99, 1, 0; `StaleVersion` solo con todo lo demás válido), con errores exactos y no-efecto. Coinciden con mis sondas de INC1-QA-02. |
| 31 | `gaps::tc31_full_invariant_sequence` + `check_invariants` | Correcto y fuerte: 3 obras de 2 titulares, 3 versiones, re-declaraciones, compras válidas, 5 inválidas, duplicada, `bump_*`; tras cada fase verifica invariantes 1-9, posiciones sin huecos ni duplicados, `LicenseCount` = suma y conservación de saldos con contrato en 0. |
| 127 | `gaps::tc127_work_immutable_fields_never_change` | Correcto: compara el `Work` completo con el esperado tras cada operación, compra, `bump_work` y dos rechazos. |
| 114 | `gaps::tc114_purchase_touches_constant_number_of_entries` | Correcto: `cost_estimate().resources()` (lecturas, escrituras) idénticas con 0, 10 y 50 licencias previas. API [H] prevista; mide la última invocación (la compra). |

**Token permisivo `OpenToken`: aceptable, con condiciones.** Es el único modo de aislar `buyer.require_auth()` del contrato: con el SAC real la falta de ese control queda enmascarada por el `require_auth` del `transfer` (por eso M3 no moría en los negativos). Condiciones que se cumplen: (1) es un doble de prueba confinado al módulo `auth`, no está en `lib.rs`; (2) no sustituye la cadena real buyer -> SAC, que siguen cubriendo los tests con el SAC real (`purchase_with_exact_tree_*`, TC-125); (3) incluye control positivo (con la auth del comprador, la compra pasa); (4) M3 ahora muere en negativos. Limitación: no dice nada sobre un token hostil; fuera de alcance.

**Hallazgo de BC (rechazo de auth = `Error(Context, InvalidAction)`):** consistente con mi observación previa (`Err(Err(Abort))` por el cliente tipado `try_*`, que colapsa el error del host; con `try_invoke_contract::<_, soroban_sdk::Error>` se conserva el tipo). Los tests lo afirman exacto y es distinto de cualquier `Error(Contract, #n)`. Es una observación del test env (SDK 30.0.0), no una verdad de red: en testnet la falla de auth se verifica en TC-85.

## 9.4 Totales de los 63 TC aplicables

**PASS 62** (54 completos + 8 parciales), **FAIL 0**, **BLOCKED 0**, **NOT RUN 1** (TC-124: limitación declarada del test env, `test.rs:1333-1336`; se cubre en TN, TC-87).
- Antes (INC1-QA-02): PASS 54, NOT RUN 9.
- De NOT RUN a PASS: TC-11, 34, 102, 114, 117, 118, 125, 127.
- De PASS (parcial) a PASS: TC-04, 07, 16, 23, 27, 31, 110, 112, 120.
- Parciales restantes (8): TC-03, 09, 15, 20, 33, 100, 113, 119. **Prioridad C (35): 31 PASS completos, 4 parciales (TC-09, 15, 20, 100), 0 NOT RUN.** Son casos de borde menores (I1-QA-05, I1-QA-09, I1-QA-10), clasificados por el ORC como opcionales o sin asignar: los errores de TC-09, 15, 20 y 100 están asertados con código exacto; falta solo el no-efecto o un valor de borde.
- Los 48 TC fuera del Inc 1 (FE, E2E/MAN, TN, proceso) siguen NOT RUN por diseño.

## 9.5 Defectos

| ID | Estado | Motivo |
|---|---|---|
| I1-QA-01 | **Cerrado** | TC-125 con test; M4, M5 mueren |
| I1-QA-02 | **Cerrado** | M1, M2 mueren |
| I1-QA-03 | **Cerrado** | error de auth exacto, caso limpio, M3 muere en negativos |
| I1-QA-04 | **Cerrado** | TC-31 completo |
| I1-QA-05 | Abierto (Media, opcional) | TC-09 sin no-efecto, TC-15(b), TC-20 (1 bit, ceros), TC-100 (`u32::MAX`, evento). Recomendado antes de G5 |
| I1-QA-06 | **Cerrado** | oráculo reescrito y test con igualdad |
| I1-QA-07 | **Cerrado** | TC-11, 102, 117, 118 |
| I1-QA-08 | **Cerrado** (TC-124 como limitación) | TC-34, 114, 127 con test |
| I1-QA-09 | Abierto (Baja, sin asignar) | eventos con esperado derivado de las mismas structs; no-emisión no asertada |
| I1-QA-10 | Abierto (Baja, opcional) | TC-03 multibyte, TC-119 vacíos, TC-113 parcial, TC-107 |

Sin defectos Críticos ni Altos abiertos. Sin defectos funcionales del contrato.

## 9.6 Veredicto

- **Estado de ejecución: PASS.**
- **Veredicto de gate G2 (QA): GO.** Cumple los criterios de QA para G2: `cargo test` verde (75/75, 0 ignorados, fmt y clippy limpios), tests de auth negativos con error exacto y no-efecto, compra atómica, duplicada rechazada, versión y precio aceptados verificados, licencias inmutables, los 35 TC de prioridad C con evidencia ejecutada (31 completos, 4 con borde menor), 0 defectos Críticos o Altos abiertos, mutantes M1-M3 muertos.
- **Condición externa para cerrar G2:** SEC GO (`docs/security/INC1-SECURITY-REVIEW.md`; I1-SEC-02 asignado a BC; QA no lo evalúa).
- **Recomendado antes de G5 (no bloquea):** I1-QA-05, I1-QA-09, I1-QA-10, y TC-124 en testnet (TC-87).
- Nada de esto es evidencia de G3: todo es test env simulado. TC-82/83/85/86 (saldos reales, auth real, emisor del #10) siguen pendientes en testnet.
