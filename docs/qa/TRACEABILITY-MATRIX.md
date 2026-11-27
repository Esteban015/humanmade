# HumanMade: matriz de trazabilidad P0 (INC0B-QA-01)

Fecha: 2026-11-27. Casos: `TEST-CASES.md`. Estrategia: `TEST-STRATEGY.md`. Estado: todos los TC **pendientes** (diseño). Gate = gate donde el TC aporta evidencia obligatoria por primera vez; los TC prioridad C se re-ejecutan en G5 (R-full). Nivel: UC, IC, FE, E2E, MAN, TN, REV.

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

Errores del contrato (§3) -> TC: 1 WorkNotFound (TC-06, 11, 15, 30); 2 LicenseNotFound (TC-23, 30); 3 DuplicateContent (TC-02); 4 InvalidPrice (TC-10); 5 ConsentRequired (TC-06, 09, 11); 6 NotOwner (TC-06, 07, 11); 7 NotPublished (TC-09, 15, 28); 8 WorkInactive (solo con `set_active`, P1: sin TC mientras no exista; ver QA-06); 9 SelfPurchase (TC-16); 10 VersionMismatch (TC-17, 18); 11 PriceMismatch (TC-19); 12 TermsHashMismatch (TC-20); 13 AlreadyLicensed (TC-21); 14 InvalidInput (TC-03, 11); 15 TooManyVersions (TC-12); 16 VersionNotFound (TC-28).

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
| QA-08 | Media | `Listing{work, terms}`, `declare_consent` repetible | Tras re-declarar consentimiento, `work.consent.ai_training_allowed` puede diferir de `terms.ai_training_allowed` de la versión vigente; US-07 pide mostrar "alcance de uso" sin decir de dónde | TC-56 | SA, FE | Definir que la UI y las pruebas usan `terms.ai_training_allowed` de la versión vigente (la licencia copia ese valor) |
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
