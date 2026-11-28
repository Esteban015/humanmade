# HumanMade: informe de pruebas del Incremento 4A (INC4A-QA-02, ronda 1 de 2)

Fecha: 2026-11-27 · qa-sdet · solo testnet · sin firmas, sin escrituras on-chain, sin claves.
Plan: `INC4A-TEST-PLAN.md` · Spec: `docs/design/INC4A-UX-SPEC.md` v1.1 · Implementación: INC4A-FE-01.

> **Actualización final: ver sección 10 (INC4A-QA-04, NO-GO por D-4A-06).** Antes: ver sección 9 (INC4A-QA-03, ronda 1 de correcciones). Veredicto vigente para G5: NO-GO** (por D-4A-05, defecto nuevo de Medio). Las secciones 1 a 8 son el estado de la ronda previa.

**Estado de ejecución (ronda previa): PASS** (tarea completada con evidencia). **Veredicto QA para G5 (ronda previa): NO-GO.**
Motivos: 2 defectos abiertos (1 Alto, 1 Medio), G5-13 incompleto (solo 7 de 45 capturas revisadas visualmente) y G5-11 (SEC) fuera de este informe.

## 1. Resultados de ejecución (todo corrido hoy, salida real)

| Comando | Resultado |
|---|---|
| `npx tsc -b` (app) | 0 errores |
| `npm run lint` (app) | 0 errores, 4 warnings (2 en `src/contract/` generado; `WorkMedia.tsx:15`; `PublishWizard.tsx:114`) |
| `npm test` (Vitest, app) | 32 archivos PASS, 1 omitido · **408 PASS, 9 omitidos** (417) |
| `npm run build` (app) | OK (aviso de chunk > 500 kB; aviso de Vite por importar `demo-assets.json` desde `/public`) |
| `tsc --noEmit` (e2e) | 0 errores |
| `node scripts/qa/static-checks.mjs --require-dist` | PASS 10/10 (sin `__HM_TEST_WALLET__` en `dist/`) |
| `node scripts/qa/check-terms-hashes.mjs` | PASS 3/3 |
| Hashes del kit (`sha256sum`) | WebP `cc9c9798…26e0` = `previewSha256` OK; hero `6e414532…3e9c` OK; `favicon.svg` = `isotype.svg` = `c00f548b…08f8` OK. PNG original ausente de `dist/` y de `public/` |
| Rust / `contracts/` | No ejecutado: contrato sin cambios (`git status` limpio en `contracts/` y `app/src/contract/`, verificado por ORC y por mí). V-09 OK |
| Playwright completo, `--retries=1`, 7 proyectos | **700 PASS, 9 FAIL, 13 SKIP, 0 flaky** (722 casos; 20,4 min) |
| `E2E_TARGET=preview` `seam` (S3-S-01/02) | **2/2 PASS** contra el build de producción (en la corrida completa figuran como SKIP por diseño: solo corren en preview) |

Línea base previa a mis cambios (specs de 3 proyectos, sin tocar): 146 PASS, 12 FAIL, 2 SKIP. Fallaban S3-M-01/02, S3-RC-05, S3-T-03 y S3-T-08 por selectores; los 4 restantes en mobile-360 fueron `ERR_CONNECTION_REFUSED` del servidor dev y no se reprodujeron en las corridas siguientes.

**SKIP (13), todos condicionales por ancho y ninguno oculta fallos:** S3-S-01/02 ×3 (solo preview); S4A-H-03 (menú móvil) ×4 en ≥960 px; S4A-H-07 (header de una fila) ×3 en <960 px.

**FAIL (9), todos defectos de producto (sección 4):** S4A-H-08 ×7 (un fallo por proyecto: 1920, 1440, 1280, 1024, 768, 390, 360); S4A-V-02 «publicar» ×2 (mobile-360 y mobile-390). No se calcularon conteos PASS por proyecto; los totales son los de la corrida completa.

Política de viewports (`e2e/playwright.config.ts`): suite completa en 1280, 768 y 360 (en 768/360 antes solo corrían los specs públicos); 1920, 1440, 1024 y 390 corren solo `layout|responsive|a11y|copy`, porque el flujo funcional no depende del ancho más allá de las bandas del header ya cubiertas por 1280/768/360. Ningún test usa `fixme`. Los `skip` son los 3 condicionales descritos (config.spec tiene un `skip` heredado condicionado a los servidores de config inválida, que no aplicó).

## 2. Cambios de selector en specs existentes (oráculo conservado)

| Spec | Antes | Después | Oráculo |
|---|---|---|---|
| `marketplace.spec.ts` S3-M-01 | `/Versión de términos\s*v1/` | `/Versión\s*1(?!\d)/` | versión 1 |
| `marketplace.spec.ts` S3-M-02 | enlace «Ver detalle» | `listing-cta` | navega a `/obra/2` |
| `panels.spec.ts` S3-RC-05 | `verify-form` siempre visible | `openVerify()` (verify-toggle ≥960 / menu-toggle <960), mismas aserciones | inválidos no navegan; `1` navega |
| `terms.spec.ts` S3-T-03 | `buy-button` deshabilitado (obra 1) | `buy-button` y `terms-accept` con `toHaveCount(0)` | obra 1 no comprable |
| `terms.spec.ts` S3-T-08 | `buy-blocked` «no coinciden» + aceptación deshabilitada | alerta «no coinciden» del panel de verificación + `toHaveCount(0)` | mismatch visible, sin compra |
| `terms.spec.ts` S4A-T-09 (nuevo) | n/a | [MOCK] obra id 40 sin coincidencia de hash: `buy-blocked` «no coinciden», aceptación y compra deshabilitadas | conserva el oráculo previo de T-08 en una obra no-QA (esa ruta ya no se ejercía con datos reales) |
| `wallet.spec.ts` S3-W-02 | `wallet-status` contiene Testnet | igual (ahora `sr-only`) + `network-badge` visible con «Testnet» | red visible |
| `landing.spec.ts` S3-LD-01/03 | enlace `.first()` por regex | se añade/usa `hero-cta-explore` | acceso a `/marketplace` |
| `support/flow.ts` | n/a | `openVerify`, `isCompactHeader` | |

## 3. Specs creados (en `e2e/tests/`)

- `layout.spec.ts`: overflow en 8 rutas con wallet conectada y saldo ancho, menú móvil con teclado y Esc, objetivos ≥44 px, verificación compacta y su ruta, logo por banda y proporción, header de una fila, foco visible con contraste ≥3:1, orden de foco, favicon, recursos solo locales.
- `copy.spec.ts`: copy prohibido por ruta, «Conectar Varial», resumen de pago precio/estimada/margen, comisión real no fabricada, Testnet siempre visible, copy del paso 1.
- `preview.spec.ts`: P-01 real; P-01b/02/03/05 MOCK; P-04/06 por config fail-closed; P-07 el PNG original no se sirve ni enlaza; P-08 coherencia tarjeta/detalle.
- `upload.spec.ts`: U-01 png/jpeg/webp/gif, U-02 SVG, U-03 revocación de object URL, U-04 contadores UTF-8, U-05/UX-11, U-07 pasos, U-08 archivo de 30 MB y tipo desconocido.
- `markdown-xss.spec.ts`: X-04 bytes exactos y etiquetas permitidas, X-05 plantilla alterada fail-closed, X-02 HTML/entidades on-chain escapados.
- `detail.spec.ts`: D-01, M-02, `/obra/1` directa con wallet, UX-03 con licencia existente y tras confirmar.
- `landing.spec.ts` ampliado: LD-04 hero y etiqueta IA con contraste medido ≥4,5 y fondo sólido; LD-05 orden de secciones; LD-06 destacadas reales.
- Herramienta de evidencia, fuera de la suite: `e2e/playwright.capture.config.ts` y `e2e/capture/capture.spec.ts`; `e2e/support/images.ts`.

