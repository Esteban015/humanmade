# Hardening Report: Incremento 0B, Fase A

**Fecha:** 2026-11-27 · **Responsable:** orchestrator · **Origen:** hallazgos de SMOKE-02 (ver `SMOKE-TEST.md`)

## 1. Fuente técnica verificada
Antes de modificar `settings.json` se consultó la referencia oficial incluida en Claude Code 2.1.332: la skill `update-config` y su esquema `schema/permissions.json` y `schema/hooks.json`.
- Las reglas de permisos documentan `Bash(...)`, `Read(path)` y `Edit(path)`. **No se encontró una sintaxis documentada `PowerShell(...)`**, así que no se usó (no se inventan propiedades).
- Los hooks `PreToolUse` aceptan un `matcher` por nombre de herramienta (`Bash|PowerShell`). Exit 2 bloquea la llamada. `onFailure: "block"` convierte un fallo del hook en bloqueo (fail-closed). `shell: "bash"` es una propiedad válida.

## 2. Cambios aplicados
| Archivo | Cambio |
|---|---|
| `.claude/hooks/guard-commands.mjs` (nuevo) | Hook PreToolUse para **Bash y PowerShell**: normaliza el comando (minúsculas, sin comillas, backticks ni carets, espacios colapsados) y aplica reglas de bloqueo o de confirmación |
| `.claude/settings.json` | Registro del hook (`onFailure: block`, timeout 10 s). `deny` ampliado con `--network=mainnet\|public`, `.env` en subcarpetas, `*.pem`, `~/.config/stellar/**`, `~/.claude/settings.json`, `~/.claude/.credentials.json` y `Edit` sobre `.env`. `allow` solo para lectura: `git status`, `git log --oneline`, `git diff --stat` y `--version` de las herramientas |
| `.gitignore` (nuevo) | Excluye `.env*` (salvo `.env.example`), claves (`*.pem`, `*.key`, `*.p12`, `*.pfx`), identidades Stellar, `.claude/settings.local.json`, `target/`, `*.wasm`, `node_modules/`, `dist/` y los artefactos de Playwright |
| `CLAUDE.md` | Tabla de ownership para archivos de raíz y compartidos, `scripts/*`, CI/CD y lockfiles. Sección "Seguridad de ejecución" |
| `.claude/agents/qa-sdet.md`, `security-reviewer.md` | Estado de ejecución `PASS\|FAIL\|BLOCKED` separado del veredicto `GO\|NO-GO`. Política testnet-only en SEC |
| `docs/orchestration/AGENT-CONTRACTS.md` | Campo "Veredicto de gate" separado. Reglas 8 (estado ≠ veredicto) y 9 (no evadir el hook) |

