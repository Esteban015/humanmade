# INC4B-SEC-01: higiene previa a publicar el repositorio como PÚBLICO

Fecha: 2026-11-28. Alcance: 7 commits de `master` (último `40ee622`), árbol de trabajo actual y `.claude/` versionado.
Estado de ejecución: PASS. Veredicto de seguridad: **GO** (sin hallazgos Críticos ni Altos; ver condiciones de re-escaneo).

## Resultados

| # | Severidad | Archivo / commit | Hallazgo | Recomendación |
|---|---|---|---|---|
| 1 | Info | Todo el historial (7 commits) | 0 coincidencias de secret key Stellar `S[A-Z2-7]{55}`, PEM de clave privada, `ghp_/gho_/github_pat_`, `sk-ant-`, AKIA, `xox*`, Vercel token, JWT, `Authorization: Bearer/Basic`. | Ninguna. |
| 2 | Info | `docs/orchestration/HARDENING-REPORT.md:25` (todos los commits) | Aparece el nombre `OTEL_EXPORTER_OTLP_HEADERS` solo como ítem de la lista de bloqueo. Sin valor. | Ninguna. |
| 3 | Info | `.gitignore`, `source-guards.test.ts`, `static-checks.mjs`, docs de seguridad/QA, `_common.sh` | Términos `mnemonic`, `seed phrase`, `secret_key` solo en patrones de detección, `unset` o texto de política. Sin valores. | Ninguna. |
| 4 | Info | Historial completo | Ningún `.env` versionado (solo `app/.env.example`, con passphrase/RPC de testnet, contract id y SAC id públicos). Sin `settings.local.json`, `.credentials`, `*.pem/*.key/*.p12`, `*.log`, `*.wasm`, `identity/`. | Ninguna. |
| 5 | Info | Árbol y historial | Datos PERC: 0 apariciones de `perc`, `eamaya`, `dropea`, `Dropea-Tests`, `@perc` en archivos (árbol y los 7 commits, incl. cambios sin commitear) ni en mensajes de commit. | Ninguna. |
| 6 | Bajo | Autor/committer de los 7 commits | `Esteban Ariel Amaya <estebanamaya015@gmail.com>` (5 commits) y `Esteban <estebanamaya015@gmail.com>` (2 commits `991070e`, `200215f`). Correo personal, no laboral. Además figura en `docs/orchestration/EXECUTION-STATE.md:10` (preflight). | Decisión del usuario: aceptar la exposición del correo o usar el correo noreply de GitHub antes de publicar. Reescribir historial queda fuera de esta tarea. |
| 7 | Bajo | `C:\Users\Esteban\...` en ~17 archivos: `docs/orchestration/EXECUTION-STATE.md`, `docs/security/INC3-WALLET-DEPENDENCY.md:68,111` (incluye ruta del scratchpad con id de sesión), `docs/deployment/TESTNET-DEPLOYMENT.md:14`, y trazas TRACE en `docs/qa/evidence/G3/neg-*.txt` (línea 6) | Ruta local y nombre de usuario de Windows. No es secreto. | Aceptar como informativo o sustituir por `<REPO>` en un commit posterior. Sin credenciales en las trazas (0 coincidencias de `secret/private/seed` en `evidence/G3`, `deployment/raw`, `inc3-manual`). |
| 8 | Info | `docs/qa/evidence/G3/*.signed.xdr`, `docs/deployment/raw/*` | XDR firmados y salidas de CLI: solo transacciones de testnet ya enviadas; solo direcciones públicas G..., ids C..., hashes. Direcciones G encontradas (11 distintas) corresponden a cuentas de demo de testnet. Sin menciones a la red principal en la evidencia revisada. | Ninguna. |
| 9 | Info | `docs/qa/evidence/inc4a/*.png` | Muestra revisada (landing, mis-licencias, header): solo datos públicos de testnet, banner "MODO E2E: wallet y red simuladas", saldo simulado, direcciones G/C públicas. Sin datos personales. Las 87 capturas restantes no se abrieron una por una (mismos specs de Playwright). | Opcional: hojear el resto antes del push. |
| 10 | Info | `app/public/brand/`, `app/public/images/` | Marca aprobada por el usuario (`BRAND-GUIDELINES.md`: concepto aprobado, trazados no maestros). Arte de la obra 3 y hero: generados con IA, etiquetados como demo (`demo-assets.json`, guía líneas 24-29). `colores-de-la-quebrada.webp` tiene SHA-256 `cc9c9798…26e0` = `previewSha256` declarado. | Ninguna. |
| 11 | Info | Historial y árbol | El PNG original de la obra 3 (`colores-de-la-quebrada-original.png`, `e7010ed6…`) NO está versionado en ningún commit ni en `app/public`. Solo se versiona su hash. | Ninguna. |
| 12 | Info | Ignorados confirmados con `git check-ignore -v` | `e2e/test-results-capture` (regla `test-results-*/`), `scripts/qa/node_modules`, `app/node_modules`, `app/dist`, `target`, `.claude/settings.local.json`: ignorados. Ninguno aparece en `git ls-files` ni en el historial. | Ninguna. |
| 13 | Info | Tamaños | Único archivo versionado > 1 MB: `docs/qa/evidence/inc4a/landing-1440.png` (1,06 MB). `git count-objects -vH`: 674 objetos sueltos, 13,35 MiB (sin pack). 419 archivos versionados. | Ninguna. |
| 14 | Info | `.claude/agents/*`, `hooks/*`, `settings.json` | Solo política, regex de bloqueo y rutas deny. Sin token OTEL, sin headers, sin credenciales ni URLs privadas. `settings.json` referencia rutas globales solo como deny. | Ninguna. |
| 15 | Info | Dependencias externas | Referencias a nombres de mantenedores/correos en `INC3-WALLET-DEPENDENCY.md:16` (cuentas públicas de la organización Stellar, de npm). | Opcional: eliminar el correo de terceros si se prefiere. |

