# INC4A-UX-SPEC v1.1: Branding y experiencia comercial (Incremento 4A)

**Changelog v1.1 (INC4A-UX-02, brand-ux-designer):**
- §2 reescrito: 3 bandas de header (>=1180 logo completo; 960-1179 una fila con isotipo; <960 menú colapsable); wallet, saldo y Testnet siempre fuera del menú; una sola instancia DOM de `WalletBox` y de `VerifyForm`.
- §4.5 `demo-assets.json` se queda en `app/public/images/artworks/` (decisión del orquestador): validación estricta + `contractId` contra config, fail-closed.
- Nueva §10.1 «Contrato de testids»; copy §3.6 ajustado; espacio libre del logo y viewBox reales (§2.1); contrastes recalculados con node (sin discrepancias).
- Trazabilidad UX-01..UX-21 verificada, sin renumerar. Nuevo riesgo 1 (header 1024) y riesgo 4 reescritos.

Autor original: solution-architect por desvío documentado (v1.0); revisión y ajuste: brand-ux-designer (v1.1). Implementa: frontend-engineer. Fuentes de verdad: `docs/design/BRAND-GUIDELINES.md` (solo lectura, aprobado), `app/public/brand/*`, `app/public/images/*`.
Clases CSS, tokens e identificadores en inglés; copy en español. Los textos de esta spec son el copy exacto salvo indicación contraria. Las claves i18n las nombra FE en `app/src/i18n/es.ts` (estructura plana actual).

**Alcance 4A:** solo presentación (CSS, JSX, copy, utilidades de lectura). Sin cambios de contrato, bindings, hashes, plantillas ni licencias históricas. Sin fuentes remotas ni dependencias pesadas. Todo lo demás está en §10 "diferido".

---

## 1. Tokens

### 1.1 Paleta (extiende `app/src/styles/tokens.css`; los 5 colores de marca y los derivados existentes no cambian)

| Token | Valor | Uso |
|---|---|---|
| `--forest` | #182B27 | texto de títulos/enlaces, fondos oscuros (hero, footer) |
| `--ivory` | #F7F4ED | fondo de página, texto sobre bosque |
| `--terracotta` | #D97757 | **solo relleno** (botón primario, acentos gráficos) |
| `--sage` | #A4C3A2 | acento, badge de red, texto sobre bosque |
| `--carbon` | #252525 | texto de cuerpo, texto sobre terracota |
| `--terracotta-ink` | #A8442A | terracota como texto/enlace/borde de énfasis sobre claros (existente) |
| `--ink-muted` | #4A4A44 | texto secundario (existente) |
| `--paper`, `--sage-tint`, `--terracotta-tint`, `--line`, `--danger-ink`, `--danger-tint` | existentes | superficies, bordes, errores |
| **nuevo** `--forest-2` | #24403A | superficie elevada sobre bosque (tarjeta del hero, pie) |
| **nuevo** `--ivory-dim` | #D8D6CC | texto secundario sobre bosque |
| **nuevo** `--line-strong` | #8A8576 | borde de controles en superficies claras (>= 3:1) |

### 1.2 Contraste WCAG AA (calculado con node, fórmula de luminancia relativa WCAG 2.x; recalculado en v1.1 con los hex reales de `tokens.css`, ej. `--terracotta-tint` #f6e1d8, sin discrepancias)

Umbrales: texto normal >= 4.5; texto grande (>= 24 px o >= 18.66 px negrita) y no-texto (iconos, bordes de control, foco) >= 3.

| Texto / elemento | Fondo | Ratio | Veredicto y uso |
|---|---|---|---|
| carbon | ivory | 13.95 | OK cuerpo |
| forest | ivory | 13.52 | OK títulos, enlaces, nav |
| forest | paper | 14.62 | OK precio y títulos en tarjetas |
| carbon | paper | 15.09 | OK |
| ink-muted | ivory | 8.12 | OK secundario |
| ink-muted | paper | 8.78 | OK |
| ink-muted | sage-tint | 7.42 | OK |
| forest | sage-tint | 12.36 | OK avisos, badge ok |
| forest | sage | 7.71 | OK badge Testnet |
| carbon | terracotta | 4.91 | OK botón primario |
| carbon | #E48A6C (hover primario) | 5.95 | OK |
| forest | terracotta | 4.76 | OK alternativa |
| carbon | terracotta-tint | 12.18 | OK badge "IA generada", avisos warn |
| terracotta-ink | ivory | 5.42 | OK texto/enlace de énfasis |
| terracotta-ink | paper | 5.86 | OK |
| terracotta-ink | terracotta-tint | 4.73 | OK (justo: solo >= 14 px negrita o 16 px) |
| terracotta-ink | sage-tint | 4.96 | OK |
| ivory | terracota-ink | 5.42 | OK botón alternativo |
| danger-ink | danger-tint | 6.69 | OK errores |
| danger-ink | paper / ivory | 8.47 / 7.83 | OK |
| ivory | forest | 13.52 | OK hero, footer |
| sage | forest | 7.71 | OK eyebrow, enlaces footer |
| ivory-dim | forest | 10.19 | OK secundario en hero/footer |
| ivory / ivory-dim / sage | forest-2 | 10.23 / 7.71 / 5.83 | OK |
| terracotta | forest | 4.76 | OK como texto/gráfico sobre bosque |
| line-strong | ivory / paper | 3.36 / 3.63 | OK borde de control (no-texto) |
| **terracotta** | **ivory** | **2.84** | **PROHIBIDO como texto, icono esencial, borde de control o foco** |
| **terracotta** | **paper** | **3.07** | **PROHIBIDO como texto** (solo gráfico decorativo no esencial) |
| **ivory** | **terracotta** | **2.84** | **PROHIBIDO** (texto marfil sobre botón terracota) |
| **sage** | **ivory / paper** | **1.75 / 1.90** | **PROHIBIDO como texto o borde esencial** |
| **line** | **ivory / paper** | **1.52 / 1.64** | solo divisores decorativos; **no** borde de input ni de control |

**Foco (no-texto >= 3):** anillo 3 px `--forest` con offset 3 px sobre superficies claras (forest/ivory 13.52, sobre paper 14.62, sobre sage-tint 12.36); anillo `--ivory` sobre superficies bosque (13.52). Sobre botón terracota el anillo queda fuera del botón, sobre el fondo circundante (claro: forest; hero/footer: ivory). Inputs: borde 2 px `--forest`; foco con anillo `--terracotta-ink` (5.42 sobre ivory) o forest. Nunca terracota sin ink para foco.

### 1.3 Tipografía (sin fuentes remotas)

