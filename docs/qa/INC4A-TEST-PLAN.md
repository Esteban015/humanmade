# HumanMade: plan de pruebas del Incremento 4A (INC4A-QA-01)

Fecha: 2026-11-27 · Autor: qa-sdet · Solo testnet · **Documento de planificación: no se ejecutó ningún caso** (no hay implementación de 4A).
Fuentes: `docs/orchestration/QUALITY-GATES.md` (G5), `docs/qa/INC3-TEST-PLAN.md`, `app/public/images/artworks/demo-assets.json`, specs actuales de `e2e/tests/`. La spec de diseño `docs/design/INC4A-UX-SPEC.md` (solution-architect) no se consultó; los selectores y textos definitivos se ajustan cuando exista.

Etiquetas heredadas del Inc 3: **[MOCK]** (wallet/RPC simulados, nunca evidencia on-chain), **[REAL-AUTO]** (lecturas reales de testnet o chequeos sobre artefactos, `signCount` = 0), **[MANUAL]** (persona con Varial/Freighter en testnet, hash conciliado). Invariantes: sin escrituras on-chain automáticas, sin secretos, QA no firma.

## 1. Matriz de verificación

| ID | Verificación | Cómo | Tipo | Oráculo |
|---|---|---|---|---|
| V-01 | Viewports 1920, 1440, 1280, 1024, 768, 390, 360 | Nuevos proyectos Playwright (hoy solo 1280/768/360) sobre landing, marketplace, detalle (obra 2 y 3), publicar, paneles, recibo | Automatizada + captura | Sin errores de consola, h1 visible, layout según spec |
| V-02 | Sin overflow horizontal | `document.documentElement.scrollWidth <= clientWidth` y ningún hijo del header/footer desborda, en cada viewport y ruta pública | Automatizada | scrollWidth <= innerWidth (sin tolerancia) |
| V-03 | Teclado y orden de foco | Tab desde `.skip`: skip link, logo, nav, verificación compacta, saldo/wallet, contenido, footer. Nav móvil: abrir/cerrar con Enter/Espacio y Esc, foco devuelto al botón, `aria-expanded`, sin trampa de foco | Automatizada + manual | Orden DOM = orden visual; Esc cierra; foco no se pierde |
| V-04 | Foco visible | Cada elemento interactivo enfocado tiene outline/box-shadow computado distinto de `none` y contraste >= 3:1 con el fondo (claro y oscuro) | Automatizada + verificación puntual de capturas | Estilo computado + revisión visual |
| V-05 | Contraste WCAG AA | axe-core (`wcag2a/2aa/21aa`) en todas las rutas y estados clave, **tema claro y oscuro**; verificación puntual manual de texto sobre imagen (hero, tarjetas) y badges (Testnet, IA, demo) con medición de color | Automatizada + manual | 0 violaciones critical/serious. Texto sobre imagen: >= 4.5:1 medido |
| V-06 | Fallbacks de imagen | Interceptar imágenes con 404/abort (hero, obra 3) y obras sin imagen (1, 2) | Automatizada [MOCK de red] | Contenedor con ratio fijo (sin layout shift), texto alternativo/rótulo accesible, sin icono roto |
| V-07 | Integridad de hashes | `check-terms-hashes.mjs` (términos 3/3), `demo-assets.json` sin cambios (git diff vacío), `sha256` del WebP = `cc9c97981e2f54644d848631811aa6fef7f182faa4f899e5adbe2b4fa89926e0`, hero = `6e41453208e3e2ed53492433084ba9fb8bb706bae09cf325e10e3a3f78753e9c`. Línea base verificada hoy con `sha256sum`: coinciden | Automatizada (script) | Igualdad exacta; cualquier diferencia = FAIL |
| V-08 | Acciones financieras sin regresión | Suite de compra, pendiente, panel y publicación del Inc 3 sin debilitar | Automatizada [MOCK] | Ver §4 |
| V-09 | Contrato y bindings sin cambios | `git diff --stat` sobre `contracts/` y `app/src/contract/` vacío | Automatizada | Vacío; si no, Rust limpio es obligatorio |
| V-10 | Textos de producto | Grep/aserción sobre DOM renderizado (ver S4A-C-*) | Automatizada | Cero coincidencias de copy prohibido |

