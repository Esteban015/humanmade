# HumanMade: informe de pruebas del Incremento 4B (INC4B-QA-01)

Fecha: 2026-11-28 · qa-sdet · solo testnet · sin firmas ni escrituras on-chain · sobre `40ee622` + cambios sin commitear de INC4B-FE-01.

**Estado de ejecución: PASS. Veredicto QA para el release: GO** (condicionado a QA-02, smoke público, que NO se ejecutó aquí). 0 defectos críticos/altos. Observaciones: ver sección 5.

## 1. Regresión (todo corrido hoy)
| Comando | Resultado |
|---|---|
| `tsc -b` (app) / `tsc --noEmit` (e2e) | 0 errores |
| `npm run lint` (app) | 0 errores; 2 avisos en `src/contract/` generado (heredados) |
| Vitest | 34 archivos PASS, 1 omitido; **414 PASS / 9 omitidos** |
| `npm run build` | OK (aviso de chunk > 500 kB, heredado) |
| Playwright completo, 7 proyectos, `retries=0` | **845 PASS (incl. 6 xfail D-4A-07) / 0 FAIL / 13 SKIP / 0 flaky** (858 casos; 23,2 min) |
| `E2E_TARGET=preview` S3-S-01/02 | 2/2 PASS |
| `static-checks.mjs --require-dist` | PASS 10/10 (sobre el build con env de e2e) |
| `check-terms-hashes.mjs` | PASS 3/3 |
| Hashes del kit | WebP obra 3 `cc9c97981e2f…` (= `previewSha256`) OK; hero `6e41453208e3…` OK; `favicon.svg` = `isotype.svg` `c00f548b4faf…` OK; `favicon.ico` `32e2ec79fb93…` OK |
| `dist/` sin PNG del original | OK: solo PNG de `brand/`; `colores-de-la-quebrada-original.png` ausente |
| `contracts/`, `app/src/contract/`, plantillas | sin cambios (`git status`/`git diff --stat` vacíos). Rust: NOT RUN (sin cambios; CI-01 corrió 75/75) |

Por proyecto (PASS / FAIL / SKIP / flaky): desktop-1280 191/0/3/0 · tablet-768 191/0/3/0 · mobile-360 191/0/3/0 · desktop-1920 46/0/1/0 · desktop-1440 134/0/1/0 (incluye 6 xfail D-4A-07) · laptop-1024 46/0/1/0 · mobile-390 46/0/1/0. Los 13 SKIP son los condicionales heredados (S3-S-01/02 solo preview; S4A-H-03/H-07 por ancho). Aviso: el WebServer de Vite imprime por stderr el aviso heredado de importar `demo-assets.json` desde `/public`.

## 2. Tests nuevos y actualizados
Nuevos: `e2e/tests/catalog.spec.ts` (S4B-C-01..09), `e2e/tests/catalog-layout.spec.ts` (S4B-L-01, corre en los 7 proyectos: 360/390/768/1024/1280/1440/1920), `e2e/support/catalog.ts` (stub de catálogo, MOCK).
Actualizados (aserciones equivalentes o más fuertes, ninguna debilitada): `detail.spec.ts` S4A-M-02 (obra 1 ahora se abre desde `technical-records`; además se exige que no esté en `available-listings`), `preview.spec.ts` S4A-P-01b (badge `listing-badge-kind` de obra 3 -> `toHaveCount(0)`; pie IA exacto y una sola vez en tarjeta y detalle).
| ID | Cubre | Tipo | Resultado |
|---|---|---|---|
| S4B-C-01 | orden 3, 2, resto por id desc; obra 1 fuera de grilla; sin `sec-demo`/`sec-others` | MOCK | PASS x3 |
| S4B-C-02 | sin vista previa válida: obra 2 primero | MOCK | PASS x3 |
| S4B-C-03 | evidencia cerrada, título exacto, abre con Enter/Espacio, contiene obra 1 | MOCK | PASS x3 |
| S4B-C-04 | detalle obra 1 desde evidencia: sin compra, sin firma (`signCount`=0) | MOCK | PASS x3 |
| S4B-C-05 | aviso IA exactamente una vez en tarjeta y detalle obra 3; sin badge | MOCK | PASS x3 |
| S4B-C-06 | enlaces a detalle, precios, estado, IA, versión intactos | MOCK | PASS x3 |
| S4B-C-07/08 | solo obra 1 / catálogo vacío | MOCK | PASS x3 |
| S4B-C-09 | testnet real: obra 2 en grilla, obra 1 solo en evidencia, orden 3 y 2 | REAL | PASS x3 |
| S4B-L-01 | sin overflow, tarjetas dentro del viewport, alto igual por fila, sin superposición | MOCK | PASS x7 |
Limitación: el estado vacío de la grilla (catálogo sin obras) está cubierto; el "estado vacío" con solo obra 1 no muestra el `EmptyState` de la app (ver O-3).