- Serif editorial: `--font-serif` existente (Iowan/Palatino/Georgia) para h1-h3, precios y eslogan. Sans: `--font-sans` existente (system-ui). Mono: `--font-mono` para hashes.
- Escala: `--fs-xs .8125rem`, `--fs-sm .875rem`, `--fs-md 1rem`, `--fs-lg 1.125rem`, `--fs-xl 1.375rem`, `--fs-2xl clamp(1.6rem,3.2vw,2rem)`, `--fs-hero clamp(2.1rem,5.2vw,3.5rem)`. Interlineado cuerpo 1.6, títulos 1.15. Títulos `text-wrap: balance`; párrafos `text-wrap: pretty`. Mínimo 16 px en cuerpo móvil.
- Títulos de usuario (obra): `overflow-wrap: break-word` (no `anywhere` ni `break-all`) para evitar cortes innecesarios; `.wrap` con `break-all` solo para hashes y direcciones.

### 1.4 Espaciado, radios, sombras, foco

- Espaciado: escala existente `--space-1..7`; agregar `--space-8: 5rem` (secciones de landing). Contenedor `--maxw: 68rem`; **nuevo** `--maxw-wide: 76rem` (header y hero). Padding lateral 1 rem (<= 768) / 1.5 rem.
- Radios: `--radius-sm: 6px`, `--radius: 10px` (existente), `--radius-lg: 16px`, `--radius-pill: 999px`.
- Sombras (solo tarjetas interactivas e imagen del hero; nunca en logo): `--shadow-1: 0 1px 2px rgba(24,43,39,.08), 0 4px 12px rgba(24,43,39,.08)`; `--shadow-2: 0 8px 24px rgba(24,43,39,.14)`.
- Foco global: `:focus-visible { outline: 3px solid var(--forest); outline-offset: 3px }`; en `.on-dark` (hero, footer, panel móvil oscuro si se usa) `--ivory`.
- Movimiento: transiciones <= 150 ms; respetar `prefers-reduced-motion` (ya existe).
- Tamaño mínimo de objetivo táctil 44x44 px (botones, enlaces de nav móvil, botón de menú).

---

## 2. Header

### 2.0 Reglas transversales (todos los anchos)
- **Siempre visibles y FUERA del menú colapsable:** wallet (`wallet-connect`, botón conectar o chip conectado), saldo (`.wallet__bal`, solo con wallet conectada) e insignia Testnet (`.netbadge`, texto «Testnet» siempre). Nunca `hidden`, nunca dentro de `#site-nav`.
- **Una sola instancia DOM** de `WalletBox` y de `VerifyForm` (la reubica CSS con `grid-template-areas`; no se duplican por breakpoint). Motivo: 35 usos de `getByTestId('wallet-connect')` en E2E fallan con strict mode si hay dos nodos.
- Sticky, fondo `--ivory`, borde inferior `--line`, contenedor `--maxw-wide`. Sin overflow horizontal a ningún ancho.

### 2.1 Banda A, >= 73.75rem (1180 px): una fila con logo horizontal
Orden, de izquierda a derecha, `display:flex; align-items:center; gap:1rem; flex-wrap:nowrap; height:72px`:
1. **Logo**: `<a href="/" aria-label="HumanMade, ir al inicio"><img src="/brand/logo-horizontal.svg" alt="HumanMade" width="190" height="57"></a>`. viewBox real `0 0 1060 320` (relación 3.3125): 180 px -> 54 px de alto; 190 -> 57; 210 -> 63. Rango 180-210 px. Fondo marfil -> variante **clara**; `logo-horizontal-dark.svg` solo sobre `--forest`/`--forest-2` (footer, hero). **Espacio libre:** el `<a>` lleva `padding` >= 10% de la altura del logo (6 px a 57 px de alto) por fuera del `<img>`; ningún otro elemento entra en ese margen. `width` y `height` del `<img>` mantienen la relación (nunca solo uno forzado); sin `filter`, sin sombras, sin recolorear, sin recortar. Se elimina el círculo "H" y el texto `brand.name`.
2. **Navegación** (`<nav aria-label="Principal">`): Marketplace, Publicar, Mis obras, Mis licencias. "Inicio" desaparece del menú (lo cubre el logo) pero la ruta `/` sigue igual. Estado activo: `aria-current="page"` + subrayado 2 px forest + peso 600 (no solo color).
3. `margin-left:auto`: **acceso de verificación** (§2.3), **saldo**, **wallet** e **insignia Testnet** (`.netbadge`: sage con forest 7.71, punto + texto).

### 2.1b Banda B, 60rem a < 73.75rem (960-1179 px, incluye 1024): una fila con isotipo (decisión)
**Decisión:** a 1024 se mantiene **una fila** y se evita el menú colapsable. Presupuesto medido a 1024 (contenido útil 1024 - 2x24 = 976 px): isotipo 44 + nav inline (4 enlaces text-sm, gap .75rem) ~345 + verificación solo icono 44 + saldo ~84 + wallet ~150 (chip con dirección abreviada, `max-width: 11rem`) + Testnet ~84 + 5 gaps de 12 = ~811 px; holgura ~165 px. Con el logo horizontal de 150 px (49 px de alto) la holgura baja a ~60 px: **demasiado justa**, por eso aquí se usa el **isotipo** (`/brand/isotype.svg`, viewBox `0 0 320 320`, 44x44 con padding 4 px de espacio libre, `alt="HumanMade"`; la guía pide isotipo en tamaños pequeños). El texto «HumanMade» queda en `aria-label` del enlace y el `<title>` del documento. Cambios respecto a banda A: verificación solo icono con `aria-label="Verificar licencia"`; enlaces `--fs-sm`, objetivo 44 px de alto. Los valores son estimaciones: **QA mide 1024 y 960 sin scroll horizontal** con wallet conectada y dirección más larga. **Plan B** si FE no logra entrar sin overflow: subir el umbral de la banda C a 1180 (el comportamiento v1.0), sin tocar §2.0.