Cobertura que NO existe aún: axe sobre estados nuevos (menú abierto, popover de verificación, obra 3 con imagen) más allá de los S3-A existentes, que pasan en los 7 proyectos con el DOM nuevo; modo oscuro (diferido por la spec §10, N/A); zoom 200 %; legibilidad real del favicon a 16/32 px; medición a 960 px exactos.

## 4. Defectos

| ID | Sev. | Tipo | Descripción y reproducción | Ubicación | Responsable |
|---|---|---|---|---|---|
| D-4A-01 | **Alto** | Producto | Overflow horizontal en `/publicar` a 360 y 390 px (con wallet conectada): `scrollWidth` 408 > 360/390. Desbordan `nav[data-testid=publish-steps]`, `ol.wizard__steps`, `.wizard__bar` y el `p.notice` de modo E2E. Captura `publicar-paso1-390.png` (ancho 408). Falla S4A-V-02 en mobile-360 y mobile-390; viola UX-SPEC §9 y G5-6 | `app/src/publish/PublishWizard.tsx:382-395`; CSS `app/src/index.css` ~línea 394 (`.wizard__steps` con `flex-wrap:nowrap`) | frontend-engineer |
| D-4A-02 | Medio | Producto | El orden de foco no sigue el orden visual: Tab recorre logo, **wallet**, nav/menú. En ≥960 la wallet queda a la derecha del nav; en <960 está en la franja inferior y recibe el foco antes que «Menú». Viola UX-SPEC §9 y WCAG 2.4.3. Falla S4A-H-08 en los 7 proyectos | `app/src/components/Layout.tsx:106-124` (`div.header__wallet` precede a `nav#site-nav` en el DOM) | frontend-engineer |
| D-4A-03 | Bajo | Producto | `public/images/artworks/demo-assets.json` (servido) contiene `originalKitFilename` con el nombre del PNG original: no hay enlace ni archivo (P-07 PASS), pero el nombre queda publicado como cadena. Vite además avisa al importar desde `/public` | JSON y `app/src/media/bundledAssets.ts:4` | frontend-engineer / orquestador |
| D-4A-04 | Bajo | Producto | 2 warnings nuevos de lint: `WorkMedia.tsx:15` (exporta constantes junto a un componente) y `PublishWizard.tsx:114` (setState en efecto) | los mismos | frontend-engineer |

No hay defectos de test abiertos. Defectos de test corregidos durante la ronda: falso positivo de mi regex de copy («guarda consentimiento» del contrato), `.or()` mal usado en T-05, espera ausente en LD-05, medición del anillo de foco contra el relleno del propio control (skip link) y MIME vacío que Playwright convierte en `application/octet-stream` (U-08).

## 5. Criterios G5 del plan

| # | Criterio | Estado | Evidencia / tipo |
|---|---|---|---|
| G5-1 | Paneles con datos reales | PASS | S3-PN-01/02/03/04/06 en 1280/768/360 (REAL-AUTO); capturas `mis-obras-*` y `mis-licencias-*` generadas, 0 revisadas |
| G5-2 | Vista previa solo con coincidencia completa | PASS | S4A-P-01 [REAL] (la obra 3 existe on-chain y se ve con imagen en `marketplace-1440.png`), P-01b/02/03/05 [MOCK], P-04/06 config fail-closed; Vitest `demoAssets.test.ts` |
| G5-3 | Seguridad de renderizado | PASS | X-02/04/05, U-02/02b/03, P-07, `static-checks` 10/10 (MOCK + REAL-AUTO). Un SVG con MIME `image/png` muestra `<img>` (la spec decide por `file.type`): no ejecuta nada |
| G5-4 | Copy y etiquetas | PASS | S4A-T-02..06, LD-04; etiqueta IA vista en capturas |
| G5-5 | Accesibilidad | **FAIL** | axe 0 critical/serious (S3-A-01..08, PASS) y foco visible (V-04, PASS); **orden de foco FAIL (D-4A-02)**; contraste de texto sobre imagen medido solo en la etiqueta del hero (≥4,5) |
| G5-6 | Responsive sin overflow en 7 viewports | **FAIL** | Con wallet conectada: 0 overflow en landing, marketplace, detalle obras 1 y 2, mis obras, mis licencias y licencia en los 7; **`/publicar` desborda en 360 y 390 (D-4A-01)**. Header sin overflow a 1024 con saldo de ~999 M XLM (960 no medido) |
| G5-7 | Hashes y contrato sin cambios | PASS | sección 1 (REAL-AUTO) |
| G5-8 | Regresión completa | **FAIL** | Vitest/tsc/lint/build/static PASS; Playwright 9 FAIL (D-4A-01/02); preview 2/2 PASS |
| G5-9 | Flujo financiero sin regresión | PASS (MOCK) | S3-B-*, S3-R-* verdes en 1280/768/360; no es evidencia on-chain |
| G5-10 | Operación on-chain nueva | N/A | Ninguna en 4A; vale la evidencia de Inc 2/3 |
| G5-11 | Revisión final SEC | No evaluado aquí | `docs/security/*` (SEC trabaja en paralelo) |
| G5-12 | 0 Críticos/Altos abiertos | **FAIL** | D-4A-01 (Alto) |
| G5-13 | Capturas abiertas y revisadas | **Incompleto** | 45 generadas; 7 abiertas con Read |

## 6. Capturas y revisión visual

Ruta: `docs/qa/evidence/inc4a/` (15 pantallas × 1440/1024/390 = 45 PNG de página completa). Las del carril [MOCK] llevan «MOCK» en el nombre: `detalle-obra3-MOCK-*`, `marketplace-obra3-MOCK-*`, `compra-resumen-MOCK-*`, `recibo-MOCK-*`. El resto son lecturas reales de testnet. En las capturas de página completa el header sticky aparece en posiciones intermedias: es un artefacto de la captura, no un defecto.

Abiertas y revisadas con Read (7). No declaro revisión de las otras 38 ni revisión externa.

