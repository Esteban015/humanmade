# HumanMade: validación de diferenciación y bases del hackathon

> Fecha: 2026-11-27 · Task INC0B-PR-01 · Complementa (no repite) `docs/research/ecosystem-research.md`.
> Etiquetas: **[E]** Evidencia (con fuente y fecha) · **[H]** Hipótesis · **[R]** Recomendación.
> Regla: "no encontrado en <fuente>" no prueba originalidad.

## 1. Veredicto: **GO** (con posicionamiento corregido)

- **[E]** No se encontró un equivalente sustancial: ningún candidato verificado combina (a) declaración de derechos y consentimiento, (b) condiciones versionadas y aceptadas por una versión concreta, y (c) pago y registro de licencia en Stellar. El equivalente funcional más cercano, Soundstake, cubre solo música y no documenta consentimiento, versionado ni verificación de autoría (ver 2.1).
- **[R]** No afirmar "el primero". Posicionar como: "registro de consentimiento y licencia de obras humanas para IA, con prueba de aceptación de una versión concreta de las condiciones y pago verificable". La diferenciación se apoya en el **modelo de consentimiento/aceptación**, no en el pago ni en el marketplace.
- **[H]** El diferenciador de P0 es de diseño (consentimiento + versión aceptada + recibo), fácil de copiar; el valor defendible a futuro (prueba de humanidad, cumplimiento B2B) queda en P1+.

## 2. Evidencia por competidor / alternativa

### 2.1 Stellar (verificado en esta sesión)

| Candidato | Evidencia (fuente, fecha) | Diferencia funcional verificable |
|---|---|---|
| **Soundstake** (equivalente más cercano) | [E] README https://github.com/rtomas/soundstake (leído 2026-11-27): catálogo musical; `register_song`, `record_license`, `get_catalog`, `get_song`, `get_song_licenses`, `get_artist_songs`, `get_artist_earnings`; 4 tipos de licencia (`stream`, `download`, `ai_use`, `training`) con precio por tipo; pago x402 en USDC verificado por el servidor, que luego llama `record_license`; sin comisión; testnet por defecto; sin suite de tests descrita. Raven: https://dorahacks.io/buidl/42806, Stellar Hacks: Agents, último commit 2026-04-13. | [E] El README **no menciona** verificación de autoría, declaración de consentimiento, versionado de precio/términos ni splits; el pago **no es función del contrato** (lo verifica el servidor y luego se registra). [H] En HumanMade el pago y el registro de licencia serían atómicos en el contrato. No se leyó el código del contrato, solo el README. |
| **Heritage Protocol** | [E] Raven `scout.searchHackathonBuilds`: https://dorahacks.io/buidl/36734, Stellar Hack+ BA 2025, Track 2, sin premio; descripción única: "Most traditional secret knowledge has been passed down quietly through generations". Repo `github.com/DaroMacs/secret-knowledge-protocol` devolvió **HTTP 404** al leerlo hoy (2026-11-27). | [E] Funcionalidad **no verificable** (repo no accesible). No se puede afirmar diferencia ni similitud funcional. Tema: conocimiento tradicional, no obras de creadores para IA. |
| **Tessera** | [E] Raven: sin builds en `searchHackathonBuilds` ni proyecto en `searchProjects` (0 filas). README https://github.com/asagynbaev/Tessera (2026-11-27): librería .NET de identidad y cumplimiento con atestaciones y pruebas Bulletproof; adaptador Stellar que ancla raíces en Soroban (verificado en testnet según su README). | [E] **No es licenciamiento de contenido**: el README no menciona licencias, regalías ni datasets de IA. Adyacente (identidad/atestaciones). Posible componente futuro, no competidor. |
| **Neftwerk** | [E] Raven `scout.searchProjects`: https://stellarlight.xyz/project/neftwerk, Live, tipos NFT y RWA: "Blockchain platform for contemporary-art transactions and real-world-asset tokenization of artworks, including the MyPocket Gallery tool and the Neftwerk Protocol". | [E] Compraventa y tokenización de arte; no se encontró en la descripción nada sobre licencias de uso para IA. No se leyó su código/sitio. [H] Adyacente (Arte), no equivalente. |
| **Molotov** | [E] Raven `scout.searchHackathonBuilds`: https://dorahacks.io/buidl/46192, Stellar PULSO, sin premio, commit 2026-10-02, repo `github.com/BuenDia-Builders/molotov`, demo https://molotov-web.vercel.app/. Descripción: "integra exhibición, certificación, confianza y monetización, con coleccionistas e instituciones". | [E] Foco: exhibición/certificación/monetización para artistas y coleccionistas; la descripción no menciona IA ni consentimiento. [H] Adyacente; no se revisó repo ni demo. |
| Nova Registry SDK | [E] https://dorahacks.io/buidl/42617: "M2M IP registration using x402 payments and Soroban". | [E] Registro de PI máquina a máquina; la descripción no menciona consentimiento de creadores humanos. Sin lectura del código. |
| ArtChain-AI | [E] https://dorahacks.io/buidl/36253 (Scaffold Stellar): co-creación de arte, mint NFT y reparto de ingresos. | [E] Reparto/atribución entre co-creadores, no licenciamiento para IA. |
| Tipper, QuillTip | [E] stellarlight.xyz (Live): propinas y publicación con NFT. | Propinas, no licencias. |

