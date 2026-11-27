# HumanMade: threat model y revisión de diseño P0 (INC0B-SEC-01)

Fecha: 2026-11-27. Revisor: security-reviewer (independiente). Alcance: **diseño** de `LicenseRegistry` v0.1 y flujo P0, solo Testnet. Todavía no hay código: nada de lo que sigue se verificó contra una implementación. Etiquetas: **[E]** evidencia (documento o skill citados), **[H]** hipótesis a validar en el Inc 1.
Documentos revisados (solo lectura): `CONTRACT-INTERFACE.md` §5-§9, `DATA-MODEL.md`, `ARCHITECTURE.md`, `COMPONENT-REUSE.md`, `USER-STORIES.md` (US-08..17), `MVP-SCOPE.md`, `HARDENING-REPORT.md` §3 y §6, `.gitignore`, `AGENT-CONTRACTS.md`.
Fuentes externas: checklist `stellar-dev:smart-contracts` sección security (vía Raven): el host bloquea la reentrancia, `require_auth` es opt-in, el TTL no es un mecanismo de seguridad, los bucles acotados por colecciones controladas por el usuario son DoS. Una consulta a la doc de Stellar sobre TTL/restauración devolvió solo que desde P23 las entradas archivadas incluidas en la lista de restauración de la simulación se restauran automáticamente; **no** confirmó el comportamiento de `extend_ttl` sobre el máximo de red (queda como [H], SEC-12).

## Veredicto de seguridad del diseño (G1)

**GO.** No hay hallazgos Críticos ni Altos abiertos en el diseño. Hay **3 Medios** (SEC-01, SEC-02, SEC-03) que conviene resolver **antes de congelar v0.1** porque dos de ellos cambian firmas (v0.2 barata hoy, cara después), y varios Bajos/Info con controles de verificación para el Inc 1. El núcleo financiero (auth, atomicidad, anti manipulación de precio/versión/hash, anti duplicado, inmutabilidad) está bien diseñado.

## 1. Activos

| ID | Activo | Propiedad a proteger |
|---|---|---|
| A1 | XLM de testnet del comprador en la compra (sin valor real) | Integridad: se cobra exactamente lo aceptado, al titular correcto |
| A2 | Registro de licencias (`License`, `LicenseKey`) | Integridad e inmutabilidad; disponibilidad (no archivadas sin posibilidad de restaurar) |
| A3 | Versiones de términos (`TermsVersion`) | Inmutabilidad; vínculo hash-precio-versión |
| A4 | Declaración de consentimiento | Integridad, trazabilidad |
| A5 | Disponibilidad de la compra y del listado | Que nadie pueda bloquear ventas ajenas barato |
| A6 | Identidades Stellar CLI testnet (`hm-deployer/creator/buyer`) | Confidencialidad; separación estricta de mainnet |
| A7 | Privacidad de creadores y compradores | Nada personal on-chain |
| A8 | Credibilidad del claim (qué afirma la plataforma) | No afirmar autoría ni control de usos |

## 2. Actores

| Actor | Capacidad | Confianza |
|---|---|---|
| Creador honesto / buyer honesto | Firman con su wallet | Legítimo |
| Creador malicioso | Controla `owner`, publica términos, hashes y textos arbitrarios; puede usar cuentas extra | No confiable |
| Comprador malicioso | Muchas cuentas fondeadas (Friendbot gratis), llama cualquier función pública, `bump_*` | No confiable |
| Impostor / squatter | Registra el hash de un archivo público que no es suyo | No confiable |
| Tercero / spammer | Registra obras basura, strings engañosos | No confiable |
| Front-runner / relayer | Ve y reordena transacciones, puede reenviar auth entries firmadas | No confiable (sin acceso a claves) |
| RPC / host del FE malicioso o comprometido | Devuelve datos falsos, sirve un bundle alterado | No confiable (fuera de control del contrato) |
| Admin | **Sin poderes en v0.1** [E: INTERFACE §5.1] | Irrelevante hoy |
| Deployer | Elige `payment_token` y admin en el constructor | Confiable solo para su propio despliegue |

## 3. Superficies de ataque