### 2.2 Banda C, < 60rem (< 960 px, incluye 768, 390, 360): menú colapsable
Grilla del header con dos filas (`grid-template-areas`): **fila 1** `logo | testnet | menu`; **fila 2** (strip) `saldo | wallet` en una línea (`justify-content:space-between`). A >= 600 px la fila 2 se funde en la fila 1 (`logo | testnet | saldo | wallet | menu`; a 768 caben: 150 + 84 + 84 + 150 + 96 + gaps 60 + padding 32 = ~656 px de 768).
- **Botón de menú:** `<button type="button" class="menu-btn" aria-expanded="false|true" aria-controls="site-nav">`, texto visible «Menú» + icono CSS (`aria-hidden`), objetivo >= 44x44. No es `aria-haspopup`.
- **Panel `#site-nav`** (`<nav aria-label="Principal">`) bajo el header: lista vertical de los 4 enlaces (44 px mínimo de alto) y luego el acceso de verificación (campo «N.º de licencia» + «Verificar», expandido en línea, no popover). **No contiene wallet, saldo ni Testnet.** Cerrado = atributo `hidden` sincronizado con `aria-expanded`.
- Comportamiento: Esc cierra y devuelve el foco al botón; se cierra al elegir un enlace, al enviar la verificación y al pasar a banda A/B. Sin trampa de foco (no modal). Animación opcional <= 150 ms, desactivada con reduced-motion.
- **Logo por ancho:** < 390 px (360): **isotipo** 40x40 con `alt="HumanMade"`; >= 390 px: logo horizontal `width: clamp(150px, 38vw, 190px)` (alto = ancho/3.3125 declarado; 150 px -> 45 px). Presupuesto a 360 (contenido 328): fila 1 = isotipo 40 + Testnet ~84 + Menú ~96 + 2 gaps 12 = ~244 px; fila 2 = saldo ~84 + wallet ~150 = ~234 px. A 390 (contenido 358): fila 1 = 150 + 84 + 96 + 24 = ~354 px: **justo**; si no entra, a <= 420 px usar isotipo también (regla: nunca recortar el logo ni dejar que desborde). Wallet desconectada: botón «Conectar Varial» (~150 px).

### 2.3 Verificación pública
`VerifyForm` (una sola instancia, `data-testid` existentes) deja de ser un campo siempre visible. Banda A: botón «Verificar licencia» con icono (`<button class="verify-toggle" aria-expanded aria-controls>`) que despliega un popover con «N.º de licencia» + «Verificar»; Esc cierra y devuelve el foco. Banda B: igual pero solo icono. Banda C: expandido dentro de `#site-nav`. El formulario cerrado queda con `hidden`: **los E2E que usan `verify-input`/`verify-submit` deben abrir primero `verify-toggle`** (aviso a QA). Ruta pública `/licencia/:id` y comportamiento de `VerifyForm` (`parseU64Id`, `navigate`) no cambian; solo su contenedor.

### 2.4 Favicon
En `app/index.html`: `<link rel="icon" href="/favicon.svg" type="image/svg+xml">` y `<link rel="icon" href="/favicon.ico" sizes="any">`; `<meta name="theme-color" content="#182B27">`. Ambos ya están en `public/`. Verificar visualmente a 16 y 32 px (si no es legible, devolver a diseño, no editar el recurso).

---

## 3. Landing (`/`)

Orden de secciones y copy exacto. Todas con `<section aria-labelledby>`; un solo `<h1>`.

### 3.1 Hero (fondo `--forest`, texto marfil; foco `--ivory`)
Dos columnas >= 48rem (texto 1.1fr | imagen 1fr, `align-items:center`, gap 3rem); una columna debajo (texto primero, imagen después).
- Eyebrow (sage): «Licencias para creadores humanos · Stellar Testnet»
- `<h1>`: «Tu creatividad. Tus condiciones. Tu recompensa.» (`--fs-hero`, serif, ivory, ancho máx. 16ch en escritorio)
- Subtítulo (ivory-dim, 1.125rem, máx. 38rem): «Publica tu obra, declara si autorizas su uso para entrenar IA y fija tu precio. Quien la licencia acepta tus condiciones y paga en una transacción verificable.»
- CTAs: **«Explorar marketplace»** (primario terracota, carbon) -> `/marketplace`; **«Publicar una obra»** (secundario, borde ivory) -> `/publicar`.
- Nota (sm, ivory-dim): «Demostración en Stellar Testnet: los pagos usan activos de prueba sin valor real.» con insignia Testnet.
- **Imagen**: `<figure class="hero__media">` con `<img src="/images/hero/creative-landscape.webp" width="1400" height="1050" alt="Paisaje creativo generado con IA para demostración" fetchpriority="high">` (4:3, `aspect-ratio:4/3; object-fit:cover; border-radius: var(--radius-lg)`, `--shadow-2`). **Etiqueta visible** siempre sobre la imagen, esquina inferior izquierda, **fondo sólido** `--forest` + texto marfil (13.52) sm: «Imagen generada con IA para demostración». No usar «obra de», «artista» ni «creada por». Si la imagen no carga: el contenedor muestra el isotipo oscuro sobre `--forest-2` y la etiqueta permanece.
- **Composición solo con CSS** (decorativa, `aria-hidden`): detrás de la imagen un bloque terracota desplazado (`::before`, inset 1.25rem abajo-derecha, radio lg, opacidad 1) y un círculo salvia borroso/degradado radial en la esquina superior del hero (`radial-gradient(circle at 80% 10%, rgba(164,195,162,.22), transparent 55%)`). Ningún texto sobre ellos.
- Peso: 526 KB, única resolución (no se inventan variantes). Riesgo LCP asumido (§12).

### 3.2 Propuesta de valor (fondo ivory)
h2 «Licenciar con claridad, pagar con transparencia». Tres tarjetas (grilla 3 col >= 62rem, 1 col móvil):
1. **Consentimiento explícito**: «Cada obra declara si su uso para entrenar IA está permitido o no. Lo ves antes de comprar.»
2. **Condiciones por versión**: «Aceptas una versión concreta de los términos y un precio. Si el titular publica cambios, tu licencia conserva lo que aceptaste.»
3. **Registro verificable**: «La licencia queda registrada en la blockchain y cualquiera puede comprobarla con su número.»

### 3.3 Cuatro pasos (banda `--sage-tint`, `<ol>`)
h2 «Cómo funciona». Cada paso: número en círculo forest (aria-hidden), título serif, texto, y una línea conectora CSS entre pasos en escritorio (4 col >= 48rem, 2x2 a 768 si no entra, 1 col móvil).
1. **Registra tu obra**: «Declaras que eres titular y tu consentimiento sobre IA. Del archivo solo se registra su huella SHA-256, calculada en tu navegador.»
2. **Publica condiciones y precio**: «Fijas el precio en XLM de Testnet y se genera una versión de términos verificable.»
3. **El comprador acepta y paga**: «Lee los términos completos, los acepta de forma explícita y firma el pago con su wallet.»
4. **Licencia verificable**: «Se registra la licencia a su nombre y puedes comprobarla en una página pública.»