## 3. vercel.json
Patrón `/((?!assets/|brand/|images/|terms/|favicon).*)` -> `/index.html`. Los directorios de `dist/` son exactamente `assets/ brand/ images/ terms/` y los archivos `favicon.ico`/`favicon.svg`: el patrón excluye todos (revisión estática; Vercel además sirve primero el sistema de archivos). `vite preview` no prueba el rewrite: **verificación real pendiente para QA-02 (smoke público; `/marketplace`, `/obra/3`, `/licencia/3` en recarga directa y estáticos)**. NOT RUN aquí.

## 4. Capturas (docs/assets/screenshots, 1440 px, PNG, revisadas con Read)
| Archivo | Origen | Observación |
|---|---|---|
| `landing.png` (701 KB) | REAL, `vite preview` de producción, sin banner | Header correcto, hero con etiqueta IA única. Excede 600 KB (sin herramienta de recompresión disponible) |
| `marketplace.png` (239 KB) | REAL sin banner | Obra 3 primera, obra 2 segunda, aviso IA una vez, sin huecos internos; ver O-1 |
| `work-detail.png` (574 KB) | REAL sin banner | Obra 3, aviso IA en el pie; ver O-2 |
| `verify.png` (101 KB) | REAL sin banner | `/licencia/3` leída de testnet (licencia 3 = obra 2, 10 XLM, ledger 5958001) |
| `purchase.png` (82 KB) | **MOCK** (wallet y RPC simulados) | Banner «MODO E2E: las transacciones de esta sesión son simuladas» visible; saldo mostrado es simulado. No es una transacción real |
Revisión a 390 y 1920 (`docs/qa/evidence/inc4b/marketplace-REAL-{390,1920}[-evidencia-abierta].png`): sin overflow, evidencia técnica plegada por defecto. En la captura full-page a 390 el header sticky aparece a mitad de página: artefacto de captura, no defecto.
Generador: `e2e/capture/capture-4b.spec.ts` (no forma parte de la suite).

## 5. Observaciones (sin bloquear)
- **O-1 (Baja, UX, FE):** con 2 obras en la grilla `auto-fill minmax(16rem)` las tarjetas quedan alineadas a la izquierda y queda un vacío a la derecha (visible a 1440 y 1920). Sugerencia: `auto-fit` o tope de columnas.
- **O-2 (Baja, copy):** en el detalle real de la obra 3 la descripción on-chain contiene "Imagen generada con IA para demostrar el flujo…" además del pie IA; el aviso propio de la app aparece una vez (la aserción usa "para demostración").
- **O-3 (Info):** con solo la obra 1 no hay `EmptyState` (la lista no está vacía); coherente con la regla actual.
- **O-4 (Baja):** `og:image`/`twitter:image` usan rutas relativas; muchos scrapers exigen URL absoluta. Revisar con el dominio final (QA-02).

## 6. Limitaciones heredadas (siguen como no-PASS)
TC-86 parcial; W-11/12/13 y PN-05 no ejecutados; sin tester externo; BUG-UI-01/02 solo simulados; captura Varial solo de cancelación; sin smoke público (QA-02).

---