| Captura | Observado |
|---|---|
| `landing-1440` | Header de una fila con logo horizontal bien proporcionado, nav, «Verificar licencia», «Conectar Varial» y «Testnet», sin recortes. Hero con h1 en tres líneas, dos CTAs, imagen 4:3 con bloque terracota y etiqueta «Imagen generada con IA para demostración» legible sobre fondo sólido abajo a la izquierda. Secciones en el orden de la spec, jerarquía clara. Destacadas: 2 tarjetas (obra 3 con imagen, obra 2 con fallback isotipo) y espacio vacío a la derecha (aceptable). Footer con logo oscuro y eslogan. Sin overflow |
| `landing-1024` | Header con isotipo en una fila, sin cortes. Pasos en 4 columnas legibles. Sin overflow |
| `landing-390` | Isotipo + Testnet + «Menú» en fila 1, saldo/wallet en fila 2; hero en una columna con etiqueta IA visible; tarjetas a ancho completo. Sin overflow. Isotipo en vez del logo horizontal a 390 (desvío declarado por FE, ≤420 px) |
| `marketplace-1440` | Tres grupos con h2; tarjetas con imagen o isotipo, insignias de texto, precio destacado, CTA a ancho completo; obra 1 con aviso y «Ver evidencia técnica». Una sola tarjeta por fila deja el espacio derecho vacío (observación visual, no defecto de spec) |
| `detalle-obra3-MOCK-1440` [MOCK] | Imagen 4:3 con pie «no acredita autoría humana», resumen con precio y CTA «Licenciar esta obra», detalles técnicos cerrados. La alerta roja de «No coincide» es esperable: el mock no tiene los términos reales de la obra 3 |
| `publicar-paso1-390` | Vista previa local con nota, contador «27/100 bytes» (ñ y emoji), nota UX-08 visible. **Ancho real de 408 px: overflow horizontal (D-4A-01)**; el stepper queda cortado a la derecha |
| `recibo-MOCK-1024` [MOCK] | Recibo rotulado «MODO E2E…», sin checkbox ni botón de compra (UX-03), «Ya tienes esta licencia» en el resumen, texto exacto en `<details>`. Sin overflow |

Contraste, foco y favicon: foco y etiqueta del hero medidos por test; el favicon a 16/32 px no se evaluó visualmente.

## 7. Limitaciones heredadas (no cuentan como PASS)

TC-86 PARCIAL; W-11 manual, W-12, W-13 y PN-05 NOT RUN; sin tester externo; BUG-UI-01/02 verificados solo con MOCK; la captura de Varial existe solo para la cancelación B-17 (según el usuario), no para la compra; el recibo [MOCK] no es evidencia on-chain.

## 8. Faltantes para un GO (ronda 2)

1. FE cierra D-4A-01 (Alto) y D-4A-02 (Medio); QA re-ejecuta layout y Playwright completo.
2. Revisión visual con Read de las 38 capturas restantes (regeneradas tras los arreglos).
3. Informe de SEC (G5-11).
4. Opcional: axe con menú/popover abiertos y medición a 960 px.

## 9. Ronda 1: re-validación (INC4A-QA-03)

Fecha: 2026-11-27 · qa-sdet · solo testnet, sin firmas, sin escrituras on-chain, sin claves. Verificado contra INC4A-FE-02.

**Estado de ejecución: PASS** (tarea completada con evidencia). **Veredicto QA para G5: NO-GO.** Motivo único: D-4A-05 (Medio, nuevo), hallado en la revisión visual de las 45 capturas y confirmado con un oráculo automático que FALLA en 4 de 7 viewports. D-4A-01 y D-4A-02 quedaron cerrados.

### 9.1 Resultados (corridos hoy, salida real)

| Comando | Resultado |
|---|---|
| `npx tsc -b` (app) | 0 errores |
| `npm run lint` (app) | 0 errores, **2 warnings, ambos en `src/contract/` generado** (`types.ts:2` import sin uso; `client.ts:6` declaration merging). Ningún warning en `WorkMedia.tsx` ni `PublishWizard.tsx` |
| `npm test` (Vitest) | 32 archivos PASS, 1 omitido · **410 PASS, 9 omitidos** (419) |
| `npm run build` | OK (aviso de chunk > 500 kB) |
| `tsc --noEmit` (e2e) | 0 errores |
| `static-checks.mjs --require-dist` | PASS 10/10 |
| `check-terms-hashes.mjs` | PASS 3/3 |
| Hashes del kit | WebP `cc9c9798…26e0` = `previewSha256` del JSON; `favicon.svg` = `brand/isotype.svg` = `c00f548b…08f8`. `git status` sin cambios en `contracts/` y `app/src/contract/` |
| `E2E_TARGET=preview` `seam` S3-S-01/02 | **2/2 PASS** contra el build de producción |

**Playwright completo (`--retries=1`, 7 proyectos, con los servidores de configuración inválida), corrido ANTES de agregar S4A-H-11:** 716 PASS, 0 FAIL, 13 SKIP, 0 flaky (729 casos; 19,9 min). Incluye el oráculo nuevo S4A-V-05.

| Proyecto | PASS | FAIL | SKIP | flaky |
|---|---|---|---|---|
| desktop-1280 | 180 | 0 | 3 | 0 |
| tablet-768 | 180 | 0 | 3 | 0 |
| mobile-360 | 180 | 0 | 3 | 0 |
| desktop-1920 | 44 | 0 | 1 | 0 |
| desktop-1440 | 44 | 0 | 1 | 0 |
| laptop-1024 | 44 | 0 | 1 | 0 |
| mobile-390 | 44 | 0 | 1 | 0 |

SKIP (13), todos condicionales y ninguno oculta fallos: S3-S-01/02 (solo corren en preview) en 1280, 768 y 360 (6); S4A-H-03 (menú móvil) en los 4 proyectos ≥960 px (4); S4A-H-07 (header de una fila) en 768, 390 y 360 (3). Ningún `fixme`.

**Después de la revisión visual agregué S4A-H-11** (oráculo de D-4A-05) y lo corrí solo (`layout.spec.ts -g S4A-H-11`) en los 7 proyectos: 3 PASS (768, 390, 360) y **4 FAIL (1920, 1440, 1280, 1024)**. No re-corrí la suite completa tras agregarlo (equivaldría a 719 PASS, 4 FAIL, 13 SKIP). Los 4 fallos son defectos de producto, no del test: coinciden con lo visible en las capturas.

### 9.2 Oráculos nuevos (`e2e/tests/layout.spec.ts`)

- **S4A-V-05 (oráculo de D-4A-01):** en `/publicar` con la wallet conectada y saldo ancho, `document.documentElement.scrollWidth <= window.innerWidth` y ningún hijo de `publish-wizard` fuera del viewport, en cada paso alcanzable con seams: paso 1 vacío; paso 1 con archivo, hash y título largo; paso 2; paso 3; paso 3 con error de precio; paso 3 con términos listos; paso 4 (recibo [MOCK]). Corre en los 7 viewports (incluye 360 y 390): 7/7 PASS. No se debilitó ninguna aserción existente.
- **S4A-H-11 (oráculo de D-4A-05):** con la wallet conectada, sin solapamiento de cajas entre los elementos del header y enlaces del nav en una sola línea (≥960 px).

### 9.3 Estado de los defectos