### 3.4 Beneficios (dos columnas >= 48rem)
- «Para creadores»: «Decides si tu obra puede usarse para entrenar IA.» / «Fijas tu precio y tus condiciones por versión.» / «Ves tus licencias e ingresos verificables en Mis obras.»
- «Para compradores»: «Conoces el precio, el permiso de IA y los términos antes de pagar.» / «Tu licencia queda ligada a la versión y al precio que aceptaste.» / «Cualquiera puede verificar tu licencia con su número.»
Lista con marca CSS (círculo salvia con check), texto en carbon; la marca no transmite información sola.

### 3.5 Obras destacadas (datos reales)
h2 «Obras en el marketplace»; subtítulo «Leídas en vivo del contrato en Testnet.» Hasta **3** `ListingCard` (§4) tomadas de la misma lectura del contrato que el marketplace (`loadListingsPage`), solo activas y **sin la obra 1** (prueba técnica); orden: primero obras con vista previa válida (§4.2), luego `work.id` descendente. Estados: carga (esqueleto de 3 tarjetas), error («No se pudieron leer las obras del contrato.» + «Reintentar»), vacío («Aún no hay obras publicadas.» + CTA «Publicar una obra»). Enlace «Ver todas las obras» -> `/marketplace`. **Prohibido** rellenar con fixtures, imágenes o cifras inventadas.

### 3.6 Aporte de Stellar (fondo `--paper`)
h2 «Por qué Stellar». Tres puntos:
- «Pago y registro de la licencia se liquidan juntos, en una sola transacción de Stellar Testnet.»
- «Un contrato Soroban abierto guarda consentimiento, versión de términos y precio: cualquiera puede comprobarlos.»
- «Firmas con tu wallet Varial; HumanMade no te pide ni guarda tus claves privadas.»
Pie: «Contrato:» + `ExplorerLink` (existente).

### 3.7 Límites honestos (franja `--terracotta-tint`, carbon 12.18)
«HumanMade no certifica la autoría: el titular es declarado, no verificado. La demo no almacena ni entrega los archivos de las obras y no hace cumplir la licencia fuera de la plataforma. Esto no es asesoramiento legal.»

### 3.8 CTA final (fondo `--forest`)
h2 (ivory) «Empieza hoy: publica tu primera obra o encuentra una licencia clara.» + los mismos dos botones.

### 3.9 Footer (fondo `--forest`, `.on-dark`)
Tres bloques: (1) `<img src="/brand/logo-horizontal-dark.svg" alt="HumanMade" width="180" height="54">` + eslogan en inglés `<p lang="en">Human creativity. Fair compensation.</p>` (serif, ivory-dim); (2) enlaces: Marketplace, Publicar, Mis obras, Mis licencias, Verificar licencia; (3) insignia Testnet + textos legales existentes (`footer.legal1-3`) + contrato (`ExplorerLink`; sage sobre forest 7.71).

### 3.9b Revisión de honestidad (v1.1)
Copy revisado línea por línea: ninguna frase atribuye autoría humana a la imagen IA, certifica, promete almacenamiento/entrega ni cita métricas. Lemas de marca aprobados (BRAND-GUIDELINES): el h1 «Tu recompensa» y el pie «Fair compensation» son eslogan, no promesa de ingresos; no replicarlos en texto de cuerpo como garantía («ganarás», «ingresos asegurados»). «Titular declarado» (nunca «autor/artista verificado»). En el hero, el eyebrow «creadores humanos» describe el público del producto; la imagen lleva su etiqueta de IA y no se agrupa visualmente con él.

### 3.10 Prohibido en toda la landing
Métricas o contadores inventados (obras, usuarios, volumen), logos de terceros, testimonios, promesas de «autoría certificada/verificada», «entrega del original», «protección contra copia» o «cumplimiento garantizado». Las imágenes de IA siempre rotuladas.

---

## 4. Marketplace (`/marketplace`)

### 4.1 Layout y tarjeta comercial
Encabezado: h1 «Marketplace de licencias», lead existente. Grilla `grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr))` (1 col a 360/390, 2 a 768, 3 a 1024-1280, 3-4 a 1440/1920 con `--maxw-wide`). Se conservan los grupos (demostración, otras, prueba técnica) como secciones con h2.

`ListingCard` (`<article>`, `--paper`, borde `--line`, radio lg, `--shadow-1`, hover `--shadow-2`; toda la tarjeta navega mediante el CTA, no se anida enlace en enlace):
1. **Media 4:3** (`aspect-ratio:4/3`, `object-fit:cover`, `loading="lazy"`, `width=1000 height=750` si hay imagen). Ver §4.2 y §4.3.
2. Fila de insignias: estado (**Activa** `ok` / **Inactiva** `warn`), consentimiento de IA (**IA permitida** `info` / **IA no permitida** `neutral`; siempre texto, no solo color), y según el caso **Demostración** / **Prueba técnica** / **Imagen generada con IA**.
3. Título `<h3>` serif, 2 líneas máx. (`line-clamp:2`, `title` no necesario; el título completo se ve en el detalle).
4. **Precio destacado**: «**{amount} XLM**» serif 1.5rem forest + línea sm muted «Testnet, sin valor real».
5. Línea: «Titular declarado: {AddressChip}» y «Versión {n}» (sm).
6. Descripción 2-3 líneas (`line-clamp:3`, texto plano).
7. **CTA** a todo el ancho, pie de tarjeta (`margin-top:auto`): «Ver y licenciar» (primario) con `aria-label` «Ver y licenciar: {título}». Obra 1: «Ver evidencia técnica» (secundario). Obra inactiva: «Ver detalle» (secundario).

Texto del creador siempre plano (SEC-05); el título/descr no se interpretan como HTML ni Markdown.

### 4.2 Regla de vista previa de la obra 3
`resolvePreview(ctx) -> { src } | null`, función pura y testeable, usada por tarjeta, detalle, landing y paneles. Devuelve `src = assets.preview` **solo si se cumplen las cuatro condiciones**:
1. red de la app (config) === `'testnet'` **y** `assets.network === 'testnet'`;
2. `config.contractId === assets.contractId`;
3. `work.id === BigInt(assets.workId)` (3);
4. `bytesToHex(work.content_hash).toLowerCase() === assets.originalSha256` (e7010ed6...b41fa).

**Nunca** se compara con `previewSha256` (es el hash del WebP derivado, no el del contenido registrado). Cualquier otra obra, red o contrato -> `null` -> fallback §4.3. El PNG original (`originalKitFilename`) **no está en `public/` y no se enlaza ni se menciona como descarga**. Si el original llegara a `public/`, QA debe marcar FAIL (la demo no ofrece entrega de originales).

