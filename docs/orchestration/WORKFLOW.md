# Workflow y DAG: HumanMade

El DAG se ejecuta mediante **delegación nativa** (herramienta `Agent`) más seguimiento manual en `EXECUTION-STATE.md`. No hay un motor DAG. Este roadmap es **preliminar** y se ajusta en el Incremento 0B. Ningún incremento arranca sin autorización del usuario.

Abreviaturas: ORC = orchestrator, PR = product-research, SA = solution-architect, BC = blockchain-engineer, FE = frontend-engineer, SEC = security-reviewer, QA = qa-sdet.

```mermaid
flowchart TD
  subgraph I0A[Inc 0A · Agentic Foundation]
    A1[Inspección · ORC] --> A2[Config. agentes · ORC]
    A2 --> A3[Validación definiciones · ORC]
    A3 --> S1[SMOKE-01 · PR]
    A3 --> S2[SMOKE-02 · SA]
    S1 --> S3[SMOKE-03 · QA]
    S2 --> S3
    S3 --> G0{{G0}}
  end
  subgraph I0B[Inc 0B · Product Foundation]
    B1[Research focalizada + diferenciación · PR] --> B2[Product SPEC · PR]
    B2 --> B3[Arquitectura + interfaces v0.1 · SA]
    B2 --> B4[Revisión temprana requisitos · QA]
    B3 --> B5[Threat model inicial · SEC]
    B3 --> B4
    B4 --> G1{{G1}}
    B5 --> G1
  end
  subgraph I1[Inc 1 · Smart Contract Foundation]
    C1[Contratos + tests unitarios · BC] --> C2[Revisión seguridad · SEC]
    C1 --> C3[Validación QA · QA]
    C2 --> G2{{G2}}
    C3 --> G2
  end
  subgraph I2[Inc 2 · Testnet Bootstrap]
    D1[Deploy testnet · BC] --> D2[Validación de tx · QA]
    D2 --> G3{{G3}}
  end
  subgraph I3[Inc 3 · Marketplace]
    E1[Marketplace UI · FE]
    E2[Escenarios QA · QA]
    E1 --> G4{{G4}}
    E2 --> G4
  end
  subgraph I4[Inc 4 · License Purchase]
    F1[Integración contrato↔UI · FE+BC] --> F2[Validación financiera · QA+SEC]
    F2 --> G5{{G5}}
  end
  subgraph I5[Inc 5 · Dashboards & Evidence]
    H1[Dashboards · FE] --> H2[Evidencias · QA]
    H2 --> G6{{G6}}
  end
  subgraph I6[Inc 6 · Security & Regression]
    J1[Revisión final · SEC] --> J3[Corrección defectos · BC/FE]
    J2[Regresión · QA] --> J3
    J3 --> G7{{G7}}
  end
  subgraph I7[Inc 7 · Release Candidate]
    K1[Validación ORC + deploy público autorizado] --> G8{{G8}}
  end
  subgraph I8[Inc 8 · Submission]
    L1[Pitch · video · README · publicación autorizada]
  end
  G0 --> B1
  G1 --> C1
  G2 --> D1
  G3 --> E1
  G3 --> E2
  G4 --> F1
  G5 --> H1
  G6 --> J1
  G6 --> J2
  G7 --> K1
  G8 --> L1
```

## Tabla de dependencias

| Inc | Tarea | Agente | Depende de | Paralelizable con | Gate |
|---|---|---|---|---|---|
| 0A | Inspección, configuración, validación | ORC | — | — | — |
| 0A | SMOKE-01 lectura del research | PR | Validación | SMOKE-02 | G0 |
| 0A | SMOKE-02 revisión de agentes | SA | Validación | SMOKE-01 | G0 |
| 0A | SMOKE-03 veredicto | QA | SMOKE-01, SMOKE-02 | — | G0 |
| 0B | Validación focalizada de diferenciación | PR | G0 | — | G1 |
| 0B | Product SPEC + historias + criterios | PR | Diferenciación | — | G1 |
| 0B | Arquitectura, ADRs, interfaces v0.1 | SA | SPEC | — | G1 |
| 0B | Revisión temprana de requisitos | QA | SPEC, Arquitectura | Threat model | G1 |
| 0B | Threat model inicial | SEC | Arquitectura | Revisión QA | G1 |
| 1 | Contratos + tests unitarios | BC | G1 | — | G2 |
| 1 | Revisión de seguridad | SEC | Contratos | Validación QA | G2 |
| 1 | Validación QA de contratos | QA | Contratos | Revisión SEC | G2 |
| 2 | Deploy testnet + evidencias | BC | G2 | — | G3 |
| 2 | Validación de transacción | QA | Deploy | — | G3 |
| 3 | Marketplace UI | FE | G3 (interfaces congeladas) | Escenarios QA | G4 |
| 3 | Escenarios E2E | QA | G3 | Marketplace | G4 |
| 4 | Integración de compra de licencia | FE (+BC soporte) | G4 | — | G5 |
| 4 | Validación financiera e integración | QA + SEC | Integración | (QA ∥ SEC) | G5 |
| 5 | Dashboards | FE | G5 | — | G6 |
| 5 | Evidencias verificables | QA | Dashboards | — | G6 |
| 6 | Revisión final de seguridad | SEC | G6 | Regresión | G7 |
| 6 | Regresión | QA | G6 | Revisión SEC | G7 |
| 6 | Corrección de defectos | BC / FE | Hallazgos | — | G7 |
| 7 | RC + deploy público (autorizado) | ORC | G7 | — | G8 |
| 8 | Pitch, video, README, publicación (autorizada) | ORC + PR | G8 | — | — |

**Nota de calendario:** con el deadline del 2026-11-28 23:59, el 0B debe ajustar el roadmap. Lo más probable es fusionar los incrementos 3+4 y 5+6.