## 7. Smoke público real (INC4B-QA-02)
- **URL:** https://humanmade-bay.vercel.app (alias). **Deployment:** `dpl_Dbyjr9xRCPzmTPfDBUsZj46JC5Db` (https://humanmade-j7denf1g0-dev-tst-ai.vercel.app), proyecto Vercel `humanmade`, árbol de `d9f96f9` (rama `main`). Ejecutado el 2026-11-28. Puede haber un redeploy menor posterior (`og:*` absolutos): no cubierto aquí.
- **Método:** Playwright 1.65.1 + Chrome del sistema contra la URL pública, **sin mocks, sin wallet, sin transacciones** (solo lecturas: la app lee el contrato `CC75RHI4…VPTBV` en testnet). Spec `e2e/tests/public-smoke.spec.ts`, config `e2e/playwright.public.config.ts`, excluido de la suite normal (`playwright.config.ts` lo ignora; sin `E2E_PUBLIC_URL` el spec se salta con skip explícito: 12 skipped).
- **Comando:** `cd e2e && E2E_PUBLIC_URL=https://humanmade-bay.vercel.app npx playwright test -c playwright.public.config.ts`
- **Resultado:** 12/12 PASS (dos corridas completas consecutivas, 47 s y 59 s). `tsc --noEmit` de `e2e` sin errores.

| ID | Verificación | Resultado |
|---|---|---|
| PUB-01 | HTTP 200 sin redirección (`maxRedirects: 0`); URL final sin vercel.com/login ni SSO; h1 de landing; 5 imágenes cargadas y decodificadas (logo horizontal, isotipo, logo dark, hero `creative-landscape.webp`, `colores-de-la-quebrada.webp`); favicons `favicon.svg` y `favicon.ico` con 200 | PASS |
| PUB-02 | Marketplace: orden `/obra/3`, `/obra/2`; 15 XLM y 10 XLM leídos del contrato real; `technical-records` presente y `<details>` cerrado | PASS |
| PUB-03 | `/obra/3` (15) y `/obra/2` (10): acceso directo y `page.reload()` sin "no encontrada" | PASS |
| PUB-04 | `/licencia/3` real: ledger 5958001 visible, recarga OK; enlaces a Stellar Expert testnet (cuentas y contrato `CC75…VPTBV`) presentes | PASS |
| PUB-05 | `/publicar`, `/panel/creador`, `/panel/comprador` sin wallet: «Conecta tu wallet» / formulario, sin crash, recarga OK. `/mis-obras` y `/mis-licencias` **no son rutas** (son etiquetas de menú de `/panel/creador` y `/panel/comprador`): dan «No encontrado» sin crash | PASS |
| PUB-06 | 390 y 1440 px: sin overflow horizontal en `/`, `/marketplace`, `/obra/3`, `/licencia/3`, `/publicar`, `/panel/comprador` | PASS |
| Rewrite de `vercel.json` (pendiente de §3) | Acceso directo y recarga en `/marketplace`, `/obra/N`, `/licencia/3`, `/panel/*` devuelven la app, y estáticos `/assets`, `/brand`, `/images`, favicons responden 200 | PASS |
| Enlaces on-chain | Verificador `/licencia/3` enlaza a Expert (cuentas y contrato). Hash de tx de la licencia 3: no se verificó el enlace de tx en este smoke | PASS (parcial, ver nota) |
| OG (`og:image`/`og:url`) | Fuera de alcance (lo verifica el orquestador con curl) | NOT RUN |
| Compra, firma, wallet | Fuera de alcance (guía manual con Varial) | NOT RUN |

