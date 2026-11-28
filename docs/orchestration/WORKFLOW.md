# Workflow y DAG: HumanMade

El DAG se ejecuta mediante **delegación nativa** (herramienta `Agent`) más seguimiento manual en `EXECUTION-STATE.md`. No hay un motor DAG. Ningún incremento arranca sin autorización del usuario. Roadmap **acelerado** (ajustado en el Inc 0B al deadline del sáb 2026-11-28 23:59). Se fusionaron incrementos, pero ningún control de seguridad o calidad se eliminó: cada gate fusionado conserva todas las validaciones de los gates originales (ver `QUALITY-GATES.md`).

Abreviaturas: ORC = orchestrator, PR = product-research, SA = solution-architect, BC = blockchain-engineer, FE = frontend-engineer, SEC = security-reviewer, QA = qa-sdet.

```mermaid
flowchart TD
  subgraph I0A[Inc 0A · Agentic Foundation]
    A1[Config. + smoke tests · ORC/PR/SA/QA] --> G0{{G0}}
  end
  subgraph I0B[Inc 0B · Product Foundation & Hardening]
    H0[Hardening · ORC] --> CP1[Checkpoint 1 · ORC]
    CP1 --> B1[Diferenciación + SPEC + historias · PR]
    CP1 --> B0[Entorno + reutilización · SA]
    B1 --> B3[Arquitectura + interfaz contrato v0.1 · SA]
    B0 --> B3
    B3 --> B4[Estrategia de pruebas · QA]
    B3 --> B5[Threat model · SEC]
    B4 --> BT[Bootstrap técnico · ORC+SA → BC/FE]
    B5 --> BT
    BT --> G1{{G1}}
  end
  subgraph I1[Inc 1 · Smart Contract Foundation]
    C1[Contrato + tests unitarios · BC] --> C2[Revisión seguridad · SEC]
    C1 --> C3[Validación QA · QA]
    C2 --> G2{{G2}}
    C3 --> G2
  end
  subgraph I2[Inc 2 · Stellar Testnet]
    D1[Deploy testnet + invocaciones · BC] --> D2[Validación de tx · QA]
    D2 --> G3{{G3}}
  end
  subgraph I3[Inc 3 · Marketplace & Purchase]
    E1[Marketplace + wallets + compra · FE]
    E2[Escenarios E2E/financieros · QA]
    E1 --> E3[Validación financiera · QA ∥ SEC]
    E2 --> E3
    E3 --> G4{{G4}}
  end
  subgraph I4[Inc 4 · Dashboards, Security & QA]
    F1[Paneles creador/comprador · FE] --> F2[Revisión final · SEC]
    F1 --> F3[Regresión + evidencias · QA]
    F2 --> F4[Corrección defectos · BC/FE]
    F3 --> F4
    F4 --> G5{{G5}}
  end
  subgraph I5[Inc 5 · Release Candidate]
    K1[Deploy público autorizado + README · ORC] --> G6{{G6}}
  end
  subgraph I6[Inc 6 · Hackathon Submission]
    L1[Pitch · video · entrega autorizada · ORC+PR]
  end
  G0 --> H0
  G1 --> C1
  G2 --> D1
  G3 --> E1
  G3 --> E2
  G4 --> F1
  G5 --> K1
  G6 --> L1
```

## Tabla de dependencias

