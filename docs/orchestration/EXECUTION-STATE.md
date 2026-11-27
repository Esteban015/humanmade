# EXECUTION STATE

- **Producto:** HumanMade: consentimiento, licenciamiento y compensación para creadores humanos frente a la IA (Stellar/Soroban)
- **Hackathon:** Sin Coordenadas 2026 (la página oficial se titula "Hackathon FLAT 2026 · BAF × Stellar"). Deadline sáb 2026-11-28 23:59 (hora de Argentina), entrega en Apex
- **Incremento actual:** **1, Smart Contract Foundation: COMPLETADO** (2026-11-27). Inc 2 **no iniciado**: requiere autorización del usuario
- **Último gate:** **G2 = GO** (SEC GO, QA GO, verificación del ORC). G1 = GO; entorno operativo

## Próximas tareas: Inc 2 Stellar Testnet (no iniciado)
1. INC2-BC-01: identidades testnet `hm-*` con Friendbot (solo nombres, sin exponer claves), deploy del WASM `5ca0cdbf…8300f0` con el constructor (`payment_token` = SAC de XLM confirmado on-chain), confirmación de que `TTL_EXTEND_TO` es aceptado, extensión del TTL del wasm, invocación real de cada función crítica (register, consent, publish, purchase, consultas, bump) y `testnet.json` con el contract id.
2. INC2-QA-01: validación TN: TC-82 (saldos reales al stroop con el fee), TC-83 (reenvío de la tx firmada), TC-85 (auth real), TC-86 (emisor del error sin fondos), TC-87 (TTL/archivado), verificación en Stellar Expert.
3. Generar los bindings TS (`npx @stellar/stellar-sdk generate`) para el Inc 3.
4. Antes del Inc 3: decisión SEC/FE Wallets Kit vs Freighter API (R-DEP1).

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