| ID | Sev. | Estado | Evidencia |
|---|---|---|---|
| D-4A-01 | Alto | **CERRADO** | S4A-V-02 «publicar» y S4A-V-05 PASS en los 7 proyectos; `publicar-paso1-390.png` mide ahora 390 px (antes 408) |
| D-4A-02 | Medio | **CERRADO** | S4A-H-08 PASS en los 7 proyectos (logo, nav o menú, y wallet después) |
| D-4A-03 | Bajo | ACEPTADO por el ORC (sin cambio) | `originalKitFilename` sigue en `demo-assets.json`; Vite sigue avisando en dev/e2e |
| D-4A-04 | Bajo | **CERRADO** | lint sin warnings fuera de `src/contract/` |
| **D-4A-05** | **Medio** | **ABIERTO (nuevo)** | Ver abajo |

**D-4A-05 (Medio, producto, responsable frontend-engineer).** Con la wallet conectada, en ≥1024 px (verificado en 1920, 1440, 1280 y 1024; no ocurre en 768, 390 ni 360) el botón «Verificar licencia» se solapa con el texto «Saldo: …» (106 px de solape con saldo muy ancho; unos pocos px con «1000 XLM» a 1440, visible en las capturas) y, en 1920/1440/1280, los enlaces «Mis obras» y «Mis licencias» se parten en dos líneas. La banda ≥960 px exige una sola fila sin cortes (UX-SPEC §2.1). Reproducir: conectar la wallet mock en `/marketplace` a 1440 px. Evidencia: `mis-licencias-1440.png`, `mis-obras-1440.png`, `publicar-paso1-1440.png` y el header sticky de `recibo-MOCK-1440.png` y `compra-resumen-MOCK-1440.png`; S4A-H-11 FAIL ×4. S4A-H-07 no lo detectaba (solo mide alineación vertical). Ubicación probable: CSS del header en `app/src/index.css` y `Layout.tsx` (la zona de wallet no cabe en la banda 960 a 1440). Mitigación sugerida: dejar el verificador solo como icono hasta 1280 px o permitir que la zona de wallet se reduzca. Es el único bloqueante.

### 9.4 Criterios G5 actualizados

| # | Criterio | Estado | Evidencia / tipo |
|---|---|---|---|
| G5-1 | Paneles con datos reales | PASS | S3-PN-01/02/03/04/06 (REAL-AUTO) y capturas revisadas |
| G5-2 | Vista previa solo con coincidencia completa | PASS | S4A-P-01 [REAL]; P-01b/02/03/05 [MOCK] |
| G5-3 | Seguridad de renderizado | PASS | X-02/04/05, U-02/03, static 10/10; SEC GO |
| G5-4 | Copy y etiquetas | PASS | S4A-T-*, LD-04; etiqueta IA vista en landing, marketplace y detalle de la obra 3 |
| G5-5 | Accesibilidad | PASS | axe 0 critical/serious en los 7 proyectos; foco visible; orden de foco OK (D-4A-02 cerrado). Sin axe con menú o popover abiertos ni contraste medido sobre imagen más allá del hero |
| G5-6 | Responsive sin overflow en 7 viewports | **FAIL (parcial)** | Sin overflow horizontal en todas las rutas y pasos del wizard (S4A-V-02, V-05). Pero el header se solapa en ≥1024 px con wallet conectada (D-4A-05) |
| G5-7 | Hashes y contrato sin cambios | PASS | 9.1 |
| G5-8 | Regresión completa | PASS con salvedad | 716 PASS, 0 FAIL antes de S4A-H-11; S4A-H-11 FAIL ×4 (D-4A-05) |
| G5-9 | Flujo financiero sin regresión | PASS (MOCK) | S3-B-*, S3-R-*; no es evidencia on-chain |
| G5-10 | Operación on-chain nueva | N/A | Ninguna en 4A |
| G5-11 | Revisión final SEC | PASS | `docs/security/INC4A-SECURITY-REVIEW.md`: GO |
| G5-12 | 0 Críticos/Altos abiertos | PASS | D-4A-01 cerrado; queda D-4A-05 (Medio) |
| G5-13 | Capturas abiertas y revisadas | PASS | 45/45 regeneradas y abiertas con Read (9.5) |

### 9.5 Revisión visual de las 45 capturas (regeneradas hoy 23:27 a 23:29; todas abiertas con Read)

Todas son de página completa; el header sticky aparece a media altura en las de compra y recibo por la captura (artefacto, no defecto). Anchos reales verificados en el PNG: 1440, 1024 y 390 en todas (ninguna con overflow).

| Captura | Resultado |
|---|---|
| landing-1440 | OK. Hero, etiqueta IA legible, secciones en orden; 2 destacadas alineadas a la izquierda con espacio vacío (por diseño, 2 obras) |
| landing-1024 | OK. Header con isotipo y verificador como icono |
| landing-390 | OK. Isotipo, Testnet y Menú; wallet en fila 2; una columna |
| marketplace-1440 | OK. «1 tarjeta por fila» confirmado como diseño: cada sección tiene una sola obra (demo, otras, QA) |
| marketplace-1024 | OK |
| marketplace-390 | OK |
| detalle-obra1-1440 | OK con observación menor: «URI declarada por el titular (no verificada)» y su valor «x» quedan separados y partidos (cosmético, Bajo) |
| detalle-obra1-1024 | OK (misma observación) |
| detalle-obra1-390 | OK (misma observación) |
| detalle-obra2-1440 | OK. «Términos completos» a media anchura (cosmético) |
| detalle-obra2-1024 | OK |
| detalle-obra2-390 | OK |
| detalle-obra3-MOCK-1440 [MOCK] | OK. Imagen 4:3, pie «no acredita autoría humana», etiqueta IA; «No coincide» esperable en el mock |
| detalle-obra3-MOCK-1024 [MOCK] | OK |
| detalle-obra3-MOCK-390 [MOCK] | OK |
| licencia-1-1440 | OK |
| licencia-1-1024 | OK |
| licencia-1-390 | OK. Hashes con corte de línea, sin overflow |
| mis-licencias-1440 | **PROBLEMA (D-4A-05)**: «Verificar licencia» solapa «Saldo»; «Mis obras» y «Mis licencias» en dos líneas. Además la imagen de fallback ocupa todo el ancho de la tarjeta (cosmético, Bajo) |
| mis-licencias-1024 | OK (imagen enorme, cosmético) |
| mis-licencias-390 | OK |
| mis-obras-1440 | **PROBLEMA (D-4A-05)**, mismo header; imágenes de fallback gigantes (cosmético) |
| mis-obras-1024 | OK (imágenes gigantes, cosmético) |
| mis-obras-390 | OK |
| publicar-paso1-1440 | **PROBLEMA (D-4A-05)** en el header; el wizard está bien (stepper con 4 nombres, sin overflow) |
| publicar-paso1-1024 | OK (wizard correcto) |
| publicar-paso1-390 | OK. Stepper con 4 círculos sin nombres, sin recorte, ancho 390 (D-4A-01 cerrado) |
| publicar-sin-wallet-1440 | OK |
| publicar-sin-wallet-1024 | OK |
| publicar-sin-wallet-390 | OK |
| recibo-MOCK-1440 [MOCK] | **PROBLEMA (D-4A-05)** en el header sticky; el recibo en sí está OK (sin checkbox ni compra, MODO E2E rotulado) |
| recibo-MOCK-1024 [MOCK] | OK |
| recibo-MOCK-390 [MOCK] | OK |
| compra-resumen-MOCK-1440 [MOCK] | **PROBLEMA (D-4A-05)** en el header sticky; resumen de pago OK |
| compra-resumen-MOCK-1024 [MOCK] | OK |
| compra-resumen-MOCK-390 [MOCK] | OK |
| marketplace-obra3-MOCK-1440 [MOCK] | OK. Imagen, pie de IA y etiqueta «Imagen generada con IA» |
| marketplace-obra3-MOCK-1024 [MOCK] | OK |
| marketplace-obra3-MOCK-390 [MOCK] | OK |