## 2. Casos nuevos (S4A-*)

Prefijos: P (preview obra 3), X (XSS/saneado), U (upload/publicar), T (copy y etiquetas), M (marketplace), D (detalle), H (header/footer/landing), B (compra), R (paneles). Seams: se reutiliza `RpcMock` para alterar `get_work` (content_hash, id) y la configuración del app (contractId, red) como en `config.spec.ts`; no se firma nada.

### Seguridad: positivos y negativos
| ID | Caso | Esperado | Tipo |
|---|---|---|---|
| S4A-P-01 | Obra 3 con red testnet, contractId, workId 3 y content_hash on-chain = `originalSha256` | Imagen de vista previa visible, con etiqueta de imagen IA de demo | REAL-AUTO (lectura real) |
| S4A-P-02 | Misma obra 3 pero `content_hash` on-chain distinto (seam RPC) | Imagen NO se muestra: fallback accesible. Ningún `<img>` con `/images/artworks/` | MOCK |
| S4A-P-03 | `content_hash` = `previewSha256` (cc9c9798…) | Imagen NO se muestra (nunca se compara con el hash de la vista previa) | MOCK |
| S4A-P-04 | contractId configurado distinto del de `demo-assets.json` (config alterada) | Sin vista previa | MOCK |
| S4A-P-05 | workId 1 y 2 con el hash correcto en on-chain falso (seam) | Sin vista previa: solo la obra 3 puede asociarse | MOCK |
| S4A-P-06 | Red distinta de testnet en la configuración | Sin vista previa (o config inválida, el oráculo existente) | MOCK |
| S4A-P-07 | URL/nombre del original (`originalKitFilename`, ruta del PNG) | No aparece en DOM, ni en `href`, ni en `src`, ni en el bundle servido como enlace público | REAL-AUTO |
| S4A-P-08 | Obra 3 en marketplace y en detalle: coherencia | Misma regla en ambas vistas; ninguna muestra la imagen si la verificación falla | MOCK |
| S4A-X-01 | Markdown con `<script>`, `<img onerror>`, `javascript:` en enlaces, `<iframe>`, HTML crudo en descripción on-chain | Se muestra como texto o se elimina; 0 diálogos, 0 ejecución, sin `img[src="x"]`, sin `a[href^="javascript:"]` | MOCK (extiende xss.spec) |
| S4A-X-02 | Título y descripción on-chain con HTML/entidades (`<b>`, `&lt;`) en tarjeta, detalle, paneles, recibo | Texto literal escapado | MOCK |
| S4A-X-03 | Markdown válido (negrita, listas, enlace https) | Se renderiza; enlaces externos con `rel="noopener noreferrer"`; sin imágenes remotas del Markdown | MOCK |
| S4A-X-04 | Texto verificable de los términos | Idéntico byte a byte al texto cuyo hash coincide (`terms-verification` en `ok`); el Markdown no altera el texto de verificación | REAL-AUTO |
| S4A-X-05 | Chequeos estáticos: sin `innerHTML`, `dangerouslySetInnerHTML` sin sanitizador aprobado, sin secretos, sin seam en `dist/` | `static-checks.mjs --require-dist` PASS (y S3-X-05, S3-S-02) | REAL-AUTO |
| S4A-U-01 | Seleccionar png, jpeg, webp, gif | Vista previa local visible | MOCK/local |
| S4A-U-02 | Seleccionar `.svg` (por MIME y por extensión; y un SVG con MIME `image/png`) | Rechazado o sin vista previa; nada de SVG renderizado ni `<object>/<embed>`; mensaje claro | local |
| S4A-U-03 | Revocación de la object URL | Espiar `URL.createObjectURL/revokeObjectURL`: al cambiar de archivo, quitarlo y desmontar la pantalla, cada URL creada se revoca | local |
| S4A-U-04 | Contadores UTF-8 | Título/descripción con multibyte (acentos, emoji): el contador muestra bytes UTF-8, no `length`; límites del contrato respetados (valores según spec/INC3) | local |
| S4A-U-05 | Aviso de términos tras precio válido | Con precio vacío o inválido, no hay términos y sí un aviso; con precio válido aparecen y `terms-verification` queda `ok` | local |
| S4A-U-06 | Sin afirmar almacenamiento | Ninguna copia dice que el archivo "se guarda/sube/almacena"; solo se registra el hash | grep DOM |
| S4A-U-07 | Progreso de 4 pasos | Paso actual con `aria-current="step"`, avance y retroceso sin perder datos; el envío conserva los testids del Inc 3 | MOCK |
| S4A-U-08 | Archivo enorme o MIME falso | No se cuelga; mensaje claro; sin vista previa | local |
| S4A-T-01 | Etiqueta de imagen IA en el hero | Texto visible y accesible ("imagen IA de demo"), también en la vista previa de la obra 3 | REAL-AUTO |
| S4A-T-02 | Copy prohibido ausente en todas las rutas y viewports | Cero coincidencias de: métricas inventadas (cifras, "miles de creadores", "100%"), "certificad", "garantiza autoría", "autoría humana verificada/certificada", "propiedad intelectual protegida", "audit(ado)", "mainnet", "almacena/guardamos tu archivo", "Freighter" como nombre de wallet (debe ser Varial) | REAL-AUTO |
| S4A-T-03 | Nombre de wallet | Solo "Varial" en UI y mensajes | REAL-AUTO |
| S4A-T-04 | Margen preventivo vs comisión estimada vs real | Los tres conceptos con rótulos distintos; el margen nunca presentado como cobro; real solo en el recibo con datos de la tx | MOCK |
| S4A-T-05 | Insignia Testnet en header, siempre visible incluso con el menú móvil cerrado | Visible en todos los viewports | REAL-AUTO |
| S4A-M-01 | Tarjetas: imagen o fallback, precio en XLM exacto, consentimiento IA, estado y CTA | Valores iguales a los del contrato (10 XLM obra 2) | REAL-AUTO |
| S4A-M-02 | Obras 1 y 2 con etiqueta de prueba técnica / demostración; obra 1 sin CTA de compra | Etiquetas presentes; obra 1 no comprable en tarjeta ni en detalle (`buy-blocked`) | REAL-AUTO |
| S4A-M-03 | Sin obras falsas | El número de tarjetas = `work_count` on-chain; ningún dato hardcodeado | REAL-AUTO |
| S4A-M-04 | Estados de lista: carga, vacío, error con reintentar | Se conserva `S3-M-03` | MOCK |
| S4A-D-01 | Detalle: imagen y resumen de compra arriba; técnicos dentro de `<details>` cerrado | `details` existe, colapsado, contiene hash/ids/contrato | REAL-AUTO |
| S4A-D-02 | Checkbox de términos oculto si ya tiene licencia | Con la licencia 1 y la cuenta GCCSOC, no hay `terms-accept` y el CTA refleja "ya licenciada"; sin licencia, sí | MOCK/REAL (lectura) |
| S4A-H-01 | Header: logo claro/oscuro según tema | `img/svg` correcto por `prefers-color-scheme` | REAL-AUTO |
| S4A-H-02 | Nav móvil colapsable (<= 768) | Cerrada por defecto; wallet, saldo e insignia siguen accesibles; enlaces navegan | REAL-AUTO |
| S4A-H-03 | Verificación pública compacta conserva su ruta | `/licencia/:id` y el acceso compacto funcionan (migrar S3-RC-05); IDs inválidos se rechazan sin navegar | REAL-AUTO |
| S4A-H-04 | Favicon | `<link rel=icon>` responde 200 y el contenido no es HTML | REAL-AUTO |
| S4A-H-05 | Landing: 4 pasos, beneficios, obras reales destacadas, Stellar, CTA final, footer | Destacadas = obras reales del contrato (no hardcodeadas); CTAs «Explorar marketplace» → `/marketplace`, «Publicar una obra» → `/publicar` | REAL-AUTO |
| S4A-H-06 | Imágenes locales | Sin peticiones a hosts externos (fuentes, CDN, imágenes) | REAL-AUTO |
| S4A-B-01 | Estados de compra del Inc 3 | Ver §4 (mismas aserciones) | MOCK |
| S4A-B-02 | Montos exactos al stroop en resumen de compra y recibo | Igual al oráculo del Inc 3 | MOCK |
| S4A-R-01 | Mis obras y Mis licencias con datos reales | GCCSOC lista licencia 1; el creador lista sus obras e ingresos; valores = lectura on-chain | REAL-AUTO |
| S4A-R-02 | Estados vacíos | Cuenta sin obras/licencias: `panel-empty` con CTA útil, sin datos de relleno | REAL-AUTO/MOCK |
| S4A-A-01 | axe en todas las rutas, claro y oscuro, menú móvil abierto | 0 critical/serious | REAL-AUTO |

