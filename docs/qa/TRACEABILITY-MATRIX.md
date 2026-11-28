# HumanMade: matriz de trazabilidad P0 (INC0B-QA-01)

Fecha: 2026-11-27. Casos: `TEST-CASES.md`. Estrategia: `TEST-STRATEGY.md`. Estado: los 63 TC aplicables al contrato fueron ejecutados/mapeados en INC1-QA-02 (§E.1, reporte `INC1-TEST-REPORT.md`); el resto sigue **pendiente** (FE, E2E, testnet, proceso). Gate = gate donde el TC aporta evidencia obligatoria por primera vez; los TC prioridad C se re-ejecutan en G5 (R-full). Nivel: UC, IC, FE, E2E, MAN, TN, REV.

## A. US -> criterio -> TC -> nivel -> gate

| US | Criterio (resumen) | TC | Nivel | Gate |
|---|---|---|---|---|
| US-01 | Muestra dirección abreviada y red Testnet | TC-46, TC-60, TC-61 | FE, E2E, MAN | G4 |
| US-01 | Otra red: bloquea escritura e indica cambiar | TC-46, TC-66, TC-66b | FE, E2E, MAN | G4 |
| US-02 | Hash SHA-256 local, archivo no sube | TC-40, TC-71 | FE, E2E | G4 |
| US-02 | Título, descripción y hash asociados a C | TC-01, TC-60 | UC, E2E | G2, G4 |
| US-02 | Mismo hash dos veces misma cuenta rechazado con mensaje | TC-02, TC-74, TC-44 | UC, E2E, FE | G2, G4 |
| US-03 | Publicar sin declaración: botón deshabilitado | TC-73 | E2E | G4 |
| US-03 | Declaración + alcance de uso (IA sí/no) | TC-05, TC-06, TC-09, TC-60 | UC, E2E | G2, G4 |
| US-03 | Aviso "un hash no prueba autoría" | TC-52, TC-70, TC-73 | FE, E2E | G4 |
| US-04 | Precio > 0 genera v1 con hash condiciones+precio | TC-08, TC-41, TC-60 | UC, FE, E2E | G2, G4 |
| US-04 | Precio <= 0 o vacío rechazado | TC-10, TC-42, TC-43 | UC, FE | G2, G4 |
| US-04 | Cambio crea versión nueva; anterior no se modifica | TC-13, TC-24, TC-74 | UC, IC, E2E | G2, G4 |
| US-05 | Firma publica y aparece en listado con precio y versión | TC-08, TC-60, TC-73, TC-81 | UC, E2E, TN | G2, G3, G4 |
| US-05 | Firma rechazada: no aparece | TC-47, TC-65, TC-65b | FE, E2E, MAN | G4 |
| US-06 | Igual que US-01 con otra cuenta | TC-46, TC-60, TC-61 | FE, E2E, MAN | G4 |
| US-06 | Comprador = creador bloqueado con mensaje | TC-16, TC-49 | IC, FE | G2, G4 |
| US-07 | Ficha: título, creador, precio, alcance, declaración, versión | TC-56, TC-73, TC-28 | FE, E2E, UC | G2, G4 |
| US-08 | Aceptación "vN (hash)" habilita el pago | TC-50, TC-60 | FE, E2E | G4 |
| US-08 | Sin aceptación el pago está deshabilitado | TC-50 | FE | G4 |
| US-08 | Aceptación referencia versión + hash + precio mostrados | TC-41, TC-50, TC-19, TC-20 | FE, IC | G2, G4 |
| US-09 | Se transfiere el precio acordado a C y se confirma | TC-14, TC-60, TC-61, TC-82 | IC, E2E, MAN, TN | G2, G3, G4 |
| US-09 | Saldo de C sube exactamente el precio | TC-14, TC-82 | IC, TN | G2, G4 |
| US-09 | Saldo de B baja precio + fee de red | TC-82 | TN | G4 |
| US-09 | Sin mocks: el hash proviene de testnet | TC-93, TC-54, TC-81 | TN, FE | G3, G4 |
| US-10 | Licencia registrada: obra, comprador, versión, hash, precio | TC-14, TC-31, TC-82 | IC, TN | G2, G4 |
| US-10 | Pago y registro consistentes (sin licencia sin pago ni pago sin licencia) | TC-14, TC-23, TC-31, TC-82 | IC, TN | G2, G4 |
| US-10 | "tx" de la licencia (ledger; hash fuera del contrato) | TC-55, TC-69 | FE, E2E | G4 (QA-01) |
| US-11 | B ve su licencia con versión | TC-60, TC-68 | E2E | G4 |
| US-11 | C ve la venta con comprador y monto | TC-60, TC-68 | E2E | G4 |
| US-11 | Vistas coinciden con on-chain al recargar | TC-68 | E2E | G5 |
| US-12 | "Ver transacción" abre Expert testnet | TC-51, TC-69, TC-61 | FE, E2E, MAN | G4 |
| US-12 | El enlace contiene el hash exacto | TC-51, TC-69, TC-93 | FE, E2E, TN | G4 |
| US-13 | Compra con aceptación de v1 tras v2 falla o exige reaceptación | TC-17, TC-62, TC-84 | IC, E2E, TN | G2, G3, G4 |
| US-13 | Ningún cobro excede el precio aceptado | TC-19, TC-17, TC-84, TC-82 | IC, TN | G2, G4 |
| US-13 | UI informa "las condiciones cambiaron..." | TC-44, TC-50, TC-62 | FE, E2E | G4 |
| US-14 | El contrato rechaza la duplicada por clave explícita | TC-21, TC-22, TC-83 | IC, TN | G2, G3 |
| US-14 | Doble clic, doble envío o reenvío directo: una licencia, un cobro | TC-53, TC-63, TC-21, TC-83 | FE, E2E, IC, TN | G2, G4 |
| US-14 | Licencia adquirida no modificable ni sobrescribible | TC-24, TC-25 | IC, REV | G2 |
| US-15 | Informa el faltante; sin tx o falla sin licencia; no se pierde estado | TC-23, TC-23b, TC-45, TC-64, TC-86 | IC, FE, E2E, TN | G2, G4 |
| US-16 | "firma cancelada", sin licencia ni publicación, reintento posible | TC-47, TC-65, TC-65b | FE, E2E, MAN | G4 |
| US-17 | Tres avisos visibles en la UI | TC-52, TC-70 | FE, E2E | G4 |
| US-18 | Persona ajena completa el flujo, con registro | TC-90 | MAN | G5 |

Cobertura: US-01..US-18 = 18/18 con al menos un TC. Transversales: accesibilidad básica TC-72, errores de wallet y red TC-47/48/67, TTL TC-29/30/87, auth TC-04/07/26/27/85, regresión TC-91, escaneo TC-92, ensayo de demo TC-94.

## B. Reglas de integridad (CONTRACT-INTERFACE §7) -> TC negativos

| # | Regla | TC negativos (mínimo) | TC positivos/soporte | Nivel | Gate |
|---|---|---|---|---|---|
| 1 | Compra y transferencia atómicas | TC-23 (sin saldo: sin licencia, sin índices, sin evento, saldos intactos), TC-34, TC-86 | TC-14, TC-23b, TC-82 | IC, TN | G2, G3 |
| 2 | Precios enteros mínimos, > 0 | TC-10 (0, -1), TC-19 (0, -1 en `purchase`), TC-43 | TC-42 | UC, IC, FE | G2, G4 |
| 3 | Comprador fija versión, precio y hash | TC-17 (VersionMismatch), TC-18, TC-19 (PriceMismatch), TC-20 (TermsHashMismatch), TC-84 | TC-14, TC-50 | IC, TN | G2, G3 |
| 4 | Versiones nuevas no alteran licencias | TC-13 (Terms inmutable), TC-24 (licencia conserva v1, precio v1) | TC-22 | UC, IC | G2 |
| 5 | Anti duplicado | TC-21 (AlreadyLicensed, sin cobro), TC-63, TC-83 | TC-22 (v2 sí permitida) | IC, E2E, TN | G2, G3 |
| 6 | Licencias no se revocan | TC-25 (ninguna API de escritura/borrado), TC-24 (legible tras publicar) | `set_active(false)` P1: repetir TC-24 si se implementa | REV, IC | G2 |
| 7 | No afirmar autoría ni control de usos | TC-52, TC-70 (aviso visible, ausencia de lenguaje de "propiedad/prueba de autoría" en la UI: revisión de texto) | — | FE, E2E, REV | G4 |

