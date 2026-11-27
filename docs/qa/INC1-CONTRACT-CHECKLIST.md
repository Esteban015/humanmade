# HumanMade: checklist de revisión independiente del contrato (INC1-QA-01, aplicada en INC1-QA-02)

Fecha: 2026-11-27. Base: `CONTRACT-INTERFACE.md` v0.2.1 FROZEN, `DATA-MODEL.md` v0.2, `THREAT-MODEL.md` (C1..C22). Casos: `TEST-CASES.md`; matriz: `TRACEABILITY-MATRIX.md` §E; reporte: `INC1-TEST-REPORT.md`. **Aplicada** sobre `contracts/license-registry/src/lib.rs` (sha256 `eed3048c...ca4f350`) y `test.rs` (sha256 `fb762ac9...5bee`) el 2026-11-27. Leyenda: `[x]` verificado con evidencia (archivo:línea o nombre de test), `[~]` verificado en parte (se indica qué falta y el defecto I1-QA-nn), `[ ]` no cumplido, `N/V` no verificable (motivo). Referencias `lib.rs:N` y `test.rs:N` a las líneas del código revisado. Las "sondas QA" son tests descartables en una copia del crate fuera del repo (no sustituyen tests del repo).

## 1. Conformidad con la interfaz (TC-123)
- [x] Constantes de §1: `INTERFACE_VERSION=2` (lib.rs:10), `MAX_PAGE=20` (15), `MAX_VERSIONS=32` (14), `MAX_TITLE=100`, `MAX_DESCRIPTION=280`, `MAX_TERMS_URI=200`, `DAY=17_280`, `TTL_THRESHOLD=30*DAY`, `TTL_EXTEND_TO=90*DAY` (11-18). Test `ttl::ttl_constants_match_policy`.
- [x] Las 24 funciones públicas (constructor incluido) con firma exacta de §5, `expected_version` en `publish_terms` (lib.rs:337-345). Salida de `stellar contract build`: 24 funciones exportadas (`__constructor`, `admin`, `bump_*` x3, `buyer_license_count`, `declare_consent`, `find_license`, `get_*` x4, `interface_version`, `licenses_of_*` x2, `list_listings`, `owner_work_count`, `payment_token`, `publish_terms`, `purchase`, `register_work`, `work_count`, `work_license_count`, `works_of_owner`). `set_active` ausente (P1, permitido).
- [x] `Error` con `#[contracterror]`, `#[repr(u32)]`, 1..17 sin huecos (lib.rs:85-106). Tests `reserved::error_codes_match_frozen_interface`, `reserved::work_inactive_code_is_reserved_and_frozen`.
- [x] Tipos `Work`, `TermsVersion`, `License` con todos los campos de §2 (lib.rs:30-74), `consent_declared_at: Option<u64>` y `consent_ai_training_allowed: bool` sin `Consent` anidado.
- [x] Desviación v0.2.1 (consent aplanado) anotada en la interfaz; sin cambio de semántica.

## 2. Autorización por función (TC-04, 07, 26, 27, 120, 125; C1, C2)

| Función | `require_auth` esperado | Verificado leyendo | Verificado ejecutando |
|---|---|---|---|
| `register_work` | `owner` | [x] lib.rs:264, primera sentencia, sobre el parámetro | [~] `auth::register_and_publish_without_auth_are_rejected` (sin auth, `is_err()`); falta auth de X y éxito con auth exacta (I1-QA-03). Sonda QA: auth de X con `owner=A` -> `Err(Err(Abort))` |
| `declare_consent` | `owner` | [x] lib.rs:316, luego `NotOwner` (318) | [x] `auth::owner_operations_require_owner_auth` (sin auth, de tercero, de titular con el sujeto registrado); `NotOwner` en `consent::third_party_cannot_declare_consent` |
| `publish_terms` | `owner` | [x] lib.rs:346, luego `NotOwner` (348) | [~] sin auth en `auth::register_and_publish_*`; falta auth de X (sonda QA: `Err(Err(Abort))`); `NotOwner` en `publish::only_owner_can_publish` |
| `purchase` | `buyer`, antes de leer estado | [x] lib.rs:397 primera sentencia; destino = `work.owner` leído de storage (485); monto = `terms.price` (486) | [x] `auth::purchase_with_exact_tree_including_sac_transfer_succeeds`, `purchase::auth_subject_is_buyer_with_transfer_sub_invocation` (árbol exacto); negativos con oráculo débil, ver abajo |
| `bump_*`, consultas, `__constructor` | ninguna | [x] sin `require_auth` en lib.rs:242-253 y 493-659 | [~] `auth::bump_and_queries_need_no_auth` cubre `bump_instance`, `bump_work` y `work_count`; falta `bump_license` sin auth (I1-QA-10) |