## 3. Plan de capturas (`docs/qa/evidence/inc4a/`)

Nomenclatura `<pantalla>-<viewport>-<tema>.png`. Viewports clave: **1440, 1024, 390** (completo en landing y marketplace: 1920, 1280, 768, 360). Temas: claro y oscuro en landing y header.

| Pantalla | Estados |
|---|---|
| landing | hero, secciones completas (full page), menú móvil abierto, claro/oscuro |
| marketplace | lista con obras 1, 2 y 3; fallback sin imagen; error con reintentar |
| detalle | obra 3 con vista previa; obra 2 demo; obra 1 no comprable; `<details>` abierto; con licencia (sin checkbox) |
| publicar | los 4 pasos, vista previa local, error de SVG, contadores, aviso de términos |
| paneles | Mis obras y Mis licencias con datos reales y estados vacíos |
| recibo | recibo [MOCK] rotulado como simulado; el recibo real solo si hay compra manual con hash |

**Revisión visual obligatoria:** QA abre cada captura con la herramienta de imágenes y registra por captura: cortes de texto, solapes, overflow, foco, contraste, imagen y etiqueta IA. Un set de capturas no abierto no cuenta como evidencia. Las capturas [MOCK] llevan "[MOCK]" en el nombre del archivo y en el reporte.

