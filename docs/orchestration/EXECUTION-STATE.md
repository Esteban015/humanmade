# EXECUTION STATE

- **Producto:** HumanMade: consentimiento, licenciamiento y compensación para creadores humanos frente a la IA (Stellar/Soroban)
- **Hackathon:** Sin Coordenadas 2026 (la página oficial se titula "Hackathon FLAT 2026 · BAF × Stellar"). Deadline sáb 2026-11-28 23:59 (hora de Argentina), entrega en Apex
- **Incremento actual:** **0B, Product Foundation & Hardening: COMPLETADO** (2026-11-27). Inc 1 **no iniciado**: requiere autorización del usuario y el entorno operativo
- **Último gate:** **G1 = GO (diseño) / Entorno NO OPERATIVO** (falta el target `wasm32v1-none`)
- **Última actualización:** 2026-11-27
- **Checkpoints Git:** `991070e` chore: bootstrap HumanMade agentic foundation · checkpoint 2 "docs: define HumanMade product and technical foundation" (el hash se informa en el reporte del 0B y en `git log`)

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