- [~] Existe al menos un test por función de escritura con `mock_auths` exacto: `purchase` y `declare_consent` sí (con éxito y fallo); `register_work` y `publish_terms` solo el negativo sin auth. `mock_all_auths` aparece solo en `T::new()` (test.rs:30), que los tests de auth sobrescriben por llamada con `client.mock_auths(..)`. Verificado que el override funciona: la sonda `mock_auths(&[])` devuelve `Err(Err(Abort))`; y el mutante M3 (sin `buyer.require_auth()`) rompe 12 tests de camino feliz. `new_strict()` (test.rs:35) solo lo usa `new()`: ningún test arranca realmente sin el mock global.
- [~] Árbol de `purchase` con SAC: éxito solo con `sub_invokes=[transfer(buyer, owner, price)]`; falla sin sub-invocación (`auth::purchase_without_sac_sub_invocation_auth_is_rejected`) y con auth de un tercero (`auth::purchase_signed_by_someone_else_is_rejected`). **Falta** destino o monto distintos (TC-125, I1-QA-01). `auth::purchase_auth_bound_to_args_rejects_different_price` es **ambiguo**: la llamada con `PRICE+1` también fallaría por `PriceMismatch` aunque la auth no estuviera atada a los args (I1-QA-03).
- [ ] Los rechazos por auth verifican el **error de auth**: los 12 `is_err()` del archivo (test.rs:151, 271, 702, 734, 971, 1023, 1052, 1080, 1089, 1097, 1131, 1136) no comparan el tipo. Observado con sondas QA: un rechazo de auth llega como `Err(Err(Abort))`, distinguible de `Err(Ok(Error::X))`; basta `assert!(matches!(r, Err(Err(_))))`. No-efecto: verificado en la mayoría de los negativos de `purchase` (saldos y contador; `auth::purchase_auth_bound_to_args_rejects_different_price` no lo verifica) y en `declare_consent`/`register_work`/`publish_terms`. Defecto I1-QA-03.
- [x] Ninguna función usa `admin` salvo el getter (lib.rs:652; TC-122).

## 3. Efectos antes de la interacción y atomicidad (TC-14, 23, 116; regla 1)
- [x] Orden en `purchase`: auth (397) -> validaciones (398-426) -> efectos en storage (429-469) -> evento (470-479) -> un único `transfer` al final (482-487). Sin escrituras posteriores. Coincide literal con §6.
- [x] El `transfer` no usa `try_transfer` ni ignora el resultado (lib.rs:483-487).
- [x] Monto = `terms.price` (lib.rs:486), validado igual a `expected_price` (417).
- [x] Las validaciones que devuelven error ocurren antes de cualquier escritura (lib.rs:398-426 antes de 429).
- [x] Tras un `try_purchase` fallido por saldo: sin `License`, `LicenseKey`, posiciones, contadores, evento ni cambio de saldo (`purchase::insufficient_funds_fails_without_license_or_balance_change`, `assert_nothing_changed` test.rs:596; evento: `events().all()` vacío); el siguiente comprador obtiene `license_id 1`, `buyer_seq 0`, `work_seq 0` (`purchase::failed_purchase_leaves_counters_aligned_for_next_one`). Falta el tipo de error (I1-QA-06).