## 4. Regresión

| Paso | Comando (desde `app/` o `e2e/`) | Criterio |
|---|---|---|
| Vitest | `npm --prefix app test` (comando exacto según `app/package.json`) | Verde, mismo o mayor número de tests |
| tsc | `npm --prefix app run typecheck` y `npm run typecheck` en `e2e/` | 0 errores |
| lint | `npm --prefix app run lint` | 0 errores |
| build | `npm --prefix app run build` | Éxito; sin `__HM_TEST_WALLET__` en `dist/` |
| Estáticos | `node scripts/qa/static-checks.mjs --require-dist` | PASS |
| Hashes | `node scripts/qa/check-terms-hashes.mjs` + V-07 | 3/3 y hashes de imágenes iguales |
| Playwright completo | `npx playwright test` en `e2e/` (con proyectos nuevos) | 100% verde, 0 `fixme` ocultos |
| S3-S-01/02 | `E2E_TARGET=preview npx playwright test seam` | PASS contra el build de producción |
| Rust | `cargo test`, `cargo clippy`, `cargo fmt --check` | Solo si V-09 detecta cambios en `contracts/`; el contrato no cambia, por lo tanto no se exige |

**Regla de oro:** no debilitar aserciones para adaptar selectores. Si el DOM cambia, se actualiza el selector y se **conserva el oráculo** (valor esperado, conteo, estado). Cada cambio de selector se lista en el reporte con el antes y el después. No se usan `skip`, `fixme`, ni aumentos de tolerancia para lograr PASS. Cualquier test que falle por comportamiento (no por selector) es defecto de FE.