Errores del contrato (§3) -> TC (lista v0.1; la vigente con 17 errores está en §E.5): 1 WorkNotFound (TC-06, 11, 15, 30); 2 LicenseNotFound (TC-23, 30); 3 DuplicateContent (TC-02); 4 InvalidPrice (TC-10); 5 ConsentRequired (TC-06, 09, 11); 6 NotOwner (TC-06, 07, 11); 7 NotPublished (TC-09, 15, 28); 8 WorkInactive (solo con `set_active`, P1: sin TC mientras no exista; ver QA-06); 9 SelfPurchase (TC-16); 10 VersionMismatch (TC-17, 18); 11 PriceMismatch (TC-19); 12 TermsHashMismatch (TC-20); 13 AlreadyLicensed (TC-21); 14 InvalidInput (TC-03, 11); 15 TooManyVersions (TC-12); 16 VersionNotFound (TC-28).

Invariantes DATA-MODEL §4: 1-6 en TC-31 (6 además en TC-14/TC-82).

## C. Defectos de testeabilidad (historias y arquitectura)

Severidad: Crítica/Alta/Media/Baja/Info. **No se encontraron defectos Críticos ni Altos.** Estado de todos: Abierto (este documento no corrige los artefactos revisados). Dueños: PR = product-research, SA = solution-architect, BC, FE, QA.

| ID | Sev | Dónde | Defecto | Impacto en pruebas | Dueño | Corrección sugerida |
|---|---|---|---|---|---|---|
| QA-01 | Media | US-10 ("tx"), US-12, ARCHITECTURE §3 nota | El hash de la tx de compra no está on-chain (la licencia guarda `ledger`) y se persiste en `localStorage` del comprador. El creador (otro navegador/dispositivo), el comprador tras limpiar storage, y cualquiera pasados ~7 días (retención de `getEvents` [E]) no tienen el hash: "cualquiera de las partes pulsa ver transacción" (US-12) no es satisfacible en esos casos | TC-55, TC-68, TC-69 no pueden verificar el enlace del creador sin una fuente de hash | SA, FE | Definir fuente de hash: `getEvents` por contract id/topic (`license_purchased`) dentro de la ventana, más fallback al enlace de Expert del contrato; PR acota US-10/US-12 ("tx" = ledger + hash obtenido de eventos) |
| QA-02 | Media | ARCHITECTURE §1, §6 (wallet) | No hay hook de testeabilidad para firmar sin extensión; sin él, el E2E con wallets no es automatizable y la regresión E2E depende de una persona | TEST-STRATEGY §3.5; TC-60, 62..65 | FE (con SA) | Adaptador de wallet inyectable solo en build de prueba, que rechaza passphrase != testnet; `data-testid` estables; sin secretos en el bundle |
| QA-03 | Media | CONTRACT-INTERFACE §3 (nota US-15), US-15 | No se define cómo distinguir "fondos insuficientes" de otros fallos de simulación (error del SAC) ni qué margen usa el precheck (fee de red, rent y reserva mínima de cuenta del SAC nativo). Riesgo de falso positivo/negativo en el mensaje y de un "saldo justo" que falle | TC-23, TC-44, TC-45, TC-64, TC-86 | SA, FE | Especificar el criterio de detección (código/diagnóstico del SAC) y la fórmula del precheck `price + fee + reserva`; BC/QA confirman con TC-86 |
| QA-04 | Baja | US-14, US-15 ("no se cobra") | Ambiguo respecto del fee de red: una tx aplicada que falla cobra fee; solo la simulación fallida no cuesta nada | Oráculos de saldo de TC-83/84/86 | PR | Redactar: "no se transfiere el precio ni se crea licencia; solo puede cobrarse el fee de red si la tx se aplicó" |
| QA-05 | Baja | US-09 ("menos comisión si el contrato la define") vs CONTRACT-INTERFACE §8.3 | v0.1 no tiene comisión; el criterio deja oráculo abierto | TC-14/TC-82 usan `ΔA == +price` exacto | PR | Fijar en US-09: sin comisión en P0; saldo de C sube exactamente el precio |
| QA-06 | Baja | CONTRACT-INTERFACE §8.2 ("los 16 errores alcanzables") y §5 | `WorkInactive` solo es alcanzable con `set_active` (P1); `VersionNotFound` en `purchase` es inalcanzable (solo por `get_terms`); no se define `get_terms` para `version = 0` o > `current_version` | TC-28; cobertura "16 errores" no verificable en P0 | SA | Corregir a 15 alcanzables sin P1 (o declarar `WorkInactive` fuera de G2); definir `get_terms(…, 0)` |
| QA-07 | Media | CONTRACT-INTERFACE §5 `list_listings` | `limit > 50` indefinido (clamp, panic o error; devuelve `Vec`, no `Result`); `start = 0` (ids desde 1) y huecos sin definir; sin paginación declarada de cara al FE | TC-28 no tiene oráculo para `limit=60` | SA | Definir comportamiento (clamp a 50 recomendado) en v0.1.1 **antes** de que BC implemente (interfaz congelada para Inc 1) |
| QA-08 | Media | `Listing{work, terms}`, `declare_consent` repetible | Tras re-declarar consentimiento, `work.consent_ai_training_allowed` (v0.2.1) puede diferir de `terms.ai_training_allowed` de la versión vigente; US-07 pide mostrar "alcance de uso" sin decir de dónde | TC-56 | SA, FE | Definir que la UI y las pruebas usan `terms.ai_training_allowed` de la versión vigente (la licencia copia ese valor) |
| QA-09 | Info | US-13 vs diseño | `PriceMismatch` y `TermsHashMismatch` no son alcanzables por la UI (el precio solo cambia con una versión nueva, que dispara `VersionMismatch`): solo se prueban directo contra el contrato | TC-19, TC-20, TC-84 son UC/IC/TN, no E2E | QA | Sin acción de diseño; documentado |
| QA-10 | Media | CONTRACT-INTERFACE §5.1 [H] | La cadena de auth buyer -> contrato -> SAC (la firma de B cubre la sub-invocación `transfer`) está marcada como hipótesis y la skill es de SDK 29 | Riesgo de que TC-26/TC-27(d) o TC-82 fallen en G2/G3 | BC | Cubierto por TC-26, TC-27 y confirmación real TC-82/TC-85; no avanzar G2 sin ellos |
| QA-11 | Baja | ARCHITECTURE §1, SETUP §4 | SAC de XLM `CDLZFC3S...GYSC` "derivado localmente, falta confirmar on-chain" | TC-80 | BC | Confirmar en TC-80 y registrar en `testnet.json` |
| QA-12 | Baja | DATA-MODEL §3 | Límites de TTL de testnet no verificados (90 días vs `max_entry_ttl`); comandos y API `get_ttl` en testutils son [H] | TC-29, TC-87 | BC | Verificar en TC-87; ajustar `TTL_EXTEND_TO` si hace falta |
| QA-13 | Baja | US-18 | No define qué es "completar el flujo", ni el formato del registro, ni el alta/fondeo del tester | TC-90 | PR, QA | Definido por QA en TEST-STRATEGY §6; PR confirma |
| QA-14 | Baja | QUALITY-GATES G4 ("accesibilidad básica") | Sin criterio medible en historias | TC-72 | QA, PR | Propuesta: 0 violaciones Critical/Serious de axe-core, flujo operable por teclado, labels y `aria-live` en errores. Requiere `@axe-core/playwright` como dependencia de `e2e/` (dueño QA) |
| QA-15 | Info | Diseño | La unicidad `(owner, hash)` y el estado persistente en testnet hacen los E2E no idempotentes si se reutiliza el archivo; testnet puede resetearse | TC-60..TC-74 | QA | Archivos aleatorios por corrida, cuentas fondeadas con antelación, TC-88 |

## D. Dependencias y condiciones del veredicto

- Condiciones recomendadas antes de que BC inicie el Inc 1: resolver QA-06 y QA-07 en una v0.1.1 (afectan la interfaz). Antes de G4: QA-01, QA-02, QA-03, QA-08. Ninguna bloquea el veredicto QA de **diseño** de G1.
- Este veredicto no cubre SEC (threat model) ni el estado del entorno (Rust, Stellar CLI), que G1 evalúa por separado.
- P1 (US-20..US-23) fuera del alcance de esta matriz; si se implementa `set_active`, agregar TC para regla 6 y `WorkInactive`.

## C-bis. Estado de los defectos de testeabilidad tras interfaz v0.2 y PR-03 (INC1-QA-01)

Solo se reclasifica lo que los artefactos ya corrigieron (revisado leyendo `CONTRACT-INTERFACE.md` v0.2 y `USER-STORIES.md`); la verificación en código llega en INC1-QA-02 y G3/G4.

