# EXECUTION STATE

- **Producto:** HumanMade: consentimiento, licenciamiento y compensación para creadores humanos frente a la IA (Stellar/Soroban)
- **Hackathon:** Sin Coordenadas 2026. Deadline sáb 2026-11-28 23:59
- **Incremento actual:** **0B, Product Foundation & Hardening (en curso, autorizado por el usuario 2026-11-27)**. Fase A (hardening) completa; Fase B (checkpoint) en curso
- **Último gate:** **G0 = GO** (veredicto QA en SMOKE-03). La reserva R7 se cerró: el usuario confirmó que el cambio en `~/.claude/settings.json` fue suyo e intencional, hecho fuera de la orquestación
- **Última actualización:** 2026-11-27
- **Último checkpoint Git:** ninguno (el repo no tiene commits; el checkpoint requiere autorización del usuario)

## Tareas completadas
- Inspección inicial: Claude Code 2.1.332; Raven MCP `stellar-raven` conectado (scope **local** del proyecto, https://raven.stellar.org/mcp); plugin `stellar-dev` 1.2.0 (scope user) con las skills agentic-payments, assets, cross-chain, dapp, data, smart-contracts, standards y zk-proofs; repo `master` sin commits.
- Creación de los 7 agentes en `.claude/agents/`, `CLAUDE.md`, `.claude/settings.json` y los docs de orquestación.
- Validación estática de las definiciones y del JSON de settings.
- Etapa 1: intento de delegación → BLOCKED (los agentes no estaban cargados). Resuelto al reiniciar.
- Etapa 2 (sesión con `--agent orchestrator`): `claude plugin validate .claude/agents` → passed. SMOKE-01b PASS, SMOKE-01 PASS (Raven ok), SMOKE-02 PASS (Skill `stellar-dev:smart-contracts` ok), SMOKE-03 **G0 GO**. Detalle en `SMOKE-TEST.md`.

## En progreso
- Ninguna tarea.

## Próximas tareas
1. Usuario: confirmar que no modificó a propósito `~/.claude/settings.json` (reserva del ítem 7 de G0).
2. Usuario: decidir cómo tratar H1 (deny solo para Bash) y los Medios de SMOKE-02. Es una tarea del orquestador (ownership `.claude/`) y debe estar resuelta antes de G2.
3. **Con autorización:** checkpoint Git local y luego el Incremento 0B. **No iniciado.**

## Agentes involucrados
orchestrator (sesión principal), product-research (SMOKE-01b, SMOKE-01), solution-architect (SMOKE-02), qa-sdet (SMOKE-03).

## Decisiones
- D1: modelo `sonnet` para los especialistas y `inherit` para el orquestador (no se toca la configuración global).
- D2: el orquestador corre como agente principal vía `--agent` (los subagentes no se usan para orquestar). Se restringe a `Agent(<6 especialistas>)`.
- D3: las skills de Stellar se cargan bajo demanda con la herramienta `Skill`, sin el campo `skills` (que inyecta el contenido completo), para ahorrar tokens.
- D4: concurrencia máxima de 2 como **política** documentada, no como límite técnico.
- D5: `.claude/settings.json` del proyecto con reglas `deny` y `ask` solo para operaciones destructivas o irreversibles (reset --hard, clean, force push, --no-verify, mainnet, lectura de .env) y `ask` para commit y push. Esas reglas cubren la herramienta Bash; para PowerShell rigen las reglas de CLAUDE.md. (SMOKE-02 lo eleva a hallazgo Alto H1.)
- D6: `maxTurns` por agente (30–50) como freno a los ciclos indefinidos.
- D7: el retorno de SMOKE-03 con "Estado: DONE" se acepta como desvío menor de formato (el veredicto y la evidencia están completos).

## Bloqueos y defectos abiertos
- ~~B1: agentes no reconocidos~~ → **resuelto** (reinicio con `--agent orchestrator`).
- B2 (para el Inc 1, no afecta G0): **Rust/cargo y Stellar CLI no están instalados**. El usuario debe instalarlos (no se instalan dependencias del SO automáticamente).
- ~~R7~~ → **cerrado**: cambio intencional del usuario en su configuración global, fuera del alcance del proyecto.
- ~~H1, M1–M5~~ → **resueltos** en 0B Fase A (hook Bash+PowerShell verificado en la sesión). Ver `HARDENING-REPORT.md`; las limitaciones residuales están en su §6.

## Archivos relevantes
- `CLAUDE.md`, `.claude/settings.json`, `.claude/agents/*.md`
- `docs/orchestration/{WORKFLOW,AGENT-CONTRACTS,QUALITY-GATES,EXECUTION-STATE,HANDOFF-TEMPLATE,SMOKE-TEST}.md`
- `docs/research/ecosystem-research.md` (preservado; sha256 `f8454a2d…91e7`, reverificado en la etapa 2)

## Instrucciones para retomar
1. Iniciar con `claude --agent orchestrator` desde `C:\Users\Esteban\stellar-hackaton`.
2. Leer este archivo y `SMOKE-TEST.md` (sección "Etapa 2").
3. Resolver R7 y decidir sobre H1 con el usuario. Pedir autorización para el checkpoint Git y para iniciar el Incremento 0B.
