# Smoke test de orquestación: Incremento 0A

## Etapa 1: sesión de configuración (2026-11-27)

**Contexto:** las definiciones de `.claude/agents/` se crearon durante una sesión que ya estaba corriendo y que no se inició con `--agent orchestrator`. La sesión principal actuó como orquestador siguiendo `CLAUDE.md`.

### Validación de definiciones (ejecutada)
- Frontmatter de los 7 archivos extraído con `awk`: `name`, `model`, `tools` y `maxTurns` presentes y bien formados (salida en el log de la sesión).
- `.claude/settings.json` parsea como JSON válido (`python -c "json.load(...)"` → `settings.json OK`).
- Integridad del research: `sha256sum docs/research/ecosystem-research.md` → `f8454a2de9ee382089ad713891bf36e6f4f470ff990f10ae64414cf639ec91e7`.

### Intento de delegación nativa (ejecutado)
| Task | Agente | Invocación real | Resultado |
|---|---|---|---|
| SMOKE-01 | product-research | Sí, herramienta `Agent` con `subagent_type: product-research` | **BLOCKED**: `Agent type 'product-research' not found. Available agents: claude, claude-code-guide, Explore, general-purpose, Plan, statusline-setup, vercel:ai-architect, vercel:deployment-expert, vercel:performance-optimizer, web-fetch` |
| SMOKE-02 | solution-architect | Sí, `subagent_type: solution-architect` | **BLOCKED**: mismo error |
| SMOKE-03 | qa-sdet | No (depende de SMOKE-01 y SMOKE-02) | **BLOCKED** por dependencias |

**Diagnóstico:** la sesión en curso no cargó los agentes del proyecto. La documentación oficial indica que Claude Code vigila `.claude/agents/`, pero en este caso el directorio no existía al iniciar la sesión, y la propia documentación recomienda reiniciar si no encuentra el agente. **Hace falta reiniciar.** No se simuló ninguna respuesta de agente.

## Etapa 2: tras reiniciar (ejecutada 2026-11-27)

**Contexto:** sesión iniciada con `claude --agent orchestrator`. La herramienta `Agent` lista como tipos invocables los 6 especialistas: blockchain-engineer, frontend-engineer, product-research, qa-sdet, security-reviewer y solution-architect.

### Evidencias del orquestador (ejecutadas)
- `claude plugin validate .claude/agents` → `✔ Validation passed`, exit 0.
- `sha256sum docs/research/ecosystem-research.md` → `f8454a2de9ee382089ad713891bf36e6f4f470ff990f10ae64414cf639ec91e7` (idéntico al de la etapa 1).
- `git status --short -uall` → solo archivos `??`: 7 en `.claude/agents/`, `.claude/settings.json`, `CLAUDE.md`, 6 en `docs/orchestration/` y `docs/research/ecosystem-research.md`. Sin commits.

### Delegación nativa real (herramienta `Agent`)
| Task | Agente | Estado | Resultado clave |
|---|---|---|---|
| SMOKE-01b | product-research | PASS | Producto HumanMade, GO, 42/50 (ecosystem-research.md:22, 108, 270, 274; el orquestador verificó las citas con Grep) |
| SMOKE-01 | product-research | PASS | Secciones 0 y 4 leídas. 3 riesgos: originalidad no probada (:26), bases de Sin Coordenadas sin confirmar (:28), riesgo ético y legal en la vertical Saberes (:14, :272). **Raven:** 1 llamada `mcp__stellar-raven__search({query:"soroban authorization require_auth docs",limit:3})` → ok, total 20, ids `stellarDocs.search_soroban_contract_docs`, `stellarDocs.search_asset_token_docs`, `lumenloop.search_content_semantic` |
| SMOKE-02 | solution-architect | PASS | **Skills:** `Skill("stellar-dev:smart-contracts")` cargó, encabezado "# Stellar Smart Contracts", ruta `~/.claude/plugins/cache/stellar-dev/stellar-dev/1.2.0/skills/smart-contracts`. Revisión de configuración: 0 Críticos, 1 Alto, 5 Medios, varios Bajos (ver abajo). El DAG no tiene ciclos |
| SMOKE-03 | qa-sdet | GO (con reserva) | Reprodujo el hash, `git status` y `plugin validate`. Checklist G0: ítems 1–6 PASS; ítem 7 PASS con reserva (ver abajo) |

Nota de formato: SMOKE-03 devolvió "Estado: DONE" en lugar de PASS/FAIL/BLOCKED (`AGENT-CONTRACTS.md` §2). El veredicto y la evidencia están completos, así que se acepta como desvío menor sin ronda de corrección.

### Hallazgos de configuración (SMOKE-02, abiertos)
- **ALTO (H1):** las reglas `deny`/`ask` de `.claude/settings.json` cubren solo `Bash(...)`. Los agentes con PowerShell (BC, FE, QA, SEC, ORC) no tienen ese bloqueo técnico para force push, reset --hard, --no-verify ni mainnet. Ya estaba aceptado como limitación en D5. QA: **no bloquea G0**, pero debe resolverse antes de G2/G3.
- **MEDIO:** archivos de raíz e infraestructura sin dueño (package.json, .gitignore, README, CI); `scripts/` fuera de `scripts/stellar/` sin dueño; la protección de `.env` es parcial (solo `Read`, no `Get-Content` ni `cat`, no `*.pem` ni `~/.config/stellar`); el bloqueo de mainnet no cubre variantes (`--network=mainnet`, `-n`, `--rpc-url`, passphrase); no hay reglas `allow`, lo que genera prompts de permisos.
- **BAJO:** la tarea F1 (FE+BC) necesita archivos disjuntos; las suites de integración de QA pueden solaparse con BC o FE; la UI depende de G3, cuando podría depender de G1; maxTurns de 30–50 puede quedar corto; no hay hooks que apliquen el ownership.

### Reserva del ítem 7 (configuración global)
QA observó que `~/.claude/settings.json` tiene mtime 2026-11-27 00:41:57 y no tiene línea base para atribuirlo. En esta sesión, ninguna llamada a herramientas del orquestador ni de los subagentes escribió ese archivo. Probablemente lo actualizó el propio Claude Code (plugins o estado), pero **no está verificado**. Queda pendiente la confirmación del usuario.

### Veredicto G0
**GO** (veredicto QA, SMOKE-03). No se cumple ninguna condición de NO-GO: todos los agentes se reconocen y se pueden invocar, la delegación fue real y el research está intacto. Condiciones: confirmación del usuario sobre el ítem 7 y H1 registrado como defecto abierto antes de G2.
