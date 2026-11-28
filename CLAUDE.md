# HumanMade: guía del proyecto

**Producto:** plataforma de consentimiento, licenciamiento y compensación para creadores humanos y organizaciones cuyos contenidos se usan en IA. Stellar + Soroban (Rust), frontend React + TypeScript + Vite. Desarrollo en Windows y VS Code.
**Hackathon:** Sin Coordenadas 2026 (BAF + Stellar). Track principal Arte; secundarios Memoria y Territorio. **Deadline: sábado 2026-11-28 23:59.**
**Base de research:** `docs/research/ecosystem-research.md` (veredicto preliminar GO 42/50). No modificarla ni repetirla.

## Idioma (política permanente, Inc 3)
- Toda comunicación entre orquestador, subagentes y usuario es **en español**: reportes, explicaciones, handoffs, hallazgos de seguridad, resultados de QA, documentación técnica y funcional interna, resúmenes y solicitudes de autorización.
- Quedan en inglés: código fuente, nombres de funciones/clases/variables, APIs, identificadores técnicos, comandos, mensajes originales de error de herramientas, Conventional Commits, estados PASS/FAIL/BLOCKED y veredictos GO/NO-GO.
- No se traducen masivamente documentos existentes ni se modifican archivos generados automáticamente.
- Producto: la UI arranca en español, con una estructura simple de textos que permita sumar inglés después (sin infraestructura i18n compleja en el MVP).
- El idioma de la documentación consultada no determina el de las respuestas.

## Retomar el contexto (siempre primero)
1. Lee `docs/orchestration/EXECUTION-STATE.md`: incremento actual, último gate, próximas tareas.
2. Inicia el orquestador como sesión principal: `claude --agent orchestrator`.
3. **No arranques un incremento nuevo sin autorización explícita del usuario.**

## Agentes (`.claude/agents/`)
| Agente | Rol | Ownership |
|---|---|---|
| orchestrator | Sesión principal: planifica, delega, aplica gates | `CLAUDE.md`, `.claude/`, `docs/orchestration/` |
| product-research | Research (Raven), SPEC, historias de usuario | `docs/research/`, `docs/product/` |
| solution-architect | Arquitectura, ADRs, interfaces versionadas | `docs/architecture/` |
| blockchain-engineer | Contratos Soroban, tests unitarios, testnet | `contracts/`, `scripts/stellar/` |
| frontend-engineer | App React, wallets, transacciones | `app/` (o lo que defina la arquitectura) |
| security-reviewer | Revisión independiente, GO/NO-GO | `docs/security/` |
| qa-sdet | Estrategia de pruebas, E2E, gates, GO/NO-GO | `docs/qa/`, `e2e/`, `scripts/qa/`, `.github/workflows/` |
| brand-ux-designer | Especificación visual y UX, kit de marca, accesibilidad (Inc 4A+) | `docs/design/` (`BRAND-GUIDELINES.md` es del usuario, solo lectura). No edita `app/`. Requiere reiniciar la sesión para ser reconocido |

### Archivos compartidos y de raíz (dueño único; el orquestador coordina los cambios)
| Archivo / ruta | Dueño | Notas |
|---|---|---|
| `README.md`, `docs/ROADMAP.md` | orchestrator | El contenido técnico lo aportan SA, BC y FE vía tarea |
| `.gitignore`, `.editorconfig`, `.gitattributes`, `.env.example` (raíz) | orchestrator | `.env.example` sin valores sensibles |
| `package.json` y lockfile **de la raíz** (si hay workspace) | orchestrator | Cambios a pedido de FE o QA |
| `app/package.json`, `app/package-lock.json`, configs de Vite/TS/Vitest en `app/` | frontend-engineer | |
| `Cargo.toml` y `Cargo.lock` (raíz o workspace de contratos), `contracts/**` | blockchain-engineer | |
| `scripts/stellar/` | blockchain-engineer | Solo testnet |
| `docs/deployment/` (evidencias de testnet, `testnet-evidence.json`) | blockchain-engineer | Solo datos públicos. QA y SEC aportan en sus propios reportes |
| `app/src/contract/` (bindings TS generados) | blockchain-engineer (generación, Inc 2) → frontend-engineer (consumo, Inc 3+) | El orquestador secuencia: nunca concurrente con FE |
| `scripts/dev/` | frontend-engineer | |
| `scripts/qa/`, `.github/workflows/` (CI/CD) | qa-sdet | La pipeline no despliega en mainnet ni usa secretos de mainnet |
| `docs/SETUP.md` | solution-architect | |
| `.claude/hooks/`, `.claude/settings.json` | orchestrator | `.claude/settings.local.json` es personal y no se versiona |

Regla: si una tarea necesita tocar un archivo de otro dueño, el agente devuelve BLOCKED y el orquestador reasigna o secuencia la tarea.

## Seguridad de ejecución
- El hook `PreToolUse` (`.claude/hooks/guard-commands.mjs`) inspecciona **Bash y PowerShell**. Bloquea git destructivo, `--no-verify`, mainnet (flags, passphrase, endpoints), lectura de `.env`, claves y config global, instalaciones de SO o globales y borrados recursivos amplios. Pide confirmación para commit, push y RPC no testnet.
- Es una defensa en profundidad, **no una frontera infalible**. Rigen además las reglas de este archivo. Detalle en `docs/orchestration/HARDENING-REPORT.md`.

## Protocolo de delegación
- Delegar con la herramienta nativa `Agent`. **No simular agentes** en una sola respuesta.
- Toda tarea y todo retorno siguen `docs/orchestration/AGENT-CONTRACTS.md`. Plantilla de traspaso: `docs/orchestration/HANDOFF-TEMPLATE.md`.
- **Concurrencia (política del orquestador):** máximo 2 subagentes en paralelo, solo con dependencias resueltas y archivos disjuntos.
- Un único dueño por archivo durante una tarea. El orquestador coordina los archivos compartidos.
- Máximo 2 rondas automáticas de corrección. Si el bloqueo persiste: BLOCKED en EXECUTION-STATE y reporte.
- Contexto mínimo por tarea (rutas y secciones, no documentos completos). No activar agentes innecesarios.

## Quality gates
DAG en `docs/orchestration/WORKFLOW.md`, criterios en `docs/orchestration/QUALITY-GATES.md`. Ningún gate se aprueba sin evidencia. No se avanza con defectos críticos de seguridad, con tests críticos fallidos ni con operaciones financieras inconsistentes.

## Reglas globales
- No inventar resultados, comandos ejecutados, herramientas, APIs ni ids de Raven. No presentar mocks como transacciones reales.
- Solo **testnet**; nunca mainnet ni fondos reales. Ningún secreto, clave privada ni credencial en el repo ni en los docs.
- Git: commits locales solo con autorización. Prohibido push sin autorización, force push, `git reset --hard`, `git clean` destructivo, saltear hooks y modificar ramas protegidas.
- No instalar Docker, WSL ni dependencias del SO. No modificar la configuración global del usuario ni desactivar permisos.
- **No ampliar el alcance sin autorización del usuario.**