1. Funciones públicas de escritura: `register_work`, `declare_consent`, `publish_terms`, `purchase`.
2. Funciones sin auth: `bump_*` y consultas (`list_listings`, `licenses_of_*`).
3. Interacción con el SAC (`transfer`) y su árbol de autorización.
4. Storage: claves, índices `Vec`, TTL y archivado.
5. Strings on-chain controlados por terceros (título, descripción, `terms_uri`) renderizados en el FE.
6. Configuración de red y RPC del FE (`VITE_*`) y de los scripts `scripts/stellar/`.
7. Wallets Kit v2 / stellar-sdk 17 / bindings generados (cadena de suministro).
8. Gestión de identidades y archivos locales (`.stellar`, `.env`, CLI).

## 4. Análisis por área solicitada

| Área | Conclusión |
|---|---|
| `require_auth` por función | Correcto en diseño: `register_work`, `declare_consent`, `publish_terms` exigen `owner`; `purchase` exige `buyer` **antes** de leer estado (INTERFACE §6) y re-autoriza en la capa externa, evitando el patrón "auth replay por middleware" del checklist. `bump_*`/consultas sin auth son seguras porque no mutan nada protegido (cualquiera puede extender TTL de todos modos). Suplantar al titular exige su firma: no es posible. Faltante a verificar: test **sin** `mock_all_auths` que pruebe que un tercero no puede llamar `publish_terms`/`declare_consent` con el `owner` de otro (SEC-10) |
| Auth del comprador sobre el `transfer` del SAC | El árbol de autorización firmado por el comprador cubre `purchase(args)` **y** la sub-invocación `transfer(buyer, owner, price)`, así que ni un relayer ni el RPC pueden alterar monto o destinatario sin invalidar la firma [H, comportamiento estándar del host; INTERFACE §5.1 ya lo marca para test real]. El monto es siempre `terms.price == expected_price` y el destino `work.owner` leído de storage, no de un parámetro |
| Atomicidad de `purchase` | Correcta: efectos antes de la interacción, un único `transfer` al final, cualquier fallo revierte licencia, índices y evento. No se usa `try_transfer`. El host bloquea reentrancia [E: skill], así que un token hostil tampoco reentra |
| Manipulación entre aceptación y ejecución | Cubierta por la triple vinculación versión + precio + hash (todos obligatorios) y por no poder cobrar más de lo aceptado. Residual: ver SEC-02 (la consistencia hash-JSON no es verificable on-chain) |
| Duplicados `(work_id, buyer, version)` | Sólida para el reintento. No impide Sybil (otra cuenta compra de nuevo): es aceptable y no es un control de seguridad (SEC-11) |
| Replay | Auth entries de Soroban llevan nonce y expiración, y la tx lleva secuencia. Un replay exitoso además lo corta `AlreadyLicensed`. Una auth entry firmada y no usada puede ejecutarla un tercero hasta su expiración **solo con los mismos argumentos** (no hay daño) |
| Obras ajenas / hash duplicado | La unicidad es por `(owner, hash)`: no hay front-running de registro ni DoS por squatting global, pero el squatting de contenido ajeno es posible y no detectable on-chain (SEC-03) |
| Exposición de datos | Título/descripción/`terms_uri` públicos e irrevocables; hash público permite ataque de confirmación sobre archivos de baja entropía; el grafo owner-buyer es público (SEC-14) |
| Secretos | Hay gaps menores en `.gitignore` y riesgos de uso del CLI (SEC-08) |
| Solo testnet | Diseño correcto en docs; falta endurecer FE y scripts (SEC-07) |
| Storage y TTL | Riesgo real en `Vec` sin tope (SEC-01), supuestos de TTL sin verificar (SEC-12) |
| Componentes reutilizados | SEC-13 |
| Límites del modelo de confianza | Bien declarados (INTERFACE §9, ARCH §2.2). Ver sección 8 |

## 5. Tabla de amenazas (STRIDE)