| ID | Estado | Base |
|---|---|---|
| QA-01 | Cerrado en diseño; verificación pendiente (TC-82, TC-69) | §10.4 (eventos + `License.ledger`), US-10/US-12 acotadas |
| QA-03 | Cerrado en diseño; verificación pendiente (TC-86, TC-112) | §10.3 fórmula `price+fee+RESERVE_MARGIN` y detección por emisor; el código real del SAC sigue [H] |
| QA-04 | Cerrado | US-14/US-15: fee solo si la tx se aplicó; ΔB == 0 si falla en simulación (oráculos de TC-23, 83, 84, 86 alineados) |
| QA-05 | Cerrado | US-09: sin comisión en P0, ΔA == +price (TC-14, TC-82 alineados) |
| QA-06 | Cerrado en diseño | §8.2: 16 errores alcanzables, `get_terms` definido (TC-111); `WorkInactive` fuera de Inc 1 |
| QA-07 | Cerrado en diseño | §5.2 clamp a `MAX_PAGE=20` (TC-103..106) |
| QA-08 | Cerrado en diseño (v0.2.1) | §10.5 fuente = `terms.ai_training_allowed`; `Work.consent_declared_at`/`consent_ai_training_allowed` son informativos (TC-05, 56, 110, 115 alineados) |
| QA-10 | Abierto (hipótesis) | Cadena de auth buyer -> SAC: TC-26, TC-27(d), TC-125 en INC1-QA-02 y TC-82/85 en G3 |
| QA-14 | **Cerrado: criterio confirmado por QA** | TC-72: 0 violaciones axe `critical`/`serious` con tags WCAG 2.0/2.1 A y AA en cada pantalla del flujo, teclado y `aria-live`. Pendiente de PR: quitar "propuesta, a confirmar" del texto de US-17; QA agrega `@axe-core/playwright` a `e2e/` |
| QA-02, 09, 11, 12, 13, 15 | Sin cambio | No dependen de v0.2 |

## E. Cobertura Inc 1: clasificación de aplicabilidad y matriz TC -> test Rust esperado

Estado tras la revalidacion INC1-QA-04 (2026-11-27, `cargo test --workspace`: **75 passed / 0 failed / 0 ignored**; `lib.rs` sin cambios, `test.rs` sha256 `b4e8ea2d...e9be`): **PASS 62** (54 completos + 8 parciales), **FAIL 0**, **BLOCKED 0**, **NOT RUN 1** (TC-124, limitacion del test env, cubierta en TN TC-87). Antes (INC1-QA-02, 59 tests): PASS 54, NOT RUN 9. Los nombres de test son los **reales** de `contracts/license-registry/src/test.rs` (`modulo::test`). "PASS (parcial)" = el test pasa pero no cubre todos los pasos del TC (nota e ID de defecto). Evidencia: `INC1-TEST-REPORT.md` (la salida de `cargo test` es unica para toda la suite).

### E.1 Aplicables al contrato en el Inc 1 (63): UC / IC / REV

