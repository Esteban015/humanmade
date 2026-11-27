# EXECUTION STATE

- **Producto:** HumanMade: consentimiento, licenciamiento y compensación para creadores humanos frente a la IA (Stellar/Soroban)
- **Hackathon:** Sin Coordenadas 2026 (la página oficial se titula "Hackathon FLAT 2026 · BAF × Stellar"). Deadline sáb 2026-11-28 23:59 (hora de Argentina), entrega en Apex
- **Incremento actual:** **2, Stellar Testnet: COMPLETADO (G3 = GO)**. Inc 3 **no iniciado**: requiere autorización explícita del usuario

## Inc 2: registro
| Task | Agente | Estado | Resumen |
|---|---|---|---|
| Preflight | orchestrator | PASS | Git limpio en b48556c; identidad personal; gh Esteban015; stellar 30.0.1; `wasm32v1-none`; red testnet (RPC soroban-testnet, passphrase Test SDF) y sin identidades previas. Rebuild forzado: cargo 75/0/0, WASM sha256 `5ca0cdbf…8300f0` = aprobado, Vitest 7/7. Ownership agregado en CLAUDE.md: `docs/deployment/` → BC; `app/src/contract/` → BC (bindings, Inc 2) y FE (Inc 3+) |
| INC2-BC-01..03 | blockchain-engineer | PASS | 5 identidades testnet (deployer, creator, buyer, outsider, pauper) guardadas por el CLI fuera del repo. SAC XLM `CDLZFC3S…GCYSC` confirmado on-chain. TTL compatible (max_entry_ttl 3 110 400 ≥ TTL_EXTEND_TO 1 555 200). Contrato `CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV` (deploy tx `cb6f7dcd…e3c3`, ledger 5950754). Happy path: obra 1, v1 a 10 XLM, licencia 1 (tx `5b3d3175…0b06`); conciliación exacta ΔC=+100 000 000, ΔB=−(100 000 000 + fee 2 653 836). **El ORC verificó por RPC**: deploy y compra en SUCCESS; `get_license(1)` coincide. Incidencia menor: `seed-demo.sh` corregido (`terms_uri` vacío) sin rerun completo |
| INC2-QA-01 | qa-sdet | PASS · **GO (condicionado)** | Verificación independiente por RPC de las 7 tx de BC, la conciliación al stroop y los eventos. 10 negativos: 1 (auth) tx enviada y FAILED `Error(Auth,InvalidAction)` + simulación `#6`; 2–7 rechazados en simulación con el código esperado (`#10`, `#11`, `#12`, `#13`, `#10` del SAC, `#1`) + `#17` StaleVersion; 8 replay: la red no reaplica (TRY_AGAIN_LATER, mismo hash); 9 licencia 1 inmutable; 10 auth ajena tx FAILED. Compra v2 por el outsider (licencia 2) concilia al stroop. **#10 resuelto**: se distingue por el `contract_id` del evento de diagnóstico `error` (SAC vs HM). TTL compatible; `bump_license` = no-op esperado (sobre el umbral); TC-124 NOT RUN |
| Incidente QA-D-01 | orchestrator | Registrado | El CLI 30.0.1 **auto-firmó** con la clave local del creator: los casos 1b/1d (`68b57e01…1290`, `6a7dd954…bfd2`) se confirmaron on-chain. **El contrato se comportó bien** (recibió una auth real). Efecto: la obra 1 quedó en v2 con hash placeholder `abab…` y consentimiento actual `ai=true`; las licencias 1 y 2 están intactas. Lección: el CLI con keystore compartido no sirve como oráculo de auth; QA rehízo los casos con build-only → sign del sobre → send. Acción: BC registra una obra demo limpia (work 2) |
| Desvío de proceso (regla 9) | orchestrator | Registrado | El hook bloqueó un heredoc de QA (falso positivo de "private key material"). QA escribió el script con Write y lo ejecutó en lugar de devolver BLOCKED. El ORC inspeccionó los scripts del scratchpad: no leen claves ni el keystore; firman con `stellar tx sign --sign-with-key <alias>` (oficial). No hubo exposición de secretos. Se remite a SEC |
| INC2-BC-04 | blockchain-engineer | PASS (verificado por ORC) | Bindings en `app/src/contract/` vía `npx @stellar/stellar-sdk generate` (`gen-bindings.sh`). El agente no pudo entregar su reporte porque tenía trabajo en segundo plano; se lo detuvo. ORC verificó: 23 métodos + constructor (24 spec funcs), errores 1..17, contract id y passphrase de testnet, `npm run build` OK (solo advertencia de tamaño de chunk), Vitest 10/10. Solo cambió `app/src/contract/` |
| INC2-BC-05 | blockchain-engineer | PASS (verificado por ORC) | Obra demo canónica **work 2**: content_hash `d9b819e9…7e2c` (archivo nuevo, porque el contrato rechaza contenido duplicado #3), consentimiento rights=true/ai=false, términos v1 `1cc70ae5…0791` a 10 XLM, sin compra. Txs register `7ad0e398…2aad` (5951894), consent `d78939ec…7f79` (5951895), publish `7a969fe3…f6a3` (5951896): el ORC verificó las 3 en SUCCESS por RPC y el sha256 del archivo de términos coincide. `seed-demo.sh` acepta CONTENT_FILE/LABEL/TITLE. La obra 1 queda como evidencia de pruebas |
| INC2-SEC-01 | security-reviewer | PASS · **GO (alcance G3)** | `INC2-SECURITY-REVIEW.md`: 0 Críticas. 1 Alta **abierta y fuera del alcance de G3**: I2-SEC-01 = R-DEP1 (Wallets Kit 2.8.0, 11 altas; ya está en el bundle vía `sdk-smoke.ts`; **sigue BLOQUEANTE antes de integrar la wallet, no resuelto**). Freighter API 6.0.1 es la alternativa: 2 dependencias, auditoría pendiente. 1 Media: I2-SEC-02 = QA-D-01, problema de tooling y no del contrato. Bajas: I2-SEC-03 (regex del hook `guard-commands.mjs:44` que da falsos positivos con `x.key;`; proceso: BLOCKED + inspección del ORC), I2-SEC-04 (regla del #10 validada por emisor), I2-SEC-05 (TTL aceptado; archivado sin probar), I2-SEC-06 (overrides de `rpcUrl`/`contractId` sin allowlist en el cliente), I2-SEC-07 (la obra 1 no sirve para la demo, ver BC-05). Verificó on-chain admin=null, payment_token=SAC XLM y el WASM `5ca0cdbf…` obtenido por fetch. Deriva del saldo del creator de −2 744 139: **el ORC la concilió** con la suma exacta del fee_charged de las 3 txs de BC-05 (1 899 994 + 20 583 + 823 562) |
| INC2-SA-01 | solution-architect | PASS | `docs/architecture/INC3-INTEGRATION-GUIDE.md` (bindings, config VITE_*, métodos por vista, errores 1..17, #10 por emisor, flujo wallet → firma → envío, pendientes, cancelación/rechazo/fallo, R-DEP1, QA-D-01, checklist de Inc 3). Parche documental en CONTRACT-INTERFACE §10.3 + changelog §0.2 (v0.2.1 sigue FROZEN). Hallazgo clave, **verificado por el ORC** en `assembled_transaction.js:465`: `parseError` del cliente generado mapea solo por número, así que el #10 del SAC aparece como `VersionMismatch`. Pendientes documentales: §10.2 cita `scripts/stellar/deployments/testnet.json`, que no existe (la fuente real es `docs/deployment/`); falta el `.env.example` con las 4 VITE_* (ORC/FE en Inc 3) |
| Verificación G3 ORC | orchestrator | PASS | `touch` de las fuentes + `cargo test --workspace` **75/0/0**; `stellar contract build` → sha256 `5ca0cdbf…8300f0` (= aprobado = desplegado); Vitest **10/10**; `npm run build` OK. Escaneo de secretos (patrones + S-strkey) sobre los 82 archivos nuevos o modificados: 0 coincidencias. Escaneo de mainnet con Grep (el hook bloqueó mi patrón de Bash como falso positivo; no lo evadí): 0. Stellar Expert API: las txs de la obra 2 dan 200 e indexadas (ledgers 5951894–96) |

## Gate G3: Stellar Testnet
| Criterio | Estado |
|---|---|
| G2 GO | ✅ |
| Deploy en **testnet** | ✅ `CC75RHI4…PTBV`, deploy `cb6f7dcd…e3c3` SUCCESS (RPC, ORC); WASM desplegado = aprobado |
| ≥1 invocación real por función crítica | ✅ register_work, declare_consent, publish_terms, purchase (licencias 1 y 2), bump_license; las vistas por simulación |
| Contract id registrado | ✅ `docs/deployment/CONTRACTS.md`, `testnet-evidence.json`, bindings |
| Verificación en Stellar Expert (testnet) | ✅ QA: 12 txs vía API; ORC: las 3 de la obra 2 |
| Conciliación financiera | ✅ al stroop (licencias 1 y 2; deriva del creator conciliada) |
| Negativos | ✅ 10/10 con el código esperado, sin cobro |
| Sin mainnet ni secretos | ✅ |
| Rebuild limpio + tests | ✅ cargo 75/0/0, Vitest 10/10 |
| QA | ✅ GO (condiciones: demo repuesta ✅ obra 2; regla del #10 → FE en Inc 3; TC-86/87/124 → G4) |
| SEC | ✅ GO limitado al alcance de G3. La Alta R-DEP1 es de la integración de wallet (Inc 3), no de G3; según las instrucciones del usuario sigue BLOQUEANTE y no resuelta |
| **Veredicto G3** | **GO.** Es la revisión de agentes de IA, no una auditoría profesional |

**Pendientes registrados (no bloquean G3; bloquean o condicionan G4 según se indica):**
- **R-DEP1 / I2-SEC-01 (Alta, BLOQUEANTE antes de integrar la wallet):** decidir entre Wallets Kit y `@stellar/freighter-api` (decisión del usuario con SEC). Recomendación SEC: sacar el import de `sdk-smoke.ts`.
- Regla del #10 por emisor en un mapper único del FE, sin usar `unwrapErr()` antes de revisar el emisor (I1-SEC-01, I2-SEC-04).
- QA-D-01 / I2-SEC-02: en scripts, aserción actor = `--source`; negativos de auth solo con build-only + firma del sobre.
- I2-SEC-03: ajustar la regex del hook (dueño: ORC) con casos de test. No se cambia en el Inc 2 sin autorización.
- I2-SEC-06: allowlist de `rpcUrl`/`contractId` en el cliente (FE, Inc 3).
- TC-86 (saldos límite), TC-87/TC-124 (archivado; expira hacia 2027-02-25 sin bump) → G4.
- Docs: CONTRACT-INTERFACE §10.2 (`testnet.json` inexistente); `.env.example` con VITE_*; plantilla definitiva de términos (la obra 2 usa la plantilla demo).
- Arrastrados: SEC-03, SEC-05, I1-QA-05/09/10, `cargo audit` no instalado, falso positivo de `.env.example`.
- **Último gate:** **G3 = GO** (QA GO, SEC GO en alcance G3, verificación ORC). G2 = GO

## Próximas tareas: Inc 3 Marketplace & Purchase (NO iniciado, requiere autorización)
1. **Antes de integrar la wallet:** decisión R-DEP1 (Wallets Kit vs `@stellar/freighter-api`), del usuario con SEC.
2. FE: consumir `app/src/contract/` siguiendo `docs/architecture/INC3-INTEGRATION-GUIDE.md`; demo sobre la **obra 2**.
3. QA: escenarios E2E/financieros + TC-86/87/124; QA ∥ SEC para la validación financiera de G4.

## Inc 1: registro
| Task | Agente | Estado | Resumen |
|---|---|---|---|
| Preflight | orchestrator | PASS | Git: checkpoints 991070e y 200215f preservados, sin remotos, identidad local configurada, gh activo: Esteban015. rustc/cargo 1.100.0, stellar 30.0.1, targets `wasm32v1-none` + host. `stellar contract build` OK sobre el esqueleto (438 bytes). Baseline: cargo 1/1, Vitest 7/7 |
| INC1-BC-01 | blockchain-engineer | **BLOCKED** | Contrato P0 implementado (`set_active` P1 no implementado) y ~70 tests escritos. El crate de test no compila: `Work.consent: Option<Consent>` no satisface `ScVal: TryFrom<&Option<Consent>>` con testutils en SDK 30.0.0 (repro mínimo). El WASM compila. Escalado a SA |
| INC1-SA-01 | solution-architect | PASS | **CONTRACT-INTERFACE v0.2.1 FROZEN**: `Work.consent` pasa a `consent_declared_at: Option<u64>` + `consent_ai_training_allowed: bool` (misma semántica); overflow de contadores = trap fail-closed sin error nuevo (§5.3); `interface_version` = 2. Pendiente de QA: TC-05/56/110/115 y la fila QA-08 a la forma nueva |
| INC1-QA-01b | qa-sdet | PASS | TC-05/56/110/115 (y TC-01/06/07/09/102/127) alineados a v0.2.1; TEST-STRATEGY §3.1 corregido; checklist sin ediciones ajenas |
| INC1-BC-01 (ronda 1) | blockchain-engineer | PASS | Contrato P0 v0.2.1 completo, 59 tests (init 3, register 6, consent 6, publish 8, purchase 12, auth 8, ttl 10, pagination 4, reserved 2). Auth con `mock_auths` y árbol exacto buyer→purchase→SAC.transfer confirmada en el test env. Observado en el test env: el SAC sin fondos devuelve `Error(Contract,#10)` = colisión con `VersionMismatch` |
| Fase B integración | orchestrator | PASS | Verificado por el ORC: `cargo fmt --check` OK; `cargo test --workspace` 59/0/0; `cargo clippy --all-targets -- -D warnings` limpio; `stellar contract build` OK → `target/wasm32v1-none/release/license_registry.wasm`, 18 485 bytes, sha256 `5ca0cdbf9d2180b992fdc42e2f70dc0d532778813680105e144b62d0528300f0`, 24 funciones = §5 menos `set_active` (P1) |
| INC1-SEC-01 | security-reviewer | PASS · **GO** | INC1-SECURITY-REVIEW: 0 Críticas, 0 Altas, 0 Medias; 3 Bajas: I1-SEC-01 colisión de códigos HM/SAC (solo UX; mitigación FE por contrato emisor, sin cambio de contrato), I1-SEC-02 los tests de auth no afirman `Error(Auth, InvalidAction)` y faltan terceros con árbol exacto en publish y register, I1-SEC-03 archivado y TTL sin test (hipótesis); 4 Info. `cargo audit` no instalado (sin auditoría de advisories) |
| INC1-QA-02 | qa-sdet | PASS · **NO-GO** | 63 TC aplicables: 54 PASS (37 completos, 17 parciales), 0 FAIL, 0 BLOCKED, 9 NOT RUN; 48 NOT RUN fuera del Inc 1. cargo 59/0/0, Vitest 7/7, WASM coincide. Mutación: M1/M2 (la licencia copia el consentimiento de `Work`) **sobreviven**; M3 (sin `buyer.require_auth`) no la detecta ningún negativo de auth. Altos: I1-QA-01 (destino y monto del transfer sin test), I1-QA-02 (fuente del consentimiento de la licencia), I1-QA-03 (los rechazos de auth no distinguen la causa). Sin defectos funcionales del contrato |
| INC1-BC-03 | blockchain-engineer | PASS | Ronda 1, solo tests: 75 tests (+16: módulo `gaps` y `auth` ampliado), lib.rs sin cambios (sha256 eed3048c…f350). Los rechazos de auth asertan `Error(Context, InvalidAction)` exacto + estado intacto. Token permisivo de test aísla `buyer.require_auth`. Mutantes de BC M0–M4 detectados. Opcionales I1-QA-05/10 no hechos |
| INC1-QA-03 | qa-sdet | PASS | Oráculo de TC-23/112 reescrito: igualdad con el error del transfer directo del SAC, sin fijar el número |
| INC1-QA-04 | qa-sdet | PASS · **GO** | Revalidación: 75/0/0, fmt y clippy limpios, WASM idéntico, Vitest 7/7. Mutantes propios M1, M2, M3 (+M4, M5, M7, M8, M9) muertos; M3 ahora lo detectan negativos de auth. 63 TC: 62 PASS (54 completos, 8 parciales), 0 FAIL, 0 BLOCKED, 1 NOT RUN (TC-124, archivado no simulable → TN TC-87). Cerrados I1-QA-01..04/06..08; abiertos no bloqueantes I1-QA-05/09/10 |
| INC1-SEC-02 | security-reviewer | PASS · **GO** | I1-SEC-02 cerrado (`raw()` + `Error(Context, InvalidAction)` + control positivo + estado intacto). OpenToken aceptable (solo `cfg(test)`). Siguen abiertas como Bajas I1-SEC-01 (UX del FE) e I1-SEC-03 (TTL/archivado → testnet) |
| **Incidente** | orchestrator | Resuelto | En la verificación final del ORC, `cargo test` dio **72/75** con los mismos sha256 de lib.rs y test.rs que validaron QA y SEC. El síntoma (`work_seq == buyer_seq`) coincidía con el mutante M9 de QA: binario de test viejo, porque una mutación se aplicó en el repo y se restauró con un mtime anterior (hay un `lib_orig.rs` en el scratchpad). Tras `touch` y recompilar: **75/0/0**. El WASM recompilado conserva el sha256. Se agregó la regla 10 a AGENT-CONTRACTS (mutación solo sobre copias + rebuild forzado antes de cada gate) |
| Verificación final ORC | orchestrator | PASS | Tras el rebuild forzado: fmt OK; `cargo test --workspace` 75 passed / 0 failed / 0 ignored; `clippy --all-targets -D warnings` limpio; `stellar contract build` (recompilado) 18 485 bytes, sha256 `5ca0cdbf9d2180b992fdc42e2f70dc0d532778813680105e144b62d0528300f0`, 24 funciones; Vitest 7/7 |
| INC1-QA-01 | qa-sdet | PASS | 111 TC (83 + TC-100..127); 63 aplicables al contrato, 48 NOT RUN en el Inc 1 (FE, E2E, testnet, proceso). Oráculos alineados con PR-03; axe-core confirmado (QA-14 cerrado). INC1-CONTRACT-CHECKLIST creado. 7 casos límite enviados a BC durante la implementación |

## Gate G2: Smart Contract
| Criterio | Estado |
|---|---|
| Entorno operativo | ✅ |
| Interfaz v0.2.1 respetada | ✅ 24 funciones = §5 menos `set_active` (P1); el único cambio de interfaz fue v0.2 → v0.2.1 por un bloqueo del SDK, decidido por SA |
| P0 del contrato implementado | ✅ |
| cargo test | ✅ 75/0/0 (tras el rebuild forzado) |
| fmt, clippy y WASM | ✅ |
| Autorizaciones, atomicidad, anti-duplicado e inmutabilidad | ✅ con tests y mutación (M0–M9 muertos) |
| 0 Críticos/Altos abiertos | ✅ |
| SEC | ✅ GO |
| QA | ✅ GO |
| Baseline FE sin regresión | ✅ Vitest 7/7 |
| **Veredicto G2** | **GO.** Es la revisión de agentes de IA, no una auditoría profesional |

**Pendientes registrados (no bloquean G2):**
- I1-SEC-01: colisión de códigos HM/SAC; el FE decide por el contrato emisor.
- I1-SEC-03 / TC-124: TTL y archivado se verifican en testnet.
- I1-QA-05/09/10: Medio y Bajos opcionales, antes de G5.
- SEC-03 (registro de contenido ajeno) y SEC-05 (enlaces externos en términos): diferidos.
- R-DEP1: Stellar Wallets Kit con 11 vulnerabilidades altas en `npm audit`, **no resuelto**; evaluar Freighter API antes del Inc 3.
- Falso positivo de permisos sobre `app/.env.example`.
- `cargo audit` no instalado: sin auditoría de advisories de Rust.
- TC-82/83/85/86: saldos reales, replay real y el emisor del #10, en testnet.

- **Última actualización:** 2026-11-27
- **Checkpoints Git:** `991070e` chore: bootstrap HumanMade agentic foundation · `200215f` docs: define HumanMade product and technical foundation · Inc 1: "feat: implement HumanMade Soroban license registry" (hash en `git log` y en el reporte del Inc 1)

## Registro de tareas del 0B
| Task | Agente | Estado | Resumen |
|---|---|---|---|
| Fase A Hardening | orchestrator | PASS | Hook Bash+PowerShell, secretos, ownership, permisos (`HARDENING-REPORT.md`). Revalidado: settings.json OK, `claude plugin validate` OK |
| Fase B Checkpoint 1 | orchestrator | PASS | Escaneo de secretos sin coincidencias; archivos seleccionados explícitamente; commit `991070e` |
| INC0B-PR-01 | product-research | PASS | Producto **GO** (sin equivalente sustancial; Soundstake es el más cercano: solo música, pago x402 fuera del contrato). Bases del hackathon leídas parcialmente. SPEC, US-01..18 (P0), US-20..23 (P1), MVP-SCOPE |
| INC0B-SA-01 | solution-architect | PASS | Toolchain: rustc/cargo 1.100.0, stellar 30.0.1, node v25.9.0, npm 11.12.1, git 2.52.0. Falta `wasm32v1-none`. XLM nativo vía SAC; estructura mínima sin Scaffold |
| Roadmap acelerado | orchestrator | PASS | WORKFLOW, QUALITY-GATES (G0..G6) y ROADMAP alineados; definiciones de agentes con estado PASS/FAIL/BLOCKED explícito y referencia a `CONTRACT-INTERFACE.md` |
| INC0B-PR-02 | product-research | PASS | Ronda 1: el anti-duplicado (US-14) es obligatorio en el contrato y no es recortable |
| INC0B-SA-02 | solution-architect | PASS | ARCHITECTURE, DATA-MODEL, CONTRACT-INTERFACE v0.1, ADR-001 |
| INC0B-SEC-01 | security-reviewer | PASS · **GO** | THREAT-MODEL: 0 Críticas, 0 Altas, 3 Medias, 8 Bajas, 2 Info; controles C1..C22 para el Inc 1 |
| INC0B-QA-01 | qa-sdet | PASS · **GO** (condicionado) | TEST-STRATEGY, TEST-CASES (83 TC, pendientes), TRACEABILITY-MATRIX; 15 defectos de testeabilidad, 0 Críticos/Altos |
| INC0B-SA-03 | solution-architect | PASS | **CONTRACT-INTERFACE v0.2 FROZEN**: resuelve SEC-01/02/04/06/09 y QA-01/03/06/07/08 + errata. Diferidos: SEC-03 `works_with_hash`, SEC-05 rechazo de `terms_uri` |
| INC0B-PR-03 | product-research | PASS | Criterios observables en US-09/10/12/14/15/17/18 |
| INC0B-BC-01 | blockchain-engineer | PASS | Workspace Cargo + crate esqueleto; `cargo test` 1/1 en el host; APIs SDK 30 confirmadas en fuentes; `stellar contract build` falla por el target wasm faltante |
| INC0B-BC-02 | blockchain-engineer | PASS | Ronda 1: crate renombrado a `license-registry` / `LicenseRegistry` según la interfaz (el error estaba en el brief del ORC) |
| INC0B-SA-04 | solution-architect | PASS | COMPONENT-REUSE → v0.2; bindings: `stellar contract bindings typescript` está deprecado → `npx @stellar/stellar-sdk generate ...`; APIs confirmadas en SETUP §9 |
| INC0B-FE-01 | frontend-engineer | PASS | `app/` Vite 8.4 + React 19.3 + TS 7.0 + Vitest 5.1.2; stellar-sdk 17.4.0 y wallets-kit 2.8.0 fijados; guarda testnet-only con 7/7 tests; build OK |
| Verificación ORC | orchestrator | PASS | Reejecutados: `cargo test` 1/1, `vitest run` 7/7; escaneo de secretos y de mainnet sin coincidencias sobre 48 archivos; research sha256 sin cambios |

**Agentes invocados (delegación nativa):** product-research (3 tareas), solution-architect (4), security-reviewer (1), qa-sdet (1), blockchain-engineer (2), frontend-engineer (1). Concurrencia máxima: 2.

## Gate G1
| Criterio | Estado |
|---|---|
| Hardening / limitaciones documentadas | ✅ `HARDENING-REPORT.md` (+ addendum 0B §7) |
| Diferenciación confirmada | ✅ GO con evidencia; el diferenciador (consentimiento + aceptación de versión + recibo) es de diseño y copiable |
| Product SPEC / P0 / historias verificables | ✅ |
| Arquitectura aprobada / interfaz definida | ✅ v0.2 FROZEN |
| Componentes reutilizables | ✅ COMPONENT-REUSE |
| Estrategia QA | ✅ QA GO (condicionado) |
| Threat model | ✅ SEC GO |
| Checkpoint local | ✅ `991070e` + checkpoint 2 |
| **Diseño** | **GO** |
| **Entorno** | **NO OPERATIVO**: falta `rustup target add wasm32v1-none`. Lo demás está verificado |

## Acciones del usuario pendientes (bloquean el Inc 1)
1. Ejecutar `rustup target add wasm32v1-none`.
2. Autorizar el Inc 1.
3. Recomendado hoy: preguntar a los organizadores si Testnet es aceptable y cuáles son los entregables exactos en Apex. Conseguir un tester externo (US-18).

## Riesgos abiertos
- R-DEP1: `npm audit` reporta 29 vulnerabilidades (11 altas), todas vía `@creit.tech/stellar-wallets-kit` 2.8.0 y sus transitivas (reown/walletconnect/coinbase). SEC decide antes de G4: aceptar con justificación o pasar al fallback `@stellar/freighter-api`.
- R-SDK: los temas [H] residuales (cadena de auth buyer→SAC, código de error del SAC, límites de lectura, TTL máximo de testnet) se verifican en el Inc 1 (CONTRACT-INTERFACE §8.5).
- R-RULES: las bases del hackathon no confirman Testnet; es hipótesis.
- R-TIME: queda ~1 día para los Inc 1–6.

## Decisiones
- D1–D7: ver el historial del Inc 0A en `SMOKE-TEST.md`.
- D8: activo de pago P0 = XLM nativo vía SAC (testnet); dirección del SAC en el constructor; montos `i128` en stroops.
- D9: estructura mínima (React/Vite + workspace Rust + Stellar CLI), sin Stellar Scaffold.
- D10: comisión del 3% fuera del contrato P0 (hipótesis comercial; extensión `fee_bps` en v0.2+).
- D11: anti-duplicado obligatorio en el contrato, clave `(work_id, buyer, version)`.
- D12: la interfaz v0.2 está congelada; cualquier cambio vuelve a SA con BLOCKED.
- D13: crate `license-registry`, struct `LicenseRegistry`, wasm `license_registry.wasm`.
- D14: bindings TS con `npx @stellar/stellar-sdk generate` (el subcomando del CLI está deprecado).

## Primeras tareas propuestas para el Inc 1 (no iniciadas)
1. INC1-BC-01: implementar CONTRACT-INTERFACE v0.2 con los tests mínimos §7, los controles SEC C1..C22 aplicables y los tests de auth sin `mock_all_auths`; build wasm.
2. INC1-QA-01 (∥): alinear los oráculos TC-14/82..86/90 con PR-03; agregar TC de `StaleVersion`, paginación y colisión de códigos; confirmar el criterio axe-core.
3. INC1-SEC-01 + INC1-QA-02 (∥): revisión del contrato y validación de cobertura → G2.
4. Inmediatamente después, Inc 2: deploy en testnet, confirmación on-chain del SAC de XLM y TTL del wasm.

## Instrucciones para retomar
1. Iniciar con `claude --agent orchestrator` desde `C:\Users\Esteban\stellar-hackaton`.
2. Leer este archivo. No iniciar el Inc 1 sin autorización del usuario y sin el target wasm instalado.