| # | Amenaza | STRIDE | Control en el diseño | Residual | Hallazgo |
|---|---|---|---|---|---|
| T1 | Llamar `register_work/declare_consent/publish_terms` como otro titular | S | `owner.require_auth()` + `NotOwner` | Bajo, probar sin mocks | SEC-10 |
| T2 | Registrar contenido ajeno y vender licencias como si fuera propio | S/R | Declaración + avisos UI | **Medio**, inherente | SEC-03 |
| T3 | Cobrar distinto a lo aceptado (cambio de precio/versión/hash) | T | Triple vinculación obligatoria | Bajo | SEC-02 (consistencia JSON) |
| T4 | Alterar monto/destino del `transfer` en tránsito | T | Árbol de auth firmado, destino de storage | Bajo | SEC-10 |
| T5 | Licencia sin pago o pago sin licencia | T/R | Misma invocación, revert total | Bajo | Test regla 1 |
| T6 | Reescribir o borrar licencias y términos | T | No existe función de escritura posterior | Bajo | Test regla 4/6 |
| T7 | Doble cobro/doble licencia | T | `LicenseKey` determinista | Bajo | Test regla 5 |
| T8 | Replay de tx o de auth entries | S/T | Secuencia, nonce de auth, `AlreadyLicensed` | Bajo | SEC-10 |
| T9 | Bloquear ventas de una obra inflando `LicensesOfWork` con cuentas Sybil | D | Ninguno (sin tope ni paginación) | **Medio** | SEC-01 |
| T10 | Spam de obras y títulos engañosos en el listado | D/S | Ninguno (sin admin, sin moderación) | Medio-bajo | SEC-03, SEC-04 |
| T11 | Publicar términos con hash que no corresponde al JSON/precio/consentimiento mostrados | S/T | Reconstrucción cliente-side | **Medio** si el FE no bloquea | SEC-02 |
| T12 | Strings maliciosos (XSS, bidi, homóglifos, URL) en el FE | T/E | React escapa por defecto | Bajo, requiere regla | SEC-05 |
| T13 | `payment_token` hostil en un despliegue alternativo | S/T | Contract id y SAC id fijados por FE | Bajo | SEC-06 |
| T14 | Fuga de claves testnet o uso accidental de mainnet | I/E | `.gitignore`, hook, política | Bajo | SEC-07, SEC-08 |
| T15 | Expiración/archivado de licencias y estado | D | TTL 90 d, `bump_*`, auto-restore | Bajo, supuestos [H] | SEC-12 |
| T16 | Datos personales on-chain o inferibles | I | Aviso UI | Bajo | SEC-14 |
| T17 | Dependencia comprometida o inmadura (Wallets Kit v2, SDK 30) | T | Fallback freighter-api, versiones fijas | Bajo-medio | SEC-13 |
| T18 | Wash trading (titular compra con otra cuenta) | R | Solo `SelfPurchase` por dirección | Info | SEC-11 |

## 6. Hallazgos

Severidades: Crítica / Alta / Media / Baja / Info. Dueños: SA (arquitectura/interfaz), BC (contratos y scripts), FE (app), ORQ (orquestador, `.gitignore`).

### SEC-01 (Media) Índices `Vec<u64>` sin tope ni paginación permiten DoS barato y degradan el costo de compra
- **Ref:** DATA-MODEL §2 ("Límites de índices"), INTERFACE §5 (`licenses_of_work`, `licenses_of_buyer`, `works_of_owner` sin paginación), §6 (`purchase` escribe `LicensesOfBuyer` y `LicensesOfWork`).
- **Escenario:** un atacante fondea N cuentas (Friendbot gratis) y compra N licencias de una obra de precio bajo (el dinero va al propio titular). Cada compra lee y reescribe la entrada completa `LicensesOfWork(work_id)`; el costo y los bytes de lectura/escritura crecen con N hasta superar los límites de entrada o de transacción de la red y **toda compra de esa obra falla para siempre** (el `Vec` no se puede acotar ni podar). Además `licenses_of_work` deja de ser consultable y el comprador legítimo paga rent creciente de una entrada compartida. Estimaciones de tamaño y del punto de quiebre son [H], no medidas (DATA-MODEL ya reconoce el "orden de miles").
- **Por qué Media y no Alta:** requiere N transacciones y cuentas, no hay pérdida de fondos, y se agrava solo con precio muy bajo; en testnet y en la ventana del hackathon el impacto es de disponibilidad de una obra.
- **Mitigación (antes de congelar):** en v0.2 cambiar el índice por clave por elemento con contador: `LicenseOfWork(work_id, idx) -> license_id` y `LicenseCountOfWork(work_id)`, idem comprador y titular; las consultas pasan a `licenses_of_work(work_id, start, limit)` con `limit <= 50`. Costo constante por compra. Alternativa mínima si no hay tiempo: tope explícito (`MAX_LICENSES_PER_WORK`) con error propio y precio mínimo (`MIN_PRICE`) para encarecer el ataque, aceptando que una obra puede agotar su cupo.
- **Dueño:** SA (interfaz v0.2) y BC. **Decisión recomendada:** hacerlo ahora; el cambio de firmas de consulta después del freeze rompe FE y bindings.