Resumen: 45 revisadas; 5 con problema real, todas por D-4A-05 (las cinco a 1440); 40 OK. No hay captura a 1280 px. Observaciones cosméticas (Bajo, sin ID): URI «x» partida en el detalle de la obra 1; imagen de fallback a ancho completo en «Mis obras» y «Mis licencias»; «Términos completos» a media anchura. Sin recortes, sin logo deformado, sin contraste ilegible y con la etiqueta IA presente en todas las obras con imagen.

**Favicon** (renderizado a 16, 32, 64 y 128 px y como `.ico`, abierto con Read): reconocible y limpio a 32 y 64 px; a 16 px es un conjunto pequeño de trazos todavía distinguible; sobre fondo oscuro los trazos oscuros del isotipo pierden contraste y solo se ven los colores. Observación Baja, no bloqueante.

### 9.6 Limitaciones heredadas (no cuentan como PASS)

TC-86 PARCIAL; W-11 manual, W-12, W-13 y PN-05 NOT RUN; sin tester externo; BUG-UI-01/02 verificados solo con MOCK; la captura de Varial existe solo para la cancelación B-17; el recibo y la compra [MOCK] no son evidencia on-chain; no hay axe con menú o popover abiertos ni medición a 960 px exactos.

### 9.7 Para pasar a GO

1. FE corrige D-4A-05 (header ≥1024 px con wallet conectada) y mantiene S4A-H-07/H-11 verdes.
2. QA re-ejecuta `layout.spec.ts` en los 7 proyectos y la suite completa, y regenera las capturas de 1440.

## 10. Ronda 2: verificación final (INC4A-QA-04)

Fecha: 2026-11-28 · qa-sdet · solo testnet, sin firmas, sin escrituras on-chain, sin claves. Verificado contra INC4A-FE-03. No quedan rondas de corrección.

**Estado de ejecución: PASS** (tarea completada con evidencia). **Veredicto QA final para G5: NO-GO.** Bloqueo concreto: **D-4A-06 (Medio, nuevo)**. El arreglo de D-4A-05 eliminó el solape ocultando el saldo: con la wallet conectada, de 1180 a 1920 px el «Saldo: …» queda reducido a «S…» (o a 0 px a 1180). La UX-SPEC §2.1 exige saldo siempre visible.

### 10.1 Resultados (corridos hoy, salida real)

| Comando | Resultado |
|---|---|
| `npx tsc -b` (app) | 0 errores |
| `npm run lint` (app) | 0 errores; 2 warnings, ambos en `src/contract/` generado |
| `npm test` (Vitest) | 33 archivos PASS, 1 omitido · **412 PASS, 9 omitidos** |
| `npm run build` | OK (aviso de chunk > 500 kB) |
| `tsc --noEmit` (e2e) | 0 errores |
| `static-checks.mjs --require-dist` | PASS 10/10 |
| `check-terms-hashes.mjs` | PASS 3/3 |
| Hashes del kit | WebP `cc9c9798…26e0` = `previewSha256`; hero `6e414532…3e9c`; `favicon.svg` = `brand/isotype.svg` = `c00f548b…08f8`; `git status` sin cambios en `contracts/` ni `app/src/contract/` |
| `E2E_TARGET=preview` S3-S-01/02 (build de producción) | **2/2 PASS** |

**Playwright completo (`--retries=1`, 7 proyectos, con servidores de configuración inválida):** **723 PASS, 0 FAIL, 13 SKIP, 0 flaky** (736 casos; 20,0 min). Incluye S4A-H-11 y S4A-V-05 en los 7 proyectos (14/14 PASS).

| Proyecto | PASS | FAIL | SKIP | flaky |
|---|---|---|---|---|
| desktop-1280 | 181 | 0 | 3 | 0 |
| tablet-768 | 181 | 0 | 3 | 0 |
| mobile-360 | 181 | 0 | 3 | 0 |
| desktop-1920 | 45 | 0 | 1 | 0 |
| desktop-1440 | 45 | 0 | 1 | 0 |
| laptop-1024 | 45 | 0 | 1 | 0 |
| mobile-390 | 45 | 0 | 1 | 0 |

SKIP: los mismos 13 condicionales de la ronda 1 (S3-S-01/02 fuera de preview, S4A-H-03 en ≥960 px, S4A-H-07 en <960 px). Ningún `fixme`; ningún oráculo debilitado.

### 10.2 Estado de defectos

| ID | Sev. | Estado | Evidencia |
|---|---|---|---|
| D-4A-05 | Medio | **CERRADO** (solape y corte de enlaces del nav) | S4A-H-11 PASS ×7; capturas de 1440 sin solape ni nav en dos líneas |
| **D-4A-06** | **Medio** | **ABIERTO (nuevo), responsable frontend-engineer** | Ver abajo |
| I4A-SEC-05 | (SEC) | CERRADO | Vitest `latestToken.test.ts` PASS; sin regresión en la suite de publicación (V-05 PASS ×7, suite completa 0 FAIL) |

**D-4A-06 (Medio, producto).** Medición con la wallet mock conectada («Saldo: 1000 XLM», `scrollWidth` 103 px) en `/marketplace`, ancho útil de `[data-testid="wallet-balance"]` (script temporal, ya borrado):

| Viewport | clientWidth | Resultado |
|---|---|---|
| 960 | 58 | truncado |
| 1024 a 1179 | 103 | completo |
| 1180 | 0 | invisible |
| 1200 | 4 | «…» |
| 1280 a 1920 | 20 | «S…» |

A partir de la banda A (≥1180 px, logo completo, enlaces en `--fs-md` y verificador con texto) el saldo desaparece en todos los anchos de escritorio habituales; el `title` con el saldo completo solo se ve con ratón, no con teclado ni táctil. Con saldos más anchos el efecto empeora a 960 px. Visible en `mis-licencias-1440.png`, `mis-obras-1440.png`, `publicar-paso1-1440.png` y en el header sticky de `recibo-MOCK-1440.png` y `compra-resumen-MOCK-1440.png`. S4A-H-11 no lo detecta porque solo mide solapamiento (no se debilitó nada; falta un oráculo de legibilidad). Mitigación sugerida: verificador solo icono hasta 1440 px, o reducir la fuente del nav, o mover el saldo a una segunda fila, de modo que el saldo mida ≥103 px (plan B de la UX-SPEC). Para cerrar: añadir un oráculo `scrollWidth <= clientWidth` del saldo en ≥960 px.

### 10.3 Tabla G5 final