Consultas Raven: 5 búsquedas por nombre, 2 temáticas y 4 por proyecto, en un único script (ver sección 6). `Tessera` y `Neftwerk` no devolvieron builds; `Tessera` tampoco proyecto.

### 2.2 Fuera de Stellar (Web2/Web3)

| Alternativa | Evidencia | Diferencia / lectura |
|---|---|---|
| **Human Native AI** (Web2, marketplace de licencias de datos para IA) | [E] WebSearch 2026-11-27: Fortune 2024-10-15 https://fortune.com/2024/10/15/human-native-ai-startup-building-marketplace-for-data-hires-veteran-google-execs-top-ip-lawyer/ ; SiliconAngle 2026-01-15 https://siliconangle.com/2026/01/15/cloudflare-buys-human-native-strengthen-licensed-data-access-ai-developers/ : marketplace de acuerdos de licencia (revenue share, suscripción, pago por uso), con comisión por acuerdo; **adquirida por Cloudflare en enero 2026**. | Es el equivalente **comercial** más fuerte. Intermediario centralizado y de curaduría; no se verificó si ofrece recibo público on-chain. [H] HumanMade compite en transparencia/verificabilidad pública y en no depender de un intermediario, no en alcance de mercado. Tampoco afirmar superioridad. |
| **Created by Humans** | [E] TechCrunch 2024-06-25 (titular): "Created by Humans helps authors license their creative work to AI models". | Licencias de autores a IA, Web2. Detalle no leído. |
| **Spawning (Have I Been Trained / Do Not Train Registry)** | [E] Búsqueda 2026-11-27 (Spawning Substack, Open Future): registro de opt-out consumido por API en el momento del scraping; el opt-out es prospectivo y la verificación de identidad del solicitante es criticada. | Es **opt-out, no licencia con pago**. Es complementario: HumanMade registra consentimiento y licencia con precio, no solo negativa. Limitación común: nadie obliga al scraper a consultar el registro. |
| **Story Protocol** (otra cadena) | [E] Docs https://docs.story.foundation/concepts/programmable-ip-license/overview (vía búsqueda 2026-11-27; la lectura directa falló por certificado vencido): PIL = marco legal con parámetros mapeados on-chain (uso comercial, derivados, `commercialRevShare`), licencias como tokens ERC-721, Royalty Module; presets Non-Commercial Social Remixing, Commercial Use, Commercial Remix. | Es el equivalente **conceptual** más cercano en Web3 (IP programable y regalías). No es Stellar y está orientado a derivados/remix; no se verificó su soporte de prueba de aceptación de versión concreta. [R] Citarlo en el pitch como prior art y diferenciar por: Stellar, UX de consentimiento simple para creadores, pago en activo estable/testnet, foco regional. |

No se investigaron: Content Credentials/C2PA, Kobalt/otros colectivos de gestión, Liccium, Numbers Protocol, Ocean Protocol. **[H]** Existen; no aportan información que cambie el veredicto hoy. Mencionarlos como "no analizados".

## 3. Tabla de diferenciación (HumanMade P0 vs lo verificado)

| Capacidad | HumanMade P0 | Soundstake (README) | Story PIL | Human Native |
|---|---|---|---|---|
| Declaración de derechos y consentimiento del creador | Sí (P0) | No mencionado | Parámetros de licencia; no se verificó declaración de derechos | No verificado |
| Condiciones versionadas + comprador acepta versión concreta (hash) | Sí (P0) | No mencionado | No verificado | No verificado |
| Pago y registro de licencia en la misma transacción | Sí (diseño P0, [H] a confirmar por arquitectura) | No: pago verificado fuera del contrato, luego `record_license` | Mint de license token con fee | Off-chain |
| Stellar Testnet | Sí | Sí (testnet por defecto) | No | No |
| Prueba de autoría humana | **No** (un hash no prueba autoría) | No mencionado | No | No verificado |
| Splits entre colaboradores | P1 | No mencionado | Sí (royalty module) | No verificado |

## 4. Bases oficiales del hackathon