### SEC-02 (Media) `terms_hash` no es verificable on-chain y `publish_terms` no fija la versión esperada
- **Ref:** ARCH §2.1 y §6, INTERFACE §5.1 (`publish_terms` calcula `v = current_version+1`), §9.
- **Escenario A (hash falso):** un titular publica un `terms_hash` que no corresponde al JSON canónico reconstruible, o cuyo JSON declara otro `price_stroops` o `ai_training_allowed` distinto del almacenado en `TermsVersion`. El contrato solo compara el hash con lo que el comprador "aceptó" (que el FE obtiene del propio contrato), así que la aceptación sería de un hash vacío de significado. La defensa es el botón "Verificar términos" del FE, que hoy es opcional.
- **Escenario B (versión desincronizada):** el JSON incluye `version`, pero el contrato la asigna al publicar. Doble clic, reintento o dos pestañas del titular publican dos versiones: el JSON de la v2 se guarda como v3, la verificación falla y la obra queda inconsistente. Además cada publicación consume de `MAX_VERSIONS = 32` sin vuelta atrás (`TooManyVersions` permanente), lo que permite agotar las versiones por error o por una pestaña descontrolada.
- **Mitigación:** (1) FE: la verificación de términos es **obligatoria y bloquea el pago** (recomputar el JSON desde los datos on-chain y comparar con `terms_hash` y con `price`/`ai_training_allowed` de la versión); mostrar "no verificado" y no habilitar el botón si falla. (2) Interfaz v0.2: `publish_terms(..., expected_version: u32)` que debe ser `current_version + 1`, con error `VersionMismatch` reutilizado o nuevo `StaleVersion`; es una firma, por eso conviene antes del freeze. (3) Test: dos publicaciones consecutivas con el mismo `expected_version` fallan la segunda.
- **Dueño:** SA (firma), BC (implementación), FE (verificación obligatoria).

### SEC-03 (Media) Squatting de contenido ajeno, spam de obras y suplantación en el listado
- **Ref:** ARCH §2.2 (unicidad `(owner, hash)`), INTERFACE §5.1 `register_work`, §9; USER-STORIES US-02/US-03.
- **Escenario:** alguien calcula el SHA-256 de una obra pública y la registra, declara derechos y la vende. Un comprador paga a un impostor y recibe una "licencia" sin valor. Por otro lado, un spammer registra miles de obras con títulos como el nombre de un artista conocido; `list_listings` por rango de ids las mezcla con las legítimas y no hay admin ni moderación en v0.1.
- **Qué se puede y qué no afirmar:** se puede afirmar que *una cuenta declaró derechos sobre un hash en un ledger concreto* y que ese hash existía entonces. **No** se puede afirmar autoría, titularidad ni que sea el primero, porque el orden de registro se puede forzar registrando antes (el atacante solo necesita conocer el archivo). La decisión de no tener unicidad global es correcta (evita DoS por squatting), pero hace de la declaración una afirmación sin validación.
- **Mitigación:** (1) FE: mostrar siempre la dirección completa del titular y rotular "titular declarado, no verificado"; mostrar `created_at` y ledger; no usar nunca términos como "verificado" o "autoría". (2) Mantener US-17 como requisito de aceptación y probarlo en E2E. (3) Para la demo, curar los listados: el FE puede resaltar solo obras de una lista de titulares conocidos del equipo y esconder el resto detrás de un filtro "todos". (4) Opcional v0.2: consulta `works_with_hash(hash, start, limit)` con un contador por hash para poder mostrar "N cuentas registraron este mismo archivo" (clave por elemento, sin `Vec` creciente).
- **Dueño:** FE (UI y avisos), SA (consulta opcional). **Aceptación:** limitación inherente, aceptada con las mitigaciones 1-3 como condición.

### SEC-04 (Baja) `list_listings(start, limit <= 50)` puede exceder los límites de lectura por transacción [H]
- **Ref:** INTERFACE §5.
- **Escenario:** cada listing lee `Work` y `Terms` (2 entradas); 50 listings son ~100 entradas más instancia, cerca o por encima del tope de entradas leídas por tx de la red (valor a verificar en testnet). La simulación fallaría y el listado quedaría roto, más probable si hay spam (SEC-03: muchas obras no listadas que igualmente consumen lecturas).
- **Mitigación:** bajar el tope a 20, verificar el límite real con una simulación en testnet y probar el peor caso (50 obras) en el Inc 1; considerar que el FE agrupe llamadas.
- **Dueño:** SA (tope), BC (test).

