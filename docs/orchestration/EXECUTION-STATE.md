# EXECUTION STATE

- **Producto:** HumanMade: consentimiento, licenciamiento y compensación para creadores humanos frente a la IA (Stellar/Soroban)
- **Hackathon:** Sin Coordenadas 2026 (la página oficial se titula "Hackathon FLAT 2026 · BAF × Stellar"). Deadline sáb 2026-11-28 23:59 (hora de Argentina), entrega en Apex
- **Incremento actual:** **4B, Release & Deployment (en curso, autorizado por el usuario 2026-11-28)**. 4A completado (G5 = GO con limitaciones, checkpoint `40ee622`). Inc 3 completado (G4 = GO, `3d5b1eb`)

## Inc 4B: registro
| Task | Agente | Estado | Resumen |
|---|---|---|---|
| Preflight 4B | orchestrator | PASS | HEAD `40ee622`; identidad local `Esteban Ariel Amaya <estebanamaya015@gmail.com>`; `gh` cuenta activa **Esteban015** (hay otras cuentas en el keyring, inactivas: no se usan); sin remotos; `Esteban015/humanmade` no existe (nombre disponible); sin `.github/` ni `README.md` raíz; Vercel CLI no instalado (no se instala global: se usará `npx` o la integración autorizada). `.gitignore`: agregado `test-results-*/` |
| INC4B-FE-01 | frontend-engineer | PASS | `sortCatalog` (vista previa válida → demo → resto por id desc), grilla única `auto-fill minmax(16rem)` en `container--wide`, registros técnicos en `<details>` cerrado (regla existente `isQaWork` = obra 1; el mismatch dinámico en el listado queda fuera de alcance: una obra nueva con términos inválidos sigue bloqueada en el detalle), aviso IA solo en el `figcaption`, `app/vercel.json` con rewrite SPA, SEO y OG en `index.html`. Build sin variables obligatorias (defaults testnet). Vitest 414/9, tsc, lint y build OK; marketplace + header-balance a 1440: 88/0 |
| INC4B-SEC-01 | security-reviewer | PASS (**GO**) | `docs/security/INC4B-RELEASE-HYGIENE.md`: 0 secretos en los 7 commits, 0 datos PERC, sin PNG original, ignorados correctos. Bajos: correo personal en los commits; rutas locales en ~17 docs. Condición: re-escanear el delta antes del push. ORC agregó `.vercel/` a `.gitignore` |
| INC4B-CI-01 | qa-sdet | PASS | `ci.yml` (frontend, contracts, e2e con 1280/360/1440, secrets-scan; Node 24 LTS por los engines de vitest; Rust stable; `contents: read`; sin secretos) + `e2e-extended.yml` (manual, 7 proyectos) + `secret-scan.mjs` (329 archivos, 0 hallazgos) + `docs/qa/CI.md`. En local: Rust 75/75, Vitest 414/9, tsc, lint, audit 0, static 10/10, terms 3/3. Riesgo: las lecturas e2e pasan por el RPC público de testnet. **Todavía no corrió en GitHub** |
| INC4B-DOC-01 | solution-architect (ownership temporal de `README.md`) | PASS | `README.md` (21 secciones, hashes verificados contra los docs, sin afirmaciones prohibidas, licencia pendiente de decisión del autor) + `docs/RELEASE-NOTES.md`. La URL pública queda como marcador hasta el deploy verificado |
| INC4B-QA-01 | qa-sdet | PASS (**GO**, condicionado a QA-02) (reanudado 1 vez por límite de turnos) | Nuevos `catalog.spec.ts` (S4B-C-01..09) y `catalog-layout.spec.ts` (S4B-L-01 ×7); `detail`/`preview` actualizados sin debilitar. Playwright 7 proyectos: **845 PASS (incluye 6 xfail D-4A-07) / 0 FAIL / 13 SKIP / 0 flaky** (858). Vitest 414/9; tsc, lint y build OK; preview 2/2; static 10/10; terms 3/3; hashes del kit OK; `dist/` sin el original. 5 capturas reales en `docs/assets/screenshots/` (purchase en MOCK con banner). Bajos: O-1 vacío a la derecha con 2 obras, O-2 descripción on-chain con mención IA, O-4 `og:image` relativa | `docs/qa/INC4B-TEST-REPORT.md` |
| Pre-commit del release | orchestrator | PASS | `secret-scan` 329 archivos, 0 hallazgos; archivos sin trackear: solo nombres de patrones en los docs y scripts de detección. Delta revisado (33 rutas y evidencias de `docs/qa/evidence/inc4b/`) |

