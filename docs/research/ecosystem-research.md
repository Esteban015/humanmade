# Investigación de ecosistema: Sin Coordenadas 2026 (Arte · Memoria · Territorio)

> **Fecha de la investigación:** 2026-11-27 (las consultas a Raven se ejecutaron entre las 03:43 y las 03:45 UTC)
> **Herramienta principal:** Stellar Raven MCP (`search` + `execute`), que combina las fuentes `scout` (stellarlight.xyz: directorio, repos, builds de hackathons en DoraHacks), `lumenloop` (directorio, propuestas SCF, contenido editorial), `stellarDocs` (developers.stellar.org) y `stellarOrg` (stellar.org).
> **Alcance:** investigación y selección de producto. No incluye código de producto ni smart contracts.

---

## 0. Resumen ejecutivo

| # | Idea | Veredicto | Motivo principal |
|---|------|-----------|------------------|
| 1 | **HumanMade**: licencias de obras humanas para IA | **GO** | Existen piezas sueltas (marketplaces de datos x402, Soundstake, AgentSense, HumanVouch), pero no encontramos un registro de licencias de obras humanas para IA con pagos verificables. |
| 2 | **WisdomMarket**: conocimientos tradicionales | **GO** (con salvaguardas) | Solo encontramos un prototipo de hackathon (Heritage Protocol, BA 2025) sin producto vivo. Riesgo ético y legal alto (consentimiento previo, Protocolo de Nagoya). |
| 3 | **LinguaFund**: lenguas minoritarias | **PIVOT** | No encontramos competidores, pero la donación por sí sola tiene poca tracción. Proponemos reformularla como licenciamiento de corpus de lenguas con pocos recursos para laboratorios de IA. |
| 4 | **StageShare**: reparto de ingresos de eventos | **NO-GO** | SoroSplits (financiado por SCF, hoy inactivo y open source), Tipper, la propuesta SCF "Revenue Distribution Rails" y varios prototipos de ticketing ya cubren el núcleo. |
| 5 | **CircularPay**: incentivos al reciclaje | **NO-GO** | TrustedPlastic está vivo y financiado por SCF. Además hay ByeSiduos (ganador), T2T, Ecova, EcoTracer y Resilin. |
| 6 | **ArtRescue**: restauración por hitos | **PIVOT** | El mecanismo (crowdfunding con hitos y escrow) ya es commodity: Juntta, Boundless, Trustless Work, Plink. Solo el vertical es nuevo. |
| 7 | **SkillBridge**: becas por hitos | **NO-GO** | Stellarbeca, CALCY/EduChain, DeGrant, UniProof y E4C, más la infraestructura de Boundless, GrantFox y Trustless Work. |
| 8 | **ImpactBond**: financiamiento por resultados | **NO-GO** | Juntta, Trustless Work, Witness, Pact, Trace, TrustBid, Aesterial, Idunu y Providencia Onchain. |

**Top 3 recomendado:** (1) HumanMade, (2) LinguaFund reformulada como "LinguaData", (3) WisdomMarket. Las tres comparten la misma base (registro de consentimiento y licencia, pago verificable y reparto automático). Por eso **recomendamos construir HumanMade como plataforma y presentar Lengua y Saberes como verticales de demo**: así una sola base cubre los tracks Arte y Memoria.

**Tres ideas originales nuevas:** *Testimonio* (Memoria), *Reventa Justa* (Arte) y *Guardianes* (Territorio). Ver la sección 5.

> ⚠️ **Advertencia metodológica:** que Raven no devuelva resultados **no prueba que la idea sea original**. Raven indexa el directorio de stellarlight/lumenloop, las submissions de DoraHacks y algunos eventos curados. No cubre hackathons fuera de DoraHacks sin curar, repos privados, proyectos en otras cadenas ni productos Web2. Varias consultas semánticas devolvieron el caveat `unverified-match` y la búsqueda de builds tiene un *reranker* que descarta resultados con puntaje < 0.45. Los vacíos se informan como "no encontrado en Raven", nunca como "no existe".