### 4.3 Fallback accesible (sin imagen)
Obras 1, 2 y cualquier obra sin vista previa válida: `<div role="img" aria-label="Esta obra no tiene imagen de vista previa" class="art-fallback">` con fondo `--sage-tint`, patrón CSS sutil (`repeating-linear-gradient` en `--line`, decorativo) y el **isotipo** `/brand/isotype.svg` centrado (~38% del ancho, `alt=""`, decorativo). No se muestra un `DemoArt` pseudo-obra: se retira la ilustración SVG generada (`DemoArt`), porque simula una imagen de la obra. El metadato «Categoría: Texto breve» de la obra 2 puede mantenerse como texto rotulado «(metadato de demostración)».

### 4.4 Etiquetas por obra (estado en 4A)
- **Obra 3** (con vista previa válida): insignia «Imagen generada con IA» (`warn`: carbon sobre terracotta-tint 12.18) y pie de media sm «Imagen generada con IA para demostración; no acredita autoría humana.» (texto i18n propio; no mostrar `provenance` del JSON tal cual).
- **Obra 2**: insignia «Demostración»; conserva sus registros y términos; compra normal.
- **Obra 1**: insignia «Prueba técnica» (`qa`). **No comprable**: sin CTA de compra, aviso «Esta obra es una prueba técnica con términos sintéticos y no se puede licenciar.». FE debe confirmar que el bloqueo ya existente (`buy-blocked` / verificación de términos) lo impide también si el usuario fuerza la ruta `/obra/1`; si no, solo se ajusta presentación y se reporta a SA (no tocar contrato).

### 4.5 `demo-assets.json`: lectura e integridad (decisión)
- **Decisión del orquestador (v1.1):** el archivo **no se mueve**; la única fuente es `app/public/images/artworks/demo-assets.json`. No se crea copia en `src/`.
- **Lectura (FE elige una, ambas fail-closed):** (a) `import demoAssetsRaw from '../../public/images/artworks/demo-assets.json'` en build, si Vite lo resuelve sin mover el archivo (el JSON queda además servido en `public/`; el bundle usa su copia congelada, de modo que la copia servida no influye en la UI); o (b) `fetch('/images/artworks/demo-assets.json', { cache: 'no-store' })` en runtime con `AbortController`. Preferida (a) por no tener estado de carga; si FE usa (b), mientras carga o si falla (red, 404, JSON inválido, `content-type` inesperado) `resolvePreview` devuelve `null` (fallback) y no se reintenta en bucle.
- **Validación estricta (`parseDemoAssets`, con tests, aplica a (a) y (b)):** `network` = `'testnet'`; `contractId` = `^C[A-Z2-7]{55}$`; `workId` entero positivo; `originalSha256` y `previewSha256` = `^[0-9a-f]{64}$`; `preview` empieza con `/images/artworks/`, termina en `.webp`, sin `..`, `//`, `\`, `:` ni `?`/`#`; claves desconocidas se ignoran, nunca se renderizan. **`provenance` del JSON no se muestra** (la etiqueta sale de i18n). Cualquier fallo -> `resolvePreview` = `null`.
- **Comparación con config:** `assets.contractId === config.contractId` (config ya validada por `app/src/config`) además de las 4 condiciones de §4.2. Si la config no valida, no hay vista previa.
- **Test de integridad (vitest, Node):** `sha256(app/public/images/artworks/colores-de-la-quebrada.webp) === previewSha256`, el archivo existe y `originalKitFilename` **no** existe en `app/public/`. No se verifica el hash en runtime (mismo origen que el JS).

---

## 5. Detalle de obra (`/obra/:id`)

Orden vertical, un solo `<h1>`:

1. **Cabecera de compra** (grilla 2 col >= 48rem: imagen 1.1fr | resumen 1fr; 1 col móvil, imagen arriba):
   - Imagen según §4.2/§4.3, 4:3, pie con la etiqueta de IA si corresponde.
   - Resumen en una superficie `--paper` con borde: insignias; `<h1>` serif (`--fs-2xl`, `overflow-wrap:break-word`, sin `line-clamp`); **precio** serif 2rem «{amount} XLM» + «Testnet, sin valor real»; lista de definición: **Versión** de términos, **Titular declarado** (AddressChip; «declarado, no verificado»), **Entrenamiento de IA** («Permitido» / «No permitido»); **CTA** «Licenciar esta obra» (ancla a `#adquirir`). Si ya tiene licencia: en lugar del CTA, «Ya tienes esta licencia» + «Ver la licencia».
2. Aviso de autoría declarada (existente, `notice`) y, para obra 1, aviso de prueba técnica.
3. **Descripción** (h2 «Descripción», texto plano).
4. **Adquirir** `#adquirir` (h2 «Licenciar esta obra»), en este orden: verificación de términos (estado ok/mismatch/error, existente) -> **Términos completos** renderizados como Markdown seguro (§5.2), visibles sin recorte -> `<details>` «Texto exacto verificado» (§5.2) -> resumen de pago (§7) -> checkbox de aceptación -> botón. **UX-03:** si ya hay licencia (estado `alreadyOwned` o `confirmed`), el checkbox y el botón de compra **no se renderizan**; solo recibo y enlace.
5. **Detalles técnicos** (varios `<details>` nativos, `<summary>` con texto claro, cerrados por defecto, foco visible, objetivo >= 44 px):
   - «Identificadores»: n.º de obra, contrato (`ExplorerLink`), fecha de creación.
   - «Huellas (hashes)»: `content_hash` (con nota «Corresponde al archivo original, no a la vista previa»), `terms_hash`, `template_sha256`; mono, `.wrap`, botón «Copiar» opcional.
   - «JSON canónico (humanmade.terms/1)»: `<pre>` mono (UX-10).
   - «Ledger y fechas de consentimiento»: ledger de la licencia si existe, `consent_declared_at`.
   (UX-04: la información técnica deja de estar en la lectura principal.)

### 5.1 Consentimiento
La sección actual «Consentimiento» se integra en el resumen (permiso de IA) y en los detalles (fecha de declaración); el aviso `consentMismatch` se mantiene visible en la cabecera si aplica.