| TC | Prio | Nivel | Test Rust real (mapeo INC1-QA-02) | Notas | Estado |
|---|---|---|---|---|---|
| TC-01 | C | UC | register::valid_registration_stores_work_index_and_event | campos nuevos `owner_seq`, evento. | PASS |
| TC-02 | C | UC | register::duplicate_content_same_owner_rejected_other_owner_allowed |  | PASS |
| TC-03 | A | UC | register::invalid_inputs_rejected, register::boundary_lengths_accepted | bytes, multibyte, hash cero. falta multibyte; I1-QA-10 | PASS (parcial) |
| TC-04 | C | UC | auth::register_work_requires_exact_owner_auth | sin auth, auth de X y auth exacta; error exacto `Error(Context, InvalidAction)`. Revalidado INC1-QA-04 | PASS |
| TC-05 | A | UC | consent::declare_consent_by_owner_and_event, consent::consent_is_repeatable |  | PASS |
| TC-06 | C | UC | consent::rights_not_declared_rejected, consent::consent_unknown_work, consent::third_party_cannot_declare_consent | 5, 1, 6. | PASS |
| TC-07 | C | UC | auth::publish_terms_requires_exact_owner_auth, auth::declare_consent_requires_exact_owner_auth, consent::third_party_cannot_declare_consent, publish::only_owner_can_publish | auth de X y exacta, error exacto, estado intacto; (c) `NotOwner`. Revalidado INC1-QA-04 | PASS |
| TC-08 | C | UC | publish::publish_v1_v2_with_snapshot_event_and_listing | con `expected_version`. | PASS |
| TC-09 | C | UC | publish::publish_requires_work_and_consent | codigo 5 exacto; no-efecto no verificado; I1-QA-05 | PASS (parcial) |
| TC-10 | C | UC | publish::price_must_be_positive | 0, -1, MIN, 1, MAX. | PASS |
| TC-11 | A | UC | gaps::tc11_publish_terms_validation_order | precedencias NotOwner, WorkNotFound, ConsentRequired, InvalidPrice, InvalidInput con no-efecto. Revalidado INC1-QA-04 | PASS |
| TC-12 | A | UC | publish::too_many_versions |  | PASS |
| TC-13 | C | UC | publish::publish_v1_v2_with_snapshot_event_and_listing, purchase::previous_licenses_immutable_after_new_version |  | PASS |
| TC-14 | C | IC | purchase::valid_purchase_pays_exact_amount_and_stores_license | ΔA == +P, ΔB == -P. saldos A, B y contrato (0) exactos | PASS |
| TC-15 | C | IC | purchase::self_purchase_not_published_and_unknown_work | caso (b) consentimiento sin publicar no distinto; I1-QA-05 | PASS (parcial) |
| TC-16 | C | IC | purchase::self_purchase_not_published_and_unknown_work, gaps::tc117_purchase_validation_order | precedencia (b) SelfPurchase antes de VersionMismatch cubierta en `tc117`. Revalidado INC1-QA-04 | PASS |
| TC-17 | C | IC | purchase::new_version_after_buyer_accepted_v1_gives_version_mismatch |  | PASS |
| TC-18 | A | IC | purchase::wrong_price_version_hash_rejected_without_charge |  | PASS |
| TC-19 | C | IC | purchase::wrong_price_version_hash_rejected_without_charge | P±1, 0, -1. P-1, P+1, 0, -1, -P | PASS |
| TC-20 | C | IC | purchase::wrong_price_version_hash_rejected_without_charge | falta 1 bit y ceros (sonda QA: ceros ok); I1-QA-05 | PASS (parcial) |
| TC-21 | C | IC | purchase::duplicate_purchase_rejected_but_new_version_allowed |  | PASS |
| TC-22 | C | IC | purchase::duplicate_purchase_rejected_but_new_version_allowed |  | PASS |
| TC-23 | C | IC | gaps::purchase_without_funds_fails_with_same_error_as_direct_sac_transfer, purchase::insufficient_funds_fails_without_license_or_balance_change | error de `purchase` == error del `transfer` directo (oraculo reescrito); sin licencia, saldos y evento intactos. Revalidado INC1-QA-04 | PASS |
| TC-23b | A | IC | purchase::failed_purchase_leaves_counters_aligned_for_next_one, purchase::auth_subject_is_buyer_with_transfer_sub_invocation | saldo exacto P -> B queda en 0 | PASS |
| TC-24 | C | IC | purchase::previous_licenses_immutable_after_new_version |  | PASS |
| TC-25 | C | REV | REV `lib.rs` | checklist §5. `License` solo se escribe en `lib.rs:449` (`purchase`), `Terms` solo en `lib.rs:375` (`publish_terms`); sin `remove(` | PASS |
| TC-26 | C | IC | auth::purchase_with_exact_tree_including_sac_transfer_succeeds | Auth NM. | PASS |
| TC-27 | C | IC | auth::purchase_signed_by_someone_else_is_rejected, auth::purchase_without_any_auth_is_rejected_with_auth_error, auth::purchase_auth_bound_to_work_id, auth::purchase_auth_bound_to_expected_price, auth::purchase_without_sac_sub_invocation_auth_is_rejected, auth::purchase_signed_only_by_owner_is_rejected | (a)-(d) con error de auth exacto y no-efecto; (c) caso limpio por `work_id` y por precio (auth antes que validacion). Revalidado INC1-QA-04 | PASS |
| TC-28 | A | UC | publish::get_terms_bounds_and_listing_errors, register::get_work_not_found, init::constructor_stores_config_and_zero_counters, pagination::list_listings_* |  | PASS |
| TC-29 | A | UC | ttl::writes_extend_ttl_to_90_days, ttl::subsequent_writes_re_extend_when_below_threshold, ttl::extend_is_noop_above_threshold, ttl::queries_do_not_extend_ttl, ttl::bump_instance_extends_instance | [H] API `get_ttl`. | PASS |
| TC-30 | A | UC | ttl::bump_unknown_entries_fail |  | PASS |
| TC-31 | C | IC | gaps::tc31_full_invariant_sequence, purchase::data_model_invariants_hold_after_several_purchases | 3 obras, 3 versiones, re-declaraciones, 5 compras invalidas y duplicada, bump; invariantes 1-9 y conservacion de saldos tras cada fase. Revalidado INC1-QA-04 | PASS |
| TC-32 | A | UC | init::constructor_stores_config_and_zero_counters, init::constructor_accepts_no_admin, init::constructor_cannot_be_called_again |  | PASS |
| TC-33 | A | UC | register::valid_registration_*, consent::declare_consent_by_owner_and_event, publish::publish_v1_v2_*, purchase::valid_purchase_* | orden de topics. esperado construido con las mismas structs del contrato (no independiente); I1-QA-09 | PASS (parcial) |
| TC-34 | A | IC | gaps::purchase_at_i128_max_price_fails_cleanly_for_lack_of_funds | error == error del SAC directo, saldos y contadores intactos. Revalidado INC1-QA-04 | PASS |
| TC-100 | C | UC | publish::stale_version_rejected_and_does_not_consume_version | falta `u32::MAX`, `get_terms(1,2)`, evento; I1-QA-10 | PASS (parcial) |
| TC-101 | C | UC | publish::stale_version_rejected_and_does_not_consume_version |  | PASS |
| TC-102 | A | UC | gaps::tc102_stale_version_is_the_last_validation | TooManyVersions antes de StaleVersion (33, 99, 1, 0), InvalidPrice, InvalidInput, ConsentRequired y por ultimo StaleVersion. Revalidado INC1-QA-04 | PASS |
| TC-103 | A | UC | pagination::works_of_owner_limit_clamp_and_ranges, pagination::licenses_indexes_paginate_and_clamp | 3 índices. | PASS |
| TC-104 | A | UC | pagination::works_of_owner_limit_clamp_and_ranges, pagination::licenses_indexes_paginate_and_clamp |  | PASS |
| TC-105 | A | UC | pagination::works_of_owner_limit_clamp_and_ranges, pagination::licenses_indexes_paginate_and_clamp |  | PASS |
| TC-106 | A | UC | pagination::list_listings_skips_gaps_and_handles_start_zero, pagination::list_listings_clamps_to_20 |  | PASS |
| TC-107 | A | UC | register::*, purchase::*, pagination::* |  | PASS |
| TC-108 | C | UC | register::valid_registration_*, register::duplicate_content_*, purchase::data_model_invariants_* |  | PASS |
| TC-109 | C | IC | purchase::duplicate_purchase_rejected_but_new_version_allowed, purchase::data_model_invariants_hold_after_several_purchases |  | PASS |
| TC-110 | C | IC | gaps::license_copies_ai_flag_and_declared_at_from_accepted_version_not_from_work, purchase::valid_purchase_pays_exact_amount_and_stores_license | t1<t2<t3, re-declaracion sin v2, compra de v1: licencia ai=true y declared_at=t1 con `Work` en t2/false. Mutantes M1 y M2 mueren. No asierta la v2/licencia 2 (menor). Revalidado INC1-QA-04 | PASS |
| TC-111 | A | UC | publish::get_terms_bounds_and_listing_errors |  | PASS |
| TC-112 | C | IC | gaps::purchase_without_funds_fails_with_same_error_as_direct_sac_transfer, purchase::insufficient_funds_error_code_observed_in_test_env, purchase::new_version_after_buyer_accepted_v1_gives_version_mismatch | igualdad asertada, colision #10 observada y documentada; control VersionMismatch con fondos. Revalidado INC1-QA-04 | PASS |
| TC-113 | A | UC | ttl::bump_work_extends_work_terms_and_index_entries, ttl::bump_license_extends_license_and_index_entries, ttl::bump_work_without_versions_or_licenses_succeeds | [H] API `get_ttl`. `bump_work` no verifica `WorkLicenseCount`; `bump_license` sin auth no probado; I1-QA-10 | PASS (parcial) |
| TC-114 | A | IC | gaps::tc114_purchase_touches_constant_number_of_entries | `cost_estimate().resources()`: (lecturas, escrituras) identicas con 0, 10 y 50 licencias previas. Revalidado INC1-QA-04 | PASS |
| TC-115 | C | UC | consent::rights_not_declared_preserves_previous_consent, consent::consent_is_repeatable |  | PASS |
| TC-116 | C | IC | purchase::failed_purchase_leaves_counters_aligned_for_next_one |  | PASS |
| TC-117 | A | IC | gaps::tc117_purchase_validation_order | casos (a)-(f) y (b2) con no-efecto y sin cobro. Revalidado INC1-QA-04 | PASS |
| TC-118 | A | UC | gaps::tc118_register_work_validation_order | InvalidInput antes de DuplicateContent. Revalidado INC1-QA-04 | PASS |
| TC-119 | A | UC | publish::invalid_hash_and_uri_rejected | falta titulo/descripcion vacios (sonda QA: aceptados); I1-QA-10 | PASS (parcial) |
| TC-120 | C | IC | auth::replay_with_identical_auth_is_rejected_without_second_charge, purchase::duplicate_purchase_rejected_but_new_version_allowed | auth identica reinstalada -> `AlreadyLicensed` exacto, sin segundo cobro; sin reinstalar -> falla (solo `is_err()`, informativo). Revalidado INC1-QA-04 | PASS |
| TC-121 | A | REV | REV `lib.rs`, `Cargo.toml` | `overflow-checks = true` (Cargo.toml:10); `checked_add`+`expect` en lib.rs:190, 297, 459, 465; `saturating_add` solo en 224 y 584 | PASS |
| TC-122 | A | REV | REV `lib.rs` | `admin` solo en `Config`, constructor y getter (lib.rs:652); ninguna auth ni poder de admin | PASS |
| TC-123 | C | REV | REV `lib.rs` + `stellar contract build` | 24 funciones con la firma de §5, constantes §1, errores 1..17, tipos §2, eventos §4 | PASS |
| TC-124 | A | UC | (sin test: limitacion del test env, `test.rs:1333-1336`) | [H] posible limitación del test env. se cubre en TN (TC-87); I1-QA-08 | NOT RUN |
| TC-125 | C | IC | auth::transfer_destination_and_amount_are_covered_by_buyer_auth | destino X, P-1, P+1 -> error de auth exacto, saldos de B/A/X intactos; la correcta cobra exactamente P. Mutantes M4/M5 mueren. Revalidado INC1-QA-04 | PASS |
| TC-126 | C | IC | purchase::duplicate_purchase_rejected_but_new_version_allowed |  | PASS |
| TC-127 | A | UC | gaps::tc127_work_immutable_fields_never_change | `Work` completo comparado tras cada operacion, compra, bump y rechazos. Revalidado INC1-QA-04 | PASS |

Conteo: UC 34, IC 25, REV 4; prioridad C 35, A 28.

### E.2 No aplican al Inc 1 (48): NOT RUN en este incremento

| Grupo | TC | Nivel | Gate donde corren | Estado |
|---|---|---|---|---|
| Frontend (Vitest) | TC-40..TC-56 (17) | FE | G4 | NOT RUN (fuera de Inc 1) |
| E2E y manual | TC-60..TC-64, TC-65, TC-65b, TC-66, TC-66b, TC-67..TC-74 (17) | E2E / MAN | G4, G5 | NOT RUN (fuera de Inc 1) |
| Testnet | TC-80..TC-88 (9) | TN | G3, G4, G5 | NOT RUN (fuera de Inc 1; el deploy y las txs reales no son parte de INC1-QA-02) |
| Proceso y transversales | TC-90..TC-94 (5): MAN (TC-90, TC-94), REV de repo final (TC-91, TC-92), TN (TC-93) | MAN / REV / TN | G5 | NOT RUN (fuera de Inc 1) |

### E.3 Prioridad financiera, de autorización e integridad (orden de ejecución en INC1-QA-02)

1. **Financiero (reglas 1, 2, 3, 5):** TC-14, 23, 116, 19, 17, 20, 21, 125, 34, 10.
2. **Autorización (C1, C2, C8):** TC-04, 07, 26, 27, 120, 125 (todos sin `mock_all_auths`).
3. **Integridad (reglas 4, 6; invariantes):** TC-13, 24, 25, 31, 100, 101, 108, 109, 110, 115, 127.
4. **Resto de prioridad C, luego A** (paginación, TTL, eventos, órdenes de validación).

