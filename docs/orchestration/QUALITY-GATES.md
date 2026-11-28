# Quality Gates

**Reglas transversales:** ningún gate se aprueba sin evidencia. No se avanza con defectos críticos de seguridad, tests críticos fallidos u operaciones financieras inconsistentes. Nada de resultados inventados, defectos ocultos ni mocks presentados como transacciones reales. Solo testnet.

**Estado vs veredicto:** el Estado de una tarea (PASS | FAIL | BLOCKED) describe su ejecución; el Veredicto de gate (GO | NO-GO) de QA y SEC describe el producto revisado (`AGENT-CONTRACTS.md` regla 8).

**Procedimiento ante un bloqueo (todos los gates):** (1) se registra BLOCKED en `EXECUTION-STATE.md` con la causa y la evidencia; (2) hasta 2 rondas automáticas de corrección con el agente dueño; (3) si persiste, se reporta al usuario con las opciones (reducir alcance, workaround documentado, aceptar el riesgo explícitamente). El orquestador nunca aprueba por su cuenta un gate con NO-GO de SEC o QA.

**Roadmap acelerado (0B):** G4 fusiona los antiguos G4 (Marketplace) y G5 (License Purchase); G5 fusiona los antiguos G6 (Dashboards & Evidence) y G7 (Security & Regression). Las validaciones de los gates originales se conservan completas.

| Gate | Prerrequisitos | Validaciones obligatorias | Evidencias | Responsables | GO | NO-GO |
|---|---|---|---|---|---|---|
| **G0** Agentic Foundation | Inc 0A ejecutado | 7 definiciones válidas y reconocidas; delegación nativa real a ≥3 agentes; Raven y Skills verificados en subagentes; docs de orquestación; research preservado; sin cambios en la configuración global | `SMOKE-TEST.md`, listado de archivos, `git status` | ORC, QA | Todo con evidencia y QA GO | Agente no invocable, delegación simulada, research alterado |
| **G1** Product Foundation & Hardening | G0 GO | Hardening hecho o limitaciones documentadas; diferenciación confirmada (evidencia vs hipótesis); SPEC completo; P0 definido; historias con criterios verificables; arquitectura aprobada; componentes reutilizables identificados; interfaz del contrato v0.1; estrategia QA; threat model revisado; checkpoint local. **Diseño y entorno se evalúan por separado** | `HARDENING-REPORT.md`, `docs/research/HUMANMADE-DIFFERENTIATION.md`, `docs/product/*`, `docs/architecture/*`, `docs/SETUP.md`, `docs/qa/*`, `docs/security/THREAT-MODEL.md`, hash del commit | ORC, PR, SA, QA, SEC | Diseño: requisitos testeables, interfaz congelada para Inc 1, sin riesgos críticos sin mitigar, QA GO y SEC GO. Entorno: Rust+wasm y Stellar CLI verificados | Ambigüedades críticas, equivalente sustancial sin pivot, alcance que no entra en el deadline. **Si falta Rust o Stellar CLI se puede aprobar el diseño, pero el entorno queda NO operativo y el Inc 1 no arranca** |
| **G2** Smart Contract | G1 GO (diseño + entorno) | `cargo test` en verde; tests de auth negativos; compra atómica; compra duplicada rechazada; versión/precio aceptados verificados; licencias inmutables; revisión SEC sin Críticas/Altas abiertas; QA valida cobertura contra criterios | Salida de tests, reporte SEC, reporte QA | BC, SEC, QA | Tests pasan, SEC GO, QA GO | Tests fallidos, hallazgo Crítico/Alto, pagos inconsistentes |
| **G3** Stellar Testnet | G2 GO | Deploy en **testnet**; ≥1 invocación real por función crítica; contract id registrado; verificación en Stellar Expert (testnet) | Contract id, hashes de tx, comandos ejecutados | BC, QA | Txs confirmadas y verificadas por QA | Tx fallida o no verificable, uso de mainnet |
| **G4** Marketplace & Purchase | G3 GO | UI con wallet en testnet; lectura real del contrato; datos mock rotulados; accesibilidad básica; compra end-to-end en testnet; montos exactos en unidades mínimas; casos negativos (fondos insuficientes, firma rechazada, versión/precio cambiados, compra duplicada) | Capturas, Vitest, escenarios QA, hashes de tx, balances antes/después, reporte financiero QA+SEC | FE, BC, QA, SEC | Flujo P0 completo con datos reales, montos cuadran al stroop, SEC GO, QA GO | Interfaz inventada, mock como real, cualquier inconsistencia financiera |
| **G5** Dashboards, Security & QA | G4 GO | Paneles con datos on-chain reales; evidencias trazables; revisión final SEC; regresión completa; defectos críticos cerrados | Capturas + hashes, suite E2E, reportes finales | FE, QA, SEC, BC/FE | 0 Críticas/Altas abiertas, regresión verde, evidencias reproducibles | Datos no trazables, defecto crítico abierto, test crítico fallido |
| **G6** Release Candidate | G5 GO; autorización de deploy público | Deploy público autorizado funcional; README reproducible; sin secretos en el repo; solo testnet | URL pública, grep de secretos, checklist ORC | ORC, QA | RC verificable por un tercero | Deploy roto, secretos expuestos |

El Inc 6 (Submission) no tiene gate técnico: requiere G6 GO y autorización explícita del usuario para publicar.


## Modo FAST de QA (vigente desde Inc 4B, orden del usuario 2026-11-28)
- Evidencia por cambio: hasta 5 casos Playwright filtrados de los tests existentes; por release, hasta 12; tsc, lint y build una vez sobre el candidato final.
- La regresión completa (Playwright 7 proyectos, Vitest completo, Rust sin cambios en el contrato) solo con autorización explícita. El CI de GitHub aporta la regresión amplia.
- Se mantienen siempre: el escaneo de secretos del historial antes de publicar, los controles críticos de seguridad y la regla de no declarar PASS sobre lo no ejecutado.