| # | Criterio | Estado | Evidencia / tipo |
|---|---|---|---|
| G5-1 | Paneles con datos reales | PASS | S3-PN-01/02/03/04/06 (REAL-AUTO) |
| G5-2 | Vista previa solo con coincidencia completa | PASS | S4A-P-01 [REAL]; P-01b/02/03/05 [MOCK] |
| G5-3 | Seguridad de renderizado | PASS | X-02/04/05, U-02/03, static 10/10 |
| G5-4 | Copy y etiquetas | PASS | S4A-T-*, LD-04; etiqueta IA vista en las capturas con imagen |
| G5-5 | Accesibilidad | PASS | axe 0 critical/serious ×7; sin axe con menú o popover abiertos |
| G5-6 | Responsive sin overflow en 7 viewports | PASS (overflow) / **FAIL (header)** | Sin overflow (V-02, V-05 ×7); header sin solape (H-11 ×7) pero con el saldo ilegible ≥1180 px (D-4A-06) |
| G5-7 | Hashes y contrato sin cambios | PASS | 10.1 |
| G5-8 | Regresión completa | PASS | 723 PASS, 0 FAIL, 0 flaky |
| G5-9 | Flujo financiero sin regresión | PASS (MOCK) | S3-B-*, S3-R-*; no es evidencia on-chain |
| G5-10 | Operación on-chain nueva | N/A | Ninguna en 4A |
| G5-11 | Revisión final SEC | PASS | `docs/security/INC4A-SECURITY-REVIEW.md`: GO; I4A-SEC-05 cerrado |
| G5-12 | 0 Críticos/Altos/Medios abiertos | **FAIL** | D-4A-06 (Medio) abierto |
| G5-13 | Capturas abiertas y revisadas | PASS | 39/39 regeneradas y abiertas con Read (10.4) |

### 10.4 Revisión visual (39 capturas regeneradas hoy, todas abiertas con Read)

Nota de conteo: la ronda 1 hablaba de 45; el directorio contiene **39** (13 escenas × 3 anchos), todas regeneradas y revisadas. Anchos reales 1440, 1024 y 390, sin overflow. El header sticky aparece a media altura en compra, recibo y publicar a 390 por la captura de página completa (artefacto).

| Captura | Resultado |
|---|---|
| landing-1440 / 1024 / 390 | OK. Hero con etiqueta IA, secciones en orden; header de una fila (1440, 1024) y Menú (390) |
| marketplace-1440 / 1024 / 390 | OK. Tres grupos, tarjetas con imagen o isotipo, etiqueta IA |
| detalle-obra1-1440 / 1024 / 390 | OK; URI «x» partida del rótulo (cosmético Bajo, sin cambio) |
| detalle-obra2-1440 / 1024 / 390 | OK; «Términos completos» a media anchura (cosmético Bajo, sin cambio) |
| detalle-obra3-MOCK-1440 / 1024 / 390 | OK. Imagen, pie «no acredita autoría humana», etiqueta IA; «No coincide» esperable en el mock |
| licencia-1-1440 / 1024 / 390 | OK. Hashes con corte de línea en 390, sin overflow |
| mis-licencias-1440 | **PROBLEMA (D-4A-06)**: sin solape, pero saldo «S…» ilegible. Miniatura ya en 12 rem |
| mis-licencias-1024 / 390 | OK. Saldo completo |
| mis-obras-1440 | **PROBLEMA (D-4A-06)**: «S…» |
| mis-obras-1024 / 390 | OK. Saldo completo |
| publicar-paso1-1440 | **PROBLEMA (D-4A-06)**: «S…»; wizard correcto |
| publicar-paso1-1024 / 390 | OK. Stepper correcto (con nombres a 1024, 4 círculos a 390), saldo completo |
| publicar-sin-wallet-1440 / 1024 / 390 | OK |
| recibo-MOCK-1440 | **PROBLEMA (D-4A-06)** en el header sticky («S…»); recibo OK |
| recibo-MOCK-1024 / 390 | OK. Saldo completo; recibo rotulado MODO E2E |
| compra-resumen-MOCK-1440 | **PROBLEMA (D-4A-06)** en el header sticky («S…»); resumen OK |
| compra-resumen-MOCK-1024 / 390 | OK |
| marketplace-obra3-MOCK-1440 / 1024 / 390 | OK. Imagen, pie de IA y etiqueta «Imagen generada con IA» |

Resumen: 39 revisadas; 5 con problema (todas a 1440 con wallet conectada, por D-4A-06); 34 OK. No hay solape en ningún header. A 1440 el saldo cortado con ellipsis **no es comprensible**. No hay captura a 1280, ancho que también sufre D-4A-06 según la medición.

### 10.5 Cosméticos Bajos pendientes (backlog 4B)

URI «x» de la obra 1 partida del rótulo; «Términos completos» a media anchura en el detalle; D-4A-03 (`originalKitFilename` en `demo-assets.json`, aviso de Vite); favicon a 16 px con poco contraste sobre fondo oscuro; una tarjeta por fila en el marketplace (por diseño con pocas obras); saldo a 960 px con saldos anchos.

### 10.6 Limitaciones heredadas (no cuentan como PASS)

TC-86 PARCIAL; W-11 manual, W-12, W-13 y PN-05 NOT RUN; sin tester externo; BUG-UI-01/02 verificados solo con MOCK; la captura de Varial existe solo para la cancelación B-17; el recibo y la compra [MOCK] no son evidencia on-chain; no hay axe con menú o popover abiertos.

### 10.7 Veredicto

**G5: NO-GO.** Único bloqueo: D-4A-06 (Medio). El resto de la tabla G5 tiene evidencia y está en PASS. Aceptarlo como riesgo conocido o abrir una corrección acotada (CSS del header y oráculo del saldo) corresponde al orquestador y al usuario.


---

## 11. Ronda 3 excepcional: verificación de D-4A-06 (INC4A-QA-05, 2026-11-28)

Alcance autorizado por el usuario: solo D-4A-06 (arreglo FE-04 en `app/src/index.css`). No se editó `app/`.

### 11.1 Oráculo de regresión: `e2e/tests/header-balance.spec.ts` (nuevo)
Corre una sola vez, en el proyecto `desktop-1440` (cambio en `e2e/playwright.config.ts`: `testIgnore` en los 3 proyectos completos y `testMatch` ampliado en 1440) y fija su viewport con `page.setViewportSize`. Wallet mock + seam de saldo (nada se firma).
- **S4A-BAL** (39): 9 anchos (360, 390, 768, 1024, 1180, 1280, 1440, 1536, 1920) x 4 saldos (0, 5, 9989,7248629, 19989,3692427 XLM) + 3 con menú abierto (360/390/768). Asserts sobre `[data-testid="wallet-balance"]`: visible; `innerText` contiene `Saldo: <importe> XLM` y termina en «XLM»; `scrollWidth <= clientWidth`; `text-overflow != ellipsis`; sin overflow recortante; ancho de caja y `clientWidth` >= ancho natural del texto (Range); ningún ancestro con overflow lo recorta; `elementFromPoint` no lo tapa; dentro del viewport; cero solapes de cajas (> 0,5 px) entre logo, links del nav, verificador, saldo, chip, Desconectar, Testnet y menú; sin overflow del documento.
- **S4A-BAL-EDGE** (8): bordes de banda 959, 960, 961, 1000, 1179, 1263, 1264, 1439 con 19989,3692427 XLM.
- **S4A-BAL-EXT** (16): saldo extremo 999999999,9999999 XLM; 10 anchos estrictos (972 a 1920) + 6 (960 a 970) con `test.fail()` por D-4A-07.
- **S4A-BAL-NOWALLET** (9): header sin wallet en los 9 anchos: sin solape ni overflow; Testnet, nav (4 links visibles) y verificador accesibles (campo dentro del menú < 960; botón por nombre accesible y popover >= 960).
- **S4A-LOGO** (16): variante servida y caja con la proporción del archivo (detecta D-4A-08).
No se debilitó ninguna aserción existente.