### E.4 Controles SEC del threat model (§7) aplicables al contrato -> TC

| Control | TC | Control | TC |
|---|---|---|---|
| C1 auth del titular (NM) | TC-04, 07 | C10 hash duplicado | TC-02, 118 |
| C2 cadena buyer -> SAC (NM) | TC-26, 27, 125 | C11 límites de input | TC-03, 119 |
| C3 atomicidad | TC-23, 116 | C12 tope de versiones y `expected_version` | TC-12, 100, 101, 102 |
| C4 cobro exacto | TC-10, 19, 34, 125 | C13 peor caso de índices | TC-114, 106 (y TN) |
| C5 vinculación | TC-17, 19, 20 | C14 TTL/archivado | TC-29, 113, 124 (y TN TC-87) |
| C6 inmutabilidad | TC-13, 24, 25, 127 | C15 eventos | TC-33 |
| C7 anti duplicado | TC-21, 22, 126 | C16 overflow | TC-121, 34 |
| C8 replay | TC-120 (replay de tx solo en TN, TC-83) | C17 sin poderes de admin | TC-122 |
| C9 autocompra/consentimiento | TC-06, 09, 16, 115 | C18..C22 | no aplican al contrato (C22: `cargo audit` si hay herramienta; checklist §10) |

### E.5 Errores de `Error` (§3) -> TC

1 WorkNotFound: TC-06, 11, 15, 111. 2 LicenseNotFound: TC-23, 30. 3 DuplicateContent: TC-02, 118, 124. 4 InvalidPrice: TC-10, 11, 102. 5 ConsentRequired: TC-06, 09, 11, 115. 6 NotOwner: TC-06, 07, 11. 7 NotPublished: TC-09, 15, 117. 8 WorkInactive: **fuera de Inc 1** (solo con `set_active`, P1). 9 SelfPurchase: TC-16, 117. 10 VersionMismatch: TC-17, 18, 112. 11 PriceMismatch: TC-19, 117. 12 TermsHashMismatch: TC-20, 117. 13 AlreadyLicensed: TC-21, 117, 120. 14 InvalidInput: TC-03, 11, 102, 119. 15 TooManyVersions: TC-12, 102. 16 VersionNotFound: TC-28, 111. 17 StaleVersion: TC-100, 101, 102. Alcanzables en Inc 1: 16 de 17 (todos salvo WorkInactive).

## F. Estado tras INC1-QA-02 (2026-11-27)

Veredicto QA para G2 en INC1-QA-02: **NO-GO** (superado por la revalidacion INC1-QA-04, ver al final: **GO**) (detalle y evidencia en `INC1-TEST-REPORT.md`). El codigo del contrato no mostro defectos funcionales: los NO-GO son de **cobertura de pruebas** en TC de prioridad C.

| ID | Estado | Base |
|---|---|---|
| QA-10 | Confirmado en test env (simulado), pendiente en red | `auth::purchase_with_exact_tree_including_sac_transfer_succeeds` pasa solo con `sub_invokes=[transfer(B,A,P)]`; sin la sub-invocacion falla. Confirmacion real: TC-82/85 en G3 |
| QA-03 | Observacion registrada | Test env (SDK 30.0.0): el transfer del SAC sin fondos devuelve `Error(Contract, #10)` y `try_purchase` lo entrega como `Err(Ok(VersionMismatch))`: colision confirmada, indistinguible por tipo; el FE debe decodificar por emisor (TC-44). El emisor real en red sigue en TC-86 |
| QA-12 | Parcial | `TTL_EXTEND_TO <= env.ledger().get().max_entry_ttl` en test env; `max_entry_ttl` de testnet sigue pendiente (TC-87) |

### Defectos Inc 1 (I1-QA-nn)