## 5. Criterios G5 adaptados a 4A

G5 en `QUALITY-GATES.md`: Dashboards, Security & QA. Validaciones: paneles con datos on-chain reales; evidencias trazables; revisión final SEC; regresión completa; defectos críticos cerrados. GO: 0 Críticas/Altas abiertas, regresión verde, evidencias reproducibles. NO-GO: datos no trazables, defecto crítico abierto, test crítico fallido.

| # | Criterio | Evidencia requerida | Tipo |
|---|---|---|---|
| G5-1 | Paneles Mis obras/Mis licencias con datos on-chain reales (S4A-R-01/02, PN-01/02) | Salida Playwright + captura + lectura RPC read-only | Automatizada [REAL-AUTO] |
| G5-2 | Vista previa de la obra 3 solo con coincidencia completa (S4A-P-01 a P-08) | Salida de tests + hash on-chain leído | Automatizada (P-01 real; P-02..08 MOCK) |
| G5-3 | Seguridad de renderizado: XSS, SVG, object URL, URL del original (S4A-X-*, S4A-U-02/03, S4A-P-07) | Salida de tests + `static-checks` | Automatizada |
| G5-4 | Copy y etiquetas: IA, demo/prueba técnica, sin copy prohibido, nombre Varial (S4A-T-*) | Salida de tests + captura revisada | Automatizada + manual (revisión visual) |
| G5-5 | Accesibilidad: axe 0 critical/serious, teclado, foco, contraste puntual (V-03/04/05, S4A-A-01) | Informe axe + capturas revisadas | Automatizada + manual |
| G5-6 | Responsive sin overflow en 7 viewports (V-01/02) | Salida + capturas revisadas | Automatizada + manual |
| G5-7 | Integridad de hashes y contrato sin cambios (V-07/09) | Salida de script y `git diff --stat` | Automatizada |
| G5-8 | Regresión completa (§4): Vitest, tsc, lint, build, Playwright completo, S3-S-01/02 en preview | Salidas de comando con conteos | Automatizada |
| G5-9 | Flujo financiero sin regresión (compra, pendientes, errores, montos al stroop) | Playwright [MOCK] verde | MOCK (explícitamente no on-chain) |
| G5-10 | Operación on-chain real de 4A: **ninguna nueva** (el contrato no cambia). La evidencia on-chain válida sigue siendo la del Inc 2/3 | Hashes ya conciliados en reportes previos | On-chain (heredada) |
| G5-11 | Revisión final de SEC sobre 4A (renderizado, Markdown, previews) | `docs/security/*` | Manual (SEC) |
| G5-12 | 0 defectos Críticos/Altos abiertos; registro de defectos con severidad y dueño | Reporte QA | Manual |
| G5-13 | Capturas en `docs/qa/evidence/inc4a/` abiertas y revisadas | Registro de revisión por captura | Manual |

El veredicto GO exige G5-1 a G5-9, G5-11 a G5-13 con evidencia, más G5-10 sin contradicciones. Las limitaciones de §6 no se cuentan como PASS: figuran como límites declarados y el orquestador decide si bloquean G5/G6.

## 6. Limitaciones heredadas (no cuentan como PASS)

- **TC-86: PARCIAL.**
- **W-11 manual, W-12, W-13 y PN-05: NOT RUN.**
- **Sin tester externo** (ningún tercero ejecutó el flujo).
- **BUG-UI-01/02 verificados solo con mocks;** la revalidación real con Varial sigue pendiente.
- **Captura de la ventana de Varial:** según el usuario, existe para la **cancelación (B-17)**, no para la compra. No se afirma una captura de compra.
- El recibo [MOCK] no es evidencia de una operación real.

## 7. Inventario de impacto en `e2e/` (sin cambios aplicados)

Config actual: `playwright.config.ts` con proyectos `desktop-1280`, `tablet-768`, `mobile-360` y `publicSpecs = landing|marketplace|responsive|a11y`. Se deben **añadir** proyectos 1920, 1440, 1024 y 390 para V-01.