### 5.2 Términos en Markdown seguro (UX-09) y bytes originales
- **Decisión: renderer mínimo propio** (`app/src/terms/renderTermsMarkdown.tsx`, ~80-100 líneas, con tests) en lugar de `react-markdown`/`marked`. Justificación: la plantilla usa un subconjunto fijo (revisado en `hm-license-template-1.md`: `#`/`##`, párrafos, listas `-` y `1.`, `**negrita**`, `` `código` ``, sin enlaces, tablas ni HTML); una librería añade decenas de dependencias transitivas y superficie XSS/ReDoS en un documento legal; el renderer propio solo produce elementos React.
- Subconjunto soportado: `#`..`###`, párrafos, listas ordenadas y no ordenadas, `**negrita**`, `*cursiva*`, `` `código` ``. **No** soportado y mostrado como texto literal: HTML (`<`, `>` se escapan por React), enlaces, imágenes, tablas, citas. Prohibido `dangerouslySetInnerHTML`, `innerHTML` y autolinks. Texto desconocido nunca se descarta en silencio.
- **Fidelidad:** el hash se calcula sobre los **bytes** de `/terms/<plantilla>.md`; el renderer solo afecta la presentación. Se conservan `templateText` y los bytes verificados: debajo del render, `<details><summary>Texto exacto verificado</summary><pre>{templateText}</pre></details>` con el hash `template_sha256`. No se normaliza ni modifica el texto antes de hashear. Los términos de obras con `terms_uri` externo se muestran como texto plano mono (no se renderizan).
- Estilo: `.terms-md` en `--paper`, h2 serif, listas con sangría, ancho de línea <= 70ch, sin `max-height` que oculte contenido a lectores (si hay scroll, `tabindex=0`, `role="region"`, nombre accesible).

---

## 6. Publicación (`/publicar`)

- **Progreso:** `<ol aria-label="Pasos de la publicación">` con 4 ítems (Obra, Derechos y consentimiento, Condiciones y precio, Confirmación); el activo `aria-current="step"`, los completados con marca CSS + texto oculto «(completado)»; barra de progreso decorativa `aria-hidden` y texto visible «Paso {n} de 4». En <= 768: ítems apilados horizontalmente con scroll prohibido; se muestran solo número y el nombre del paso actual.
- **Paso 1, archivo:** copy: «Selecciona el archivo de tu obra. **No se sube ni se guarda en ningún lado**: tu navegador calcula su huella SHA-256 y solo esa huella se registra en la blockchain.» Nunca decir «subir», «guardar», «almacenar» ni «publicar el archivo».
  - **Vista previa local (UX-07):** solo si `file.type` está en `{image/png, image/jpeg, image/webp, image/gif}` (**SVG excluido**, y no se decide por extensión). `URL.createObjectURL(file)` en un efecto con `URL.revokeObjectURL` en el cleanup (al cambiar de archivo y al desmontar). `<img alt="Vista previa local del archivo seleccionado" style max 16rem>`; pie «Vista previa local: este archivo no se envía a ningún servidor.» Para otros tipos (incl. SVG, PDF): fila con nombre, tipo y tamaño y «Este tipo de archivo no tiene vista previa.» Sin vista previa sobre 25 MB.
- **Contadores de bytes UTF-8:** bajo título «{n}/100 bytes» y bajo descripción «{n}/280 bytes» (`aria-live="polite"` solo al cruzar el límite; el contador usa `utf8Bytes`, no `.length`). Al superar el límite el contador pasa a `danger-ink` + texto «Te pasaste por {k} bytes».
- **Validación:** mensajes junto al campo con `aria-describedby` y `aria-invalid`, resumen al enviar si hay varios; copy en voz directa («Escribe un título.», «El título supera los 100 bytes (los acentos y emojis cuentan más de 1)»). Los existentes `pub.err.*` se mantienen.
- **UX-11:** bajo el campo de precio, nota permanente: «Los términos aparecen cuando ingresas un precio válido.»; al validarlo, anuncio `aria-live` «Términos listos para revisar».
- **UX-08 (sin cambiar esquema on-chain):** nota informativa en el paso 1: «HumanMade no registra en la cadena si el contenido fue generado o asistido por IA. En la demo, las obras de IA se rotulan con metadatos estáticos de la interfaz.» No se agrega campo ni checkbox que sugiera registro on-chain.
- El resumen del paso 4 incluye vista previa local solo mientras el archivo siga en memoria; tras recargar no se muestra (no se persiste).

---

## 7. Compra (`PurchasePanel`)

Se mantienen **todos** los estados y `data-testid` existentes: cancelación de firma y de cuenta, doble envío (botón deshabilitado + `aria-busy`), saldo actualizado tras confirmar (BUG-UI-01), red incorrecta (bloqueo), fondos insuficientes, error de contrato `#10` (con su copy), hash de términos verificado antes de habilitar, consentimiento explícito con checkbox y recibo. Solo cambia la presentación.

- **Estructura visual** en 3 pasos numerados con superficie `--paper`: (1) Términos verificados, (2) Aceptación explícita, (3) Resumen de pago y firma. Estados con `role="status"/"alert"` como hoy; íconos CSS acompañados de texto.
- **Nombre de wallet: «Varial»** en todo el copy (nunca «Freighter» salvo la frase existente «anteriormente Freighter» en instalación).
- **Resumen de pago** (lista de definición, antes del botón), con tres conceptos distintos y nunca mezclados:
  - **Precio de la licencia:** «{amount} XLM» (va al titular).
  - **Comisión estimada de red:** «≈ {fee} XLM»: estimación de la simulación; «puede variar al enviar». Es comisión de la red Stellar; HumanMade no cobra comisión de plataforma.
  - **Margen preventivo:** «{2} XLM»: «Reserva mínima de saldo que se exige para operar con seguridad. No se cobra: solo se comprueba que tu cuenta la tenga.» (`RESERVE_MARGIN`).
  - Total requerido: «Saldo mínimo necesario: precio + comisión estimada + margen preventivo = {required} XLM».
- **Fondos insuficientes:** «Fondos insuficientes. Necesitas al menos {required} XLM (precio + comisión estimada + margen preventivo) y tienes {available} XLM. No se firmó nada.»
- **Recibo:** muestra **comisión real** solo si el flujo la expone (fee cobrado de la transacción confirmada): «Comisión real de red: {fee} XLM». Si no está disponible, no se muestra ni se calcula a partir de la estimación (no inventar). Mantener «Transacción real en Stellar Testnet», hash (enlace solo si está verificado), ledger y hash de términos aceptados.
- Botón primario «Comprar con Varial» (terracota/carbon); deshabilitado con texto de la causa visible junto al botón.

---

## 8. Mis obras y Mis licencias (`/panel/creador`, `/panel/comprador`)

- Tarjetas comerciales (grilla 1/2 col) con la misma pieza de media (§4.2/§4.3, 4:3 compacta 6rem en lista si se prefiere filas), título, estado, precio, versión, permiso de IA y datos **reales** del contrato (nada de fixtures ni cifras inventadas).
- **Mis obras:** bloque «Ingresos verificables» existente (formato XLM, solo lo que se deriva de licencias leídas), por obra: «Licencias vendidas: {n}» y enlace «Ver obra». Acción «Publicar una obra».
- **Mis licencias:** por licencia: n.º de licencia, obra, versión, precio pagado, permiso de IA, fecha; enlaces verificables: «Verificar licencia» (`/licencia/{id}`, ruta pública), hash de la transacción y contrato con `ExplorerLink` (solo si el hash está verificado).
- **Estados vacíos** (copy existente): «Aún no registraste obras» + «Publicar una obra»; «Aún no tienes licencias» + «Explorar el marketplace». Sin wallet: «Conecta tu wallet» (existente). Carga: esqueleto. Error: `ErrorState` con reintentar.