| ID | Sev | TC | Defecto | Dueno | Bloquea G2 |
|---|---|---|---|---|---|
| I1-QA-01 | Alta | TC-125 (C) | Sin test del destino y monto del `transfer` (sub-invocacion con otro destino, P-1, P+1) | BC | Si |
| I1-QA-02 | Alta | TC-110 (C), TC-14 | La licencia copia `ai_training_allowed`/`consent_declared_at` de la version aceptada: mutantes que copian de `Work` sobreviven (59/59 verdes) | BC | Si |
| I1-QA-03 | Alta | TC-27(c), 04, 07(b), 120 (C) | Oraculos de auth debiles: `is_err()` sin distinguir el tipo de fallo; (c) ambiguo; faltan variantes NM de register/publish y replay | BC | Si |
| I1-QA-04 | Media | TC-31 (C) | Secuencia de invariantes reducida | BC | No (corregir en la misma ronda) |
| I1-QA-05 | Media | TC-09, 15, 16, 20, 100 (C) | Parciales menores: no-efecto, precedencias, casos de borde | BC | No |
| I1-QA-06 | Media | TC-23, 112 (C) | Oraculo del TC erroneo (colision #10) y test que solo afirma `is_err()`; observacion no aserta | QA (TC) / BC (test) | No |
| I1-QA-07 | Media | TC-11, 102, 117, 118 (A) | Orden de validacion sin test (sonda QA: correcto) | BC | No (antes de G5) |
| I1-QA-08 | Media | TC-34, 114, 124, 127 (A) | Sin test: `i128::MAX`, coste constante, archivado (limitacion), inmutabilidad de `Work` | BC | No (antes de G5) |
| I1-QA-09 | Baja | TC-33 (A) | Eventos con esperado derivado de las mismas structs; no-emision en rechazos/bump/consultas no asertada | BC | No |
| I1-QA-10 | Baja | TC-03, 100, 107, 113, 119 (A) | Casos de borde menores | BC | No |

### Asignación del ORC a BC, ronda 1 (INC1-QA-03)

- **Obligatorios:** I1-QA-01, I1-QA-02, I1-QA-03, I1-SEC-02 y los Medios I1-QA-04, I1-QA-06 (lado BC), I1-QA-07, I1-QA-08 (TC-124 queda como limitación del test env, cubierta en TN TC-87; TC-114 solo si es barato).
- **Opcionales:** I1-QA-05, I1-QA-10 (e I1-QA-09 sin asignar: Baja).
- **I1-QA-06 (lado QA) cerrado en documentación:** oráculo de TC-23 y TC-112 reescrito en `TEST-CASES.md`: el error de `purchase` sin fondos debe ser igual al del `transfer` directo del SAC; el número no se fija como verdad de red; el emisor real queda en TC-86. El lado BC (aserción en el test) sigue abierto.
- Revalidación pendiente: re-run de la suite y mutantes M1, M2, M3 cuando BC termine.

## G. Revalidacion INC1-QA-04 (2026-11-27): estado de los defectos

| ID | Estado | Motivo |
|---|---|---|
| I1-QA-01 | **Cerrado** | `auth::transfer_destination_and_amount_are_covered_by_buyer_auth`; mutantes M4 (destino = comprador) y M5 (monto - 1) mueren |
| I1-QA-02 | **Cerrado** | `gaps::license_copies_ai_flag_and_declared_at_from_accepted_version_not_from_work`; M1 y M2 mueren (1 test falla cada uno) |
| I1-QA-03 | **Cerrado** | auth exacta `Error(Context, InvalidAction)` en todos los negativos; caso limpio por work_id y precio; `OpenToken` aisla `buyer.require_auth()`; M3 muere por 24 tests, incluidos 3 negativos (`purchase_requires_buyer_auth_by_itself_even_if_token_does_not`, `purchase_auth_bound_to_work_id`, `purchase_auth_bound_to_expected_price`) |
| I1-QA-04 | **Cerrado** | `gaps::tc31_full_invariant_sequence` |
| I1-QA-05 | Abierto (Media, opcional) | TC-09 sin no-efecto, TC-15(b), TC-20 sin 1 bit/ceros, TC-100 sin `u32::MAX`/evento. TC-16 cubierto en `tc117` |
| I1-QA-06 | **Cerrado** | oraculo reescrito (INC1-QA-03) y `gaps::purchase_without_funds_fails_with_same_error_as_direct_sac_transfer` |
| I1-QA-07 | **Cerrado** | `gaps::tc11`, `tc102`, `tc117`, `tc118` |
| I1-QA-08 | **Cerrado** con una limitacion | TC-34, 114, 127 con test; TC-124 sigue NOT RUN (limitacion del test env, TN TC-87) |
| I1-QA-09 | Abierto (Baja, sin asignar) | eventos con esperado derivado de las mismas structs |
| I1-QA-10 | Abierto (Baja, opcional) | TC-03 multibyte, TC-119 vacios, TC-113 (`WorkLicenseCount`, `bump_license` sin auth), TC-107 |

Veredicto QA G2: **GO** (ver `INC1-TEST-REPORT.md` §9). Condicion externa: SEC GO.

## H. Estado tras INC2-QA-01 (2026-11-27, testnet, G3 lado QA)

Detalle y evidencia: `docs/qa/INC2-TESTNET-REPORT.md` y `docs/qa/evidence/G3/`. Veredicto QA para G3: **GO** con condiciones.

| TC | Estado | Evidencia / nota |
|---|---|---|
| TC-80 | PASS | `payment_token == CDLZFC3S...GYSC`, `interface_version == 2`, wasm hash de la instancia == aprobado `5ca0cdbf...00f0` (RPC `getLedgerEntries` + CLI) |
| TC-81 | PASS (parcial en `bump_*`) | `register_work`, `declare_consent`, `publish_terms`, `purchase` confirmadas (hashes de BC, verificados por RPC y Expert API); `get_listing` y `bump_license` OK; `bump_instance`/`bump_work` enviados: NOT RUN (`bump_work` solo simulado) |
| TC-82 | PASS | Compra v1 y compra v2 conciliadas al stroop: `dA == +P`, `dB == -(P + fee_charged)`; `price_paid`, `ledger` y evento con el `txHash` coinciden |
| TC-83 | PASS con matiz | `AlreadyLicensed` (#13) probado sobre v2 (sin tx, saldos intactos). Sobre v1 no es alcanzable: v2 quedó vigente por el incidente documentado, y la simulación da #10 |
| TC-84 | PASS | #10, #11, #12 y #17 rechazados por simulación con emisor HM; sin licencia nueva, saldos intactos |
| TC-85 | PASS | Auth ajena rechazada **on-chain** (`Error(Auth, InvalidAction)`, tx FAILED) en `declare_consent`, `publish_terms` y `purchase`; NotOwner #6 por simulación. Hallazgo: el CLI auto-firma con identidades locales (QA-D-01) |
| TC-86 | PARCIAL | Insuficiente: `Error(Contract, #10)` emitido por el SAC confirmado y distinguible por `contract_id` (hipótesis [H] confirmada). Subcasos de saldo exacto P y `P+fee+RESERVE_MARGIN-1`: NOT RUN (pasan a G4) |
| TC-87 | PARCIAL | `max_entry_ttl` 3 110 400 >= `TTL_EXTEND_TO` 1 555 200; `liveUntil` leído; `bump_license` enviado sin cambio (no-op sobre el umbral, comportamiento esperado de `extend_ttl`); aumento de `liveUntil` no observable hoy; `restore` documentado, no ejecutado |
| TC-88 | NOT RUN | No se despliegan contratos nuevos en esta tarea |
| TC-93 | NOT RUN | Requiere la UI (G4); los hashes de este reporte sí resuelven en RPC y Expert |
| TC-120 | PASS (parte TN) | Reenvío del XDR firmado no se reaplica (RPC `TRY_AGAIN_LATER`, CLI devuelve la tx original); sin segunda licencia ni cobro. No se observó el literal `txBadSeq` |
| TC-124 | NOT RUN | Archivado real no alcanzable hoy (TTL ~90 días); procedimiento `stellar contract restore` documentado en el reporte |

QA-03: **cerrado con evidencia en testnet** (regla por emisor del diagnostic event). QA-10: cadena de auth buyer -> SAC confirmada en red (compra v1 y v2 con transfer del SAC en la misma tx). QA-11: SAC confirmado on-chain. QA-12: `max_entry_ttl` verificado; la extensión de `liveUntil` sigue pendiente.

## I. Inc 3 (INC3-QA-01, preparacion: 2026-11-27)

Plan: INC3-TEST-PLAN.md. Base: e2e/ (Playwright) y scripts/qa/. **Ningun escenario del Inc 3 se ejecuto contra la app**: todo es Pendiente salvo lo indicado. Tipos: MOCK, REAL-AUTO, MANUAL (Freighter).

| US / TC | Escenarios Inc 3 | Tipo | Estado |
|---|---|---|---|
| US-01, TC-46/60/61/66/66b | S3-W-01..W-09, S3-W-10..13 | MOCK, REAL-AUTO, MANUAL | Pendiente (FE-02) |
| US-02, TC-40/71/74 | S3-R-01..R-05 | MOCK, MANUAL | Pendiente |
| US-03, US-17, TC-52/70/73 | S3-C-01..C-03, S3-P-05 | MOCK | Pendiente |
| US-04/05, TC-42/43/100 | S3-P-01..P-04, S3-M-01..M-05 | MOCK, REAL-AUTO | Pendiente |
| US-07/08, TC-41/50/56 | S3-T-01..T-07 | MOCK, REAL-AUTO | Pendiente |
| US-09/10, TC-60/61/82/93 | S3-B-01, S3-B-16 | MOCK, MANUAL | Pendiente (conciliacion con reconcile-purchase.mjs) |
| US-13, TC-17/19/20/62/84 | S3-B-05..B-08 | MOCK | Pendiente |
| US-14, TC-21/53/63/83 | S3-B-09, B-11, B-18 | MOCK, MANUAL | Pendiente |
| US-15, TC-45/64/86 | S3-B-03, B-04, B-14, B-19, B-20 | MOCK, MANUAL | Pendiente. **TC-86 sigue PARCIAL**: el subcaso de saldo exacto (P+fee+RESERVE_MARGIN-1) se cubre con S3-B-04 (mock) y S3-B-19 (manual, saldo aproximado); el subcaso exacto en red no esta planificado: queda PARCIAL |
| US-16, TC-47/65/65b | S3-B-02, S3-B-15, S3-B-17 | MOCK, MANUAL | Pendiente |
| US-11/12, TC-51/55/68/69 | S3-RC-01/02, S3-PN-01..05, S3-L-01..04, S3-N-01..05 | MOCK, REAL-AUTO, MANUAL | Pendiente |
| TC-67 | S3-M-03 | MOCK | Pendiente |
| TC-72 (QA-14) | S3-A-01..A-08, S3-RS-01..04 | REAL-AUTO, MOCK | Pendiente; @axe-core/playwright 4.14.1 ya instalado |
| Config fail-closed (guia A.1/A.9), rutas (guia 11), XSS (guia 12) | S3-CF-01..10, S3-RT-01..05, S3-X-01..05, S3-S-01/02 | MOCK, REAL-AUTO | Pendiente; S3-X-05 (static-checks) ya ejecutable: hoy FAIL esperado (kit de wallets aun en app/) |

TC-86, TC-87 y TC-124 (trazados):
- **TC-86: PARCIAL** (heredado de G3: emisor SAC confirmado en red; saldo exacto sin ejecutar). Inc 3: S3-B-03/04 (MOCK, fixture real de simulacion con #10 del SAC) y S3-B-19 (MANUAL).
- **TC-87: PARCIAL** (max_entry_ttl verificado; aumento de liveUntil no observable). Inc 3 no agrega escenario: sigue PARCIAL.
- **TC-124: NOT RUN** (archivado no alcanzable, TTL ~90 dias). Inc 3: sin escenario; solo se cubre el mensaje de ExpiredStateError si FE lo implementa (no planificado). Sigue pendiente.

Verificado de forma real en esta tarea (solo lectura, testnet): lectura de la obra 2 (v1, 10 XLM, 0 compras), snapshot de balances (buyer GCCSOC 99 897 346 164, creator 100 294 270 524 stroops) y getTransaction de la compra v1 de INC2 (fee 2 653 836, coincide con INC2); hashes de plantillas PASS; fixtures de simulacion real grabadas (ok, #10 SAC, #10 HM, #11, #12, #9).

## Actualización INC3-QA-03 (2026-11-27): ejecución automatizada de Inc 3

Corrida completa Playwright (3 viewports): 150 pasan, 4 fallan, 2 omitidos (seam, que pasó aparte con `E2E_TARGET=preview`). Tras corregir S3-PN-03, el único fallo abierto es DEF-RESP-1. Detalle en `INC3-TEST-REPORT.md`. Ya no quedan `test.fixme`.

| Requisito / TC | Escenarios | Tipo | Estado |
|---|---|---|---|
| US-02/03/04/17, TC-40/42/43/52/70/71/73/74a | S3-R-01..04, S3-C-01..03, S3-P-01..04 | MOCK | PASS |
| TC-73b | S3-P-05 | MOCK | PASS (parcial: el puerto mock no escribe en la cadena real) |
| S3-R-05 (registro/publicación real) | | MANUAL | PASS manual con Varial (obra 3, INC3-QA-06; 3 txs reales verificadas on-chain, sin capturas de Varial; informe §12) |
| US-10/11/12, TC-51/55/68/69 | S3-RC-01/02/03/05, S3-PN-00..04, S3-PN-06 (axe), S3-N-05 | REAL-AUTO | PASS |
| I3-SEC-03 | S3-RC-04, S3-N-06 | MOCK | PASS |
| I3-SEC-04 | `signAssembled.test.ts` (unitario) | UNIT | PASS (sin E2E) |
| SEC C6 | S3-W-07 (compra y publicación) | MOCK | PASS |
| QA-08 | S3-T-07 | MOCK parcial | PASS |
| TC-72 (QA-14) | S3-A-01..A-08 (incluye `/publicar` y paneles) | REAL-AUTO, MOCK | PASS (0 axe critical/serious) |
| S3-RS-01..03 en mobile-360 | | REAL-AUTO | **FAIL** (DEF-RESP-1, Media) |
| S3-S-01/02 | | REAL-AUTO | PASS (preview) |
| S3-W-10..13, S3-B-16..20, S3-PN-05, S3-L-04 | | MANUAL-FREIGHTER | Pendiente (12) |

TC-86: PARCIAL. TC-87: PARCIAL. TC-124: PENDIENTE (no ejecutado).


## J. Actualización INC3-QA-05 (2026-11-27): compra real con Varial (testnet)

Detalle: `INC3-TEST-REPORT.md` §11. Tx real `6039b79b...ce561937` (ledger 5958001), licencia 3 de la obra 2. Conciliación al stroop: PASS (13/13 puntos).

| TC | Estado | Evidencia / nota |
|---|---|---|
| TC-86 | PARCIAL (sin cambio) | La compra real fue **exitosa**: no ejercita el fondo insuficiente. Solo aporta que, con saldo suficiente, el cobro es exacto (-(price + fee_charged 2751371)). El caso negativo en red (B-19) y los subcasos de saldo exacto siguen NOT RUN |
| TC-87 | PARCIAL (sin cambio) | Sin evidencia nueva de TTL: la compra extiende el TTL de la licencia (diseño), pero `get_license` no expone `liveUntil` y no se leyó la entrada de storage. El aumento de `liveUntil` sigue no observado |
| TC-124 | NOT RUN (sin cambio) | Archivado real no alcanzable (TTL ~90 días); la licencia 3 es de hoy. Procedimiento `restore` sigue solo documentado |
| TC-82 (relacionado) | PASS (compra real vía UI) | Se suma a INC2: creador +10 XLM, comprador -(10 XLM + 2751371 stroops), `price_paid`, ledger y evento coinciden |
| TC-83 (relacionado) | PASS (v1 de la obra 2) | `find_license(2, comprador, 1)` = 3; simulación de segunda compra -> `#13` AlreadyLicensed, sin tx. Además `#9` SelfPurchase simulado con el creador |

Casos manuales de Inc 3 con esta evidencia: S3-B-16 (compra real) y S3-B-18 (re-entrada "Ya tienes esta licencia") cubiertos por informe del usuario más conciliación on-chain (sin captura de la ventana de Varial); S3-W-10 y S3-L-04 (consulta pública de la licencia) informados. Pendientes: S3-B-17 (cancelación) y S3-W-11 (red incorrecta), con estrategia en el informe §11.7, además de B-19/B-20, W-12, W-13, R-05 y PN-05. Hallazgos nuevos: BUG-UI-01 (Media), BUG-UI-02 (Baja) y UX-01..05.

## K. Actualización INC3-QA-06 (2026-11-27): publicación real de la obra 3 con Varial (testnet)

Detalle: `INC3-TEST-REPORT.md` §12. Txs reales: register `5f1e92b7...` (ledger 5959671), consent `7f942abd...` (5959683), publish `c3934c60...` (5959706). Verificación on-chain 12/12 PASS; conciliación al stroop (Σ fee 3556202).

| TC / escenario | Estado | Evidencia / nota |
|---|---|---|
| S3-R-05 (publicación real extremo a extremo) | PASS | Informado por el usuario y verificado on-chain: owner, content_hash, consentimiento (IA permitida), precio 150000000, v1, terms_hash igual al JSON canónico reconstruido |
| TC-81 (relacionado) | PASS (sin cambio de alcance) | `register_work`, `declare_consent` y `publish_terms` desde la UI de Inc 3, SUCCESS en testnet; no cambia el parcial de `bump_*` |
| TC-08 / TC-33 (relacionados) | PASS (evidencia real adicional) | Eventos `work_registered`, `consent_declared`, `terms_published` con topics y data según CONTRACT-INTERFACE §4 |
| S3-P-05 / TC-73b | PASS (completa el parcial) | La obra 3 aparece en `get_listing(3)`, activa, con `work_license_count` 0 |
| S3-PN-05 | Pendiente | Requiere la compra de la obra 3 por otra cuenta (no ejecutada) |
| S3-B-17, S3-W-11, S3-B-19 | Pendiente | Estrategia corregida en informe §12.6 (cuentas A y B independientes; la obra 1 no sirve) |

Hallazgos: UX-06..UX-11 (Baja, sin corregir). BUG-UI-03 descartado por el usuario. BUG-UI-01 se corrige antes de G4; BUG-UI-02 antes del release.

## L. Actualización INC3-QA-07 (2026-11-27): B-17, preparación de B-19 y W-11

Detalle: `INC3-TEST-REPORT.md` §13.

| TC / escenario | Estado | Evidencia / nota |
|---|---|---|
| S3-B-17 (cancelar firma, TC-47/65/65b) | PASS (manual, con on-chain) | Funcional informado por el usuario (sin captura). On-chain: `find_license(3, A, 1)` null, contador de la obra 3 en 0, sin `invoke_host_function` de A. Diferencia de saldo (−50000100) y de secuencia (+1) de A explicada por su `create_account` hacia B (tx `162b088c...`, 5 XLM + fee 100). Los 5 XLM salieron de A, no de la principal (discrepancia con el relato) |
| S3-B-19 (fondos insuficientes) | Pendiente (foto previa lista) | `docs/qa/evidence/inc3-b19-before.json`. B: 50000000 total, 40000000 disponible. Predicción: el prefiltro local (precio + 2 XLM = 120000000 contra saldo total) corta antes de firmar; no ejercita el rechazo en red (TC-86 sigue PARCIAL) |
| S3-W-11 (red incorrecta) | PASS automatizado (MOCK); manual PENDIENTE/BLOCKED | S3-W-03, S3-W-05 y `adapter.test.ts`. No cubre el comportamiento real de Varial; depende de que ofrezca Futurenet o una red personalizada (§13.6) |

## M. Actualización INC3-QA-08 (2026-11-27): B-19 final, TC-86 y W-11

Detalle: `INC3-TEST-REPORT.md` §14. Evidencia: `docs/qa/evidence/inc3-b19-after.json`.

| TC / escenario | Estado | Evidencia / nota |
|---|---|---|
| S3-B-19 (fondos insuficientes) | PASS (manual, con on-chain) | Ejecutado con B (5 XLM) sobre la **obra 3** (15 XLM), no la obra 2 planificada; equivalente porque el prefiltro depende de price + `RESERVE_MARGIN` frente al saldo. Mensaje: necesita 17 XLM, tiene 5, sin firma. On-chain: B con saldo 50000000, secuencia 25597403788738560 y solo `create_account`; `find_license(3, B, 1)` null; contadores obra 3 = 0 y obra 2 = 1. Reemplaza el "Pendiente" de la sección L |
| TC-86 | PARCIAL (sin cambio) | Cubierto: bloqueo preventivo del frontend (manual y on-chain). No cubierto: rechazo real del SAC (#10) en red vía UI; solo fixtures Vitest (S3-B-03/04, MOCK) y simulación del Inc 2. Subcasos de saldo exacto NOT RUN |
| S3-W-11 (TC-66) | Automatizado PASS (MOCK); manual NO EJECUTADA | Sin evidencia con Futurenet; no se usó Mainnet; limitación documentada. No es PASS manual |

## N. Actualización INC3-QA-09 (2026-11-27): regresión final y veredicto G4

Detalle: `INC3-TEST-REPORT.md` §15. Playwright 158 pasan, 2 omitidos (S3-S-01/02 solo en preview, donde pasan 2/2), 0 fallidos, 0 flaky; Vitest 324 pasan y 9 omitidos.

| Defecto / spec | Estado | Evidencia / nota |
|---|---|---|
| BUG-UI-01 (saldo tras tx confirmada) | Cerrado (automatizado) | Vitest `balanceRefresh.test.ts`; E2E `S3-B-01b` (compra) y `S3-R-02b` (`register_work`) con seam `balance` (MOCK). Sin verificación manual con Varial tras FE-06; `declare_consent` y `publish_terms` solo Vitest |
| BUG-UI-02 (hash en re-entrada) | Cerrado (automatizado) | Vitest `resumeHash.test.ts`; E2E `S3-B-09b` (SPA tras comprar, seam `licenseHash`, MOCK) y `S3-B-09c`. El seam no lee la licencia tras recargar; `out_of_retention` solo Vitest |
| Textos Varial | PASS | `i18n/varial.test.ts`; `S3-W-01` (enlace `https://varialwallet.com/`), `S3-W-08` |
| S3-B-01b, S3-B-09b, S3-B-09c, S3-R-02b | Nuevos, PASS | `purchase.spec.ts`, `creator.spec.ts` (automatizada con MOCK/seam) |
| Veredicto QA G4 | GO con limitaciones | W-11 manual, W-12, W-13 y PN-05 NOT RUN; TC-86 PARCIAL; sin tester externo. Falta el GO de SEC |

## O. Actualización INC4A-QA-02 (2026-11-27): rediseño 4A, veredicto G5 NO-GO

Detalle: `INC4A-TEST-REPORT.md`. Playwright 700 PASS, 9 FAIL, 13 SKIP condicionales, 0 flaky (7 viewports); Vitest 408/9; preview S3-S-01/02 2/2 PASS.

| ID | Estado | Evidencia / nota |
|---|---|---|
| UX-01, UX-02, UX-06 | Diferidos por la spec | Sin prueba (contenido on-chain inmutable / personalización) |
| UX-03 | PASS (MOCK) | `detail.spec.ts` S4A-D-02/02b |
| UX-04, UX-10 | PASS | S4A-D-01 (details cerrados, JSON en detalles) |
| UX-05 | PASS | S4A-M-02 (IA no permitida en texto) |
| UX-07 | PASS | S4A-U-01/02/03/08 |
| UX-08 | PASS | S4A-T-06 (nota presente, sin campo on-chain) |
| UX-09 | PASS | S4A-X-04/05 y Vitest del renderer |
| UX-11 | PASS | S4A-U-05 |
| UX-12 | PASS parcial | S4A-H-06, H-09; favicon a 16/32 px no evaluado visualmente |
| UX-13 | PASS | Vitest contrast.test.ts + S4A-LD-04 (4,5:1 medido) |
| UX-14 | PASS | S4A-LD-04/05/06; capturas de landing revisadas |
| UX-15 | PASS | S4A-H-02/07/08 PASS (D-4A-02 cerrado en la ronda 1) |
| UX-16 | PASS | S4A-P-* |
| UX-17, UX-18 | PASS | S4A-M-02, S4A-T-04 |
| UX-19 | PASS (MOCK) | S3-B-*, S4A-T-04 |
| UX-20 | PASS | Ronda 4 (QA-06): D-4A-08 CERRADO (S4A-LOGO 16/16; Playwright completo 811 PASS incl. 6 xfail / 0 FAIL / 13 SKIP / 0 flaky; capturas 1180 a 1264 revisadas). Quedan Bajas D-4A-07/09/10. Historial, ronda 3 (QA-05): D-4A-06 CERRADO (oráculo `header-balance.spec.ts`: 38 FAIL antes / 72 PASS después; saldo completo y 0 solapes de 360 a 1920 px); abierto D-4A-08 (Media, regresión de FE-04: logo ilegible de 1180 a 1263 px, S4A-LOGO 4 FAIL). Ronda 2: D-4A-05 cerrado, abierto D-4A-06 (saldo «S…» de 1180 a 1920 px). Antes: D-4A-01 y D-4A-02 cerrados (S4A-V-02/V-05 y H-08 PASS); abierto D-4A-05: header solapado con wallet conectada de 1024 a 1920 px (S4A-H-11 FAIL x4) |
| UX-21 | PASS | S4A-H-02/03 |
| S4A (P, X, U, T, D, H, M) | Ver informe | P-01..08, X-02/04/05, U-01..05/07/08, T-02..06, D-01/02, H-01..10, M-02 ejecutados; X-01/X-03/U-06 cubiertos parcialmente por X-02/X-05 y T-06; S4A-A-01 oscuro N/A (sin modo oscuro) |
| Veredicto QA G5 | NO-GO | Ronda 1 (INC4A-QA-03): D-4A-01/02/04 cerrados; SEC GO; 45/45 capturas revisadas; Playwright 716 PASS/0 FAIL/13 SKIP; abierto D-4A-05 (Medio, header desde 1024 px) |

### Actualización INC4A-QA-03 (2026-11-27)

S4A-V-05 (wizard sin overflow en todos los pasos) PASS 7/7. S4A-H-11 (header sin solapamiento con wallet conectada) PASS en 768/390/360 y FAIL en 1920/1440/1280/1024 (D-4A-05). Vitest 410/9. Detalle: `INC4A-TEST-REPORT.md` sección 9.

### Actualización INC4A-QA-04 (2026-11-28, ronda 2 final)

Playwright completo 723 PASS / 0 FAIL / 13 SKIP / 0 flaky (7 proyectos; S4A-H-11 y S4A-V-05 PASS x7); Vitest 412/9; tsc, lint, build, static-checks 10/10, check-terms-hashes 3/3 y S3-S-01/02 (preview) OK. D-4A-05 CERRADO; I4A-SEC-05 CERRADO; 39/39 capturas revisadas. **Veredicto QA G5: NO-GO** por D-4A-06 (Medio): el saldo del header queda en «S…» con wallet conectada de 1180 a 1920 px (UX-SPEC 2.1 exige saldo visible). UX-20 sigue FAIL (parcial). Detalle: `INC4A-TEST-REPORT.md` seccion 10.

Ronda 3 (INC4A-QA-05, 2026-11-28): oráculo `e2e/tests/header-balance.spec.ts` (88 tests: S4A-BAL 39, EDGE 8, EXT 16, NOWALLET 9, LOGO 16) contra UX-20. Playwright completo 807 PASS (incl. 6 xfail D-4A-07) / 4 FAIL (S4A-LOGO, D-4A-08) / 13 SKIP / 0 flaky; Vitest 412/9; tsc, lint (0 errores), build, static-checks 10/10, check-terms-hashes 3/3, S3-S-01/02 OK; hashes del kit OK; contracts/ y bindings sin cambios. D-4A-06 CERRADO; D-4A-05 no reaparece. **Veredicto QA G5: NO-GO** por D-4A-08 (Media); D-4A-07/09/10 Bajas. Detalle: `INC4A-TEST-REPORT.md` sección 11.

Ronda 4 (INC4A-QA-06, 2026-11-28): D-4A-08 corregido por FE (`Layout.tsx:32`, fuente del logo a 79em). `header-balance.spec.ts` 88/88; Playwright completo 811 PASS (incl. 6 xfail) / 0 FAIL / 13 SKIP / 0 flaky; Vitest 412/9; tsc, lint, build, static-checks 10/10, check-terms-hashes 3/3, S3-S-01/02 OK. UX-20 PASS. **Veredicto QA G5: GO.** Detalle: `INC4A-TEST-REPORT.md` sección 12.

### Actualización INC4B-QA-01 (2026-11-28)

Catálogo comercial (obra 3 primero, evidencia técnica plegada, aviso IA único): S4B-C-01..09 y S4B-L-01 (`e2e/tests/catalog*.spec.ts`) PASS. Playwright completo 845 PASS (incl. 6 xfail) / 0 FAIL / 13 SKIP / 0 flaky; Vitest 414/9; tsc, lint, build, static-checks 10/10, check-terms-hashes 3/3, S3-S-01/02 OK. Detalle en `INC4B-TEST-REPORT.md`. Limitaciones heredadas sin cambios (TC-86 parcial; W-11/12/13, PN-05 no ejecutados). Rewrite de `vercel.json`: pendiente de QA-02.


## P. Inc 4B/6: compra pública (INC6-QA-01, 2026-11-28)
| ID | Estado | Evidencia |
|---|---|---|
| PN-05 | PASS | tx `337a3234…a1cd` SUCCESS, ledger 5971374; transferencia de 150000000 stroops al titular; licencia 4; conciliación exacta (comisión 3229123) |
| BUG-UI-01 | PASS (validación manual) | El saldo del header (9979.6770777 XLM) coincide con el saldo real de la cuenta A |
| BUG-UI-02 | PENDIENTE | Falta verificar la recuperación del hash tras recargar `/obra/3` |