Riesgo transversal y alto: `getByTestId('wallet-connect')` (35 usos) y `wallet-address`, `wallet-status`, `wallet-network-warning`, `wallet-install-hint`. Si la wallet pasa al menú móvil colapsado, los tests de 360/768 y todos los de `flow.ts` fallarán por elemento oculto. Pedir a FE que conserve los testids y que wallet/saldo/Testnet permanezcan visibles o mantener un helper que abra el menú.

| Spec | Riesgo | Motivo probable |
|---|---|---|
| `landing.spec.ts` | **Alto** | h1 y enlaces `/marketplace|obras|explorar/i` `.first()` pueden resolver al header y no al CTA. Cambia el texto del CTA («Explorar marketplace»). Oráculos: h1 visible, navegación a `/marketplace`, `e2e-banner` |
| `marketplace.spec.ts` | **Alto** | `article.card`, enlace «Ver detalle» y `work-detail`; las tarjetas nuevas cambian de clase y CTA. Oráculos: título obra, conteo, `alert` ausente, error/Reintentar |
| `a11y.spec.ts` | **Alto** | `article.card`, selector `header a`, `.skip`, orden de foco; axe sobre nuevo diseño y tema oscuro; nav móvil. Oráculo: 0 critical/serious |
| `responsive.spec.ts` | **Alto** | overflow y tamaño táctil de `buy-button`; nueva estructura y viewports |
| `panels.spec.ts` | **Alto** | S3-RC-05 `verify-form`/`verify-input`/`verify-submit` (la verificación pasa a un acceso compacto, posiblemente colapsado); `license-row`, `panel-empty`, `creator-work-row` en paneles rediseñados |
| `routes.spec.ts` | Medio | h1 `.first()` y `notFoundHeading` con layout nuevo |
| `links.spec.ts` | Medio | enlaces externos `a[href^="http"]` (el footer añadirá enlaces: validar `rel`, solo hosts testnet/permitidos); `receipt-tx-link` |
| `creator.spec.ts` | Medio | formulario de publicación en 4 pasos: `publish-price`, `publish-submit`, `register-*`, `consent-*` pueden quedar en pasos ocultos; hay que avanzar pasos en el flujo |
| `purchase.spec.ts` | Medio | `buy-button`, `terms-accept` (ahora oculto si hay licencia), `receipt`; detalle reorganizado y `<details>` para técnicos (`license-hash` y similares pueden quedar ocultos) |
| `terms.spec.ts` | Medio | `terms-verification`, `terms-ai-scope`; Markdown seguro no debe alterar el texto verificable |
| `xss.spec.ts` | Medio | `heading level 1 'Obra con URI'`, `img[src="x"]`; nueva superficie Markdown e imagen |
| `wallet.spec.ts` | Medio | testids de wallet en header y menú móvil |
| `pending.spec.ts` | Bajo-medio | `pending-banner`, botón «Consultar estado» (posición, no lógica) |
| `config.spec.ts` | Bajo | Pantalla de configuración inválida (no debe depender del header nuevo); heading «Configuración no válida» |
| `seam.spec.ts` | Bajo | Independiente del DOM (S3-S-01/02); depende del build y del botón de instalación de wallet |
| `support/flow.ts`, `support/fixtures.ts` | Medio | Helpers de conexión de wallet y navegación; punto único para adaptar selectores |

Specs a **crear** para 4A: `preview.spec.ts` (S4A-P), `markdown-xss.spec.ts` (S4A-X), `upload.spec.ts` (S4A-U), `copy.spec.ts` (S4A-T), `layout.spec.ts` (V-01/02/03/04, capturas). Se pueden añadir `scripts/qa/check-image-hashes.mjs` y proyectos de viewport tras la entrega de FE.

## 8. Seguimiento de ejecución

Todas las filas S4A-* y G5-* están **Pendientes** (no ejecutadas). El reporte `INC4A-TEST-REPORT.md` se creará tras la implementación, con comando, salida, estado PASS/FAIL/BLOCKED y evidencia por caso.
