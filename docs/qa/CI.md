# CI de HumanMade (INC4B-CI-01)

Workflows: `.github/workflows/ci.yml` (push a `main` y `pull_request`) y `.github/workflows/e2e-extended.yml` (manual).
Permisos `contents: read`, `concurrency` con cancel-in-progress, sin secretos, sin `pull_request_target`. Node 24 LTS
(vitest 5.1.2 exige `^22.12 || ^24 || >=26`, vite 8.4 `^20.19 || >=22.12`, oxlint `^20.19 || >=22.12`, Playwright `>=20`, TS 7 `>=16.20`).
Rust: `stable` por rustup del runner (local 1.100.0); los tests de contratos corren en host, no requieren `wasm32v1-none`.

## Que corre en CI (`ci.yml`, jobs paralelos)
| Job | Contenido | Local equivalente |
|---|---|---|
| frontend | `npm ci`, `npm run lint`, `npm run build` (tsc -b + vite build), `npm test` (Vitest), `static-checks.mjs --require-dist`, `check-terms-hashes.mjs`, `npm audit --audit-level=high` (app y e2e), typecheck de e2e | desde `app/`: `npm ci && npm run lint && npm run build && npm test`; desde la raiz: `node scripts/qa/static-checks.mjs --require-dist && node scripts/qa/check-terms-hashes.mjs` |
| contracts | `cargo test --workspace --locked` (75 tests; sin deploy ni red) | `cargo test --workspace --locked` |
| e2e | Playwright con Chrome del runner: proyectos `desktop-1280`, `mobile-360` (completos) y `desktop-1440` (layout/a11y/copy + `header-balance`). Reporte como artefacto solo si falla | `cd e2e && npm ci && npx playwright test --project=desktop-1280 --project=mobile-360 --project=desktop-1440` |
| secrets-scan | `scripts/qa/secret-scan.mjs`: patrones sobre `git ls-files` (clave secreta Stellar, PEM privado, tokens GitHub/Anthropic/OpenAI/AWS/Google/Slack). Excluye `.claude/hooks/`, `docs/security/` y el propio script; nunca imprime el valor completo | `node scripts/qa/secret-scan.mjs [--self-test]` |

Los 6 `test.fail` de D-4A-07 (960-970 px) siguen como xfail: si el defecto se corrige, Playwright reporta "pass inesperado" y el job falla hasta retirar la marca.
Ningun fallo se convierte en skip ni se usan reintentos (`retries: 0`, `forbidOnly` activo con `CI`).

## Manual (no corre en CI)
- Suite extendida: workflow `E2E extended` (Actions > Run workflow), 7 proyectos. Local: `cd e2e && npx playwright test`.
- Testnet real: `scripts/stellar/` (deploy, demo-purchase), `scripts/qa/verify-*.mjs`, `reconcile-purchase.mjs`, `read-license.mjs` y las verificaciones manuales con Freighter. Requieren cuentas/claves de testnet y firman transacciones: nunca en CI.
- Wallet real y visual extendido (capturas `e2e/playwright.capture.config.ts`): manuales, con evidencia en `docs/qa/evidence/`.

## Alcance y limitaciones
- La wallet esta simulada (seam `__HM_TEST_WALLET__` en modo `--mode e2e`) y `sendTransaction` esta bloqueado: no hay claves ni transacciones.
- Las lecturas RPC de los tests `@real-auto` pasan al RPC publico de testnet (`soroban-testnet.stellar.org`, solo lectura, sin credenciales). Si el RPC falla o se limita, esos tests pueden fallar por red ajena al codigo: se reintenta manualmente el job; no se debilitan los tests.
- `secret-scan` es basico (regex); no reemplaza una revision de seguridad ni cubre el historial de git.