## 4. Anti duplicado e integridad de índices (TC-02, 21, 22, 108, 109, 126, 31)
- [x] `LicenseKey` se consulta antes de escribir (lib.rs:423-426) y se escribe junto con la licencia (449-450). `purchase::duplicate_purchase_rejected_but_new_version_allowed`.
- [x] `WorkByHash(owner, hash)` por titular (lib.rs:271-274, 292). `register::duplicate_content_same_owner_rejected_other_owner_allowed`.
- [x] `seq` asignado desde el contador y contador incrementado en la misma operación (lib.rs:188-193, 276-298, 429-466); `purchase::data_model_invariants_hold_after_several_purchases` verifica `LicenseKey`, `LicenseOfBuyer`, `LicenseOfWork` y `owner_seq` contra el índice.
- [x] `purchase` no lee ni reescribe ningún índice acumulado (lib.rs:398-469: solo claves puntuales y contadores). Sin medición automatizada (TC-114 NOT RUN, I1-QA-08).

## 5. Inmutabilidad (TC-13, 24, 25, 115, 127; reglas 4 y 6)
- [x] `License` solo se escribe en lib.rs:449 (`purchase`), `Terms` solo en lib.rs:375 (`publish_terms`), `LicenseKey` en 450; **no hay `remove(` en lib.rs**; `rg "\.remove\("` sin resultados.
- [x] `publish_terms` no depende de `StaleVersion` para no sobrescribir: `expected_version == current_version + 1` y `current_version` solo crece (lib.rs:361, 376); `publish::stale_version_rejected_and_does_not_consume_version` verifica que `Terms(1,1)` no se reescribe.
- [x] Solo `declare_consent` (lib.rs:324-325) y `publish_terms` (lib.rs:376) modifican `Work` (por lectura). Sin test de los campos inmutables (TC-127 NOT RUN, I1-QA-08).
- [x] `declare_consent` con `rights_declared=false` falla antes de modificar (lib.rs:321-322 vs 324): `consent::rights_not_declared_preserves_previous_consent`.
- [x] Ninguna función pública escribe `License` salvo `purchase` (TC-25; ABI de 24 funciones revisada).