- **Recursos con status ≥400 (todas las páginas y recargas):** ninguno (`[]`).
- **Consola (error/warning/pageerror):** ninguna (`[]`).
- **Hallazgo de captura (descartado como defecto):** una captura inicial de `/panel/comprador` salió sin logo; era carrera de pintado (captura inmediata). Con espera, header y footer muestran ambos logos (`logo-horizontal.svg` 190 px, `logo-horizontal-dark.svg` 180 px, `ok`), sonda `e2e/support/probe-logo.mjs`. El helper de captura ahora espera a decodificar imágenes.
- **Nota:** las rutas de la tarea `/mis-obras` y `/mis-licencias` no existen en la app; las rutas reales son `/panel/creador` y `/panel/comprador`.
- **Capturas:** `docs/qa/evidence/inc4b/public/` (`landing-1440`, `marketplace-1440`, `marketplace-390`, `obra-2-1440`, `obra-3-1440`, `obra-3-390`, `licencia-3-1440`, `ruta-_publicar`, `ruta-_panel_creador`, `ruta-_panel_comprador`, `ruta-_mis-obras`, `ruta-_mis-licencias`, más sondas `probe_*`).
- **Foto previa para la compra manual (solo lectura):** `docs/qa/inc4b-manual/before-public-purchase.json` (script `e2e/support/read-work-state.mjs`).
- **Guías:** `docs/qa/INC4B-MANUAL-PUBLIC-GUIDE.md` (compra obra 3 con Varial; cubriría PN-05 y revalidaría BUG-UI-01/02), `docs/qa/INC4B-EXTERNAL-TESTER-GUIDE.md` (tester externo; sin tester ni feedback aún).
- **Veredicto del smoke público: PASS** (sin defectos abiertos). Siguen NO-PASS: PN-05, BUG-UI-01/02 en real, tester externo, OG, W-11/12/13, TC-86 parcial.

---

## 8. D-4B-01 ronda 1: header cross-font (INC4B-QA-03)
Contexto: el CI (run 46151976921, Linux) falló con 495 PASS / 21 FAIL / 7 SKIP por solapes del header con la wallet conectada (`system-ui` de Linux es más ancho que Segoe). FE-03 cambió solo `app/src/index.css` (`.header__inner` con `flex-wrap` en ≥60rem).

### 8.1 Tests cambiados o nuevos
| Test | Cambio | Justificación |
|---|---|---|
| `S4A-BAL-EXT` 960–970 (6) en `header-balance.spec.ts` | Se eliminó `test.fail()`: ahora estrictos (sin solape, saldo completo). **D-4A-07 CERRADO** (el wrap a 2 filas elimina el solape) | Los 6 xfail pasaron como «unexpected pass» con FE-03 |
| `S4A-H-07` en `layout.spec.ts` (7 proyectos; skip en banda compacta) | Reformulado, no debilitado. Criterio objetivo medido: suma de anchos naturales (logo + nav + wallet + Testnet + 3 huecos) contra el ancho útil del header. Si entra: una fila, altura ≤ 90 px, centros alineados (umbrales originales). Si no entra: ≤ 2 filas, altura ≤ 140 px, logo y nav en la misma fila, lo que baje (wallet/Testnet) a la derecha y sin quedar huérfano a la izquierda, wallet no pisa al nav, saldo completo, sin overflow | La fila única es preferencia (decisión del usuario en 4A) y depende de la fuente del SO. El criterio no depende de la fuente y agrega orden y cotas que antes no existían |
| `S4B-FONT` (nuevo, 22 casos) en `header-balance.spec.ts` | Inyecta `:root{--font-sans: Verdana, 'DejaVu Sans', sans-serif !important}` con `page.addStyleTag`; 960, 1000, 1024, 1100, 1180, 1264, 1280, 1366, 1440, 1536, 1920 px × saldos 9989,7248629 y 19989,3692427. Verifica fuente aplicada, 0 solapes, saldo completo, sin recorte ni overflow, altura ≤ 140 px y, si Testnet baja a la fila 2, que quede a la derecha | Hace que el gate detecte en Windows lo que antes solo fallaba en Linux. Verdana/DejaVu cumplen el papel de la fuente ancha de Ubuntu |
| `capture/capture-header-crossfont.spec.ts` (nuevo, fuera de la suite) | Capturas con Segoe y Verdana a 1280 y 1440 | Evidencia visual |