### SEC-05 (Baja) Strings on-chain no confiables renderizados en el FE y `terms_uri` libre
- **Ref:** ARCH §2 (título/descripción públicos), INTERFACE §2 y §5.1 (`terms_uri` hasta 200 bytes, sin validación de contenido).
- **Escenario:** título con HTML/script, caracteres bidi (reordenan texto visible), homóglifos o un `terms_uri` con `javascript:` o un enlace de phishing; el FE los renderiza con `dangerouslySetInnerHTML`, Markdown o `href`.
- **Mitigación:** FE renderiza siempre como texto (React escapa), prohíbe `dangerouslySetInnerHTML` y Markdown sobre campos on-chain, filtra caracteres de control y bidi, trunca. En P0 no mostrar `terms_uri` como enlace; si se muestra, solo `https:` con `rel="noopener noreferrer"`. Contrato: considerar rechazar `terms_uri` no vacío en P0 (`InvalidInput`) para no almacenar contenido arbitrario sin uso. El texto de términos que ve el comprador es la plantilla local, nunca contenido remoto.
- **Dueño:** FE (renderizado), SA/BC (rechazo opcional de `terms_uri`).

### SEC-06 (Baja) `payment_token` sin validación; la confianza reside en el contract id desplegado
- **Ref:** INTERFACE §5.1 constructor, ARCH §5.
- **Escenario:** un despliegue alternativo del mismo wasm con un `payment_token` malicioso (un `transfer` que no mueve fondos) emite licencias "pagadas" sin pago. Daña al titular de esa copia, no al comprador; un FE que acepte contract ids arbitrarios podría engañar al titular.
- **Mitigación:** el FE fija `VITE_CONTRACT_ID` y `VITE_SAC_ID` y, al arrancar, compara `payment_token()` del contrato con `VITE_SAC_ID` y con `scripts/stellar/deployments/testnet.json`; si no coinciden, bloquea. BC confirma el SAC on-chain en el smoke (ya recomendado, COMPONENT-REUSE R1). El JSON de términos ya incluye `contract_id` y `payment_asset`, bien. Documentar que una licencia solo tiene sentido respecto de un contract id concreto.
- **Dueño:** FE, BC.

### SEC-07 (Baja) Restricción solo-testnet no está endurecida en FE ni scripts
- **Ref:** ARCH §1 y §4 (`VITE_NETWORK_PASSPHRASE`, `VITE_RPC_URL`), HARDENING §6.1 (el hook no es frontera).
- **Escenario:** una variable `VITE_*` o un `--network` mal puesto apunta a mainnet o a un RPC arbitrario; la wallet puede estar en otra red; un RPC hostil devuelve simulaciones engañosas (no puede cambiar los argumentos que construye el FE ni el comportamiento del contrato, pero sí degradar la UX o mostrar estados falsos). No hay claves de mainnet en el equipo [E: HARDENING §6.1], pero un tercero que despliegue el mismo código sí podría.
- **Mitigación:** FE: constantes con aserción de arranque (`passphrase === "Test SDF Network ; September 2015"` y RPC en lista permitida) y verificación de la red de la wallet antes de firmar, con bloqueo de escritura (US-01). Scripts de BC: `--network testnet` fijo, rechazo de cualquier otro valor, sin aceptar secretos como argumento (usar nombres de identidad). Grep de CI (QA): `Public Global Stellar Network`, `mainnet`, `horizon.stellar.org` fuera de docs/tests. Cualquier hallazgo en código o scripts se reclasifica como Crítico.
- **Dueño:** FE, BC, QA (grep en CI).