> ℹ️ **Sobre la hackathon:** Raven no indexa "Sin Coordenadas" (`scout.getHackathons({q:"Sin Coordenadas"})` devolvió 0 filas y `stellarOrg.search_site` dio `soft-empty`). Sí registra que **Blockchain Acceleration Foundation** (posiblemente la "BAF" organizadora) hizo la *Stellar GIVE Hackathon Argentina 2025* (10 al 14 de agosto de 2025, tracks "Experiencia del Donante", "Infraestructura y Administración" y "Experiencia del Beneficiario"; https://dorahacks.io/hackathon/give-hackathon-argentina/detail). Raven no tiene cargados los ganadores. Las bases y criterios de Sin Coordenadas hay que confirmarlos con la fuente oficial.

---

## 1. Metodología y consultas a Raven

### 1.1 Operaciones usadas (ids exactos)

| Operación | Fuente | Para qué |
|---|---|---|
| `scout.searchProjects` | stellarlight.xyz | Directorio de proyectos: productos activos e inactivos, estado, financiamiento SCF |
| `scout.searchHackathonBuilds` | DoraHacks y eventos curados | Prototipos de hackathons (prior art) |
| `scout.hackathonBrief` | stellarlight | Validación de la idea: competidores, prior art y repos para arrancar |
| `scout.getHackathons` / `scout.getHackathon` | stellarlight | Hackathons de BAF, Argentina y Sin Coordenadas |
| `scout.searchRepos` | stellarlight | Repos sueltos |
| `lumenloop.search_content_semantic` | lumenloop | Propuestas SCF, artículos e investigación (semántico) |
| `stellarDocs.search_docs` | developers.stellar.org | Componentes reutilizables |
| `stellarOrg.search_site` | stellar.org | Información oficial de la hackathon |

### 1.2 Consultas realizadas

En cada idea se corrieron **dos formulaciones** distintas, con terminología alternativa para encontrar equivalentes funcionales. Cada formulación pasó por tres fuentes: `searchProjects` (limit 6, compact), `searchHackathonBuilds` (limit 6–7, hybrid) y `search_content_semantic` (types `scf_submissions`, limit 5).

| Idea | Consulta A | Consulta B | Consultas extra |
|---|---|---|---|
| HumanMade | "AI training data licensing creators" | "content provenance royalties AI" | `hackathonBrief("AI training licensing of human-made creative works with verifiable royalties")`; builds: "AI consent opt-out registry creators", "dataset marketplace licensing", "content credentials C2PA provenance hash"; semántica general: "AI training data licensing human creators consent payments" |
| WisdomMarket | "traditional knowledge indigenous community royalties" | "collective licensing cultural heritage" | `hackathonBrief("community-consented licensing of traditional knowledge with royalty distribution")` |
| LinguaFund | "endangered language preservation contributions" | "indigenous language audio dataset rewards" | `hackathonBrief("language preservation fund paying verified speaker contributions")`; builds: "translation crowdsourcing rewards"; semántica: "indigenous language preservation" |
| StageShare | "event ticket revenue split artists venue" | "royalty split payments musicians" | builds: "musician live performance payout" |
| CircularPay | "recycling incentives verified collection" | "waste plastic recovery rewards" | — |
| ArtRescue | "art restoration crowdfunding milestones" | "heritage restoration funding escrow" | — |
| SkillBridge | "scholarship milestone disbursement students" | "education grants conditional payments" | — |
| ImpactBond | "impact bond outcome-based funding" | "milestone escrow community projects verified results" | — |
| Ideas nuevas | "oral history archive memory", "collective memory testimonies archive", "testimony witness archive human rights" | "artist resale royalty physical artwork secondary sale", "certificate of authenticity physical art provenance" | "land rights territory community mapping", "community rangers conservation stewardship payments geolocation", "geolocated proof of presence cultural route", "community fund tourism residents govern", "street art muralist royalties" |
| Detalle de competidores | `searchProjects` exacto: sorosplits, trustless-work, juntta, trustedplastic, boundless-bounties, grantfox, litemint, irl, providencia-onchain, idunu, b4b, stellar-disbursement-platform-sdp, the-signal, answerly | `searchHackathonBuilds` (mode keyword): Heritage Protocol, BioLicensing, HumanVouch, Permamuseum, ByeSiduos, Stellarbeca, Witness, AgentSense, Credence, Protocolo Raíz, T2T, Soundstake | `stellarDocs.search_docs`: "Stellar Disbursement Platform", "x402 agent payments", "passkey smart wallet", "Stellar Asset Contract SEP-41 token interface" |

**Total aproximado:** unas 100 llamadas a servicios en 8 scripts `execute`. Ninguna terminó en `error`, una dio `soft-empty` (stellarOrg) y muchas resultados semánticos llevaron el caveat `unverified-match`.

---

## 2. Análisis por idea

Leyenda de similitud funcional: **Alta** = resuelve el mismo problema con el mismo mecanismo; **Media** = mismo mecanismo en otro vertical, o mismo vertical con otro mecanismo; **Baja** = adyacente.

### 2.1 HumanMade: licenciamiento de obras humanas para IA

**Competidores y equivalentes encontrados**

| Nombre | URL / repo | Estado | Funcionalidad | Similitud |
|---|---|---|---|---|
| Soundstake | https://dorahacks.io/buidl/42806 · https://github.com/rtomas/soundstake | Prototipo (Stellar Hacks: Agents) | Marketplace de licencias musicales: el músico registra la canción en Soroban y cobra en USDC vía x402 | **Media-Alta** (solo música, no está orientado a entrenamiento de IA ni a probar autoría humana) |
| AgentSense | https://dorahacks.io/buidl/42811 · https://github.com/mallikaakash/AgentSense | Prototipo (Agents, último commit 2026-04-13) | Los publishers cobran USDC cuando un agente de IA consulta su contenido, más anuncios | **Media** (pago por consulta, sin licencia de entrenamiento) |
| HumanVouch | https://dorahacks.io/buidl/46241 · https://github.com/0xjesus/humanvouch | Prototipo (Real-World ZK, último commit 2026-06-30) | Un humano único y verificado avala contenido de forma anónima con prueba ZK | **Media** (cubre la parte de autoría humana, sin licencias ni pagos) |
| BioLicensing | https://github.com/Team-hackmeridian-2026/Hackmeridian2026 | Prototipo (HackMeridian 2026, commit 2026-11-26) | Licencias de patentes universitarias en EURC, desembolso por hitos, regalías automáticas | **Baja-Media** (otro vertical, mismo patrón de licencia y regalía) |
| Datavend / Programmable Data Exchange / Agentic Stellar / Zap402 / Stellar Agent Gateway | github.com/comzzy-comzzy/datavend · github.com/AltndrekBurk/Programmable-Data-Exchange-PDE- · github.com/WuodOdhis/agentic_stellar · github.com/klarqqs/zap402 · github.com/big14way/stellar-agent-gateway | Prototipos (Agents) | Agentes que compran y venden datos o APIs con x402 | **Baja** (infraestructura de pago, no derechos de autor) |
| Nova Registry SDK | https://github.com/NOVA-REGISTRY-AGENT/nova-backend | Prototipo (Agents) | Registro de PI máquina a máquina con pagos x402 | **Media** (registro de PI, sin foco en creadores humanos) |
| Provenance | https://github.com/nimrid/Provenance | Prototipo (Real-World ZK) | Ancla un evento de autenticación física realizado por un experto | Baja |
| ApiCharge, ML & AI (propuesta SCF) | lumenloop (scf_submissions) | Propuesta SCF | Monetización de modelos de ML mediante APIs de pago por llamada | Baja |
| Tessera | github.com/asagynbaev/Tessera | Repo comunitario activo (18★), señalado por `hackathonBrief` | No verificado en esta sesión | Por verificar |

`hackathonBrief` informó `matchMode: "weak"`: *"no directory project matched enough of the idea's own words: we found nothing close, which is not evidence that none exists"*.

**Diferenciación real**
- Un **registro de licencias "human-made"** con términos legibles por máquinas (por ejemplo `train: deny | allow@price`, `inference-RAG: allow@price`, `attribution: required`) anclado en Stellar. Ningún competidor combina licencia de entrenamiento con prueba de autoría humana.
- **Pago verificable al creador** con x402 o MPP en cada ingesta o consulta, o con licencias por lote para datasets, y reparto automático entre coautores.
- Un **recibo on-chain de licencia** que el laboratorio de IA puede mostrar como evidencia de cumplimiento (EU AI Act, transparencia de datos de entrenamiento). Ese es el gancho B2B.
- Puede apoyarse en HumanVouch o zkSybil para la parte de "humano verificado" en vez de reinventarla.

**Componentes de Stellar reutilizables:** USDC como SAC/SEP-41; x402 y MPP (https://developers.stellar.org/docs/build/agentic-payments/x402/seller-and-agent-guide); smart wallets con passkeys para creadores no cripto (https://developers.stellar.org/docs/build/guides/contract-accounts/smart-wallets); patrones de reparto de SoroSplits (https://github.com/findolor/sorosplits); fee sponsorship (https://developers.stellar.org/docs/build/guides/transactions/fee-sponsorship); patrones de prueba de humanidad de HumanVouch o zkSybil.

**Utilidad real de blockchain: alta.** El registro público e inmutable de licencias y pagos funciona como evidencia ante terceros. Permite micropagos globales a creadores de cualquier país con costo casi nulo, x402 permite que los agentes paguen solos, y el contrato reparte entre coautores sin intermediario.

**MVP en menos de 24 h**
1. Contrato `LicenseRegistry`: `register(work_hash, terms, splits[])` y `license(work_hash, licensee, scope)` con pago en USDC y reparto por splits. Emite un evento que sirve de recibo.
2. Front: el creador sube la obra, se calcula el hash local, elige términos, firma con passkey y obtiene un "sello HumanMade" con su ID.
3. Endpoint x402 de demo: un "crawler de IA" pide la obra, recibe un 402, paga y recibe el contenido más el recibo de licencia.
4. Panel del creador con licencias vendidas e ingresos.

**Potencial comercial:** comisión del 5–10 % por licencia, suscripción B2B de cumplimiento para laboratorios y plataformas, y API de verificación de licencias. Escala internacional alta porque el problema (IA y derechos de autor) es global y está regulado en la UE y en debate en EE. UU. Riesgos: lograr que los laboratorios lo adopten (hay que empezar por plataformas y bancos de imágenes que vendan datasets licenciados) y la validez legal de la licencia.

**Veredicto: GO.**

---

### 2.2 WisdomMarket: licenciamiento colectivo de conocimientos tradicionales

**Competidores y equivalentes encontrados**

| Nombre | URL / repo | Estado | Funcionalidad | Similitud |
|---|---|---|---|---|
| Heritage Protocol | https://dorahacks.io/buidl/36734 · https://github.com/DaroMacs/secret-knowledge-protocol | Prototipo (Stellar Hack+ Buenos Aires 2025, Track 2: Stellar Genesis). No ganó. Sin fecha de último commit en Raven | "Most traditional secret knowledge has been passed down quietly through generations". Protocolo para conocimiento tradicional secreto | **Media-Alta** (mismo tema; los detalles funcionales no se verificaron) |
| Protocolo Raíz | https://dorahacks.io/buidl/46112 · https://github.com/JuanWimmin/Protocolo_Raiz | Prototipo (Stellar PULSO, commit 2026-11-07) | Desvía el 2 % de cada pago turístico a un fondo comunitario gobernado on-chain por los residentes | Baja-Media (gobernanza comunitaria de valor cultural y territorial) |
| Raíz Cultural / Casa Tlacuatzin | github.com/Apo1231/Hackathon-Stellar-2025 · github.com/rtorres-star/CasaTlacuatzinContract | Prototipos (Hackathon Stellar México 2025) | Conectan turistas con artesanos; certifican autenticidad | Baja |
| BioLicensing | ver 2.1 | Prototipo | Licencias con regalías automáticas | Baja-Media |
| Komunitin (SCF) | lumenloop | Propuesta SCF | Pagos para monedas locales comunitarias | Baja |

No encontramos ningún producto vivo en el directorio que licencie conocimiento tradicional.

**Diferenciación real:** **Consentimiento Libre, Previo e Informado (CLPI/FPIC)** como primitiva on-chain. La licencia solo existe si la firma un **multisig de autoridades comunitarias** (Stellar tiene multisig nativo con umbrales). Los términos son revocables, el uso puede quedar limitado por ámbito (investigación, comercial, IA) y el **fondo comunitario** recibe las regalías, que se redistribuyen según reglas de la comunidad. El conocimiento nunca se publica on-chain, solo su hash y metadatos mínimos. El encaje con el Protocolo de Nagoya (acceso y participación en los beneficios) es el argumento internacional.

**Componentes reutilizables:** multisig nativo de cuentas Stellar y umbrales; SAC y USDC; reparto tipo SoroSplits; Stellar Disbursement Platform para pagos masivos a miembros (https://developers.stellar.org/docs/platforms/stellar-disbursement-platform); anchors y SEP-24 para salida a moneda local.

**Utilidad de blockchain: alta.** La comunidad necesita un registro neutral, que no controle ninguna empresa, de quién autorizó qué y cuándo, y de qué se pagó. El multisig refleja la gobernanza colectiva.

**MVP en menos de 24 h:** contrato `CommunityLicense` con `propose(asset_hash, licensee, scope, price)`, `approve()` por N de M guardianes y `pay()` que distribuye a la tesorería comunitaria y a quienes aportaron el conocimiento. UI con un caso ficticio (receta medicinal o patrón textil) y un explorador de licencias públicas.

**Comercial y escala:** clientes posibles en farmacéutica, cosmética, moda y laboratorios de IA. Hay demanda regulatoria (Nagoya, la nueva normativa de la OMPI sobre recursos genéticos y conocimientos tradicionales asociados). Las ventas son lentas y requieren alianzas con ONG y organizaciones indígenas. **Riesgo ético alto:** la demo no debe usar conocimientos reales sin consentimiento.

**Veredicto: GO**, con salvaguardas y narrativa cuidada. Muy alineada con el track Memoria.

---

### 2.3 LinguaFund: preservación de lenguas minoritarias

**Competidores y equivalentes encontrados**

| Nombre | URL | Estado | Funcionalidad | Similitud |
|---|---|---|---|---|
| B4B | https://b4b.app/ · https://stellarlight.xyz/project/b4b | **Inactivo** | Recompensaba a creadores por traducir conceptos Web3 | Baja-Media (contribuciones lingüísticas recompensadas) |
| Answerly | https://answerly.app/ · https://github.com/answerly-app | Live en el directorio, pero el último commit es de 2022-07-08 | Propiedad y recompensas por respuestas de calidad | Baja |
| Haciendo Stellar, The Starship Soroban y otros (SCF) | lumenloop | Propuestas SCF | Educación en idiomas locales sobre Stellar | Baja (no preservan lenguas) |

`hackathonBrief` informó `matchMode: "weak"`, `builds: []` y `buildsBelowEvidenceRule: 5`. Las consultas "indigenous language audio dataset rewards" y "translation crowdsourcing rewards" no devolvieron builds en Raven. **Este es el espacio menos poblado de los ocho**, aunque fuera de Stellar existen iniciativas Web2 conocidas (Mozilla Common Voice, Endangered Languages Project) que no se investigaron con Raven.

**Problema:** un fondo de donaciones por sí solo tiene poca tracción comercial y la verificación de contribuciones es difícil.

**Pivot propuesto, "LinguaData":** un **corpus licenciado de lenguas con pocos recursos**. Los hablantes graban y transcriben, validadores de la comunidad aprueban (pago por contribución verificada) y el corpus se **licencia a laboratorios de IA y empresas de traducción y voz** con regalías recurrentes para la comunidad y los hablantes. Usa la misma base que HumanMade.

**Componentes:** SDP para pagar en lote a contribuyentes; USDC; x402 o licencias por lote; passkeys; anchors para cobrar en moneda local.

**Utilidad de blockchain: media-alta** con el pivot (procedencia del dato, consentimiento y regalías trazables a miles de microcontribuyentes de distintos países) y **media** sin él.

**MVP en menos de 24 h:** app web para grabar una frase, calcular su hash y registrar la contribución; un validador aprueba y se dispara el pago en USDC de testnet; un laboratorio compra la licencia del dataset y el contrato reparte entre todos los contribuyentes en proporción a lo aprobado.

**Comercial:** los datos de lenguas con pocos recursos son escasos y valiosos para la IA. Alcance internacional: unas 7.000 lenguas, buena parte en riesgo.

**Veredicto: PIVOT** a LinguaData (vertical de HumanMade).

---

### 2.4 StageShare: distribución de ingresos de eventos culturales

| Nombre | URL / repo | Estado | Funcionalidad | Similitud |
|---|---|---|---|---|
| **SoroSplits** | https://sorosplits.xyz/ · https://github.com/findolor/sorosplits · https://stellarlight.xyz/project/sorosplits | **Inactivo** (última actividad 2024-10-20). Financiado por SCF con USD 153.700 | Contratos e interfaces para reparto automático y transparente de ingresos entre varias partes | **Alta** (es el núcleo de StageShare) |
| "Revenue Distribution Rails on Stellar" | lumenloop (scf_submissions) | Propuesta SCF | Rieles de distribución de ingresos | Alta |
| Tipper | https://stellarlight.xyz/project/tipper | Live | Propinas en USDC para creadores, con la propuesta SCF "Creator Revenue Flywheel" | Media |
| TicketReal | https://github.com/jorgecarvallo/ticketreal | Prototipo **ganador** (Build on Stellar Chile Ideatón) | Venta de tickets controlando la reventa | Media |
| TokenTicket / Twin Ticket | github.com/Ztellar/token-ticket-stellar · (Twin Ticket sin repo) | Prototipos | Tickets NFT antifraude y coleccionables | Media |
| IRL | https://irl.energy/ · https://github.com/hurley87/refraction | Live, SCF USD 137.000 | Capa de lealtad para la cultura (marcas y venues) | Baja-Media |
| payBeam / Splito | github.com/orgs/payBeam · stellarlight.xyz/project/splito | Prototipo / Live | Dividir pagos | Media |
| Music Meets Smart Contracts (SCF) | lumenloop | Propuesta SCF | Fans que invierten en artistas | Baja |

**Diferenciación posible:** solo el vertical (liquidación posterior al evento con gastos variables, adelantos y retenciones fiscales locales). Es débil frente a un SoroSplits open source que puede reutilizarse.
**Utilidad de blockchain:** media (los splits son útiles, pero un Excel con transferencias bancarias resuelve el 80 % del problema).
**Si se hiciera, MVP:** fork de los contratos de SoroSplits más venta de tickets en USDC y liquidación automática al cerrar el evento.
**Veredicto: NO-GO** como producto independiente. **Sí conviene reutilizar SoroSplits** como componente en las ideas del top 3.

---

### 2.5 CircularPay: incentivos al reciclaje verificable

| Nombre | URL / repo | Estado | Funcionalidad | Similitud |
|---|---|---|---|---|
| **TrustedPlastic** | https://stellarlight.xyz/project/trustedplastic | **Live**, SCF USD 49.800 | Recolección de residuos plásticos con transparencia | **Alta** |
| ByeSiduos | https://dorahacks.io/buidl/34078 · github.com/alex0tico | Prototipo **ganador** (LATAM Ideathon 2, Track Universitario) | Tokeniza pilas y registra su ciclo de vida, con recompensas verdes por devolverlas | **Alta** |
| T2T | https://dorahacks.io/buidl/39419 · github.com/Koket-al/T2T-Technologies | Prototipo (Chile Ideatón, 2026-09) | Cada botella se convierte en dinero digital y en historial crediticio | Alta |
| EcoTracer | github.com/AngelMUGIWARA/EcocChain | Prototipo (Hack+ Alebrije CDMX 2026) | Trazabilidad de residuos | Media-Alta |
| Ecova / Resilin | (sin repo) | Prototipos (Road to Meridian) | Reciclaje con incentivos | Alta |
| Stellarcarbon (SCF) | lumenloop | Propuesta SCF | Compensación de carbono basada en la naturaleza | Baja |

**Veredicto: NO-GO.** Ya hay un producto vivo financiado por SCF y al menos cinco prototipos, uno de ellos ganador. Además, el encaje con Arte, Memoria o Territorio es débil.

---

### 2.6 ArtRescue: restauración artística por hitos

| Nombre | URL / repo | Estado | Funcionalidad | Similitud |
|---|---|---|---|---|
| **Juntta** | https://juntta.org/ · https://stellarlight.xyz/project/juntta | Live, SCF USD 48.000 | Crowdfunding transparente con liberación de fondos por hitos | **Alta en el mecanismo** |
| Boundless | https://boundlessfi.xyz/ · https://github.com/boundlessfi | Live (actividad 2026-11-19) | Crowdfunding, grants y hackathons con hitos | Alta en el mecanismo |
| Trustless Work | https://trustlesswork.com/ · https://github.com/trustless-work | Live (actividad 2026-11-18), SCF USD 150.000 | Escrow como servicio en Soroban (hitos, disputas) | **Componente reutilizable** |
| Plink | (sin repo) | Prototipo **ganador** (Stellar Pro Hackathon, Istanbul) | Links de crowdfunding hacia escrow Soroban con liberación condicionada | Alta |
| NovaFund / Impuls(ar) | github.com/0xDarioSanchez/NovaFund · github.com/fedeesti/baf-crowdfunding-contract | Prototipos (GIVE Argentina 2025, la hackathon de BAF) | Crowdfunding confiable | Alta |
| Permamuseum | https://dorahacks.io/buidl/33742 · github.com/wrever/permamuseum | Prototipo (LATAM Ideathon 2, commit 2025-09-29) | Preservación de la cultura y democratización del arte | Media (vertical patrimonio) |
| "Funding Human Creativity" (SCF) | lumenloop | Propuesta SCF | Match funding para arte y ciencia | Media |

**Pivot sugerido:** dejar el crowdfunding genérico. Por ejemplo, **"pasaporte de conservación"**: un registro on-chain de cada intervención sobre una obra (diagnóstico, hitos atestados por conservador matriculado, fotos con hash), útil para aseguradoras, museos y procedencia. El financiamiento por hitos se resuelve integrando Trustless Work.
**Veredicto: PIVOT.**

---

### 2.7 SkillBridge: becas por hitos

| Nombre | URL / repo | Estado | Funcionalidad | Similitud |
|---|---|---|---|---|
| Stellarbeca | https://dorahacks.io/buidl/30727 · github.com/bellujrb/stellarbeca | Prototipo (Road to Meridian, 2025-08) | Transparencia y trazabilidad de becas científicas | **Alta** |
| CALCY (EduChain Scholarships) | github.com/HarshKochar9008/Calcy | Prototipo (Build On Stellar National Bounty) | Becas y microfinanzas con blockchain | **Alta** |
| DeGrant | github.com/ElChavoDelBronx/Hackathon_Proyecto | Prototipo (México 2025) | Becas | Alta |
| UniProof | github.com/adetorojeremiahfadesayo/Uniproof | Prototipo (Real-World ZK) | Elegibilidad para becas con ZK | Media |
| E4C (Payments and credential) | github.com/Pabloonchain/E4C_Pulso | Prototipo (PULSO) | Incentivos y pagos contra la deserción escolar | Media-Alta |
| Soroban Community Treasury DAO (microbecas) | (sin repo) | Prototipo (Road to Meridian) | Tesorería DAO de microbecas transfronterizas | Alta |
| GrantFox / Boundless / Trustless Work | grantfox.xyz · boundlessfi.xyz · trustlesswork.com | Live | Financiamiento por hitos | Alta en el mecanismo |

**Veredicto: NO-GO.** Además está fuera de los tracks.

---

### 2.8 ImpactBond: financiamiento condicionado a resultados

| Nombre | URL / repo | Estado | Funcionalidad | Similitud |
|---|---|---|---|---|
| Witness | github.com/fabian416/witness | Prototipo (HackMeridian 2026, commit 2026-10-26) | "Proof before payment": el escrow libera solo con verificadores enchufables | **Alta** |
| Pact | github.com/foundermafstat/pact | Prototipo (Real-World ZK) | Financiamiento por hitos con pruebas ZK | Alta |
| Trustless Work / Juntta / Boundless | ver arriba | Live | Escrow y crowdfunding por hitos | Alta |
| Providencia Onchain | https://viio.me/ · https://github.com/ITRMachines/viio_poc | Live, SCF USD 37.500 | Transparencia de inversiones en conservación en la isla Providencia (Colombia) vía SDP | Media-Alta |
| Idunu | https://idunu.org/ | Live, SCF USD 30.000 | Recaudación y distribución para ONG de alto impacto | Media |
| Aesterial Impact Protocol / Trace / TrustBid / TrulyLedger / Bimex / ImpactPools | github.com/blastonyz/ong-pulso · github.com/Trace-org · github.com/TrustBid/Web3 · (s/r) · github.com/David1984TK/Bimex · github.com/deepugami/ImpactPools | Prototipos | Coordinación y trazabilidad de fondos de impacto | Alta |

**Veredicto: NO-GO.**

---

## 3. Matriz comparativa (1–10)

| Idea | Originalidad | Impacto | Potencial comercial | Utilidad de Stellar | Viabilidad técnica (24 h) | **Total /50** | Veredicto |
|---|---|---|---|---|---|---|---|
| HumanMade | 8 | 8 | 9 | 9 | 8 | **42** | GO |
| LinguaFund → LinguaData | 9 | 8 | 7 | 8 | 8 | **40** | PIVOT |
| WisdomMarket | 8 | 9 | 6 | 8 | 7 | **38** | GO |
| ArtRescue → pasaporte de conservación | 6 | 6 | 5 | 6 | 8 | **31** | PIVOT |
| StageShare | 3 | 6 | 6 | 6 | 9 | **30** | NO-GO |
| ImpactBond | 2 | 7 | 5 | 7 | 8 | **29** | NO-GO |
| CircularPay | 2 | 7 | 5 | 6 | 8 | **28** | NO-GO |
| SkillBridge | 2 | 6 | 4 | 6 | 9 | **27** | NO-GO |

*Criterios:* **Originalidad**, inversa a la densidad de competidores en Raven; **Impacto**, social y cultural; **Potencial comercial**, quién paga y cuánto; **Utilidad de Stellar**, si blockchain es necesaria o accesoria y si aprovecha micropagos globales, USDC, x402, multisig o SDP; **Viabilidad técnica**, si un MVP demostrable cabe en 24 h.

---

## 4. Selección: Top 3

1. **HumanMade (42/50, GO).** El problema es global y urgente (IA y derechos de autor), tiene comprador B2B identificable y usa lo más nuevo del stack de Stellar (x402 y MPP para agentes). Encaja con el track **Arte**.
2. **LinguaData, el pivot de LinguaFund (40/50).** Es el espacio menos poblado y el que tiene la historia más fuerte para **Memoria**. Comparte la base con HumanMade.
3. **WisdomMarket (38/50, GO).** Tiene la diferenciación más clara (CLPI con multisig comunitario) y encaja con **Memoria** y **Territorio**. El riesgo ético se mitiga con datos ficticios y un diseño que no expone el conocimiento.

**Recomendación de producto:** construir **una sola plataforma, "HumanMade"**, con un registro de consentimiento y licencia, pago verificable (x402 o USDC) y reparto automático, y mostrar en la demo tres tipos de "titular":
- un **creador individual** (ilustradora → Arte);
- una **comunidad de hablantes** (corpus de lengua → Memoria);
- una **comunidad indígena con multisig** (saber tradicional → Memoria y Territorio).

Así una sola base técnica cubre varios tracks y el pitch gana escala ("infraestructura de consentimiento y regalías para la era de la IA").

---

## 5. Tres ideas originales nuevas

### 5.1 Testimonio (track Memoria): archivo de testimonios orales con consentimiento vivo

**Problema:** los archivos de memoria (DD. HH., migraciones, comunidades desplazadas, historia oral barrial) dependen de una institución que controla el acceso, y quien da su testimonio pierde el control sobre cómo se usa (documentales, investigación, entrenamiento de IA).
**Producto:** cada testimonio se cifra y se guarda fuera de la cadena. On-chain quedan el hash, el **consentimiento granular y revocable** (quién puede acceder y para qué) y un **log de accesos**. Documentalistas, investigadores e instituciones piden acceso; el testimoniante o su custodio comunitario lo aprueba; si hay licencia paga, se reparte entre testimoniante, archivo y comunidad.
**Prior art en Raven:** "oral history archive memory" y "collective memory testimonies archive" dieron 0 builds; "testimony witness archive human rights" dio 0 proyectos en el directorio y solo builds adyacentes de prueba de humanidad (human/behuman-org, HumanVouch). *No prueba que no exista.*
**Stellar:** registro de consentimientos y accesos auditable por terceros, multisig para custodios colectivos, USDC para licencias y fee sponsorship para que el testimoniante no necesite XLM.
**MVP en 24 h:** subir un audio, calcular su hash y cifrarlo; un contrato `ConsentRegistry` con `grant`, `revoke`, `request_access` y `approve`; una vista pública del log de accesos.
**Comercial:** SaaS para archivos, museos de la memoria, universidades y productoras documentales, más un porcentaje por licencia.

### 5.2 Reventa Justa (track Arte): derecho de participación del artista en la reventa de obra física

**Problema:** el *droit de suite* (porcentaje para el artista en cada reventa) es ley en la UE, el Reino Unido y otros países, pero se cumple mal y casi no existe en el mercado informal y latinoamericano. Las regalías de NFT no alcanzan a la obra física.
**Producto:** cada obra física recibe un **certificado-token** emitido como asset de Stellar con `AUTH_REQUIRED` y `AUTH_REVOCABLE` (y opcionalmente clawback). Cada transferencia del certificado necesita autorización del contrato del artista, que **cobra el porcentaje de reventa en el mismo paso atómico** del pago. Galerías y casas de subasta obtienen procedencia verificable y el comprador obtiene autenticidad.
**Prior art en Raven:** "artist resale royalty physical artwork secondary sale" dio 0 builds. Adyacentes: Litemint (regalías de NFT, Live), Neftwerk (transacciones de arte contemporáneo y tokenización de RWA, Live, *detalle no verificado*), Casa Tlacuatzin y Molotov (certificación), Provenance (autenticación física). La diferencia está en que **la regalía de reventa sea exigible** gracias a los flags de autorización de los assets clásicos, cosa que no ofrecen las regalías opcionales de los marketplaces de NFT.
**Stellar:** flags de autorización y clawback nativos (skill `stellar-dev:assets`), SAC y operaciones atómicas de path payment o swap.
**MVP en 24 h:** emitir el certificado de una obra; contrato `ResaleGate` que hace el swap del certificado contra USDC solo si se paga el X % al artista; ficha pública de procedencia.
**Comercial:** comisión por transacción, alianzas con galerías y ferias (arteBA, ARCO) y cumplimiento de la normativa de la UE.

### 5.3 Guardianes (track Territorio): pagos por cuidado verificado del territorio

**Problema:** el financiamiento internacional de conservación y de pagos por servicios ambientales rara vez llega a quienes cuidan el territorio todos los días (guardaparques comunitarios, brigadistas, comunidades rurales), y los donantes no ven evidencia de cada acción.
**Producto:** los guardianes registran patrullajes y tareas con check-ins geolocalizados y foto con hash. Un validador local (o un quórum de pares) co-firma, y el contrato **paga por acción verificada** desde un fondo que aportan donantes, empresas con metas de biodiversidad o municipios. El tablero público muestra el territorio cubierto y el dinero entregado.
**Prior art en Raven:** "community rangers conservation stewardship payments geolocation" devolvió solo GeoTruth (github.com/Jennycruzy/geotruth, datos de campo para inspección de infraestructura) y, en el directorio, Providencia Onchain (transparencia de inversiones de conservación vía SDP, sin pago por acción). "land rights territory community mapping" devolvió TerraLedger (gobernanza de tierras, Chile Ideatón).
**Diferencia con ImpactBond o Providencia:** micropagos por acción atómica y verificada en el terreno, en lugar de hitos de proyecto o reportes agregados.
**Stellar:** micropagos baratos, SDP para nóminas masivas, anchors para cobrar en moneda local y passkeys para usuarios rurales.
**MVP en 24 h:** PWA de check-in (GPS, foto con hash), contrato `StewardFund` con `submit`, `attest` y `payout`, y un mapa público de acciones pagadas.
**Comercial:** comisión sobre los fondos administrados y venta de datos verificados (MRV) a programas de créditos de biodiversidad.

---

## 6. Componentes de Stellar reutilizables (transversales)

| Componente | Uso | Fuente |
|---|---|---|
| USDC (SAC / SEP-41) | Moneda de pago y licencias | https://developers.stellar.org/docs/tokens/token-interface |
| x402 / MPP | Pago por consulta o ingesta de agentes de IA | https://developers.stellar.org/docs/build/agentic-payments/x402/seller-and-agent-guide · https://developers.stellar.org/docs/tools/cli/agent-cli/guides/pay-for-apis-x402 |
| Smart wallets con passkeys | Onboarding sin seed phrase para creadores y comunidades | https://developers.stellar.org/docs/build/guides/contract-accounts/smart-wallets |
| Fee sponsorship | El usuario final no necesita XLM | https://developers.stellar.org/docs/build/guides/transactions/fee-sponsorship |
| Stellar Disbursement Platform | Pagos masivos a contribuyentes y guardianes | https://developers.stellar.org/docs/platforms/stellar-disbursement-platform |
| SoroSplits (open source, inactivo) | Reparto de ingresos entre varias partes | https://github.com/findolor/sorosplits |
| Trustless Work | Escrow por hitos como servicio | https://github.com/trustless-work · https://trustlesswork.com/ |
| HumanVouch / zkSybil | Prueba de humanidad (ZK) | https://github.com/0xjesus/humanvouch · https://github.com/liamtren21/zksybil |
| Chaincerts | Credenciales verificables (DID) | https://stellarlight.xyz/project/chaincerts *(mencionado en el directorio, no verificado en detalle)* |
| Multisig nativo y flags de assets (AUTH_REQUIRED, clawback) | Gobernanza comunitaria y regalías exigibles | Skills `stellar-dev:assets` y `stellar-dev:smart-contracts` |

---

## 7. Fuentes verificables

**Proyectos del directorio (stellarlight.xyz, observados el 2026-11-27):**
- SoroSplits: https://stellarlight.xyz/project/sorosplits · https://sorosplits.xyz/ · https://github.com/findolor/sorosplits
- Trustless Work: https://stellarlight.xyz/project/trustless-work · https://trustlesswork.com/
- Juntta: https://stellarlight.xyz/project/juntta · https://juntta.org/
- TrustedPlastic: https://stellarlight.xyz/project/trustedplastic
- Boundless: https://stellarlight.xyz/project/boundless-bounties · https://boundlessfi.xyz/
- GrantFox: https://stellarlight.xyz/project/grantfox · https://grantfox.xyz/
- Litemint: https://stellarlight.xyz/project/litemint · https://litemint.com/
- IRL: https://stellarlight.xyz/project/irl · https://irl.energy/
- Providencia Onchain: https://stellarlight.xyz/project/providencia-onchain · https://viio.me/
- Idunu: https://stellarlight.xyz/project/idunu · https://idunu.org/
- B4B: https://stellarlight.xyz/project/b4b · https://b4b.app/
- Answerly: https://stellarlight.xyz/project/answerly · https://answerly.app/
- SDP: https://stellarlight.xyz/project/stellar-disbursement-platform-sdp
- The Signal: https://stellarlight.xyz/project/the-signal

**Builds de hackathons (DoraHacks y eventos curados):**
- Heritage Protocol: https://dorahacks.io/buidl/36734
- HumanVouch: https://dorahacks.io/buidl/46241
- Soundstake: https://dorahacks.io/buidl/42806
- AgentSense: https://dorahacks.io/buidl/42811
- Credence: https://dorahacks.io/buidl/42680
- Permamuseum: https://dorahacks.io/buidl/33742
- ByeSiduos: https://dorahacks.io/buidl/34078
- Stellarbeca: https://dorahacks.io/buidl/30727
- Protocolo Raíz: https://dorahacks.io/buidl/46112
- T2T: https://dorahacks.io/buidl/39419
- BioLicensing y Witness (HackMeridian 2026, registro curado): https://github.com/devodii/hackproof (data/2026/)
- Stellar GIVE Hackathon Argentina 2025 (BAF): https://dorahacks.io/hackathon/give-hackathon-argentina/detail

**Documentación oficial:** ver los links de la sección 6 (developers.stellar.org).

**Propuestas SCF citadas** (vía `lumenloop.search_content_semantic`, types `scf_submissions`, sin URL en la respuesta): SoroSplits I/II, Revenue Distribution Rails on Stellar, Tipper Creator Revenue Flywheel, Music Meets Smart Contracts, ApiCharge ML & AI, Funding Human Creativity, Social Impact Crowdfunding, Escrow Infrastructure & Indexer, Komunitin, Stellarcarbon.

---

## 8. Limitaciones y próximos pasos

- **Cobertura:** Raven no indexa la hackathon Sin Coordenadas ni, probablemente, hackathons sin presencia en DoraHacks. Antes de cerrar la decisión conviene revisar a mano GitHub (por ejemplo `soroban AI license`, `stellar consent registry`) y las ediciones anteriores de eventos de BAF.
- **Detalle funcional sin verificar:** Heritage Protocol, Tessera, Neftwerk y Molotov solo aparecen con su descripción resumida. Hay que leer sus repos antes de afirmar diferencias.
- **Equivalentes fuera de Stellar** (otras cadenas o Web2): no se investigaron con Raven. Por ejemplo, plataformas de licencias de datasets para IA, Story Protocol (PI en otra cadena) y Mozilla Common Voice. Deben incluirse en el análisis competitivo del pitch.
- **Siguiente paso sugerido:** validar con el equipo la plataforma HumanMade con sus tres verticales, confirmar las bases del track y escribir la especificación técnica del MVP (contratos `LicenseRegistry` y `CommunityLicense`, endpoint x402 y UI).