| Inc | Tarea | Agente | Depende de | Paralelizable con | Gate |
|---|---|---|---|---|---|
| 0A | Configuración + SMOKE-01..03 | ORC, PR, SA, QA | — | — | G0 |
| 0B | Hardening (hook Bash+PowerShell, secretos, ownership, permisos) | ORC | G0 | — | G1 |
| 0B | Checkpoint 1 (commit local autorizado) | ORC | Hardening | — | G1 |
| 0B | INC0B-PR-01 diferenciación + SPEC + historias + MVP | PR | Checkpoint 1 | INC0B-SA-01 | G1 |
| 0B | INC0B-SA-01 entorno + reutilización + activo (independiente del SPEC) | SA | Checkpoint 1 | INC0B-PR-01 | G1 |
| 0B | INC0B-SA-02 arquitectura, modelo de datos, interfaz v0.1, ADR | SA | PR-01 (GO), SA-01 | — | G1 |
| 0B | INC0B-QA-01 estrategia, casos, trazabilidad | QA | SA-02 | INC0B-SEC-01 | G1 |
| 0B | INC0B-SEC-01 threat model | SEC | SA-02 | INC0B-QA-01 | G1 |
| 0B | Bootstrap técnico mínimo (sin lógica de negocio) | ORC coordina; BC (`contracts/`) ∥ FE (`app/`) | QA-01 y SEC-01 sin NO-GO | BC ∥ FE (archivos disjuntos) | G1 |
| 1 | Contrato de licenciamiento + tests unitarios | BC | G1 + **entorno operativo** (Rust, Stellar CLI) | — | G2 |
| 1 | Revisión de seguridad | SEC | Contrato | Validación QA | G2 |
| 1 | Validación QA del contrato | QA | Contrato | Revisión SEC | G2 |
| 2 | Deploy testnet + invocaciones reales + evidencias | BC | G2 | — | G3 |
| 2 | Validación de transacciones | QA | Deploy | — | G3 |
| 3 | Marketplace, wallets, registro, publicación y compra | FE (+BC soporte) | G3 (interfaz congelada, contract id) | Escenarios QA | G4 |
| 3 | Escenarios E2E y financieros | QA | G3 | Marketplace | G4 |
| 3 | Validación financiera end-to-end | QA ∥ SEC | Marketplace | — | G4 |
| 4 | Paneles de creador y comprador | FE | G4 | — | G5 |
| 4 | Revisión final de seguridad | SEC | Paneles | Regresión | G5 |
| 4 | Regresión + evidencias verificables | QA | Paneles | Revisión SEC | G5 |
| 4 | Corrección de defectos (máx. 2 rondas) | BC / FE | Hallazgos | — | G5 |
| 5 | RC + deploy público del frontend (autorizado) + README reproducible | ORC (contenido de SA/BC/FE) | G5 | — | G6 |
| 6 | Pitch, video, entrega (autorizada) | ORC + PR | G6 | — | — |

## Inc 4A: Branding & Commercial Experience (autorizado 2026-11-27)
Secuencia: UX spec (brand-ux-designer; en esta sesión, solution-architect por desvío) ∥ plan QA → FE implementa → QA ∥ SEC → G5 → checkpoint local. Máx. 2 concurrentes. 4B (Security & Release) requiere autorización aparte.

## QA FAST (Inc 4B+)
Validación de QA en modo FAST por defecto (ver `QUALITY-GATES.md`). Una regresión de CI extensa no bloquea tareas independientes (publicación, deploy, smoke).

## Calendario orientativo (estimación, no compromiso)
El deadline (sáb 2026-11-28 23:59) deja ~1,5 días desde el cierre del 0B. Orden de recorte si falta tiempo: P1 completo → paneles avanzados (Inc 4 se reduce a una vista de consulta) → estilo visual. **Nunca** se recortan: tests de autorización, validación financiera, revisión SEC del contrato, evidencias reales de testnet.

| Bloque | Incremento | Ventana objetivo |
|---|---|---|
| 1 | Inc 1 + Inc 2 (contrato → testnet temprano) | sáb mañana |
| 2 | Inc 3 (marketplace + compra) | sáb mediodía/tarde |
| 3 | Inc 4 + Inc 5 | sáb tarde |
| 4 | Inc 6 (entrega) | sáb noche, con margen antes de 23:59 |

Prerrequisito duro para el bloque 1: Rust (target wasm) y Stellar CLI instalados por el usuario (`docs/SETUP.md`).