### SEC-08 (Baja) Brechas menores de `.gitignore` y manejo de identidades del CLI
- **Ref:** `.gitignore` (líneas 1-13), COMPONENT-REUSE §5.1, HARDENING §6.2.
- **Observaciones:** el `.gitignore` cubre `.env*` (con `!.env.example`), `*.pem`, `*.key`, `.stellar/` y `**/identity/*.toml`. Faltan patrones de uso habitual como `*.secret`, `*.seed`, `*mnemonic*`, `*.keystore.json` y `deployments/*.local.json`. `stellar keys generate` guarda la clave en texto plano en el config del usuario (fuera del repo, aceptable en testnet); pasar `S...` directo en un comando lo deja en el historial del shell. Cualquier `VITE_*` se inyecta en el bundle público: **jamás** un secreto ahí. Los `.wasm` están ignorados, así que la verificación del despliegue depende del hash en `testnet.json` y de un build reproducible.
- **Mitigación:** ORQ añade los patrones al `.gitignore`; BC usa solo nombres de identidad y registra el wasm hash; antes de cada commit, grep de secretos: `S[A-Z2-7]{55}` y `SECRET|PRIVATE`; QA lo automatiza.
- **Dueño:** ORQ (`.gitignore`), BC (scripts), QA (grep).

### SEC-09 (Baja) Consentimiento mutable sin historial y posible divergencia `work.consent` vs `terms.ai_training_allowed`
- **Ref:** INTERFACE §2 y §5.1 (`declare_consent` repetible), DATA-MODEL §1.
- **Escenario:** el titular publica v1 con IA permitida, luego declara IA no permitida: `Work.consent` cambia, la v1 conserva su copia y las licencias también. Si el FE muestra `work.consent` en la ficha, el comprador ve un alcance distinto del que cubre el hash. El `declared_at` previo se sobrescribe y el historial queda solo en eventos (retención ~7 días [E: ARCH §3]); lo único duradero es la copia en cada `TermsVersion` y `License`.
- **Mitigación:** FE muestra y compara siempre `terms.ai_training_allowed` de la versión vigente (la que cubre el hash) y avisa si difiere del consentimiento actual. Documentar que la prueba duradera del alcance es la `License`, no `Work.consent`. Opcional v0.2: guardar `consent_version` o `declared_at` en `TermsVersion`.
- **Dueño:** FE (UI), SA (opcional).

### SEC-10 (Info) Controles de auth y atomicidad dependen de tests sin `mock_all_auths`
- **Ref:** INTERFACE §5.1 último párrafo [H], §8.2.
- **Nota:** `mock_all_auths` oculta justo los errores de auth. Es un control, no un defecto. Ver sección 7.
- **Dueño:** BC.

### SEC-11 (Info) Wash trading y compras entre cuentas del mismo titular
- **Ref:** INTERFACE §7 regla 5, US-06.
- **Nota:** `SelfPurchase` solo compara direcciones. Un titular puede comprarse con otra cuenta (el XLM vuelve a sus manos menos fee) e inflar "licencias vendidas". Las métricas de ventas no son prueba de demanda ni de legitimidad. No se puede evitar sin identidad. Aceptado; no presentar el contador como prueba en el pitch.
- **Dueño:** FE (redacción).

### SEC-12 (Baja) TTL, archivado y reinicios de testnet sin verificar
- **Ref:** DATA-MODEL §3 y §4, ARCH §5 punto 6.
- **Observaciones:** (a) si `TTL_EXTEND_TO = 90*DAY` supera el máximo de entrada de testnet y `extend_ttl` falla, **todas** las escrituras abortarían: se detecta en la primera prueba de integración [H, no confirmado por mi consulta]; (b) la entrada de código del contrato necesita su propia extensión (DATA-MODEL ya lo cita); (c) `AlreadyLicensed` y `DuplicateContent` dependen de que `LicenseKey` y `WorkByHash` no se vean como inexistentes: con el modelo de auto-restauración una entrada archivada en el footprint debe restaurarse, no leerse como ausente [H, probar con avance de ledger en test]; (d) un reinicio de testnet borra todo el estado: aceptado, de ahí la necesidad de un script de redeploy y evidencia externa (hash de tx y capturas).
- **Mitigación:** tests y verificación en la sección 7; el rent lo paga quien escribe, correcto y sin riesgo de seguridad. Ninguna decisión de seguridad depende de que algo expire (DATA-MODEL cierra con eso y es correcto).
- **Dueño:** BC.