### 8.2 Conteos (local, Windows, Chrome del sistema)
| Corrida | Resultado |
|---|---|
| Primera `header-balance` + `layout`, 7 proyectos (sin aún la regla de orden de Testnet) | 257 passed, 0 failed, 7 skipped |
| Tras agregar la regla «Testnet en fila 2 va a la derecha», `header-balance` + `layout`, 7 proyectos | **243 passed, 14 failed, 7 skipped**. Los 14 son todos `S4B-FONT` (7 anchos × 2 saldos: 960, 1000, 1024, 1264, 1440, 1536, 1920) |
| Suite completa, 3 proyectos del CI (`desktop-1280`, `mobile-360`, `desktop-1440`) | **515 passed, 23 failed, 7 skipped** (17,7 min). 14 `S4B-FONT` (los mismos) + 9 de entorno, ver 8.4 |
| `S4A-H-07` repetido 3 veces en 1280 y 1440 | 6 de 6 PASS. Un fallo aislado de H-07 en 1440 en una corrida focalizada previa no se reprodujo (7/7 proyectos y suite completa PASS); causa no determinada |
No se corrieron los 7 proyectos de la suite completa (tiempo); sí los 7 para `header-balance` + `layout`.

### 8.3 Defecto nuevo: DEF-4B-01-A (Baja/Media, UX, responsable frontend-engineer)
Con fuente ancha (Verdana/DejaVu), la fila 1 ocupa logo + nav + wallet y el chip **Testnet baja solo a la fila 2, alineado a la IZQUIERDA** (huérfano). Se reproduce en 960, 1000, 1024, 1264, 1440, 1536 y 1920 px (header 107–121 px). No hay solape ni overflow, pero no cumple «wallet y Testnet abajo a la derecha» ni se ve profesional. Es esperable en el CI Linux. Causa probable: `.header__wallet` tiene `margin-left:auto` pero `.header__net` no. Sugerencia (decide FE): agrupar wallet y Testnet en un contenedor con `margin-left:auto` que no se parta, o que Testnet use `margin-left:auto` cuando queda solo en su fila. No se debilitó el test.

### 8.4 Fallos de entorno local no relacionados con el header (9)
- `S3-X-05` (xss, 1280 y 360): falla el chequeo «ningún env real en `app/`» porque existe un archivo de entorno local no versionado en `app/` (`.env.local`, 1259 bytes, 2026-11-28 10:44; no lo leí). No está en el repo ni en el CI. El orquestador debe retirarlo o moverlo para correr.
- `S3-CF-01` a `05` (config, mobile-360) y `S4A-P-04/06` (preview, 1280 y 360): bloqueos fail-closed con `ERR_CONNECTION_REFUSED` o elemento no encontrado en los servidores negativos. Una repetición focalizada de config y preview en 1280 y 360 dejó 4 fallos (`S3-CF-01` y `S3-CF-02` en ambos). Hipótesis sin verificar: ese archivo de entorno local interfiere con las variables de los servidores negativos. Estos tests pasaron en QA-01, antes de que existiera. Pendiente de confirmar al retirarlo.

### 8.5 Capturas revisadas (`docs/qa/evidence/inc4b/header-crossfont/`, abiertas con Read)
| Archivo | Observación |
|---|---|
| `header-1280-segoe.png`, `header-1440-segoe.png` | Una fila ordenada, saldo completo, sin solape (la franja «MODO E2E» es de la captura con mock) |
| `header-1280-verdana.png` | Una fila, verificador solo icono, sin solape |
| `header-1440-verdana.png` | **Dos filas: wallet en la fila 1; Testnet huérfano a la izquierda en la fila 2.** Sin solape, pero desordenado (DEF-4B-01-A) |

### 8.6 Veredicto de la ronda 1: **NO-GO**
Cerrado: D-4A-07 (6 casos estrictos, PASS) y el solape de CI no se reproduce con fuente ancha (0 solapes, saldo completo y sin overflow en las 22 combinaciones; solo falla el orden). Abierto: DEF-4B-01-A (14 `S4B-FONT`) y los 9 fallos de entorno. Siguiente paso: corrección de FE y ronda 2 con `header-balance` + `layout` y la suite de 3 proyectos.