## Inc 4A: registro
| Task | Agente | Estado | Resumen |
|---|---|---|---|
| Preflight | orchestrator | PASS | Checkpoint `3d5b1eb` presente; identidad `Esteban Ariel Amaya <estebanamaya015@gmail.com>`. Recursos del kit (no versionados aún): `app/public/brand/` (16 archivos), `favicon.svg` (= `isotype.svg`, sha `c00f548b…`), `favicon.ico`, `images/hero/creative-landscape.webp` (`6e414532…`), `images/artworks/colores-de-la-quebrada.webp` (`cc9c9798…`, igual a `previewSha256`), `demo-assets.json` (obra 3, `originalSha256` e7010ed6…41fa = content_hash on-chain verificado en INC3-QA-06). El PNG original **no** está en `public/`. `docs/design/BRAND-GUIDELINES.md` presente |
| Agente brand-ux-designer | orchestrator | creado, **no reconocido** | `.claude/agents/brand-ux-designer.md` (sonnet, ownership `docs/design/`). La sesión actual no lo carga (`Agent type not found`). **Desvío:** la spec de diseño la redacta solution-architect, con ownership temporal de `docs/design/INC4A-UX-SPEC.md`. Reiniciar la sesión para usar el agente en 4B. **Actualización:** el harness cargó el agente durante la sesión. Como solution-architect ya estaba redactando, brand-ux-designer revisará y ajustará la spec (dueño de `docs/design/`) antes de que FE la implemente |
| INC4A-UX-01 | solution-architect (desvío) | PASS | `docs/design/INC4A-UX-SPEC.md` v1.0: tokens con contraste calculado (prohibidos: terracota sobre marfil 2.84, salvia sobre marfil 1.75), header de una fila desde 1180 px, landing con copy exacto, `resolvePreview` puro (4 condiciones, nunca `previewSha256`), renderer Markdown propio mínimo (sin dependencias), publicación con vista previa segura, separación precio / comisión estimada / margen preventivo / comisión real, mapa UX-01..UX-21 (UX-12..21 nuevos; UX-01, UX-02 y UX-06 diferidos) |
| Decisión ORC sobre `demo-assets.json` | orchestrator | decidido | No se mueve del kit. FE lo valida estrictamente (hashes, strkey, red, ruta) y compara `contractId` contra la config validada; fail-closed |
| INC4A-UX-02 | brand-ux-designer | PASS | Spec v1.1. Header en 3 bandas: ≥1180 una fila con logo; 960–1179 una fila con isotipo (incluye 1024); <960 menú colapsable. Wallet, saldo y Testnet siempre visibles y fuera del menú; una sola instancia DOM. viewBox reales del kit. 15 contrastes recalculados sin discrepancias. Contrato de testids (§10.1). Copy revisado por honestidad. `demo-assets.json` sin mover, con `parseDemoAssets` estricto |
| INC4A-FE-01 | frontend-engineer | PASS con pendientes (reanudado 1 vez por límite de turnos) | Rediseño implementado: header en 3 bandas, landing, tarjetas, `resolvePreview` y `parseDemoAssets` (JSON importado en build sin moverlo), renderer Markdown propio, publicación en 4 pasos con vista previa segura, resumen de pago, paneles. Según el agente: tsc OK, lint 0 errores (4 warnings, 2 nuevas), Vitest 408/9, build OK. Sin revisión visual. ORC: hashes del kit, plantillas (2/2) y contrato sin cambios |
| INC4A-SEC-01 | security-reviewer | PASS, **SEC GO** | 0 Críticas/Altas. Hallazgos I4A-SEC-01 (Baja: la vista previa no compara el `owner`; sin vector viable), 02/03/04 (Info). XSS: sin `innerHTML` ni `javascript:`; renderer propio solo de texto. `npm audit` 0 en `app` y `e2e`; sin dependencias nuevas. Secretos: limpio (337 archivos). `docs/security/INC4A-SECURITY-REVIEW.md` |
| INC4A-QA-02 | qa-sdet | PASS, **QA NO-GO** (ronda 1; reanudado 1 vez) | Vitest 408/9; tsc OK; lint 0 errores (4 warnings); build OK; static-checks 10/10; términos 3/3; hashes del kit sin cambios. Playwright con 7 proyectos: 722 casos, 700 PASS, 9 FAIL, 13 SKIP, 0 flaky. S3-S-01/02 en producción 2/2. Defectos: **D-4A-01 Alto** (overflow en `/publicar` a 360/390), **D-4A-02 Medio** (orden de foco del header), D-4A-03 Bajo (`demo-assets.json` del kit con `originalKitFilename`: aceptado por el ORC, no se modifica el kit), D-4A-04 Bajo (warnings de lint). 45 capturas en `docs/qa/evidence/inc4a/`, 7 revisadas. Observación: el marketplace a 1440 muestra 1 tarjeta por fila |
| INC4A-FE-02 | frontend-engineer | PASS (ronda 1) | D-4A-01: el wizard usa `min-width:0` y un stepper con wrap. D-4A-02: DOM del header logo → Testnet → menú → nav → wallet. Grilla de tarjetas con auto-fill. D-4A-04: lint sin warnings nuevos. D-4A-03 aceptado (aviso de Vite en dev). Agente: Vitest 410/9, tsc OK, build OK, layout+responsive 154/7 SKIP/0 FAIL |
| INC4A-SEC-02 | security-reviewer | PASS, **SEC GO** | Delta FE-02 sin hallazgos Críticos, Altos ni Medios. Ciclo del object URL correcto. Nuevo, Bajo: carrera de hash en `PublishWizard.tsx:236-252`, porque cambiar de archivo mientras se calcula el hash puede dejar el hash del anterior. El agente lo rotuló «I4A-SEC-04», id que ya estaba usado; el ORC lo registra como **I4A-SEC-05** |
| INC4A-QA-03 | qa-sdet | PASS, **QA NO-GO** | Playwright con 7 proyectos: 729 casos, 716 PASS, 0 FAIL, 13 SKIP, 0 flaky (antes de S4A-H-11). S3-S-01/02 en producción 2/2. Vitest 410/9; lint sin warnings propios. D-4A-01, 02 y 04 CERRADOS (oráculo nuevo S4A-V-05 7/7). 45 capturas regeneradas y **revisadas las 45**: 40 OK, 5 con problema. **D-4A-05 Medio (nuevo)**: el header se solapa ("Verificar licencia" sobre el saldo) con la wallet conectada a ≥1024; S4A-H-11 FAIL en 1920/1440/1280/1024. Favicon distinguible a 16 px |
| INC4A-FE-03 | frontend-engineer | PASS (ronda 2, final) | D-4A-05: nav con `nowrap` y `max-content`; grilla `auto auto minmax(0,1fr) auto`; wallet reducible y saldo con ellipsis más `title`. I4A-SEC-05: `publish/latestToken.ts` (descarta los hashes obsoletos), con test. Miniatura de paneles de 12rem. Sin cambiar: la URI «x» de la obra 1 y «Términos completos» a media anchura (pasan al backlog). Agente: Vitest 412/9, layout+responsive 168/7 SKIP/0 FAIL en los 7 proyectos |
| INC4A-SEC-03 | security-reviewer | PASS, **SEC GO final** | I4A-SEC-05 CERRADO: las 3 escrituras tras el hash están condicionadas al token vigente. `title` escapado por React. Testnet y wallet fuera del menú. Sin patrones peligrosos ni secretos en el delta. Ningún hallazgo abierto de 4A |
| INC4A-QA-04 | qa-sdet | PASS, **QA NO-GO** | Playwright con 7 proyectos: 736 casos, 723 PASS, 0 FAIL, 13 SKIP, 0 flaky. S3-S-01/02 en producción 2/2. Vitest 412/9; tsc, lint y build OK; static 10/10; términos 3/3; hashes del kit OK. D-4A-05 e I4A-SEC-05 CERRADOS. **D-4A-06 Medio (nuevo)**: con la wallet conectada, de 1180 a 1920 px el saldo del header se reduce a «S…» (0–20 px útiles); solo se ve completo con hover vía `title`. Viola UX-SPEC §2.1. 39 capturas (13 escenas × 3 anchos; la cifra de 45 de la ronda 1 era incorrecta) revisadas con Read: 34 OK, 5 con D-4A-06 |
| **Gate G5 (4A)** | orchestrator | **BLOCKED** | Se agotaron las 2 rondas automáticas de corrección (FE-02, FE-03) y persiste un Medio (D-4A-06). SEC GO; QA NO-GO. **No hay checkpoint.** Decisión del usuario: autorizar una 3.ª ronda acotada (CSS del header + oráculo del saldo) o aceptar D-4A-06 como riesgo conocido | E2E, regresión, capturas con revisión visual y veredicto QA; revisión de seguridad y veredicto SEC |
| Ronda 3 excepcional (D-4A-06) | orchestrator | EN CURSO | Autorizada por el usuario (2026-11-28) **solo** para D-4A-06; rechaza aceptarlo como riesgo. Secuencia: FE-04 (CSS del header) → QA-05 (oráculo de saldo, prueba en copia aislada del estado anterior, suite completa, recapturas 1280/1440/1920) → SEC solo si el delta es relevante → G5 | — |
| INC4A-FE-04 | frontend-engineer | PASS | Solo `app/src/index.css`: saldo `flex:none; min-width:max-content`, sin ellipsis; verificador solo ícono en 60–89.99rem; header de 90rem desde 79rem | Lint, tsc, Vitest 412/9, build y layout.spec 140/7 |
| INC4A-QA-05 | qa-sdet | PASS (NO-GO) | Oráculo `header-balance.spec.ts` (88): sobre la copia aislada pre-FE-04, 38 FAIL / 34 PASS; sobre el árbol corregido, 72 PASS (incluye 6 xfail de D-4A-07). **D-4A-06 CERRADO**; D-4A-05 sin regresión. Regresión del árbol completo: 807 PASS / 4 FAIL / 13 SKIP / 0 flaky; los 4 FAIL son S4A-LOGO = **D-4A-08 (Medio, regresión de FE-04)**: entre 1180 y 1263 px se sirve el wordmark en una caja de 44×44. Bajos: D-4A-07, D-4A-09, D-4A-10. Capturas en `docs/qa/evidence/inc4a/r3/` | Sección 11 de INC4A-TEST-REPORT |
| INC4A-FE-04b | frontend-engineer | PASS | Completar el arreglo de D-4A-06 (es su regresión directa, dentro de la autorización): alinear el breakpoint del `<source>` del logo en `Layout.tsx` (73.75em) con el CSS (79rem). Una línea | Diff contra la copia previa al arreglo: 1 línea (`79em`); lint, tsc, Vitest 412/9 y build OK |
| INC4A-QA-06 | qa-sdet | PASS (**GO**) | S4A-LOGO 16/16; `header-balance` 88/0. Playwright completo (7 proyectos, 824 tests): **811 PASS (incluye 6 xfail de D-4A-07) / 0 FAIL / 13 SKIP / 0 flaky**. S3-S-01/02 (preview) 2/2; static-checks 10/10; terms 3/3; Vitest 412/9; tsc, lint y build OK. Capturas a 1180, 1200, 1263 y 1264 revisadas; ORC revisó `r3/header-conectado-1440.png` (saldo completo, sin solape). **D-4A-05, D-4A-06 y D-4A-08 CERRADOS.** Bajos al backlog 4B: D-4A-07, D-4A-09 (chip truncado 960–1263), D-4A-10 | Sección 12 de INC4A-TEST-REPORT |
| ORC: auditoría y SEC | orchestrator | PASS | `npm audit` en `app/` y `e2e/`: 0 vulnerabilidades. Contrato, bindings y `scripts/stellar` sin diff. Secretos: patrones S…(56), PRIVATE KEY, tokens: 0 coincidencias en 149 archivos. Sin re-revisión SEC: el delta de la ronda 3 es CSS y un atributo `media` (no es relevante para seguridad); el SEC GO de SEC-03 sigue vigente |
| **Gate G5 (4A), ronda 3** | orchestrator | **GO con limitaciones** | D-4A-06 corregido con oráculo que falla antes (38 FAIL) y pasa después; D-4A-05 sin regresión; saldo completo y accesible; regresión verde; capturas aprobadas; build OK; 0 Críticos/Altos/Medios. **Limitaciones heredadas (no son PASS):** TC-86 parcial; W-11, W-12, W-13 y PN-05 no ejecutados; sin tester externo; BUG-UI-01/02 solo con simulaciones; la captura de Varial es solo de cancelación. Bajos en backlog: D-4A-03, D-4A-07, D-4A-09, D-4A-10 y los cosméticos de QA-04 | Checkpoint local `40ee622` «feat: redesign HumanMade branding and commercial experience» (sin push, sin deploy) |
| INC4A-QA-01 | qa-sdet | PASS | `docs/qa/INC4A-TEST-PLAN.md`: matriz V-01..V-10 (7 viewports, claro y oscuro), casos S4A (vista previa P-01..08, XSS X-01..05, upload U-01..08, copy T-01..05, M, D, H, B, R, A), plan de capturas en `docs/qa/evidence/inc4a/`, G5-1..G5-13. Specs en riesgo: landing, marketplace, a11y, responsive y panels (alto). Recomendación para FE: conservar los `data-testid` y mantener visibles la wallet, el saldo y la insignia Testnet en móvil |