### SEC-13 (Baja) Componentes sin verificar: SDK 30 y Wallets Kit v2
- **Ref:** INTERFACE (cabecera de verificación), COMPONENT-REUSE §2.1, R4 y R6.
- **Observaciones:** la skill está escrita contra SDK 29; los nombres de API en SDK 30 son hipótesis (el diseño ya lo declara). Wallets Kit 2.8.0 es reciente, y las wallets muestran la tx a firmar: un cambio de API podría hacer que el FE firme otra cosa o que `getNetwork` falle en silencio. La cadena npm es superficie de supply-chain.
- **Mitigación:** versiones exactas con lockfile, `npm audit` y `cargo audit` si están disponibles (no ejecutados, ver sección 9), revisar que el FE use `signTransaction` con `networkPassphrase` explícito, sin dependencias adicionales no justificadas; fallback `@stellar/freighter-api` ya previsto. Si una API de SDK 30 difiere, BC lo informa antes de que el FE consuma bindings (v0.1.1).
- **Dueño:** FE, BC.

### SEC-14 (Baja) Exposición de datos: ataque de confirmación sobre el hash y grafo de licencias público
- **Ref:** ARCH §2, INTERFACE §4 (eventos con `owner`, `buyer`, `price_paid`).
- **Observaciones:** el SHA-256 de un archivo público o de baja entropía permite a cualquiera confirmar que ese archivo fue registrado y por quién; título y descripción son irrevocables; quién compró qué a quién y a qué precio es público. No hay datos personales por diseño, pero el FE no puede impedir que el usuario los escriba.
- **Mitigación:** aviso previo al registro ("el hash, el título y la descripción serán públicos para siempre; no incluyas datos personales ni registres archivos privados de baja entropía"), en el mismo paso, no solo en la documentación. No hay cambios de contrato.
- **Dueño:** FE.

## 7. Controles a verificar en el Inc 1 (tests requeridos)

Un test por control; los marcados (NM) deben correr **sin** `mock_all_auths`, usando auth explícito (`mock_auths` con la invocación exacta o simulación real en testnet).

| # | Control | Qué debe probarse | Hallazgo / regla |
|---|---|---|---|
| C1 | (NM) Auth del titular | `register_work`, `declare_consent`, `publish_terms` fallan si el `owner` pasado no firmó; un tercero no puede publicar términos de una obra ajena (`NotOwner` además) | T1, SEC-10 |
| C2 | (NM) Cadena buyer -> SAC | `purchase` sin la sub-invocación autorizada falla; con `mock_auths` que solo autoriza `purchase` y su `transfer` hijo (monto/destino exactos) tiene éxito; un `transfer` con otro monto o destino no pasa | T4, SEC-10 |
| C3 | Atomicidad | Comprador sin saldo: sin `License`, sin `LicenseKey`, índices vacíos, contador de licencias intacto, saldo del titular intacto; con saldo: saldos exactos y evento emitido | Regla 1, T5 |
| C4 | Cobro exacto | Nunca se transfiere más que `expected_price`; destino == `work.owner` (no un parámetro); precio 0, -1 e `i128::MAX` en `publish_terms` y `purchase` | Regla 2 |
| C5 | Vinculación | Publicar v2 tras aceptar v1: `VersionMismatch`; precio distinto: `PriceMismatch`; hash distinto: `TermsHashMismatch`; los tres sin cobro | Regla 3, T3 |
| C6 | Inmutabilidad | Tras `publish_terms` v2, `get_license` y `get_terms(v1)` no cambian; no existe ruta que reescriba `License` ni `TermsVersion` (revisión del código + test) | Reglas 4 y 6, T6 |
| C7 | Anti duplicado | Segunda compra de la misma versión: `AlreadyLicensed` sin cobro; compra de v2 permitida; comprador A no bloquea a B | Regla 5, T7 |
| C8 | Replay | Reenviar la misma tx firmada falla; reutilizar la misma auth entry tras su uso falla | T8 |
| C9 | Autocompra y consentimiento | `SelfPurchase`; `publish_terms` sin consent: `ConsentRequired`; `declare_consent(false)` falla | US-03, US-06 |
| C10 | Hash duplicado | Mismo `(owner, hash)`: `DuplicateContent`; mismo hash con otra cuenta coexiste (comportamiento documentado) | T2, SEC-03 |
| C11 | Límites de input | Título 101 bytes, descripción 281, `terms_uri` 201, hash todo ceros: `InvalidInput` | INTERFACE §1 |
| C12 | Tope de versiones | La versión 33 falla con `TooManyVersions`; con `expected_version` (SEC-02) la publicación repetida falla | SEC-02 |
| C13 | Peor caso de índices | Medir costo/footprint de `purchase` con N licencias previas (N creciente hasta el fallo) y de `list_listings` con 50 obras; registrar el límite | SEC-01, SEC-04 |
| C14 | TTL/archivado | En test con avance de ledger: tras expirar TTL, la lectura/escritura requiere restauración y `LicenseKey`/`WorkByHash` no se ven como ausentes; `bump_*` sobre entradas inexistentes fallan limpio; en testnet real verificar que 90 días no supera el máximo | SEC-12 |
| C15 | Eventos | Cada función emite exactamente el evento definido; `purchase` fallida no deja evento | INTERFACE §4 |
| C16 | Overflow | `overflow-checks = true`; contadores `u64` y sumas de `i128` sin wrap | INTERFACE §8.1 |
| C17 | Sin poderes de admin | Ninguna función escribe con auth del admin en v0.1 (revisión) | INTERFACE §5.1 |
| C18 | Secretos y red | Grep del repo: `S[A-Z2-7]{55}`, `SECRET`, `mainnet`, `Public Global Stellar Network`; FE falla al iniciar si la passphrase o el RPC no son testnet | SEC-07, SEC-08 |
| C19 | Strings en el FE | Test con título `<img onerror>`, bidi y `terms_uri` `javascript:`: se renderizan como texto | SEC-05 |
| C20 | Verificación de términos | Si el JSON reconstruido no coincide con `terms_hash`/`price`/`ai_training_allowed`, el botón de pago está deshabilitado | SEC-02 |
| C21 | Red y SAC | `payment_token()` != `VITE_SAC_ID` bloquea la app | SEC-06 |
| C22 | Dependencias | `cargo audit` y `npm audit` si están disponibles; versiones fijadas en los lockfiles | SEC-13 |