## Comandos ejecutados (no destructivos)
- `git status --short`, `git ls-files`, `git ls-files | wc -l`, `git log --all --format='%h %an <%ae> | %cn <%ce>'`, `git branch -a`, `git count-objects -vH`.
- `git grep -n -I -E -o <patrón> $(git rev-list --all) -- .` para: S-strkey, PEM, `gh[pousr]_`, `github_pat_`, `sk-ant-`, AKIA, `xox*`, Vercel, `OTEL_`, `Authorization`, JWT `eyJ`, `mnemonic|seed phrase|secret_key|--secret`.
- `git grep -i -E 'perc\b|eamaya|dropea|Dropea-Tests|@perc'` sobre todos los commits, `git log --format=%s%n%b | grep`, y `grep -r` sobre el árbol de trabajo (sin `node_modules`, `.git`, `target`, `dist`).
- `git grep` de rutas locales, correos y URLs en `40ee622`; `git diff` filtrado del trabajo sin commitear.
- `git ls-tree -r --name-only` de todos los commits filtrando binarios, originales y obra 3; `git log --diff-filter=D`.
- `git check-ignore -v`, búsqueda de archivos > 1 MB, `sha256sum` del WebP.
- Lectura (Read) de 3 PNG, `app/.env.example`, `demo-assets.json`, `.claude/settings.json`.
- Nota: el hook de guardia bloqueó dos comandos míos cuyo texto contenía literales sensibles (acceso a archivos de entorno y la passphrase de la red principal); se reformularon. No se leyeron `.env`, `~/.config/stellar` ni `~/.claude/settings.json`.

## Veredicto de seguridad: GO
Se puede publicar el historial actual: no hay secretos, datos de PERC ni archivos privados, y los recursos gráficos y evidencias son públicos o de testnet. Pendientes de decisión del usuario (no bloqueantes): correo personal en autor de commits y ruta local en docs.

Condiciones: el árbol tenía cambios sin commitear (`.gitignore`, `EXECUTION-STATE.md` y, según el diff, `app/index.html`, `app/src/index.css`, `views.test.tsx`). Estos cambios no se revisaron a fondo. Re-escanear antes del push cualquier commit nuevo con los mismos patrones, y confirmar que no se agrega `app/vercel.json` con tokens ni `.vercel/` (no está ignorado en `.gitignore` raíz; verificar `app/.gitignore`).
