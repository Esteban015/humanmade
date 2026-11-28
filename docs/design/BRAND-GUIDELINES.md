# HumanMade — Guía de marca v1.0

Concepto aprobado: huella digital orgánica con una H integrada. Representa identidad, creatividad y trazabilidad; no constituye un sello de autoría humana verificada. Marca elegida para la demo, sin búsqueda de disponibilidad registral.

## Identidad
- Eslogan ES: Tu creatividad. Tus condiciones. Tu recompensa.
- Eslogan EN: Human creativity. Fair compensation.
- Tono: cálido, editorial, directo, transparente. Evitar jerga cripto en mensajes principales.
- Paleta: bosque #182B27, marfil #F7F4ED, terracota #D97757, salvia #A4C3A2, carbón #252525.
- Usar bosque o carbón para texto sobre marfil; marfil sobre bosque. Terracota y salvia como acentos; comprobar WCAG AA en cada combinación real. No usar terracota como texto pequeño sobre marfil sin verificar contraste.
- Tipografía sugerida para interfaz: serif editorial (Georgia o existente), sans-serif de sistema. El wordmark está convertido a contornos, no necesita fuentes externas.

## Archivos y uso
- `/brand/logo-horizontal.svg`: header, fondo claro; sin eslogan, ancho sugerido 180–210 px.
- `/brand/logo-horizontal-dark.svg`: header/footer sobre fondo oscuro.
- `/brand/logo-tagline.svg` y `logo-tagline-dark.svg`: versión institucional con eslogan.
- `/brand/logo-stacked.svg` y `logo-stacked-dark.svg`: presentaciones.
- `/brand/isotype.svg` y `isotype-dark.svg`: avatar, iconografía; PNG disponible.
- `/favicon.svg` y `/favicon.ico`: navegador.
- `/brand/logo-transparent.png`: material audiovisual.
- SVG y PNG sin fondo. Las variantes vectoriales son trazados del concepto aprobado, no el archivo maestro de un diseñador; las curvas han sido aproximadas y los colores normalizados.
- Conservar relación de aspecto, espacio libre equivalente a ~10% de altura; no deformar, recolorear arbitrariamente ni incorporar sombras. En tamaños pequeños usar solo isotipo; revisar legibilidad del favicon.

## Arte y procedencia
- Obra 3, Colores de la Quebrada: archivo original generado con IA para demostración, SHA-256 comprobado localmente: `e7010ed606297318d5121322463fbb4ce31a0c9703891d6eae32f786142b41fa` (coincide con el valor registrado que se compartió en la conversación).
- `/images/artworks/colores-de-la-quebrada.webp`: vista previa derivada, no tiene el mismo hash del original. `/images/hero/creative-landscape.webp`: adaptación de la misma imagen para hero editorial, también generada con IA. No atribuirla a un artista humano. Etiquetar demo IA.
- `demo-assets.json` identifica obra, contrato, red y hashes. Mostrar la vista previa solo cuando coincida el contexto de red, contrato, obra y hash de contenido; no asociarla a obras distintas.
- El original PNG se incluye para comprobación. No desplegarlo como archivo de entrega privada; retirar de la carpeta pública antes del release si se desea restringir el acceso. La demo no ofrece entrega de originales ni almacenamiento dinámico.
- No usar imágenes de terceros sin licencia ni presentar ejemplos conceptuales como obras registradas.