---

## 9. Breakpoints y responsive

| Ancho | Header | Grilla de tarjetas | Hero | Detalle |
|---|---|---|---|---|
| 1920 | una fila, contenedor `--maxw-wide` centrado | 4 col | 2 col | 2 col |
| 1440 | una fila | 3-4 col | 2 col | 2 col |
| 1280 | una fila, logo completo (>= 1180) | 3 col | 2 col | 2 col |
| 1024 | una fila, isotipo + nav inline (960-1179) | 3 col | 2 col | 2 col |
| 768 | isotipo/logo 150 + wallet, saldo, Testnet visibles + menú | 2 col | 2 col (o 1 si no entra) | 2 col |
| 390 | 2 filas: logo 150 (o isotipo) + Testnet + menú; strip saldo + wallet | 1 col | 1 col | 1 col |
| 360 | 2 filas: isotipo + Testnet + menú; strip saldo + wallet | 1 col | 1 col | 1 col |

Reglas: sin overflow horizontal a ningún ancho (`.grid > *, .detail > * { min-width:0 }`, hashes con `.wrap`, `<pre>` con `pre-wrap`); `img { max-width:100%; height:auto }` con `width/height` declarados (evita CLS); texto escala con `rem`, zoom 200% sin pérdida (WCAG 1.4.4) y reflujo a 320 px (1.4.10); orientación libre. Navegación por teclado completa y orden de foco = orden visual; enlace «Saltar al contenido» (existente) visible al foco.

---

## 10. Trazabilidad UX-01..UX-21

UX-01..UX-11 conservan numeración y texto de `docs/qa/INC3-TEST-REPORT.md` (§11 y §12.4).

| ID | Hallazgo | 4A | Sección |
|---|---|---|---|
| UX-01 | Términos de la obra demo: placeholder en inglés | Diferido (contenido on-chain inmutable; vía: publicar obra nueva, fuera de 4A) | §4.4 (obra 2 no se toca) |
| UX-02 | Título y descripción de la obra en inglés | Diferido (ídem) | §4.4 |
| UX-03 | El checkbox de aceptación sigue visible tras adquirir la licencia | **Incluido** | §5 (punto 4) |
| UX-04 | Exceso de información técnica | **Incluido** | §5 (punto 5) |
| UX-05 | La obra demo principal no permite entrenamiento de IA | Informativo; se mantiene, se muestra con claridad | §4.1, §5 |
| UX-06 | Las condiciones solo se personalizan con los campos existentes | **Diferido** (personalización avanzada) | §10 diferidos |
| UX-07 | Sin vista previa del archivo | **Incluido** | §6 |
| UX-08 | Declaración futura de contenido generado o asistido por IA | **Incluido parcial** (metadatos estáticos; sin esquema on-chain) | §4.4, §6 |
| UX-09 | Términos en Markdown crudo | **Incluido** | §5.2 |
| UX-10 | JSON canónico: mejor en detalles técnicos desplegables | **Incluido** | §5 (punto 5) |
| UX-11 | Avisar que los términos aparecen tras ingresar un precio válido | **Incluido** | §6 |
| UX-12 | Logo definitivo (header, footer, favicon) | **Incluido** | §2.1, §2.4, §3.9 |
| UX-13 | Identidad visual (paleta, tipografía, tokens, contraste) | **Incluido** | §1 |
| UX-14 | Rediseño de la landing | **Incluido** | §3 |
| UX-15 | Header de una fila | **Incluido** (una fila >= 960 px; logo completo >= 1180) | §2.1, §2.1b, §2.3 |
| UX-16 | Imágenes en marketplace y detalle | **Incluido** (solo obra 3 con regla de 4 condiciones; fallback para el resto) | §4.2, §4.3, §4.5, §5 |
| UX-17 | Tarjetas comerciales | **Incluido** | §4.1, §8 |
| UX-18 | Presentación de precios y condiciones | **Incluido** | §4.1, §5, §7 |
| UX-19 | Mejora del flujo de adquisición | **Incluido** (presentación; sin cambios de lógica ni contrato) | §5 (punto 4), §7 |
| UX-20 | Accesibilidad y responsive | **Incluido** | §1.2, §1.4, §9 |
| UX-21 | Navegación móvil | **Incluido** | §2.2 |

Verificado en v1.1: UX-01..UX-21 coinciden con los números y títulos existentes (UX-01..UX-11 de INC3; UX-12..UX-21 son los del alcance 4A); no se renumeró ni se reutilizó ningún id. Hallazgos nuevos de esta revisión no llevan UX-nn (ver §12).

### 10.1 Contrato de testids
**Se conservan sin cambio de nombre ni semántica** (35 usos de `wallet-connect` en E2E): `wallet-connect`, `wallet-address`, `wallet-status`, `wallet-install-hint`, `wallet-network-warning`, `wallet-no-account`, `verify-form`, `verify-input`, `verify-submit`, `verify-error`, `marketplace`, `marketplace-loading`, `marketplace-error`, `listing-card`, `listing-title`, `listing-price`, `work-detail`, `work-not-found`, `buy-button`, `buy-status`, `buy-error`, `buy-blocked`, `buy-e2e-notice`, `terms-verification`, `terms-accept`, `terms-text`, `terms-json`, `terms-hash`, `terms-preview`, `terms-price`, `terms-ai-scope`, `receipt`, `receipt-tx-link`, `receipt-hash-unverified`, `pending-banner`, `authorship-notice`, `register-*`, `publish-*`, `consent-*`, `creator-*`, `my-licenses`, `license-*`, `panel-*`, `e2e-banner`, `route-not-found`. Reglas: `listing-card` sigue siendo el `<article>` raíz; `listing-title`/`listing-price` siguen conteniendo solo el título y «{amount} XLM» (el sufijo «Testnet, sin valor real» va en otro nodo); `terms-text` conserva los bytes exactos (el `<pre>` de «Texto exacto verificado»); `terms-json` sigue accesible aunque esté en `<details>` (QA abre el `<summary>`).

**Nuevos propuestos** (FE puede ajustar el nombre y lo informa a QA):