## Inc 3: registro
| Task | Agente | Estado | Resumen |
|---|---|---|---|
| Política de idioma | orchestrator | PASS | Sección `## Idioma` en CLAUDE.md y en las 7 definiciones de `.claude/agents/` (español en la comunicación; código, identificadores, comandos, Conventional Commits y PASS/FAIL/BLOCKED/GO/NO-GO en inglés). Como las definiciones pueden requerir reiniciar Claude Code, la política también se incluye explícitamente en cada tarea delegada |
| Hardening puntual (I2-SEC-03) | orchestrator | PASS | `guard-commands.mjs`: la regla de claves pasa a 3 reglas (token con ruta; nombre de archivo suelto seguido de espacio, fin, pipe o redirección; verbo de lectura/copia sobre el archivo), así el acceso a miembros JS como `x.key;` deja de bloquearse. `.claude/settings.json`: la denegación genérica de `.env.*` en la raíz se reemplaza por denegaciones específicas (local, *.local, development, production, test, staging), así `.env.example` queda legible; `.env` sigue denegado. Nueva batería `.claude/hooks/guard-commands.test.mjs`: **27/27 PASS** (5 falsos positivos ahora permitidos; claves, .env real, keystore, mainnet, git destructivo, instalación global y borrado amplio siguen bloqueados). El script de corrección por Bash fue bloqueado por el mismo falso positivo; la edición se hizo con la herramienta Edit (el dueño editando su archivo) |
| INC3-SEC-01 | security-reviewer | PASS · decisión **APROBADA CON CONDICIONES** | `INC3-WALLET-DEPENDENCY.md`: `@stellar/freighter-api@6.0.1` exacta (latest, no deprecada; ORC lo verificó con `npm view`). Audit aislado: 0 vulnerabilidades, 5 paquetes, firmas verificadas. Audit actual de app "antes": 29 (11 altas, 6 moderadas, 12 bajas, 0 críticas). Cancelación = `{code:-4}`. I3-DEP-01 (Media): el paquete fue renombrado a `@stellar/varial-sdk@7.0.0` (también 0 vulnerabilidades); se fija 6.0.1 según la preferencia del usuario, detrás de un adaptador único, y el cambio queda como decisión del usuario. I3-DEP-02 (Baja, [H]): la validación de address y red por la extensión no es verificable desde el paquete; FE valida por su cuenta. **R-DEP1 sigue abierto** hasta la sustitución y la verificación SEC de C1..C8 |
| INC3-SA-01 | solution-architect | PASS | CONTRACT-INTERFACE §8.7 y §10.2 corregidos (fuente = `docs/deployment/`), changelog §0.3. Guía v1.1: §10 config fail-closed, §11 rutas u64, §12 URLs externas y texto plano (SEC-05), §13 i18n, §14 plantilla y reconstrucción. Plantilla `docs/architecture/terms/hm-license-template-1.md` (sha256 `1779cca2…d078`, ORC verificado) y registro: `cf30a3ff…cc92` demo (obras 1 y 2) y `1779cca2…d078` (nuevas). Reconstrucción de la obra 2 = on-chain `1cc70ae5…0791` (COINCIDE). El ORC creó `.gitattributes` (`-text` en las plantillas, porque core.autocrlf=true alteraría los hashes). Hook: SA editó con Edit tras un bloqueo por mencionar `.env` en el texto de la doc (es documentación, no un acceso real) |
| INC3-FE-01 | frontend-engineer | PASS (verificado por ORC) | Config fail-closed + allowlist (cierra I2-SEC-06 en el wrapper), i18n `es`, registro y reconstrucción de términos (obra 2 = `1cc70ae5…0791`; obra 1 = mismatch, esperado), router propio (sin dependencias), sistema de diseño con contraste AA verificado (16 pares), landing, marketplace real (obra 2 destacada; obra 1 como "Registro de prueba (QA)"), detalle con aviso de autoría declarada. El ORC re-ejecutó: tsc OK, Vitest 130 pasan / 4 omitidos, lectura real 4/4, build OK, sha256 de las plantillas en `app/public/terms/` OK. Desviaciones aceptadas: `verbatimModuleSyntax=false` (los bindings generados importan tipos como valores); 360 px con overflow y 1 warning de lint, que pasan a FE-02. El agente usó Write tras 2 bloqueos del hook (escribir archivos con la herramienta dedicada; sin evasión de comandos) |
| Decisiones ORC | orchestrator | Registrado | (1) Si faltan las `VITE_*` se usan las constantes desplegadas compiladas (únicos valores admitidos); si están presentes y difieren → fail-closed. (2) Seam de wallet mock fijado por el ORC y enviado a FE y QA: solo con `MODE==='e2e'`, `window.__HM_TEST_WALLET__` y `__HM_TEST_RPC__`, ausentes del build de producción. (3) Wallet: `@stellar/freighter-api@6.0.1` exacta |
| INC3-FE-02 | frontend-engineer | PASS con pendientes (verificado por ORC) | El agente se reportó "FAIL parcial" porque faltaban opcionales y verificaciones visuales; tras la verificación del ORC se registra PASS con pendientes, que pasan a FE-02b/FE-03/QA. **Sustitución R-DEP1:** se desinstaló el kit, se instaló `@stellar/freighter-api@6.0.1` exacta y se eliminó `sdk-smoke.ts`. **`npm audit`: 29 (11 altas) → 0**; `npm ls` muestra una sola copia de freighter 6.0.1 y el kit vacío; `dist/` sin kit, WalletConnect, Reown, Coinbase ni seams de test (ORC re-verificó). Adaptador único (`wallet/adapter.ts`, único import de freighter, con test guarda): passphrase, `signerAddress`, `-4` = cancelado, XDR vacío ≠ éxito. Compra: verificación de términos, aceptación explícita, precheck de saldo en 2 fases, simular → firmar → persistir hash → enviar → polling, recibo con `find_license`/`get_license`, antidoble envío, reanudación sin recompra. **#10**: `classifyContractError` por el emisor del primer evento `error` (fixtures reales neg-6/neg-2a), sin usar `parseError`. Overflow a 360 px corregido (scrollWidth 450 → 345). ORC: tsc OK, Vitest 183 pasan / 4 omitidos, build OK, lint 0 errores (5 warnings). Llegó al límite de 50 turnos y entregó tras reanudarse. Hipótesis de red sin verificar → QA-02 |
| INC3-FE-02b | frontend-engineer | PASS (verificado por ORC) | `/publicar`: SHA-256 local (el archivo no se sube), validación en bytes UTF-8, `register_work` (#3 con enlace a la obra existente), derechos obligatorios y elección de IA sin default, `declare_consent`, precio con `bigint`, vista previa de términos `hm-license-template-1` con hash verificado antes de firmar, `publish_terms` con `expected_version` (#17 → recarga y reconfirma), confirmación por paso (SUCCESS + lectura on-chain), `unknown` → "Consultar estado" sin reenvío, reanudación desde el estado on-chain, abort por cambio de cuenta o red. Seam `__HM_TEST_RPC__.publish` aditivo. Simulación real de `register_work` OK (fee 2 069 535) y #1 clasificado con el cliente real. 3 warnings de lint resueltos. ORC: tsc OK, Vitest 214 pasan / 4 omitidos, build OK, `dist/` sin seams. Defecto detectado: `sendReject` no reconoce `txBAD_SEQ` → FE-03. Límite: solo cubre obras nuevas (v1); publicar versiones siguientes queda fuera |
| INC3-FE-03 | frontend-engineer | FAIL parcial → corrección en FE-03b | Paneles del creador (obras, versiones, licencias vendidas, ingresos = suma de `price` en bigint, "no es saldo") y del comprador; verificación pública `/licencia/:id` con el aviso legal; hash de tx solo si está verificado (evento `license_purchased` en el ledger exacto, o hash local + `getTransaction`); testids de marketplace; `sendReject` normalizado (`txBAD_SEQ`/`txBadSeq`). ORC: tsc OK, Vitest 277 pasan / 8 omitidos; lecturas reales re-ejecutadas por el ORC: comprador ve la licencia 1; creador con obras 1 y 2 e ingresos 300 000 000 stroops; licencia 1 con términos `verified` y **hash `5b3d3175…0b06` verificado por evento** (el Inc 2 sigue dentro de la retención del RPC). Defecto abierto: lecturas con id inexistente no recuperan el #2; el **ORC diagnosticó la causa** contra testnet (la simulación falla con `HostError: Error(Contract, #2)` + 2 eventos y no hay `retval`) |
| INC3-FE-03b | frontend-engineer | PASS (verificado por ORC) | Errores de lectura clasificados con `classifyContractError` sobre los eventos de simulación; fixture real de `get_license(999999)`; testid `work-not-found`. ORC: Vitest 281 pasan / 8 omitidos; real `REAL license 999999: {"status":"contract-error","code":2,"name":"LicenseNotFound"}`. Humo: 6 rutas devuelven 200. El ORC detuvo el agente por trabajo residual en segundo plano; sin puertos abiertos |
| INC3-QA-02 | qa-sdet | PASS (ejecución 1; sin veredicto) | Playwright (Chrome del sistema): 149 tests, 74 pasan, 49 fallan, 26 fixme; los fallos incluyen defectos de test ya corregidos (reejecución parcial desktop: 31/37). Pasan sobre MOCK: compra 21/21 (incluye #10 SAC vs HM por emisor, #11/#12, ya licenciada, doble clic `signCount===1`), pendiente 5, wallet 8, landing 9. **REAL-AUTO:** (a) `balance` del buyer = 99 897 346 164 OK; para una cuenta inexistente **falla** con #6 (hipótesis refutada → DEF-BAL-1); (b) simulación real de `purchase` de la obra 2 OK, fee 2 764 973, licencia predicha 3; (c) `getTransaction` FAILED devuelve `xdr.DiagnosticEvent[]` legible por el mapper. static-checks 10/10 (R-DEP1), hashes de términos 3/3. **Defectos de app:** DEF-A11Y-1 (Alta, axe `label-content-name-mismatch` en todas las rutas), DEF-ERR-1 (Media, #1 en `/obra/<u64 inexistente>`; posiblemente cubierto por FE-03b), DEF-BAL-1 (Media), DEF-LINK-1 (Baja, hash en mayúsculas enlazado), DEF-RT-1 (`/panel/creador` sin h1, a confirmar), A-08 (foco de `terms-accept`, a confirmar) |
| INC3-SEC-02 | security-reviewer | PASS · **GO condicionado** | `INC3-SECURITY-REVIEW.md`: 0 Críticas, 0 Altas. **R-DEP1/I2-SEC-01 RESUELTA** (C1..C4 y C8 con evidencia propia: kit ausente, freighter 6.0.1 exacta, `npm audit` 0 en app/e2e/scripts-qa, `dist/` limpio; C5..C7 en código y tests). **SEC-05 RESUELTO** (enlaces solo a stellar.expert testnet validados, `noopener noreferrer`, `terms_uri` no clicable, sin `innerHTML`/`eval`). **SEC-03 MITIGADO** (avisos de autoría declarada en 5 vistas). Media: I3-DEP-01 (renombre a varial-sdk, aceptada). Bajas: I3-DEP-02 (prueba manual de Freighter), I3-SEC-01 (el hook dejó pasar sed/awk/grep/readFileSync sobre claves), I3-SEC-02 (denegaciones de `.env` demasiado específicas), I3-SEC-03 (hash local mostrado sin verificar al reanudar), I3-SEC-04 (sin comparar el XDR firmado con el simulado). Condición: compra y publicación reales con Freighter |
| Hardening (I3-SEC-01/02) | orchestrator | PASS | Hook: lista de verbos ampliada (sed, awk, grep, rg, findstr, select-string, strings, dd, gpg, certutil, tar, etc.) y nueva regla sobre la línea cruda para nombres de clave entre comillas (`readFileSync('id.key')`), sin reintroducir el falso positivo de `x.key` (los intérpretes no están en la lista de verbos). Settings: +27 denegaciones de `Read` (`.env.dev/prod/secret(s)/private/keys/vault/backup/bak/old/...`, `*.p12`, `*.pfx`). Batería del hook **34/34 PASS** (+6 bypass de SEC bloqueados, +1 sin regresión) |
| INC3-FE-04 | frontend-engineer | PASS (verificado por ORC) | **Ronda 1**: DEF-A11Y-1 (nodo `.brand` con `aria-label` "HumanMade: Inicio" ≠ texto visible "H HumanMade"; se quitó; axe 0 violaciones en 7 rutas), DEF-ERR-1 (ya resuelto por FE-03b; real: `code 1 WorkNotFound`), DEF-BAL-1 (`AccountMissingError` confirmado con `getAccount` → guía de Friendbot), DEF-LINK-1 (sin normalizar a minúsculas), DEF-RT-1 (un h1 por vista), A-08 (`:focus-visible` en checkbox y radio; sin verificar en navegador), I3-SEC-03 (hash local enlazado solo si `getTransaction` SUCCESS y ledger = el de la licencia; si no, "sin verificar"), I3-SEC-04 (hash del XDR firmado = hash de la tx simulada, fail-closed), W-07 (`signerAddress` en el seam). ORC: tsc OK, Vitest 302 pasan / 9 omitidos, build OK, `dist/` sin seams, lint 0 warnings propios |
| Checkpoint intermedio | orchestrator | PASS | `a888f1e` chore: checkpoint HumanMade marketplace before manual testnet validation (172 archivos; escaneo de secretos: patrones 0, S-strkey 0; sin push). G4 todavía no evaluado |
| INC3-QA-03 | qa-sdet | PASS · **GO condicionado** | Playwright completo (3 viewports): **156 tests: 150 pasan, 4 fallan, 2 omitidos** (seam; aparte 2/2 con `E2E_TARGET=preview`); 0 `fixme`. Fallos: 3 por DEF-RESP-1 (Media, nav a 360 px con `right=419.6`) y 1 de test (PN-03 usaba una cuenta que ya tiene la licencia 2; corregido y pasa). Ronda 1 revalidada: todos cerrados (I3-SEC-04 solo por test unitario). tsc OK, Vitest 302/9, lint 0 propios, build OK, real 9/9, static-checks 10/10, hashes 3/3. TC-86/87 PARCIAL, TC-124 PENDIENTE. Tester externo: NO realizado. Condiciones: compra real con Freighter, conciliación PASS y publicación real. Llegó al límite de 40 turnos y entregó tras reanudarse |
| INC3-FE-05 | frontend-engineer | PASS (verificado por ORC) | **Ronda 2**: DEF-RESP-1 cerrado. Causa: `.nav` con `overflow-x:auto` y `ul` en `nowrap`; corrección en `app/src/index.css:45-46` (wrap). Agente: responsive, a11y y landing 45/45 en los 3 viewports; Vitest 302/9. ORC: responsive mobile-360 4/4 |
| Validación manual con Freighter | usuario | **pendiente** | Compra real de la obra 2 y publicación real desde la UI; el ORC concilia con `scripts/qa/reconcile-purchase.mjs`. El usuario usa Varial Wallet (antes Freighter) en testnet. Comprador: `GDHXX235Z2MFNYQJ7ALZNFS4JQPCXZWIJBVXZWUBMAKUFPCAR7ENDG3V` |
| Snapshot previo a la compra | orchestrator | PASS | Ledger 5957934. Cuenta del comprador verificada en testnet. Comprador 100000000000 stroops (10000 XLM); creador 100294270524 stroops; obra 2 v1 a 100000000 stroops (10 XLM); `work_license_count` 0; `find_license(2, comprador, 1)` = null. Archivo: `docs/orchestration/inc3-manual/before-purchase.json`. Usuario autorizado para iniciar las pruebas manuales |
| Preparación ORC (2026-11-27 20:43 UTC, ledger 5957713) | orchestrator | PASS parcial | Obra 2: activa, `current_version` 1, precio 100000000 stroops (10 XLM), terms_hash `1cc70ae5…0791`, ai=false, `work_license_count` 0. Creador `GBI56T…SXUM`: 100294270524 stroops (10029.4270524 XLM). Pendiente con la dirección del usuario: verificar la cuenta, su saldo y `find_license`, y el `snapshot` formal |
| Compra manual real (usuario, Varial) | usuario | PASS | Obra 2 v1, licencia 3, tx `6039b79b18567a749dbe7568782d8078ea0f9b260244a03bc14f0889ce561937`, ledger 5958001 (2026-11-27 21:07 UTC). https://stellar.expert/explorer/testnet/tx/6039b79b18567a749dbe7568782d8078ea0f9b260244a03bc14f0889ce561937. NOT RUN: firma rechazada (B-17) y red incorrecta (W-11) |
| INC3-QA-05 | qa-sdet | PASS (re-ejecutado por ORC: `reconcile` PASS) | Conciliación al stroop, 13/13 PASS: fee_charged 2751371; comprador −102751371; creador +100000000; eventos `license_purchased` y SAC `transfer`; duplicado simulado → #13 AlreadyLicensed; dueño → #9 SelfPurchase; sin txs intermedias. Hallazgos: BUG-UI-01 (Media, saldo del encabezado no se refresca tras la compra: `useBalance.ts` solo depende de `epoch`), BUG-UI-02 (Baja, el recibo de re-entrada no usa `resolveLicenseHash`), UX-01..05 (Baja o decisión de producto). Ninguno modifica la obra 2. Estrategia para B-17 y W-11: obra 1 con la cuenta del comprador (informe §11.7). TC-86 y TC-87 PARCIAL, TC-124 NOT RUN. Detalle en `docs/qa/INC3-TEST-REPORT.md` §11 |
| Publicación manual | usuario | PASS (informado por el usuario; verificación on-chain en INC3-QA-06) | Obra 3 "Colores de la Quebrada", 150000000 stroops, v1, IA permitida. Txs: registro `5f1e92b7…1630`, consentimiento `7f942abd…832e`, términos `c3934c60…5a4b`. terms_hash `9cf50f3d…05d6`. Hallazgos UX-06..UX-11; BUG-UI-03 descartado por el usuario |
| INC3-QA-06 | qa-sdet | PASS | Obra 3: 12/12 PASS. Txs SUCCESS en los ledgers 5959671, 5959683 y 5959706; titular el usuario; content_hash `e7010ed6…2b41fa`; IA permitida; 150000000; v1; terms_hash reconstruido desde la plantilla `1779cca2…` igual al on-chain; eventos `work_registered`, `consent_declared` y `terms_published`. Fees 2657287 + 21753 + 877162 = 3556202, diferencia 0 (saldo 99893692427, igual al snapshot del ORC del ledger 5959722). Informe §12 y matriz §K. Pendientes: B-17, W-11, B-19 y S3-PN-05 |
| Snapshot de las cuentas A/B (ledger 5959795, 23:37 UTC) | orchestrator | parcial | A `GA5J4M…UE5Z`: existe, 100000000000. **B `GAEFL5…AO6D`: NO existe en testnet** (RPC sin cuenta; Horizon 404). La principal subió a 199893692427 por un pago de Friendbot de 10000 XLM (tx `275a2e7e…50a4`, 23:33:19Z); no hubo salida de 5 XLM. Obra 2: v1, 100000000, count 1. Obra 3: v1, 150000000, count 0. `find_license` de A y B null en ambas. Archivo: `docs/orchestration/inc3-manual/before-negative-AB.json`. B-17 y W-11 habilitados; B-19 espera que la cuenta B exista |
| INC3-QA-07 | qa-sdet | PASS (tx de creación de B verificada por el ORC) | **B-17 PASS** (funcional informado por el usuario y verificado on-chain): `find_license(3,A,1)` null, count de la obra 3 en 0 y ninguna `invoke_host_function` de A. La cuenta B se creó **desde A, no desde la principal**: `create_account` `162b088c…523c`, 5 XLM, fee 100, ledger 5959860. A = 99949999900 (−50000100, cierra al stroop); la principal no cambió. B: 50000000 stroops, mínimo 10000000, disponible 40000000. Foto de B-19: `docs/qa/evidence/inc3-b19-before.json` (ledger 5959880). Predicción de B-19: el prefiltro local (`price + RESERVE_MARGIN` = 120000000 contra el saldo total) corta sin firma; no ejercita el SAC #10 en red (TC-86 sigue PARCIAL). **W-11**: PASS automatizado (MOCK); el manual queda PENDIENTE/BLOCKED según si Varial ofrece Futurenet o una red personalizada. Informe §13 y matriz §L |
| INC3-QA-08 | qa-sdet | PASS | **B-19 PASS** (manual + on-chain), hecho sobre la obra 3 en lugar de la 2 (equivalente: el prefiltro es `price + RESERVE_MARGIN` contra el saldo total; 150000000 + 20000000 = 17 XLM). B conserva 50000000 y la misma secuencia; sin licencias; contadores de las obras 2 y 3 sin cambios. **TC-86 PARCIAL** (bloqueo preventivo cubierto; rechazo real del SAC #10 vía UI no cubierto). **W-11**: automatizado PASS (MOCK), manual NO EJECUTADO. Informe §14 y matriz §M |
| Casos manuales no ejecutados (por decisión del usuario: no ampliar la batería) | orchestrator | NOT RUN, documentado | W-11 manual, W-12 (cambio de cuenta con la app abierta), W-13 (wallet bloqueada) y PN-05 (compra de una obra recién publicada por otra cuenta). Cobertura automatizada (MOCK) en E2E y Vitest. No son validaciones obligatorias de G4 según `QUALITY-GATES.md` |
| INC3-FE-06 | frontend-engineer | PASS (verificar en QA-09) | **BUG-UI-01**: `refreshBalance(forAddress)` y `balanceTick` en el contexto del wallet; `hooks/balanceRefresh.ts` (refresco solo en `confirmed`, protegido por cuenta, 1 reintento a 2500 ms, descarta respuestas obsoletas); cableado en compra y en los 3 pasos de publicación. **BUG-UI-02**: `resumePurchase` con `resolveHash` (`resolveLicenseHash`); muestra el hash solo si está verificado. **Varial**: textos de `i18n/es.ts` y `VARIAL_URL = https://varialwallet.com/` (ORC: `freighter.app` responde 301 hacia esa URL); SDK 6.0.1 sin cambios. +21 tests; agente: Vitest 324/9, tsc OK, lint 0 errores, build OK |
| Regresión Rust | orchestrator | PASS | `cargo clean` + `cargo test --workspace`: 75/75 |
| INC3-SEC-06 | security-reviewer | PASS, **SEC GO** | 0 Críticas/Altas; npm audit 0 en `app`, `e2e` y `scripts/qa`; freighter-api 6.0.1 única copia; kit ausente; R-DEP1 resuelta; I3-SEC-03 e I3-SEC-04 cerradas (ORC: la publicación también usa `signAssembled`, `publish/port.ts:112`); escaneo de secretos limpio (302 archivos + `dist/`). Riesgos aceptados: I3-DEP-01 (Media), I3-DEP-02, I3-SEC-01, I3-SEC-11 (Bajas), TC-86 PARCIAL. `docs/security/INC3-SECURITY-REVIEW.md` §16 |
| INC3-QA-09 | qa-sdet | PASS, **QA GO** (con limitaciones aceptadas) | Vitest 324/9; tsc OK; lint 0 errores; build OK; static-checks 10/10; hashes de términos 3/3; Playwright 160: 158 pasan, 2 omitidos (solo preview), 0 fallidos, 0 flaky; S3-S-01/02 contra el build de producción 2/2 PASS. BUG-UI-01 (Vitest + E2E S3-B-01b y S3-R-02b, MOCK) y BUG-UI-02 (Vitest + E2E S3-B-09b, MOCK) cerrados; sin reverificación manual en Varial. Specs actualizados a Varial. Informe §15 y matriz §N |
| **Gate G4** | orchestrator | **GO** | Ver "Gate G4: Marketplace & Purchase". Checkpoint local `3d5b1eb` (sin push) |
| Decisión del usuario sobre bugs | usuario | registrada | BUG-UI-01 se corrige antes de G4; BUG-UI-02, antes del release. Ambos **después** de terminar las pruebas manuales |
| Snapshot de la obra 1 (ledger 5959722) | orchestrator | registrado | Principal 99893692427, creador 100394270524, obra 1 v2 a 200000000, count 2, find_license null. **La obra 1 no sirve para B-17**: su terms_hash v2 es `abab…` (sintético) → `buy.blocked.mismatch` antes de la firma. Estrategia corregida: B-17 y W-11 con la cuenta independiente A (Friendbot) sobre la obra 3; B-19 con la cuenta B (5 XLM fondeados desde la principal) sobre la obra 2. Archivo: `docs/orchestration/inc3-manual/before-negative-work1.json` |
| INC3-QA-04 | qa-sdet | PASS | Regresión completa de Playwright posterior a FE-05 (`npx playwright test --retries=1`): 156 tests, 154 aprobados, 0 fallidos, 2 omitidos por diseño (seam S3-S-01/02, requieren `E2E_TARGET=preview`), 0 flaky. DEF-RESP-1 y PN-03 verificados. Detalle en `docs/qa/INC3-TEST-REPORT.md` §10. Sin cambios en `app/` ni en `e2e/` |
| UX-VARIAL-01 (mejora pendiente, Inc 4+) | frontend-engineer | **pendiente** (no iniciada) | Actualizar las referencias visibles de "Freighter" a "Varial (anteriormente Freighter)": textos de la UI, `i18n/es.ts` y docs de usuario. **No migrar el SDK** `@stellar/freighter-api@6.0.1` mientras funcione (I3-DEP-01). No tocar el frontend durante la validación manual |
| INC3-QA-01 | qa-sdet | PASS (preparación; sin veredicto) | `INC3-TEST-PLAN.md`: 110 escenarios (70 [MOCK], 28 [REAL-AUTO], 12 [MANUAL-FREIGHTER]) con guion manual para el usuario (la red incorrecta se prueba con Futurenet, nunca mainnet). `e2e/`: Playwright 1.65.1 con Chrome del sistema (sin descargar navegadores), 15 specs y 136 tests listados (33 implementados, 65 `fixme` a la espera de FE), fixtures de simulación reales. `scripts/qa/`: conciliación de compra (snapshot/reconcile, validada contra la compra del Inc 2: fee 2 653 836), lectura de licencias, hashes de términos y checks estáticos de R-DEP1 (hoy FAIL, esperado). Audit `e2e/` y `scripts/qa/`: 0 vulnerabilidades. Llegó al límite de 40 turnos y entregó tras reanudarse. TC-86/87 PARCIAL, TC-124 NOT RUN |

## Gate G4: Marketplace & Purchase
**Veredicto: GO** (ORC, 2026-11-27), con QA GO y SEC GO. Revisión por agentes de IA, no una auditoría profesional.

| Criterio (QUALITY-GATES) | Evidencia | Tipo |
|---|---|---|
| UI con wallet en testnet | Varial: conexión, red, saldo y firma (usuario) | manual |
| Lectura real del contrato | Lecturas reales 9/9; get_listing y get_license en la UI | automatizada real + manual |
| Mock rotulado | Seams solo en modo e2e, ausentes de `dist/`; S3-S-01/02 en producción PASS | automatizada |
| Accesibilidad básica | axe E2E en los 3 viewports | automatizada |
| Compra E2E en testnet | Licencia 3, tx `6039b79b…1937`, conciliación 13/13 | manual + on-chain |
| Montos al stroop | Comprador −102751371 (precio + fee 2751371); creador +100000000; publicación: fees 3556202, diferencia 0 | on-chain |
| Fondos insuficientes | B-19: prefiltro antes de firmar, sin tx; SAC #10 en Rust y Vitest | manual + on-chain + automatizada (TC-86 PARCIAL) |
| Firma rechazada | B-17: Cancel en Varial, sin tx | manual + on-chain |
| Versión o precio cambiados | E2E + Rust + negativos de G3 | automatizada + on-chain (G3) |
| Compra duplicada | Simulación on-chain #13 AlreadyLicensed; Rust; "Ya tienes esta licencia" | on-chain + manual |
| Publicación real | Obra 3, 12/12 | manual + on-chain |
| Regresión | Rust 75/75 (limpio), Vitest 324/9, Playwright 158/160 (2 omitidos por diseño) | automatizada |

**Limitaciones aceptadas (no se convierten en PASS):**
- TC-86 PARCIAL: no hay un rechazo real del SAC en red vía UI.
- W-11 manual NO EJECUTADA: Futurenet no disponible; solo MOCK.
- W-12, W-13 y PN-05 NOT RUN, por decisión del usuario de no ampliar la batería.
- Sin tester externo.
- BUG-UI-01 y BUG-UI-02 sin reverificación manual en Varial.
- Sin captura de la ventana de Varial.
- TC-87 PARCIAL y TC-124 NOT RUN.

**Riesgos abiertos:**
- I3-DEP-01 (Media): renombre del SDK a Varial; no se migra.
- I3-DEP-02, I3-SEC-01 e I3-SEC-11 (Bajas).

## Backlog del Inc 4: Branding + UX/UI + Security + Release (NO iniciado)
**Restricción:** no modificar los términos históricos ni sus hashes (obras 1, 2 y 3). UX-01 y UX-02 se resuelven con obras nuevas.

**Prioridad 1: demo**
- Imágenes estáticas vinculadas a publicaciones reales, en el marketplace y en el detalle de obra.
- Tarjetas comerciales.
- Mejor presentación de precios y condiciones.
- Obra de demostración en español (UX-01, UX-02).
- Decisión sobre la obra demo con IA (UX-05).

**Branding**
- Logotipo definitivo.
- Identidad visual profesional.
- Rediseño de la landing.
- Header de una sola fila en escritorio.

**UX/UI**
- UX-03: el checkbox sigue visible después de adquirir la licencia.
- UX-04: exceso de información técnica.
- UX-06: personalización de condiciones.
- UX-07: vista previa del archivo seleccionado.
- UX-08: declaración de contenido generado o asistido por IA.
- UX-09: términos legibles en lugar de Markdown crudo.
- UX-10: JSON canónico y detalles técnicos desplegables.
- UX-11: avisar que los términos aparecen tras un precio válido.
- Mejora del flujo de adquisición.
- Accesibilidad y responsive.

**Security y Release**
- I3-DEP-01: evaluar la migración al SDK de Varial.
- TC-86: rechazo real del SAC.
- W-11, W-12, W-13 y PN-05 manuales.
- Tester externo.
- G5 y G6, con despliegue público solo con autorización.

**Nota:** el usuario mencionó UX-01 a UX-21, pero solo están registrados UX-01..UX-11. Los ítems de branding y diseño de arriba se numerarán como UX-12+ al iniciar el Inc 4.

## Inc 2: registro
| Task | Agente | Estado | Resumen |
|---|---|---|---|
| Preflight | orchestrator | PASS | Git limpio en b48556c; identidad personal; gh Esteban015; stellar 30.0.1; `wasm32v1-none`; red testnet (RPC soroban-testnet, passphrase Test SDF) y sin identidades previas. Rebuild forzado: cargo 75/0/0, WASM sha256 `5ca0cdbf…8300f0` = aprobado, Vitest 7/7. Ownership agregado en CLAUDE.md: `docs/deployment/` → BC; `app/src/contract/` → BC (bindings, Inc 2) y FE (Inc 3+) |
| INC2-BC-01..03 | blockchain-engineer | PASS | 5 identidades testnet (deployer, creator, buyer, outsider, pauper) guardadas por el CLI fuera del repo. SAC XLM `CDLZFC3S…GCYSC` confirmado on-chain. TTL compatible (max_entry_ttl 3 110 400 ≥ TTL_EXTEND_TO 1 555 200). Contrato `CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV` (deploy tx `cb6f7dcd…e3c3`, ledger 5950754). Happy path: obra 1, v1 a 10 XLM, licencia 1 (tx `5b3d3175…0b06`); conciliación exacta ΔC=+100 000 000, ΔB=−(100 000 000 + fee 2 653 836). **El ORC verificó por RPC**: deploy y compra en SUCCESS; `get_license(1)` coincide. Incidencia menor: `seed-demo.sh` corregido (`terms_uri` vacío) sin rerun completo |
| INC2-QA-01 | qa-sdet | PASS · **GO (condicionado)** | Verificación independiente por RPC de las 7 tx de BC, la conciliación al stroop y los eventos. 10 negativos: 1 (auth) tx enviada y FAILED `Error(Auth,InvalidAction)` + simulación `#6`; 2–7 rechazados en simulación con el código esperado (`#10`, `#11`, `#12`, `#13`, `#10` del SAC, `#1`) + `#17` StaleVersion; 8 replay: la red no reaplica (TRY_AGAIN_LATER, mismo hash); 9 licencia 1 inmutable; 10 auth ajena tx FAILED. Compra v2 por el outsider (licencia 2) concilia al stroop. **#10 resuelto**: se distingue por el `contract_id` del evento de diagnóstico `error` (SAC vs HM). TTL compatible; `bump_license` = no-op esperado (sobre el umbral); TC-124 NOT RUN |
| Incidente QA-D-01 | orchestrator | Registrado | El CLI 30.0.1 **auto-firmó** con la clave local del creator: los casos 1b/1d (`68b57e01…1290`, `6a7dd954…bfd2`) se confirmaron on-chain. **El contrato se comportó bien** (recibió una auth real). Efecto: la obra 1 quedó en v2 con hash placeholder `abab…` y consentimiento actual `ai=true`; las licencias 1 y 2 están intactas. Lección: el CLI con keystore compartido no sirve como oráculo de auth; QA rehízo los casos con build-only → sign del sobre → send. Acción: BC registra una obra demo limpia (work 2) |
| Desvío de proceso (regla 9) | orchestrator | Registrado | El hook bloqueó un heredoc de QA (falso positivo de "private key material"). QA escribió el script con Write y lo ejecutó en lugar de devolver BLOCKED. El ORC inspeccionó los scripts del scratchpad: no leen claves ni el keystore; firman con `stellar tx sign --sign-with-key <alias>` (oficial). No hubo exposición de secretos. Se remite a SEC |
| INC2-BC-04 | blockchain-engineer | PASS (verificado por ORC) | Bindings en `app/src/contract/` vía `npx @stellar/stellar-sdk generate` (`gen-bindings.sh`). El agente no pudo entregar su reporte porque tenía trabajo en segundo plano; se lo detuvo. ORC verificó: 23 métodos + constructor (24 spec funcs), errores 1..17, contract id y passphrase de testnet, `npm run build` OK (solo advertencia de tamaño de chunk), Vitest 10/10. Solo cambió `app/src/contract/` |
| INC2-BC-05 | blockchain-engineer | PASS (verificado por ORC) | Obra demo canónica **work 2**: content_hash `d9b819e9…7e2c` (archivo nuevo, porque el contrato rechaza contenido duplicado #3), consentimiento rights=true/ai=false, términos v1 `1cc70ae5…0791` a 10 XLM, sin compra. Txs register `7ad0e398…2aad` (5951894), consent `d78939ec…7f79` (5951895), publish `7a969fe3…f6a3` (5951896): el ORC verificó las 3 en SUCCESS por RPC y el sha256 del archivo de términos coincide. `seed-demo.sh` acepta CONTENT_FILE/LABEL/TITLE. La obra 1 queda como evidencia de pruebas |
| INC2-SEC-01 | security-reviewer | PASS · **GO (alcance G3)** | `INC2-SECURITY-REVIEW.md`: 0 Críticas. 1 Alta **abierta y fuera del alcance de G3**: I2-SEC-01 = R-DEP1 (Wallets Kit 2.8.0, 11 altas; ya está en el bundle vía `sdk-smoke.ts`; **sigue BLOQUEANTE antes de integrar la wallet, no resuelto**). Freighter API 6.0.1 es la alternativa: 2 dependencias, auditoría pendiente. 1 Media: I2-SEC-02 = QA-D-01, problema de tooling y no del contrato. Bajas: I2-SEC-03 (regex del hook `guard-commands.mjs:44` que da falsos positivos con `x.key;`; proceso: BLOCKED + inspección del ORC), I2-SEC-04 (regla del #10 validada por emisor), I2-SEC-05 (TTL aceptado; archivado sin probar), I2-SEC-06 (overrides de `rpcUrl`/`contractId` sin allowlist en el cliente), I2-SEC-07 (la obra 1 no sirve para la demo, ver BC-05). Verificó on-chain admin=null, payment_token=SAC XLM y el WASM `5ca0cdbf…` obtenido por fetch. Deriva del saldo del creator de −2 744 139: **el ORC la concilió** con la suma exacta del fee_charged de las 3 txs de BC-05 (1 899 994 + 20 583 + 823 562) |
| INC2-SA-01 | solution-architect | PASS | `docs/architecture/INC3-INTEGRATION-GUIDE.md` (bindings, config VITE_*, métodos por vista, errores 1..17, #10 por emisor, flujo wallet → firma → envío, pendientes, cancelación/rechazo/fallo, R-DEP1, QA-D-01, checklist de Inc 3). Parche documental en CONTRACT-INTERFACE §10.3 + changelog §0.2 (v0.2.1 sigue FROZEN). Hallazgo clave, **verificado por el ORC** en `assembled_transaction.js:465`: `parseError` del cliente generado mapea solo por número, así que el #10 del SAC aparece como `VersionMismatch`. Pendientes documentales: §10.2 cita `scripts/stellar/deployments/testnet.json`, que no existe (la fuente real es `docs/deployment/`); falta el `.env.example` con las 4 VITE_* (ORC/FE en Inc 3) |
| Verificación G3 ORC | orchestrator | PASS | `touch` de las fuentes + `cargo test --workspace` **75/0/0**; `stellar contract build` → sha256 `5ca0cdbf…8300f0` (= aprobado = desplegado); Vitest **10/10**; `npm run build` OK. Escaneo de secretos (patrones + S-strkey) sobre los 82 archivos nuevos o modificados: 0 coincidencias. Escaneo de mainnet con Grep (el hook bloqueó mi patrón de Bash como falso positivo; no lo evadí): 0. Stellar Expert API: las txs de la obra 2 dan 200 e indexadas (ledgers 5951894–96) |

## Gate G3: Stellar Testnet
| Criterio | Estado |
|---|---|
| G2 GO | ✅ |
| Deploy en **testnet** | ✅ `CC75RHI4…PTBV`, deploy `cb6f7dcd…e3c3` SUCCESS (RPC, ORC); WASM desplegado = aprobado |
| ≥1 invocación real por función crítica | ✅ register_work, declare_consent, publish_terms, purchase (licencias 1 y 2), bump_license; las vistas por simulación |
| Contract id registrado | ✅ `docs/deployment/CONTRACTS.md`, `testnet-evidence.json`, bindings |
| Verificación en Stellar Expert (testnet) | ✅ QA: 12 txs vía API; ORC: las 3 de la obra 2 |
| Conciliación financiera | ✅ al stroop (licencias 1 y 2; deriva del creator conciliada) |
| Negativos | ✅ 10/10 con el código esperado, sin cobro |
| Sin mainnet ni secretos | ✅ |
| Rebuild limpio + tests | ✅ cargo 75/0/0, Vitest 10/10 |
| QA | ✅ GO (condiciones: demo repuesta ✅ obra 2; regla del #10 → FE en Inc 3; TC-86/87/124 → G4) |
| SEC | ✅ GO limitado al alcance de G3. La Alta R-DEP1 es de la integración de wallet (Inc 3), no de G3; según las instrucciones del usuario sigue BLOQUEANTE y no resuelta |
| **Veredicto G3** | **GO.** Es la revisión de agentes de IA, no una auditoría profesional |

**Pendientes registrados (no bloquean G3; bloquean o condicionan G4 según se indica):**
- **R-DEP1 / I2-SEC-01 (Alta, BLOQUEANTE antes de integrar la wallet):** decidir entre Wallets Kit y `@stellar/freighter-api` (decisión del usuario con SEC). Recomendación SEC: sacar el import de `sdk-smoke.ts`.
- Regla del #10 por emisor en un mapper único del FE, sin usar `unwrapErr()` antes de revisar el emisor (I1-SEC-01, I2-SEC-04).
- QA-D-01 / I2-SEC-02: en scripts, aserción actor = `--source`; negativos de auth solo con build-only + firma del sobre.
- I2-SEC-03: ajustar la regex del hook (dueño: ORC) con casos de test. No se cambia en el Inc 2 sin autorización.
- I2-SEC-06: allowlist de `rpcUrl`/`contractId` en el cliente (FE, Inc 3).
- TC-86 (saldos límite), TC-87/TC-124 (archivado; expira hacia 2027-02-25 sin bump) → G4.
- Docs: CONTRACT-INTERFACE §10.2 (`testnet.json` inexistente); `.env.example` con VITE_*; plantilla definitiva de términos (la obra 2 usa la plantilla demo).
- Arrastrados: SEC-03, SEC-05, I1-QA-05/09/10, `cargo audit` no instalado, falso positivo de `.env.example`.
- **Último gate:** **G3 = GO** (QA GO, SEC GO en alcance G3, verificación ORC). G2 = GO


## Inc 1: registro
| Task | Agente | Estado | Resumen |
|---|---|---|---|
| Preflight | orchestrator | PASS | Git: checkpoints 991070e y 200215f preservados, sin remotos, identidad local configurada, gh activo: Esteban015. rustc/cargo 1.100.0, stellar 30.0.1, targets `wasm32v1-none` + host. `stellar contract build` OK sobre el esqueleto (438 bytes). Baseline: cargo 1/1, Vitest 7/7 |
| INC1-BC-01 | blockchain-engineer | **BLOCKED** | Contrato P0 implementado (`set_active` P1 no implementado) y ~70 tests escritos. El crate de test no compila: `Work.consent: Option<Consent>` no satisface `ScVal: TryFrom<&Option<Consent>>` con testutils en SDK 30.0.0 (repro mínimo). El WASM compila. Escalado a SA |
| INC1-SA-01 | solution-architect | PASS | **CONTRACT-INTERFACE v0.2.1 FROZEN**: `Work.consent` pasa a `consent_declared_at: Option<u64>` + `consent_ai_training_allowed: bool` (misma semántica); overflow de contadores = trap fail-closed sin error nuevo (§5.3); `interface_version` = 2. Pendiente de QA: TC-05/56/110/115 y la fila QA-08 a la forma nueva |
| INC1-QA-01b | qa-sdet | PASS | TC-05/56/110/115 (y TC-01/06/07/09/102/127) alineados a v0.2.1; TEST-STRATEGY §3.1 corregido; checklist sin ediciones ajenas |
| INC1-BC-01 (ronda 1) | blockchain-engineer | PASS | Contrato P0 v0.2.1 completo, 59 tests (init 3, register 6, consent 6, publish 8, purchase 12, auth 8, ttl 10, pagination 4, reserved 2). Auth con `mock_auths` y árbol exacto buyer→purchase→SAC.transfer confirmada en el test env. Observado en el test env: el SAC sin fondos devuelve `Error(Contract,#10)` = colisión con `VersionMismatch` |
| Fase B integración | orchestrator | PASS | Verificado por el ORC: `cargo fmt --check` OK; `cargo test --workspace` 59/0/0; `cargo clippy --all-targets -- -D warnings` limpio; `stellar contract build` OK → `target/wasm32v1-none/release/license_registry.wasm`, 18 485 bytes, sha256 `5ca0cdbf9d2180b992fdc42e2f70dc0d532778813680105e144b62d0528300f0`, 24 funciones = §5 menos `set_active` (P1) |
| INC1-SEC-01 | security-reviewer | PASS · **GO** | INC1-SECURITY-REVIEW: 0 Críticas, 0 Altas, 0 Medias; 3 Bajas: I1-SEC-01 colisión de códigos HM/SAC (solo UX; mitigación FE por contrato emisor, sin cambio de contrato), I1-SEC-02 los tests de auth no afirman `Error(Auth, InvalidAction)` y faltan terceros con árbol exacto en publish y register, I1-SEC-03 archivado y TTL sin test (hipótesis); 4 Info. `cargo audit` no instalado (sin auditoría de advisories) |
| INC1-QA-02 | qa-sdet | PASS · **NO-GO** | 63 TC aplicables: 54 PASS (37 completos, 17 parciales), 0 FAIL, 0 BLOCKED, 9 NOT RUN; 48 NOT RUN fuera del Inc 1. cargo 59/0/0, Vitest 7/7, WASM coincide. Mutación: M1/M2 (la licencia copia el consentimiento de `Work`) **sobreviven**; M3 (sin `buyer.require_auth`) no la detecta ningún negativo de auth. Altos: I1-QA-01 (destino y monto del transfer sin test), I1-QA-02 (fuente del consentimiento de la licencia), I1-QA-03 (los rechazos de auth no distinguen la causa). Sin defectos funcionales del contrato |
| INC1-BC-03 | blockchain-engineer | PASS | Ronda 1, solo tests: 75 tests (+16: módulo `gaps` y `auth` ampliado), lib.rs sin cambios (sha256 eed3048c…f350). Los rechazos de auth asertan `Error(Context, InvalidAction)` exacto + estado intacto. Token permisivo de test aísla `buyer.require_auth`. Mutantes de BC M0–M4 detectados. Opcionales I1-QA-05/10 no hechos |
| INC1-QA-03 | qa-sdet | PASS | Oráculo de TC-23/112 reescrito: igualdad con el error del transfer directo del SAC, sin fijar el número |
| INC1-QA-04 | qa-sdet | PASS · **GO** | Revalidación: 75/0/0, fmt y clippy limpios, WASM idéntico, Vitest 7/7. Mutantes propios M1, M2, M3 (+M4, M5, M7, M8, M9) muertos; M3 ahora lo detectan negativos de auth. 63 TC: 62 PASS (54 completos, 8 parciales), 0 FAIL, 0 BLOCKED, 1 NOT RUN (TC-124, archivado no simulable → TN TC-87). Cerrados I1-QA-01..04/06..08; abiertos no bloqueantes I1-QA-05/09/10 |
| INC1-SEC-02 | security-reviewer | PASS · **GO** | I1-SEC-02 cerrado (`raw()` + `Error(Context, InvalidAction)` + control positivo + estado intacto). OpenToken aceptable (solo `cfg(test)`). Siguen abiertas como Bajas I1-SEC-01 (UX del FE) e I1-SEC-03 (TTL/archivado → testnet) |
| **Incidente** | orchestrator | Resuelto | En la verificación final del ORC, `cargo test` dio **72/75** con los mismos sha256 de lib.rs y test.rs que validaron QA y SEC. El síntoma (`work_seq == buyer_seq`) coincidía con el mutante M9 de QA: binario de test viejo, porque una mutación se aplicó en el repo y se restauró con un mtime anterior (hay un `lib_orig.rs` en el scratchpad). Tras `touch` y recompilar: **75/0/0**. El WASM recompilado conserva el sha256. Se agregó la regla 10 a AGENT-CONTRACTS (mutación solo sobre copias + rebuild forzado antes de cada gate) |
| Verificación final ORC | orchestrator | PASS | Tras el rebuild forzado: fmt OK; `cargo test --workspace` 75 passed / 0 failed / 0 ignored; `clippy --all-targets -D warnings` limpio; `stellar contract build` (recompilado) 18 485 bytes, sha256 `5ca0cdbf9d2180b992fdc42e2f70dc0d532778813680105e144b62d0528300f0`, 24 funciones; Vitest 7/7 |
| INC1-QA-01 | qa-sdet | PASS | 111 TC (83 + TC-100..127); 63 aplicables al contrato, 48 NOT RUN en el Inc 1 (FE, E2E, testnet, proceso). Oráculos alineados con PR-03; axe-core confirmado (QA-14 cerrado). INC1-CONTRACT-CHECKLIST creado. 7 casos límite enviados a BC durante la implementación |

## Gate G2: Smart Contract
| Criterio | Estado |
|---|---|
| Entorno operativo | ✅ |
| Interfaz v0.2.1 respetada | ✅ 24 funciones = §5 menos `set_active` (P1); el único cambio de interfaz fue v0.2 → v0.2.1 por un bloqueo del SDK, decidido por SA |
| P0 del contrato implementado | ✅ |
| cargo test | ✅ 75/0/0 (tras el rebuild forzado) |
| fmt, clippy y WASM | ✅ |
| Autorizaciones, atomicidad, anti-duplicado e inmutabilidad | ✅ con tests y mutación (M0–M9 muertos) |
| 0 Críticos/Altos abiertos | ✅ |
| SEC | ✅ GO |
| QA | ✅ GO |
| Baseline FE sin regresión | ✅ Vitest 7/7 |
| **Veredicto G2** | **GO.** Es la revisión de agentes de IA, no una auditoría profesional |

**Pendientes registrados (no bloquean G2):**
- I1-SEC-01: colisión de códigos HM/SAC; el FE decide por el contrato emisor.
- I1-SEC-03 / TC-124: TTL y archivado se verifican en testnet.
- I1-QA-05/09/10: Medio y Bajos opcionales, antes de G5.
- SEC-03 (registro de contenido ajeno) y SEC-05 (enlaces externos en términos): diferidos.
- R-DEP1: Stellar Wallets Kit con 11 vulnerabilidades altas en `npm audit`, **no resuelto**; evaluar Freighter API antes del Inc 3.
- Falso positivo de permisos sobre `app/.env.example`.
- `cargo audit` no instalado: sin auditoría de advisories de Rust.
- TC-82/83/85/86: saldos reales, replay real y el emisor del #10, en testnet.

- **Última actualización:** 2026-11-27
- **Checkpoints Git:** `991070e` chore: bootstrap HumanMade agentic foundation · `200215f` docs: define HumanMade product and technical foundation · `b48556c` feat: implement HumanMade Soroban license registry · `cce7c0f` feat: deploy HumanMade license registry to Stellar testnet (Inc 2, local, sin push). Nota: en el escaneo previo al commit, el filtro por patrones de `git grep` falló al abrir la lista de patrones; se re-ejecutó sobre el commit: 0 coincidencias en 87 archivos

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
