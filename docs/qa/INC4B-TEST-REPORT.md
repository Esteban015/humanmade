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