## 3. Política del hook
**Bloquea (exit 2):**
- Git destructivo: `git reset --hard`, `git clean -f/-d/-x`, push forzado (`--force`, `-f`, `--force-with-lease`, `+refspec`), `--no-verify`, `git commit -n`, `git checkout/restore .`, borrar `main` o `master`, `git config --global/--system`.
- Borrados recursivos amplios (`rm -r`, `Remove-Item -Recurse`, `rd /s`) sobre `/`, `~`, `.`, `..`, `*`, `.git`, `C:\`, `$HOME`, `docs` o `.claude`.
- Mainnet: `--network[ =]mainnet|public|pubnet`, `-n mainnet`, `network use mainnet`, la passphrase "Public Global Stellar Network", `horizon.stellar.org` y los endpoints RPC mainnet, `STELLAR_NETWORK=mainnet`.
- Secretos: `stellar keys show/secret`, cualquier `.env*` salvo `.env.example`, `*.pem/.key/.p12/.pfx`, `~/.config/stellar`, `~/.claude/settings*.json` y `.credentials`, `OTEL_EXPORTER_OTLP_HEADERS` y el volcado de variables de entorno (`printenv`, `env`, `Get-ChildItem env:`).
- Configuración global y dependencias del SO: `npm -g`, `winget/choco/scoop install`, `wsl --install`, `setx`, `SetEnvironmentVariable(User|Machine)`, `--dangerously-skip-permissions`.

**Pide confirmación (`permissionDecision: "ask"`):** `git commit`, `git push` y `--rpc-url` que no sea testnet, futurenet ni localhost.

## 4. Validaciones ejecutadas (sin operaciones destructivas reales)
| Validación | Comando | Resultado |
|---|---|---|
| Suite de entradas simuladas (stdin JSON; nada se ejecuta) | `node <scratchpad>/guard-test.mjs .claude/hooks/guard-commands.mjs` | **59/59 OK** (15 allow, 39 block, 3 ask, passthrough para no-shell, fail-closed ante JSON inválido). En la primera corrida fallaron 4 casos (`commit -nm` y 3 borrados amplios) y en la segunda 1 falso positivo (`-n` dentro del mensaje de commit). Se corrigieron |
| Sintaxis de settings | `python -c "json.load(open('.claude/settings.json'))"` | `settings.json OK` (12 allow, 25 deny, matcher `Bash\|PowerShell`) |
| Pipe-test del comando del hook | `echo '{"tool_name":"Bash",...ls}' \| bash -c 'node "$CLAUDE_PROJECT_DIR/..."'` | exit 0 |
| **Hook activo en la sesión (PowerShell)** | herramienta PowerShell: `Write-Output "stellar keys show demo-probe"` (inofensivo) | **Bloqueado**: `PreToolUse:PowerShell hook error: ... HumanMade guard: blocked (printing a Stellar secret key)` |
| Comandos benignos pasan | PowerShell: `git --version; node --version` | `git version 2.52.0.windows.1`, `v25.9.0` |
| Definiciones de agentes | `claude plugin validate .claude/agents` | `✔ Validation passed`, exit 0 |

**Reinicio:** no hizo falta para el hook (la sesión recargó `settings.json` y la prueba lo confirma). Los cambios de texto en `qa-sdet.md` y `security-reviewer.md` se tomaron como válidos según la validación. Si un subagente invocado en esta sesión muestra el prompt anterior, hay que reiniciar con `claude --agent orchestrator`.

## 5. Estado de hallazgos de SMOKE-02
| ID | Hallazgo | Estado |
|---|---|---|
| H1 (Alto) | Las reglas deny solo cubrían Bash | **Resuelto**: el hook cubre Bash y PowerShell, verificado en la sesión |
| M1 | Archivos de raíz sin dueño | **Resuelto** (tabla en `CLAUDE.md`) |
| M2 | `scripts/` sin dueño fuera de `stellar/` | **Resuelto** (`scripts/dev` → FE, `scripts/qa` → QA) |
| M3 | Protección de `.env` y secretos parcial | **Resuelto** (deny Read/Edit ampliado + hook para shells + `.gitignore`) |
| M4 | Variantes de mainnet | **Resuelto** (flags, `=`, `-n`, passphrase, endpoints, env, `rpc-url` → ask) |
| M5 | Sin reglas `allow` | **Resuelto** (solo lectura y versiones, sin comodines de shell completo) |
| L-format | QA devolvía "DONE" | **Resuelto** (estado y veredicto separados) |
| Bajos restantes (F1 FE+BC, UI depende de G3, maxTurns, sin hooks de ownership) | | Se tratan en el roadmap (Fase 8) o quedan aceptados |

## 6. Limitaciones conocidas (no resolubles técnicamente aquí)
1. **El hook no es una frontera de seguridad.** Se evade escribiendo un script a disco y ejecutándolo, con codificación (`-EncodedCommand`, base64), alias o variables que arman la cadena en tiempo de ejecución. La defensa real es: (a) **no existen claves de mainnet** en el equipo del proyecto ni en el repo, (b) solo testnet por política (`CLAUDE.md`) y (c) revisión de SEC/QA.
2. Las herramientas de archivo (Write/Edit) no pasan por el hook. Los deny `Edit(.env)` y `.gitignore` mitigan, pero un agente podría escribir un archivo con otro nombre que contenga un secreto. Mitigación: grep de secretos antes de cada commit (procedimiento del orquestador).
3. Hay falsos positivos posibles: por ejemplo, un comando que menciona `.env` en un texto. Se resuelve con otra redacción, nunca desactivando el hook.
4. El hook depende de `node` en PATH. Si falta, `onFailure: block` bloquea **todos** los comandos de shell (fail-closed, deliberado).
5. Sin una sintaxis `PowerShell(...)` documentada, el flujo `ask` para commit y push por PowerShell depende del hook y no de `permissions.ask`.
6. El token OTEL de la configuración global no se leyó ni se imprimió en ningún momento. El acceso por shell y por Read a `~/.claude/settings.json` queda denegado.