## 8. Limitaciones aceptadas del modelo de confianza

1. El hash prueba existencia del archivo en un ledger, no autoría ni titularidad (SEC-03).
2. La plataforma registra consentimiento y adquisiciones; no impide copiar, hacer scraping ni entrenar sin licencia.
3. El contrato no verifica que `terms_hash` corresponda a un JSON ni que `content_hash` sea un SHA-256; la verificación es del cliente y reproducible (SEC-02).
4. El admin no tiene poderes en v0.1: no hay pausa, upgrade, moderación ni desactivación (la desactivación es P1). Consecuencia: no se puede retirar spam ni una obra impostora.
5. Una declaración de derechos es una afirmación del titular, sin verificación; la validez jurídica de la licencia no está evaluada.
6. Sin reembolsos, disputas ni transferencia de titularidad; las licencias no se revocan (decisión de producto).
7. XLM de testnet sin valor; un reinicio de testnet borra el estado (la evidencia de demo debe ser externa).
8. Sin protección frente a Sybil o wash trading (SEC-11).
9. Título y descripción públicos e irrevocables (SEC-14).
10. Un FE o RPC comprometidos no se mitigan desde el contrato; solo se reduce el impacto con aserciones de red, contract id y verificación de términos.

## 9. Comandos ejecutados

Ninguno contra red ni sobre el código (no existe todavía). Solo lectura de documentos del repositorio y una consulta a Raven (`stellarDocs.search_soroban_contract_docs` y lectura de la sección `file:security.md` de la skill `stellar-dev:smart-contracts`). `cargo audit` y `npm audit` no se ejecutaron porque no hay `Cargo.lock` ni `package-lock.json` que auditar.

## 10. Trazabilidad de decisiones para la congelación v0.1 (resumen para SA)

| Cambio propuesto antes del freeze | Hallazgo | Impacto en interfaz |
|---|---|---|
| Índices con contador por elemento y consultas paginadas | SEC-01 | Firmas de `licenses_of_*` y `works_of_owner` |
| `publish_terms` con `expected_version` | SEC-02 | Firma de `publish_terms` |
| Bajar `list_listings` a `limit <= 20` | SEC-04 | Constante |
| Rechazar `terms_uri` no vacío en P0 (opcional) | SEC-05 | Validación |
| `works_with_hash` (opcional) | SEC-03 | Nueva consulta |

Todos son compatibles con el veredicto GO si se aceptan como v0.2; si SA decide no cambiarlos, SEC-01 y SEC-02 quedan abiertos como Media con las mitigaciones de FE y los tests C13 y C20 como condición de G2.