## 6. Aritmética (TC-121, 34, 104, 106; C16)
- [x] `overflow-checks = true` en `[profile.release]` (Cargo.toml:10).
- [x] Paginación: `page_ids` usa `saturating_add` (lib.rs:224); `list_listings` retorna vacío con `limit_eff == 0` antes de `limit_eff as u64 - 1` (575-577, 584). `start`/`limit` en `u32::MAX`/`u64::MAX` probados (`pagination::*`, test.rs:1365-1366, 1392, 1404, 1438-1440).
- [x] **§5.3:** contadores con `checked_add` + `expect` (lib.rs:190, 297, 459, 465); `saturating_add` solo en 224 y 584; sin `wrapping_add`; sin `as` truncante (el único `as` es `limit_eff as u64`, ensanchamiento). Extra: `register::work_counter_overflow_is_rejected` (solo `is_err()`, informativo).
- [x] `i128`: ninguna aritmética sobre `price` (se transfiere tal cual, lib.rs:486). Sonda QA: `purchase` con `price = i128::MAX` y saldo 5 falla sin efecto (`Err(Ok(VersionMismatch))`, el código #10 del SAC); no hay test en el repo (TC-34 NOT RUN, I1-QA-08).
- [x] Búsqueda: `unwrap()` en lib.rs:203 (`load_config`, la config la fija el constructor); `expect` solo en contadores; sin `panic!`/`unreachable!`; sin indexado `[i]`.

## 7. TTL (TC-29, 113, 124; C14)
- [x] Cada escritura extiende instancia y claves tocadas: `put()` extiende cada clave escrita (lib.rs:183-186), `bump_instance_ttl` en 252, 299, 327, 378, 469; `ttl::writes_extend_ttl_to_90_days` verifica `Work`, `Terms`, `WorkByHash`, `WorkOfOwner`, `OwnerWorkCount`, instancia y las 6 claves de la compra.
- [x] Consultas y `list_*` no llaman `extend_ttl` (único uso en lib.rs:171-181; consultas 541-646 sin él): `ttl::queries_do_not_extend_ttl`.
- [~] `bump_work` extiende `Work`, `WorkByHash`, `Terms(1..=cv)`, `WorkOfOwner`, `OwnerWorkCount` (test) y `WorkLicenseCount` si existe (lib.rs:514-517, sin verificar en test); `bump_license` extiende las 6 claves (`ttl::bump_license_extends_license_and_index_entries`). I1-QA-10.
- [x] `current_version == 0` no rompe `bump_work` (`ttl::bump_work_without_versions_or_licenses_succeeds`); el bucle (lib.rs:504-508) está acotado por `current_version <= MAX_VERSIONS` (358).
- N/V Contadores archivados leídos como 0 (invariante 10, TC-124): el test env no simula archivado; BC lo documenta en test.rs:1333-1336. Se cubre en TN (TC-87).
- N/V 90 días contra `max_entry_ttl` de testnet (G3, TC-87). En test env: `TTL_EXTEND_TO <= max_entry_ttl` (test.rs:1195).

## 8. Eventos (TC-33; C15)
- [~] Un evento por función de escritura con nombre, topics y data de §4: structs en lib.rs:110-148 coinciden con la tabla §4 (`work_registered` = (owner, work_id); `consent_declared` = (work_id, owner); `terms_published` topic work_id; `license_purchased` topics (work_id, buyer)). Los tests comparan contra `Struct{..}.to_xdr(..)`, es decir, contra la misma definición: no verifica de forma independiente el nombre ni el orden (I1-QA-09).
- [x] `license_purchased` contiene `license_id`, `owner`, `terms_version`, `terms_hash`, `price_paid` (lib.rs:137-148; `purchase::valid_purchase_pays_exact_amount_and_stores_license`).
- [~] Un `purchase` fallido no deja evento (`events().all()` vacío, test.rs:705). Rechazos de otras funciones, `bump_*` y consultas sin emisión: no asertado (por lectura, no emiten).

## 9. Paginación y errores alcanzables
- [x] `limit_eff = min(limit, 20)`; `limit == 0` -> vacío; sin `Result` en consultas paginadas (lib.rs:223, 574-577; `pagination::*`, límites 0, 1, 20, 21, 25, `u32::MAX`).
- [x] Índices 0-based, `start >= count` vacío, `licenses_of_work` con obra inexistente vacío (`pagination::licenses_indexes_paginate_and_clamp`).
- [x] `list_listings`: `start 0 == 1`; solo `current_version > 0 && active`; huecos omitidos; `start > WorkCount` vacío; examina como máximo 20 ids (`pagination::list_listings_*`, lib.rs:583-591).
- [~] Los 16 errores alcanzables tienen un test con `try_*` y código exacto: 1 (`get_work_not_found`, `consent_unknown_work`), 2 (`bump_unknown_entries_fail`, `purchase::assert_nothing_changed`), 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17: todos con `unwrap_err().unwrap()` comparado. `WorkInactive`: sin `set_active`, `active` es siempre `true` (lib.rs:288), sin camino que devuelva 8 (verificado por lectura).
- [~] Orden de validación literal de §5.1 y §6: el código lo cumple (lectura y sondas QA: TC-11, 102, 117, 118 correctos), pero **no hay tests** de precedencia en el repo (I1-QA-07).

## 10. Calidad de los tests (aplicable a toda la suite de BC)
- [~] Cada rechazo usa `try_<fn>(..)` con el valor exacto: sí en todos los errores de dominio; no en los 12 `is_err()` (ver §2; 8 de ellos son rechazos de auth o de fondos).
- [~] No-efecto tras cada rechazo: saldos, contadores, índices y `current_version` verificados en compra y en la mayoría de las funciones; faltan `publish_terms`/`register_work` con evento y algunos rechazos (I1-QA-05).
- [x] Cero `#[ignore]`, cero `should_panic`, sin aserciones comentadas (`rg "#\[ignore\]|should_panic" contracts/` sin resultados; los 12 `is_err()` revisados línea por línea).
- [~] Timestamp y secuencia de ledger distintos de 0 (`START_LEDGER=5000`, `START_TS=1_000_000`) y precios/ids distintos: sí. Pero la mayoría de los tests no varía el timestamp entre la declaración, la publicación y la compra, lo que deja pasar mutantes que copian el campo de otra fuente (M1 y M2, I1-QA-02).
- [x] Saldos con `register_stellar_asset_contract_v2` y `mint`, comparados exactos (`purchase::valid_purchase_*`: B -P, A +P, contrato 0).
- [x] Los tests son simulados (test env); nada de esto es evidencia de G3.
- [x] `cargo test --workspace`: 59 passed / 0 failed / 0 ignored. `cargo clippy --workspace --all-targets -- -D warnings`: limpio. `stellar contract build`: 18 485 bytes, sha256 `5ca0cdbf9d2180b992fdc42e2f70dc0d532778813680105e144b62d0528300f0`. `cargo audit`: N/V (subcomando no instalado).
- [x] El conteo por TC de la matriz §E.1 está completado con los nombres reales (63 TC: PASS 54, NOT RUN 9).

## 11. Casos límite no contemplados en la interfaz ni en los TC originales
1. [x] Underflow de `limit_eff - 1` con `limit == 0`: retorno temprano (lib.rs:575-577); `list_listings(&0, &0)` y `(&u64::MAX, &u32::MAX)` probados (test.rs:1439-1440).
2. [~] Campos copiados con valor 0: timestamps/ledger distintos de 0 en la compra (`consent_declared_at == 1234`, `purchased_at == 5678`, `ledger == 6000`), pero sin redeclarar entre medio: I1-QA-02.
3. [x] `declare_consent` rechazado no borra el previo (`consent::rights_not_declared_preserves_previous_consent`).
4. [~] Orden de topics: coincide con §4 por lectura; test no independiente (I1-QA-09).
5. [x] Título/descripción vacíos aceptados (sonda QA: `Ok`); sin test en repo; nota para FE: validar en la UI (I1-QA-10).
6. [x] `bump_work` sin versiones ni licencias no falla (`ttl::bump_work_without_versions_or_licenses_succeeds`).
7. N/V Titular sin cuenta o sin trustline en el SAC nativo: depende del SAC real (TN).
8. N/V `payment_token` que no es token: política FE (C21).
9. N/V Contadores archivados leídos como ausentes: limitación del test env (TC-124, TN TC-87).
10. [x] Colisión de códigos HM/SAC (#10) **observada**: `cargo test insufficient_funds_error_code -- --nocapture` imprime `SAC transfer sin fondos -> Ok(Error(Contract, #10))` y `purchase sin fondos -> Ok(VersionMismatch)`. El tipo no distingue emisor en el test env; el FE debe decodificar por emisor (TC-44); el emisor real en red: TC-86.
11. [x] `terms_version == 0` con obra sin publicar -> `NotPublished` (lib.rs:399-401; sonda QA TC-117a).
12. [x] `i128::MAX` con saldo bajo: falla por saldo sin panic propio (sonda QA, TC-34).
13. [x] Página vacía por hueco: fijada en `pagination::list_listings_skips_gaps_and_handles_start_zero` (`list_listings(2,1)` vacío).
14. N/A `SelfPurchase` por dirección: fuera de alcance (SEC-11).
15. N/A Reentrancia: bloqueada por el host.

## 12. Cierre de la revisión

| Sección | Resultado |
|---|---|
| 1 Interfaz | PASS |
| 2 Autorización | **FAIL de cobertura** (I1-QA-01, I1-QA-03); el código cumple |
| 3 Atomicidad | PASS (error de fondos sin tipo: I1-QA-06, no bloquea) |
| 4 Duplicado e índices | PASS |
| 5 Inmutabilidad | PASS (TC-127 sin test: I1-QA-08) |
| 6 Aritmética | PASS (TC-34 sin test: I1-QA-08) |
| 7 TTL | PASS con N/V (archivado y testnet) |
| 8 Eventos | PASS parcial (I1-QA-09) |
| 9 Paginación y errores | PASS (precedencias sin test: I1-QA-07) |
| 10 Calidad de tests | **FAIL parcial** (oráculos `is_err()`, mutantes M1/M2 vivos) |
| 11 Casos límite | PASS con N/V |

- [x] Defectos registrados con severidad, pasos y responsable en `INC1-TEST-REPORT.md` §7 y en `TRACEABILITY-MATRIX.md` §F.
- [ ] Veredicto G2 (INC1-QA-02): **NO-GO**; reemplazado en §13 por GO. Prioridad C sin evidencia completa: TC-125 (NOT RUN) y los parciales TC-04, 07, 09, 15, 16, 20, 23, 27, 31, 100, 110, 112, 120. Defectos Alta abiertos: I1-QA-01, I1-QA-02, I1-QA-03. Sin defectos Críticos. Sin defectos funcionales del contrato.


## 13. Revalidación INC1-QA-04 (2026-11-27): casillas actualizadas tras INC1-BC-03

Las secciones 1 a 12 reflejan INC1-QA-02 (`test.rs` de 59 tests) y se conservan como historial. Esta sección **sustituye** los estados `[~]`, `[ ]` y N/V que cambiaron. `lib.rs` sin cambios (sha256 `eed3048c...ca4f350`); `test.rs` sha256 `b4e8ea2d...e9be`, 75 tests; WASM idéntico (`5ca0cdbf...8300f0`, 18 485 bytes). Detalle en `INC1-TEST-REPORT.md` §9.

| Sección | Ítem | Estado nuevo | Evidencia |
|---|---|---|---|
| 2 | `register_work` ejecutando | [x] | `auth::register_work_requires_exact_owner_auth` (sin auth, X, exacta) |
| 2 | `publish_terms` ejecutando | [x] | `auth::publish_terms_requires_exact_owner_auth` |
| 2 | `declare_consent` ejecutando | [x] | `auth::declare_consent_requires_exact_owner_auth` |
| 2 | Un test por función de escritura con `mock_auths` exacto | [x] | los tres anteriores y `purchase` (`mock_purchase`) |
| 2 | Árbol de `purchase` con destino/monto distintos (TC-125) | [x] | `auth::transfer_destination_and_amount_are_covered_by_buyer_auth`; M4, M5 mueren |
| 2 | Atadura de la firma a los args | [x] | `auth::purchase_auth_bound_to_work_id`, `auth::purchase_auth_bound_to_expected_price` |
| 2 | Rechazos de auth verifican el error de auth | [x] | `Error(Context, InvalidAction)` exacto vía `try_invoke_contract::<_, soroban_sdk::Error>` + no-efecto; M3 muere en negativos, incluido `purchase_requires_buyer_auth_by_itself_even_if_token_does_not` (`OpenToken`, aceptable) |
| 3 | Error de la compra sin fondos | [x] | `gaps::purchase_without_funds_fails_with_same_error_as_direct_sac_transfer` (== error del SAC directo; no fija el número) |
| 5 | Campos inmutables de `Work` (TC-127) | [x] | `gaps::tc127_work_immutable_fields_never_change` |
| 6 | `i128::MAX` (TC-34) | [x] | `gaps::purchase_at_i128_max_price_fails_cleanly_for_lack_of_funds` |
| 4 | Coste constante de `purchase` (TC-114) | [x] | `gaps::tc114_purchase_touches_constant_number_of_entries` |
| 9 | Orden de validación (TC-11, 102, 117, 118) | [x] | `gaps::tc11`, `tc102`, `tc117`, `tc118` |
| 10 | Rechazos con valor exacto (no `is_err()`) | [~] | quedan 11 `is_err()` no críticos: constructor reejecutado, overflow de contador, replay sin auth reinstalada, rechazos secundarios en `tc31` y `insufficient_funds_fails_*` (con no-efecto verificado) |
| 10 | Timestamps distintos entre pasos (mutantes) | [x] | `gaps::license_copies_ai_flag_and_declared_at_from_accepted_version_not_from_work`; M1, M2 mueren |
| 10 | `cargo test`, fmt, clippy, build | [x] | 75 passed / 0 failed / 0 ignored; `cargo fmt --check` y clippy `-D warnings` limpios; WASM 18 485 bytes sin cambio |
| 11 | Casos límite 2 y 4 | [x] | `gaps::license_copies_*` (campos con valores distintos); topics siguen verificados contra las structs (I1-QA-09, abierto, Baja) |
| 12 | Veredicto G2 | **GO (QA)** | 62 PASS (54 completos + 8 parciales), 0 FAIL, 0 BLOCKED, 1 NOT RUN (TC-124, limitación del test env); prioridad C: 31 completos, 4 con borde menor, 0 NOT RUN; defectos Alta I1-QA-01/02/03 cerrados; abiertos solo I1-QA-05, 09, 10 (opcionales). Condición externa: SEC GO |

N/V que se mantienen: archivado (TC-124, TN TC-87), 90 días contra `max_entry_ttl` de testnet (TC-87), `cargo audit` no instalado, emisor real del `#10` (TC-86) y auth real en red (TC-85).