**Fuente:** https://sincoordenada-argentina.netlify.app/ . **Carga incompleta**: la página pesa 894.647 caracteres (mayormente datos base64). Se leyeron vía WebFetch (resumen del modelo, citas ≤125 caracteres) los tramos 0–100.000 (encabezado), 800.000–894.647 (reto, premios, criterios, programa, ejes, inscripción, FAQ) y 850.000+ (FAQ); los tramos 100.000–200.000 y 700.000–800.000 eran base64 sin texto, y 200.000–700.000 no se leyó. La FAQ aparece truncada (5 preguntas). **No hay bases/reglamento en PDF confirmadas.** Una búsqueda web sobre el evento no devolvió resultados relevantes.

**Confirmado (en la página, 2026-11-27):**
- Nombre en la página: "Hackathon FLAT 2026 · Edición virtual · BAF × Stellar", 26 al 28 de noviembre; "se abre a toda Argentina". (Nota: el nombre difiere de "Sin Coordenadas 2026" usado internamente; la URL contiene "sincoordenada".)
- Reto: "Construir en equipo una app que funcione, que haga algo real en Stellar y que alguien de afuera ya haya probado." (cita acortada por la herramienta; texto exacto no garantizado)
- Equipos de 2 a 5 personas.
- Entrega **en Apex** hasta el sábado 28 de noviembre, 23:59 hora de Argentina (FAQ).
- Criterios, 25% cada uno: I. Problema real; II. Conexión con los ejes; III. Producto y validación; IV. Ejecución técnica.
- Desempate: mejor puntaje en ejecución técnica; si persiste, producto y validación. Un juez que mentoreó a un equipo no lo puntúa.
- Premios: 1.º 500 USDC, 2.º 300 USDC; posible apoyo de BAF, Instawards, Stellar Community Fund.
- Ejes: I Arte (ejemplos: "pagos directos en USDC a artistas, regalías automáticas en reventas, certificados de autoría"), II Memoria, III Territorio. El proyecto debe conectar con al menos uno.
- Programa: jueves 26 despegue; viernes 27 construcción y mentorías; sábado 28 cierre con validación con usuarios y entrega final. Inscripción obligatoria.

**No encontrado en las partes leídas (no asumir):** requisito explícito de testnet vs mainnet, repositorio público, video, demo en vivo, formato de entrega en Apex, reglas sobre uso de IA o código previo, política de prior art.

**Interpretaciones [H]:**
- "Algo real en Stellar" probablemente se satisface con transacciones en Testnet verificables en Stellar Expert; **no está confirmado** que testnet baste. Verificar con mentores/organizadores hoy.
- "Alguien de afuera ya lo probó" exige evidencia de al menos un tester externo al equipo (II y III de los criterios).

**Recomendaciones [R]:**
- Preguntar hoy en el grupo de WhatsApp oficial: testnet vs mainnet, entregables exactos en Apex (repo, video, demo).
- Preparar por defecto: repo público con README, demo desplegada, video corto (2–3 min), hashes de tx de testnet, registro de al menos una prueba con persona externa (nombre o iniciales, fecha, feedback).
- Escribir el pitch contra los 4 criterios (25% cada uno): problema real (creadores vs IA), conexión con Arte (certificados de autoría, pagos directos), producto/validación (tester externo), ejecución técnica (flujo end-to-end estable).

## 5. Limitaciones de este análisis
- Solo README de Soundstake y Tessera; no código de contratos. Heritage Protocol no accesible. Neftwerk, Molotov, Nova Registry, Created by Humans: solo descripciones resumidas.
- Story Protocol: lectura directa falló; datos vía resultados de búsqueda de su documentación.
- Cobertura Web2/Web3 parcial (ver 2.2, "no analizados").
- La aceptación de una versión concreta de términos como diferenciador es **[H]** de diseño; ningún competidor la documenta en las fuentes leídas, lo cual no prueba que no la tengan.

## 6. Consultas realmente ejecutadas
**Raven** (`search` x2 para ids; `execute` x1): `scout.searchHackathonBuilds` (q = Soundstake, Heritage Protocol, Tessera, Neftwerk, Molotov, modo keyword, limit 4; y q = "license registry creators AI consent", hybrid, limit 6); `scout.searchProjects` (q = Neftwerk, Molotov, Tessera, Soundstake, y "IP licensing royalties creators", vista compact). Todas ok; 4 con caveat (no-rows o semántico).
**Web:** WebFetch del sitio del hackathon (offsets 0, 100.000, 700.000, 800.000, 850.000; la FAQ aparece truncada); WebFetch de README Soundstake y Tessera; WebFetch fallido: repo Heritage (404), docs Story (certificado vencido); WebSearch: bases del hackathon (sin resultados relevantes), Human Native/Story/Spawning, Spawning, Story PIL.