### 11.2 Demostración de que el oráculo detecta el defecto (copia aislada; repo original sin mutar)
Copia de `app/`, `e2e/` y `docs/` en el scratchpad (`...\scratchpad\iso\`), `node_modules` por junction, puerto 5299, con el `index.css` de `pre-fe04` (sha256 ae15e3e1956a...; el árbol corregido es ee20991a74...).

| Oráculo de saldo (72 tests) | Antes (pre-FE-04) | Después (árbol corregido) |
|---|---|---|
| S4A-BAL (39) | 24 FAIL / 15 PASS | 39 PASS |
| S4A-BAL-EDGE (8) | 6 FAIL / 2 PASS | 8 PASS |
| S4A-BAL-EXT (16) | 8 FAIL estrictos / 8 PASS (6 xfail + 1100 + 1179) | 10 PASS + 6 xfail esperados |
| S4A-BAL-NOWALLET (9) | 9 PASS | 9 PASS |
| Total | **38 FAIL / 34 PASS** | **72 PASS (66 + 6 xfail)** |

Antes fallan los 4 saldos en 1024, 1180, 1280, 1440, 1536 y 1920 (>= 1180: 16/16 FAIL, como se exigía; 1024 falla porque el estilo seguía con `text-overflow: ellipsis` y cw 122 < sw 166). Medidas pre-fix a 1280, 1440 y 1920: `cw=20` frente a `sw=80..166` (el saldo quedaba en «S…»).
S4A-LOGO en la copia pre-fix: 16/16 PASS (D-4A-08 no existía antes de FE-04).

### 11.3 Medidas por ancho (árbol corregido)
| Ancho | cw / sw por saldo (0 · 5 · 9989,7248629 · 19989,3692427) | Solape |
|---|---|---|
| 360, 390, 768, 1024, 1180, 1280, 1440, 1536, 1920 | 80/80 · 80/80 · 159/159 · 166/166 (cw = sw = ancho natural en los 9 anchos) | 0 |
| Pre-fix 1024 | 80/80 · 80/80 · 122/159 · 122/166 | 0 (truncado) |
| Pre-fix 1280 a 1920 | 20/80 · 20/80 · 20/159 · 20/166 (truncado «S…») | 0 (truncado) |
Saldo extremo (196/196): 0 solapes de 972 a 1920 px; de 960 a 970 hay solape entre el ícono del verificador y el saldo.

### 11.4 Hallazgos nuevos
- **D-4A-07 (Baja, aceptable; abierto)**: con el saldo teórico 999999999,9999999 XLM, el ícono del verificador solapa al saldo 11,3 px a 960, 9,3 a 962, 7,3 a 964, 5,3 a 966, 3,3 a 968 y 1,3 a 970 px; desde 972 no hay solape. **La cifra de FE («menos de 1 px a 960 a 980») es inexacta**: llega a 11,3 px a 960. El saldo no se trunca, no desborda y se lee completo (`r3/header-saldo-extremo-960.png`: el texto toca el aro del ícono). Severidad Baja: el valor es inalcanzable en testnet (Friendbot da 10.000 XLM; el mayor saldo visto es 19989 XLM), afecta a 10 px de ancho y no impide ninguna acción. Lo cubren 6 tests `test.fail()` que avisarán cuando se corrija.
- **D-4A-08 (Media; ABIERTO; regresión de FE-04)**: de **1180 a 1263 px** el `<picture>` sirve `logo-horizontal.svg` (fuente `min-width:73.75em`) pero el CSS lo dibuja en caja 44x44 (reglas de logo ícono hasta 79rem): el wordmark queda en ~44x13 px, ilegible (`r3/logo-1200.png`, `r3/header-conectado-1180.png`). Con el CSS previo estaba bien (16/16 en la copia). Oráculo: S4A-LOGO 1180, 1200, 1230 y 1263 FAIL (4). Responsable: frontend-engineer. Arreglo probable: alinear la fuente del logo (`min-width: 79em` en vez de `73.75em`) o el tamaño CSS. Es marca visible en anchos de laptop reales.
- **D-4A-09 (Baja, backlog)**: de 960 a 1179 px el chip de dirección queda con elipsis y pierde el sufijo identificatorio; desde 1264 se ve completo.
- **D-4A-10 (Baja, cosmético, backlog)**: a 1920 px el header (90rem) queda más ancho que el contenido y el banner (logo en x≈275 frente a contenido en x≈432).

### 11.5 Regresión final (árbol original, salida real)
| Ítem | Resultado |
|---|---|
| Vitest | 412 passed / 9 skipped |
| `tsc -b` | exit 0 |
| `oxlint` | 0 errores; 2 warnings en `app/src/contract/` (bindings generados) |
| `npm run build` | OK |
| Playwright completo (7 proyectos) | **807 passed (incl. 6 xfail esperados) / 4 FAIL / 13 skipped / 0 flaky** (824 tests = 736 previos + 88 del oráculo) |
| desktop-1280, tablet-768, mobile-360 | 181 PASS / 0 FAIL cada uno (3 skips preexistentes cada uno) |
| desktop-1920, laptop-1024, mobile-390 | 45 PASS / 0 FAIL cada uno (1 skip cada uno) |
| desktop-1440 | 123 PASS (incl. 6 xfail) / 4 FAIL (S4A-LOGO 1180, 1200, 1230, 1263) / 1 skip |
| S3-S-01 / S3-S-02 (`E2E_TARGET=preview`) | 2/2 PASS |
| `static-checks.mjs --require-dist` | PASS 10/10 |
| `check-terms-hashes.mjs` | PASS 3/3 |
| Hashes del kit | WebP obra 3 `cc9c9798…`, hero `6e414532…`, `favicon.svg` = isotype `c00f548b…`, `favicon.ico` `32e2ec79…`: coinciden |
| `git diff --stat` de `contracts/`, `app/src/contract/`, plantillas, `scripts/stellar/` | sin cambios (no se corrió Rust) |
Los 4 FAIL son del oráculo nuevo de logo (D-4A-08); ningún test previo falla.

### 11.6 Revisión visual (capturas nuevas en `docs/qa/evidence/inc4a/r3/`, abiertas con Read; las 39 anteriores intactas)
- `header-conectado-1280.png`, `-1440.png`, `-1920.png`: saldo «Saldo: 19989,3692427 XLM» completo y legible, chip completo, Desconectar y Testnet sin solape; D-4A-05 no reaparece. Verificador solo ícono a 1280 y con texto desde 1440. Frente a `mis-obras-1440.png` anterior (saldo «S…»): corregido.
- `header-conectado-1024.png`, `-960.png`, `-1180.png`: saldo completo sin solape; verificador solo ícono (aro de 44 px, usable); chip truncado (D-4A-09); a 1180 el logo es un wordmark minúsculo (D-4A-08).
- `header-conectado-1264.png`: logo grande correcto, chip y saldo completos.
- `verificador-abierto-conectado-1280.png`: popover bajo el ícono, campo con foco visible y botón Verificar; usable .
- `header-sin-wallet-1024.png`: Conectar Varial, Testnet, nav y verificador visibles, sin solape.
- `header-saldo-extremo-960.png`: el texto toca el aro del ícono (D-4A-07).
- `logo-1200.png`: evidencia de D-4A-08. NOT RUN visual (no abiertas una por una): `header-sin-wallet-1440.png`, `verificador-abierto-conectado-1024.png`, `header-saldo-extremo-972/1280.png`, `logo-1179/1180/1263/1264.png` y `pagina-conectado-*.png`; sus métricas están cubiertas por el oráculo.
Efectos avisados por FE: verificador solo-ícono de 960 a 1439, aceptable (nombre accesible verificado por el oráculo); header más ancho que el contenido desde 1264, cosmético (D-4A-10).

### 11.7 Estado de defectos y tabla G5
| Defecto | Estado |
|---|---|
| D-4A-06 (saldo «S…») | **CERRADO** (oráculo 72/72 en árbol corregido; 38 FAIL en el previo) |
| D-4A-05 (solape header) | CERRADO, no reaparece |
| D-4A-07 | Abierto, Baja, aceptable |
| D-4A-08 | **ABIERTO, Media, regresión de FE-04** |
| D-4A-09, D-4A-10 | Abiertos, Baja, backlog 4B |

| Criterio G5 | Estado |
|---|---|
| Tests (Playwright, Vitest, tsc, lint, build, static, terms, preview) | PASS salvo 4 FAIL de S4A-LOGO (D-4A-08) |
| UX-20 (header: saldo visible, sin solape) | Saldo y solape PASS; logo ilegible de 1180 a 1263 px: FAIL (parcial) |
| Seguridad (I4A-SEC-05, seam ausente en prod) | PASS |
| Revisión visual | capturas r3 revisadas (ver 11.6); D-4A-08 visible |

Limitaciones heredadas, que NO cuentan como PASS: TC-86 parcial; W-11, W-12, W-13 y PN-05 no ejecutados; sin tester externo; BUG-UI-01/02 solo verificados con simulaciones; la captura de Varial es solo de cancelación.

### 11.8 Veredicto
**QA G5: NO-GO.** D-4A-06 está cerrado con evidencia, pero el arreglo introdujo D-4A-08 (Media): logo ilegible de 1180 a 1263 px, con 4 tests del oráculo en FAIL. No hay defectos críticos ni de seguridad. Para **GO**: FE corrige D-4A-08, se re-corren S4A-LOGO (16/16) y `layout.spec.ts`. Si el usuario acepta D-4A-08 como riesgo conocido, el resto del gate tiene evidencia completa. D-4A-07, D-4A-09 y D-4A-10 no bloquean.


---

## 12. Ronda 4: verificación de D-4A-08 (INC4A-QA-06, 2026-11-28)

Cambio de FE: `app/src/components/Layout.tsx:32`, `<source>` del logo horizontal de `(min-width: 73.75em)` a `(min-width: 79em)`. `index.css` sin cambios (sha256 ee20991a7402..., igual que en la sección 11).

### 12.1 Resultados (corridos hoy, salida real)
| Ítem | Resultado |
|---|---|
| `header-balance.spec.ts` (desktop-1440) | **88 passed / 0 failed** (incluye **S4A-LOGO 16/16 PASS**, S4A-BAL 39, EDGE 8, NOWALLET 9 y EXT 16 con 6 xfail esperados de D-4A-07) |
| Playwright completo, 7 proyectos | **811 passed (incl. 6 xfail esperados) / 0 failed / 13 skipped / 0 flaky** (824 tests; EXIT=0) |
| desktop-1280, tablet-768, mobile-360 | 181 PASS / 0 FAIL / 3 skip cada uno |
| desktop-1920, laptop-1024, mobile-390 | 45 PASS / 0 FAIL / 1 skip cada uno |
| desktop-1440 | 127 PASS (6 de ellos xfail D-4A-07, listados como ✘ por Playwright pero esperados) / 0 FAIL reales / 1 skip |
| S3-S-01 / S3-S-02 (`E2E_TARGET=preview`, tras build) | 2/2 PASS |
| `static-checks.mjs --require-dist` | PASS 10/10 |
| `check-terms-hashes.mjs` | PASS 3/3 |
| Vitest / `tsc -b` / `oxlint` / `npm run build` | 412 passed, 9 skipped / exit 0 / exit 0 (0 errores) / OK |
| Hashes del kit (favicon.ico, favicon.svg) | 32e2ec79…, c00f548b…: coinciden (WebP y hero verificados en la sección 11, sin cambios) |
| `contracts/`, `app/src/contract/` | sin diff |
`npm audit`: NOT RUN por QA (lo corre el orquestador, según lo pedido).

### 12.2 Capturas (regeneradas; sobrescriben solo `r3/logo-*` y `r3/header-conectado-*`; las 39 originales intactas; abiertas con Read)
Medido: 1180, 1200 y 1263 sirven `isotype.svg` (44x44); 1264 sirve `logo-horizontal.svg` (190x57).
- `r3/header-conectado-1180.png`, `-1200.png`, `-1263.png`: isotipo legible (huella H a color) junto al nav; saldo «Saldo: 19989,3692427 XLM» completo; sin solape; chip truncado (D-4A-09 sigue abierto, Baja).
- `r3/header-conectado-1264.png` y `r3/logo-1264.png`: logo horizontal «HumanMade» legible y chip completo.
- `r3/logo-1200.png`: isotipo nítido (antes, wordmark de ~44x13 px ilegible).
`logo-1180.png` y `logo-1263.png` se generaron pero no las abrí (cubiertas por S4A-LOGO y por las capturas de header).

### 12.3 Estado de defectos
| Defecto | Estado |
|---|---|
| D-4A-06 | CERRADO |
| D-4A-08 | **CERRADO** (S4A-LOGO 16/16; captura 1180 a 1264) |
| D-4A-05 | CERRADO |
| D-4A-07 (Baja), D-4A-09 (Baja; el chip truncado ahora abarca 960 a 1263), D-4A-10 (Baja) | Abiertos, backlog 4B, no bloquean |
Limitaciones heredadas, que NO cuentan como PASS: TC-86 parcial; W-11, W-12, W-13 y PN-05 no ejecutados; sin tester externo; BUG-UI-01/02 solo verificados con simulaciones; la captura de Varial es solo de cancelación.

### 12.4 Veredicto
**QA G5: GO.** Todas las validaciones obligatorias tienen evidencia, no quedan defectos críticos, de seguridad ni Medios abiertos, y la suite completa está en 0 FAIL. Condiciones: backlog 4B con D-4A-07/09/10; `npm audit` a cargo del orquestador; las limitaciones heredadas siguen siendo no-PASS.