| Zona | testid | Nodo |
|---|---|---|
| Header | `site-header`, `site-logo` (el `<img>`), `menu-toggle` (botón «Menú»), `site-nav`, `network-badge` (Testnet), `wallet-balance` (`.wallet__bal`), `verify-toggle` | wallet/saldo/Testnet fuera de `site-nav` (QA lo afirma) |
| Landing | `landing`, `hero`, `hero-image`, `hero-ai-label` (etiqueta de IA), `hero-cta-explore`, `hero-cta-publish`, `landing-featured`, `featured-empty`, `featured-error`, `landing-limits` (§3.7), `site-footer` | |
| Tarjeta | `listing-image` (`<img>`), `listing-fallback`, `listing-badge-status`, `listing-badge-ai-consent`, `listing-badge-kind` (Demostración / Prueba técnica / Imagen generada con IA), `listing-cta` | `data-work-id` en `listing-card` |
| Vista previa | `work-image`, `work-image-fallback`, `work-image-caption`, `work-summary`, `work-cta-acquire`, `tech-details` (contenedor de los `<details>`) | |
| Markdown | `terms-rendered` (salida del renderer), `terms-exact-details` (`<details>` de bytes exactos) | |
| Upload | `register-preview` (`<img>` local), `register-preview-note`, `register-no-preview`, `register-title-count`, `register-description-count`, `publish-steps` (indicador de 4 pasos) | |
| Compra | `pay-price`, `pay-fee-estimated`, `pay-margin`, `pay-required`, `receipt-fee-real` (solo si hay dato) | |

Nada de `data-testid` en datos sensibles. Las aserciones de «la vista previa solo aparece con las 4 condiciones» usan `work-image` vs `work-image-fallback` más `data-work-id`.

**Diferidos de forma explícita en 4A:** almacenamiento dinámico de archivos, entrega privada de originales, personalización avanzada de condiciones (UX-06), migración del SDK de Varial y cualquier contrato nuevo o cambio de bindings. Tampoco: i18n completo (la UI sigue en español), comisión de plataforma, búsqueda/filtros del marketplace, modo oscuro.

---

## 11. Checklist de aceptación visual (QA)

1. Header: una fila a 1280/1440/1920 (logo claro 180-210 px) y a 1024 (isotipo + nav inline), con 4 enlaces, verificación compacta, saldo, wallet y «Testnet»; sin overflow; favicon visible en la pestaña (svg e ico).
2. Banda C (768/390/360): botón «Menú» con `aria-expanded` correcto, cierra con Esc y al navegar, objetivos >= 44 px; **wallet (`wallet-connect`), saldo y «Testnet» visibles con el menú cerrado y abierto** a 768, 390 y 360, y ausentes dentro de `#site-nav`; un solo nodo `wallet-connect` en el DOM.
3. Hero: título exacto, subtítulo, dos CTAs, imagen 4:3 con etiqueta visible «Imagen generada con IA para demostración» sobre fondo sólido; sin texto que sugiera autoría humana.
4. Landing completa en el orden de §3, sin métricas inventadas ni promesas prohibidas; obras destacadas reales (o estado de carga/error/vacío); footer con logo oscuro y «Human creativity. Fair compensation.».
5. Marketplace: tarjetas con imagen/fallback, título, precio destacado, IA permitida/no permitida (texto), estado y CTA; obra 3 con imagen e insignia «Imagen generada con IA»; obras 1 y 2 con isotipo de fallback e insignias «Prueba técnica»/«Demostración»; obra 1 sin CTA de compra.
6. Vista previa: la imagen aparece **solo** con testnet + contrato + obra 3 + `content_hash` = `e7010ed6…b41fa`; con cualquier otro valor (otra red, contrato, obra o hash) aparece el fallback; el PNG original no está servido ni enlazado.
7. Detalle: imagen + resumen de compra arriba; descripción debajo; términos completos como Markdown sin HTML interpretado; «Texto exacto verificado» muestra los bytes originales; identificadores, hashes, JSON canónico y ledger en `<details>`; con licencia no hay checkbox ni botón de compra.
8. Publicación: indicador de 4 pasos; vista previa local de png/jpeg/webp/gif y **no** de svg; object URL liberada; contadores en bytes UTF-8 correctos (probar «ñ» y emoji); aviso de términos tras precio válido; ningún copy dice que el archivo se sube/almacena.
9. Compra: todos los estados de §7 presentes; el copy distingue precio, comisión estimada, margen preventivo y comisión real (esta última solo si hay dato); «Varial» en lugar de otros nombres.
10. Mis obras / Mis licencias: datos reales, estados vacíos, enlaces `/licencia/:id` y de explorador solo con hash verificado.
11. Contraste: todas las combinaciones de la tabla §1.2 respetadas; ningún texto terracota/sage sobre marfil; foco visible en todos los controles (outline 3 px).
12. Sin overflow horizontal en 1920/1440/1280/1024/768/390/360; zoom 200% usable; navegación completa por teclado; `prefers-reduced-motion` respetado.
13. `contrast.test.ts` ampliado con los nuevos tokens (`forest-2`, `ivory-dim`, `line-strong`) y los pares nuevos de §1.2.

---

## 12. Riesgos

1. **Header a 960-1179 px:** una fila con isotipo y verificación solo icono; holgura estimada ~165 px a 1024 (no medida). Riesgo: dirección/saldo largos o fuente del sistema más ancha. Plan B documentado en §2.1b (umbral de menú a 1180). A 390 el logo horizontal de 150 px queda justo; cae a isotipo <= 420 px si desborda.
2. **LCP del hero:** 526 KB en una sola resolución (1400x1050), sin variantes; aceptado (no se inventan recursos). Marcar `fetchpriority=high` y evitar otras imágenes sobre el pliegue.
3. **Logo y favicon son trazados aproximados** (guía §Archivos); revisar legibilidad a 16 px; si falla, devolver a diseño.
4. **`demo-assets.json` sigue en `public/`:** es servido y editable sin build; mitigado por validación estricta, comparación con la config y fail-closed (§4.5). Si FE usa fetch en runtime, la vista previa puede tardar en aparecer (parpadeo fallback -> imagen); preferir import en build.
5. **Obra 1 no comprable:** depende de que el bloqueo existente cubra la ruta directa; verificar en QA antes de dar por buena la regla.
6. **Comisión real** puede no estar expuesta por el flujo actual: no se muestra en ese caso (no inventar); si se quiere siempre, requiere extender `purchase/` (decisión de FE/orquestador).
7. **Renderer de Markdown propio:** requiere tests de entradas hostiles (`<script>`, `javascript:`, listas anidadas, `**` sin cerrar); si el alcance crece (enlaces, tablas), reevaluar una librería auditada.
