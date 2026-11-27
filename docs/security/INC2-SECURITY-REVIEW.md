# INC2-SEC-01: revisión de seguridad independiente del despliegue en testnet (G3)

Fecha: 2026-11-27. Revisor: security-reviewer (agente de IA). Alcance: contrato `CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV` en testnet, scripts `scripts/stellar/`, bindings `app/src/contract/`, evidencia de BC y QA, incidente QA-D-01, desvío de la regla 9 y dependencias del app.

**Estado de ejecución: PASS. Veredicto de seguridad para G3: GO (acotado)**. No hay Críticas. Hay **una Alta heredada (R-DEP1) fuera del alcance de G3 que sigue siendo BLOQUEANTE antes de integrar wallets** (ver sección 1 y veredicto). No se declara resuelta.

Limitación: revisión de un agente de IA, no es una auditoría profesional. Solo lecturas públicas de testnet; no se enviaron transacciones, no se leyó ningún keystore ni `~/.config/stellar`, no se instaló nada, no se ejecutó `npm audit fix`.

## 1. Resumen de hallazgos

| ID | Sev. | Título | Estado |
|---|---|---|---|
| I2-SEC-01 | **Alta** (heredada, R-DEP1) | `@creit.tech/stellar-wallets-kit@2.8.0`: 11 vulnerabilidades altas, dependencia de producción y ya incluida en el bundle por `sdk-smoke.ts` | **Abierta, BLOQUEANTE antes de integrar wallet** |
| I2-SEC-02 | Media | QA-D-01: el CLI 30.0.1 auto-firma auth entries con cualquier identidad local; problema de herramienta, no del contrato | Abierta (controles de proceso) |
| I2-SEC-03 | Baja | Desvío regla 9: script escrito con Write tras un falso positivo del hook; el hook es demasiado amplio (`.key`) | Abierta (recomendación) |
| I2-SEC-04 | Baja | I1-SEC-01 (#10 SAC vs VersionMismatch): mitigación por `contract_id` validada con evidencia; falta implementarla y documentarla | Abierta hasta Inc 3 |
| I2-SEC-05 | Baja | I1-SEC-03 (archivado): TTL aceptado y verificado; archivado real no probado | Abierta, residual |
| I2-SEC-06 | Baja | Bindings: la fábrica del cliente permite sobreescribir `rpcUrl`/`contractId` sin pasar por la allowlist; código generado con `@ts-nocheck`; id duplicado en 3 lugares | Abierta |
| I2-SEC-07 | Baja | Estado demo alterado por el incidente (v2 con hash placeholder, consentimiento IA = true, licencia 2 sobre ese hash) | Abierta (BC-05 en curso) |
| I2-SEC-08 | Info | SEC-03 y SEC-05 siguen diferidos; sin cambios por el despliegue | Diferidos |
| I2-SEC-09 | Info | Controles positivos verificados (testnet-only, sin secretos, roles, pago, atomicidad, inmutabilidad) | Cumplido |

## 2. Verificaciones (evidencia)

### 2.1 Solo testnet (item 1): cumplido
- Grep (herramienta Grep, `-i`) de `mainnet|pubnet|Public Global Network|--network +public|horizon\.stellar\.org` en `scripts/`, `app/src/` y `docs/deployment/`: **0 coincidencias reales**. Únicas apariencias: `docs/deployment/TESTNET-DEPLOYMENT.md:3` ("Sin mainnet") y `app/src/config/network.test.ts:20-21` (nombre de un test negativo; el literal de mainnet no está).
- `scripts/stellar/_common.sh:7-8,18-28`: `EXPECTED_PASSPHRASE="Test SDF Network ; September 2015"`, `EXPECTED_RPC="https://soroban-testnet.stellar.org/"`; `require_testnet` aborta si la config del CLI o `getNetwork` difieren. `_common.sh:13` hace `unset` de `STELLAR_RPC_URL`, `STELLAR_NETWORK_PASSPHRASE`, `STELLAR_NETWORK`, `STELLAR_ACCOUNT`, `STELLAR_SECRET_KEY`.
- `scripts/stellar/rpc.mjs:2` fija el RPC de testnet; `demo-purchase.sh:19` usa `horizon-testnet.stellar.org`.
- `app/src/config/network.ts:4-5,19-38`: passphrase exacta y allowlist de hosts (`soroban-testnet.stellar.org`, localhost); `index.ts` de bindings fija `TESTNET_PASSPHRASE`.
- `node scripts/stellar/rpc.mjs network` devolvió `{"friendbotUrl":"https://friendbot.stellar.org/","passphrase":"Test SDF Network ; September 2015","protocolVersion":30}`.

### 2.2 Secretos (item 2): cumplido
- Patrón público de clave secreta S-strkey (`\bS[A-D][A-Z2-7]{54}\b`) sobre todo el repo excluyendo `node_modules`, `target`, `.git`: **0 coincidencias**.
- `secret|mnemonic|seed|private.?key` en `scripts/`: solo comentarios ("Sin secretos", "Nunca muestra secretos") y la lista `unset`; en `app/src/contract/`: solo `.gitignore:22 *.seed` del generador; en `docs/deployment/` y `docs/qa/evidence/`: solo texto que afirma que no hay secretos.
- Los scripts no leen, imprimen ni exportan claves: solo `stellar keys address <alias>` (`_common.sh:29`, `setup-identities.sh:6,9`); `stellar keys generate ... --fund` (`setup-identities.sh:7`) guarda en el keystore del CLI fuera del repo. Firman por alias: `--source humanmade-creator|buyer|deployer` (`seed-demo.sh:12`, `demo-purchase.sh:14`, `deploy.sh:13,17`).
- `.gitignore:2-17` cubre `.env*`, `*.pem`, `*.key`, `*.seed`, `**/identity/*.toml`, `.stellar/`. `git ls-files | grep identity|\.toml` solo lista `Cargo.toml`.
- No leí `.env.example` (deny, falso positivo conocido) ni ningún keystore.

### 2.3 Identidades y roles (item 3): cumplido, verificado on-chain
Comandos propios (`--send=no`, solo lectura):
- `payment_token` -> `"CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC"` (= SAC de XLM).
- `admin` -> `null`; `interface_version` -> `2`.
- `stellar contract fetch --id CC75RHI4... --network testnet` y `sha256sum` -> `5ca0cdbf9d2180b992fdc42e2f70dc0d532778813680105e144b62d0528300f0` = WASM aprobado.
- `StrKey.encodeContract` de los hashes de los diagnostic events de QA: `bfd89d1c...` = `CC75RHI4...PTBV` (registry) y `d7928b72...` = `CDLZFC3S...GYSC` (SAC).
- Sin admin y `payment_token` inmutable (`lib.rs:242-247`, constructor; sin setter): no hay funciones privilegiadas.

### 2.4 Auth e integridad de pago (item 4): cumplido
- Auth: `buyer.require_auth()` (`lib.rs:397`), `owner.require_auth()` (`:264,316,346`).
- Monto = precio: la transferencia usa `terms.price` (`lib.rs:483-487`), el mismo valor que `price_paid` (`:441,477`); `expected_price != terms.price` rechaza (`:417`). Evidencia compra v1 (QA sec. 1 y `testnet-evidence.json`): evento `transfer` buyer -> creator 100 000 000; creator +100 000 000; buyer -102 653 836 = precio + `fee_charged` 2 653 836. Compra v2 (tx `5f23b8ab...445a`): outsider -202 426 329 = 200 000 000 + 2 426 329; creator +200 000 000. Ambas concilian al stroop.
- Beneficiario = creador: destino `work.owner` (`lib.rs:485`), igual al `owner` del recibo (`:438`) y del evento.
- Duplicadas: `LicenseKey(work, buyer, version)` (`lib.rs:423-426`) -> `Error(Contract, #13)`; QA caso 5b. Auto-compra bloqueada (`:405`).
- Atomicidad: la interacción con el SAC va al final (`:481-487`); un fallo revierte todo. Evidencia: caso 6 (pauper) rechazado en simulación sin tx; tx FAILED reales por auth (`441358ba...6865`, `fde8e5aa...41d5`, `697aee5d...d9c8`) cobraron solo fee. Lectura propia: buyer `99897346164` (igual al valor de QA tras la compra v1), outsider `99796698241` (igual al T3 de QA), `work_license_count(1)` = 2.
- Verificación propia on-chain de la autorización de las tx de QA (`getTransaction`, `envelopeJson`): `441358ba` FAILED, auth de `GCCSOC...R33E` (buyer) con firma ausente; `fde8e5aa` FAILED, auth de `GBI56T...SXUM` (creator) con firma ausente. `5f23b8ab` SUCCESS con auth por cuenta de origen (buyer = source, sin entry aparte).
- Nota (Info): el saldo del creator hoy es `100294270524`, distinto del T3 de QA (`100297014663`, delta -2 744 139 stroops). Es coherente con fees de INC2-BC-05 (en curso, el creator firma); no pude confirmarlo por tx. No afecta la conciliación de las compras.
- Diagnóstico observado (Info, relevante para FE): en la simulación fallida del caso 6, `neg-6-pauper-insufficient.txt` línea 33 muestra un evento diagnóstico `license_purchased` emitido **antes** del fallo del `transfer`. Es el efecto descartado por la reversión; un FE nunca debe tomar eventos de una simulación o tx fallida como prueba de compra.

## 3. Hallazgos

### I2-SEC-01 (Alta, heredada R-DEP1) Dependencia vulnerable en el bundle
- **Evidencia:** `app/package.json:14` `"@creit.tech/stellar-wallets-kit": "2.8.0"` (dependencia de producción). `app/src/sdk-smoke.ts:4` la importa y `app/src/App.tsx:1` importa `sdk-smoke`, así que entra al build. `npm audit` y `npm audit --omit=dev` (solo lectura): `29 vulnerabilities (12 low, 6 moderate, 11 high)`, 0 críticas. Altas: `@coinbase/cdp-sdk`, `@creit.tech/stellar-wallets-kit` (directa), `@reown/appkit`, `-controllers`, `-pay`, `-scaffold-ui`, `-ui`, `-utils`, `-wallet`, `abitype`, `zod`. `npm view` de la última versión: `latest = 2.8.0` (modificada 2026-10-28): no hay versión superior con fix. El único `fixAvailable` que reporta npm es `@creit.tech/stellar-wallets-kit@1.9.5` (cambio mayor, a otra API); **no se evaluó ni se aplicó**.
- **Escenario:** el riesgo de la cadena transitiva (WalletConnect/Reown, Coinbase) se materializa cuando se ejecuta el flujo de conexión; hoy solo se referencia `typeof StellarWalletsKit`, pero el código vulnerable viaja en el bundle de una app que firmará pagos.
- **Estado:** **BLOQUEANTE antes de cualquier integración de wallet. NO resuelta.** Fuera del alcance del artefacto G3 (contrato, scripts, bindings), por eso no cambia el veredicto de G3, pero cierra el paso a la tarea de wallet de Inc 3.
- **Alternativa evaluada (solo `npm view`, sin instalar):** `@stellar/freighter-api@6.0.1`, `latest`, publicada 2025-12-03, Apache-2.0, mantenida por cuentas de la organización Stellar, **2 dependencias directas** (`buffer@6.0.3`, `semver@7.7.1`), `unpackedSize` 98 529 bytes. Es mucho menor superficie que el kit (WalletConnect, Coinbase, zod, abitype). Límite: solo cubre Freighter (no multi-wallet), y **no pude ejecutar `npm audit` sobre ella sin instalarla**; el resultado de auditoría queda pendiente. Recomendación: FE la prueba en un directorio descartable con `npm audit` (con autorización) y se decide con evidencia; mínimo para el hackathon: Freighter en testnet.
- **Recomendación inmediata (FE):** quitar la importación de `@creit.tech/stellar-wallets-kit` de `sdk-smoke.ts` (el comentario ya dice que se retira) para no distribuir código vulnerable mientras no se use; ejecutar un gate `npm audit --omit=dev` antes de la tarea de wallet. Prohibido `npm audit fix --force`.

### I2-SEC-02 (Media) QA-D-01: auto-firma del CLI con identidades locales
- **Evidencia on-chain (propia, `getTransaction`):**
  - `68b57e01eb3cb681cb8b93a1c255b64ecb6bf2f8207f7a64fae1a8762e681290`: SUCCESS, ledger 5950901, `publish_terms`, cuenta de origen `GD4WGSYE...PFUS` (outsider), auth de `GBI56T6K...SXUM` (creator) **con firma presente**.
  - `6a7dd9543ff17c1a30ea40e5d703a167204b37fa3027fde1ea469787c6a1bfd2`: SUCCESS, ledger 5950902, `declare_consent`, mismo patrón.
  - Contraste: `fde8e5aa...41d5` y `441358ba...6865` (auth ajeno sin firma) fallan en red.
  - Estado actual (`get_work 1`): `current_version: 2`, `consent_ai_training_allowed: true`, `consent_declared_at: 1795778154`.
- **Diagnóstico: es un problema de herramienta/proceso, no del contrato.** `require_auth` hizo lo correcto: exige la firma de la dirección autorizada y ésta existía. La clave del creator estaba en el mismo keystore y el CLI firmó las entradas de auth por coincidencia de dirección, aunque `--source` fuera otra. Las pruebas de auth negativa con `build-only` + firma del sobre por el atacante (1b, 1d, 10) demuestran que sin la firma del titular la red rechaza.
- **Impacto real:** limitado a testnet y a datos demo. La v1 y la licencia 1 quedaron intactas (verificado: `get_license 1` igual al recibo original, `terms_hash 1a7d162d...825b`, `price_paid 100000000`, `ai_training_allowed false`). El efecto colateral es la integridad de los datos demo (I2-SEC-07). No hay pérdida de fondos ni escalada de privilegios: el "atacante" controlaba la clave del creator.
- **Controles para scripts y demos:**
  1. El actor de cada llamada debe ser `--source` y la dirección del argumento de auth (`--owner`, `--buyer`): añadir en los scripts una aserción `[ "$(addr <alias>)" = "<direccion pasada>" ]` antes de invocar. Los scripts actuales ya cumplen (`seed-demo.sh:12` creator/owner creator; `demo-purchase.sh:14` buyer/buyer), pero no lo imponen.
  2. Para pruebas de auth negativa o roles hostiles, **no** usar `invoke` directo con un keystore que contenga la clave de la víctima: usar el patrón `--build-only` -> `tx simulate` -> `tx sign --sign-with-key <atacante>` -> `tx send` (ya documentado por QA) o un keystore separado para el rol atacante (el aislamiento por directorio de configuración del CLI es [H], verificar antes de adoptarlo).
  3. Documentar la regla en `scripts/stellar/README.md` (BC) y en la estrategia de pruebas (QA): "el CLI no es oráculo de auth negativa".
  4. Antes de la demo y de G4, estado demo limpio (BC-05) y no ejecutar pruebas hostiles contra la obra de la demo.
- **Implicación para Inc 3:** en el frontend firma la wallet del usuario, que solo firma lo que su cuenta autoriza, mostrando la transacción; el vector del CLI no existe en el flujo de producción. Persiste en E2E y scripts de desarrollo que firmen con claves locales (Playwright con claves de prueba): usar identidades distintas y, para el comprador, **hacer `source = buyer`**, así `require_auth` se satisface con la firma de la propia tx y no hay entry de auth aparte que firmar (`5f23b8ab` es ese caso).

### I2-SEC-03 (Baja) Desvío de la regla 9 y ajuste del hook
- **Hechos:** el hook bloqueó un heredoc de QA como "accessing private key material" sin que se tocaran claves; QA lo trató como falso positivo, escribió el script con Write y lo ejecutó; el orquestador lo inspeccionó (sin lectura de claves, firma solo con `tx sign --sign-with-key <alias>`).
- **Causa probable:** `.claude/hooks/guard-commands.mjs:44`, regex `/\.(pem|key|p12|pfx)(\s|$|[|;&>)])/` con la etiqueta "accessing private key material". Coincide con cualquier `.key` seguido de espacio, fin o `;` (por ejemplo `entry.key;` o `e.key ` en un script de Node dentro de un heredoc), no solo con rutas de archivos de clave. (Inferencia: no vi el heredoc bloqueado.) Como contraste, dos comandos míos fueron bloqueados por falsos positivos distintos (el patrón `keys show|keys secret` dentro de un grep, la cadena `.env` dentro de un grep): el hook inspecciona texto, no intención; lo resolví con la herramienta Grep, sin variantes del comando.
- **Riesgo (opinión):** **Bajo en este caso** (acción legítima, script revisado, sin claves) pero **el patrón es el riesgo**: "si el hook bloquea, escribir un archivo y ejecutarlo" es exactamente la vía de evasión de un bloqueo verdadero, y el hook no puede ver el contenido de un archivo que se ejecuta después (el guard inspecciona la línea de comandos). Si se normaliza, el control pierde valor. La regla 9 ("no buscar variantes de una acción prohibida") se infringió en la forma, aunque no en el fondo; QA lo declaró con transparencia, lo que es lo correcto.
- **Recomendaciones (el hook es del orquestador):**
  1. Proceso: ante un bloqueo, el agente devuelve BLOCKED o lo declara y pide al orquestador revisar y ejecutar; no autoejecuta la variante. Si se permite excepción, que el orquestador inspeccione el script **antes** de la ejecución y lo registre en EXECUTION-STATE (aquí fue posterior a la ejecución, según el reporte).
  2. Hook: acotar la regla de la línea 44 a rutas de archivos y a comandos de lectura: exigir separador de ruta o nombre de archivo (`[\w./\\~-]+\.(pem|p12|pfx)\b`, y `\.key` solo cuando es el nombre de un archivo y no una propiedad de objeto) y combinarla con un verbo de lectura/copia (`cat|type|Get-Content|cp|copy|scp|curl -F`). Conservar el bloqueo de `keys show|secret` y de `~/.config/stellar`. Añadir casos de prueba al hook (un heredoc con `x.key;` debe pasar; `cat id.key` debe bloquear).
  3. Compensar: un chequeo posterior (pre-commit o QA) que busque el patrón S-strkey en lo escrito, que es el control real contra fugas.

### I2-SEC-04 (Baja) Colisión de #10: mitigación por `contract_id` validada
- **Evidencia (propia, sobre los archivos de QA):** `docs/qa/evidence/G3/neg-6-pauper-insufficient.txt`: el primer evento `error` (evento 3) es del contrato `d7928b72...` = `CDLZFC3S...GYSC` (SAC), luego dos eventos `error` del registry; resultado final `Error(Contract, #10)`. `neg-2a-stale-version-v1-quote.txt`: el evento `error` (evento 1) es del contrato `bfd89d1c...` = `CC75RHI4...PTBV` (registry), sin `fn_call` de `transfer`. El texto externo es idéntico (`HostError: Error(Contract, #10)`).
- **Validación de la mitigación:** decidir por `contract_id` de los eventos `error` es correcta y más robusta que mapear por número: generaliza a **cualquier** código del SAC en 1..17 (trustline ausente, cuenta no autorizada), no solo al #10. Requisitos: (a) si **algún** evento `error` tiene `contract_id == SAC`, es error del token; (b) si todos son del registry, mapear con la tabla; (c) no usar el último evento (en el caso 6 el último es del registry, "VM call trapped"), ni el texto; (d) sin eventos diagnósticos, mensaje genérico y nunca el mapeo del registry por defecto (el `diagnosticEventsJson` de `getTransaction` vino vacío para SUCCESS según QA; la señal vale en la simulación fallida). No hay riesgo de fondos (I1-SEC-01 se mantiene Baja): `payment_token` inmutable y un fallo del SAC revierte todo.
- **Dónde documentarlo para Inc 3:**
  1. `CONTRACT-INTERFACE` §10.3 (dueño SA, es QA-D-02): regla normativa por emisor.
  2. Un mapeador único en el FE (por ejemplo `app/src/contract/errors.ts`, dueño FE) con la regla y **pruebas con fixtures reales** tomadas de `neg-6` y `neg-2a` (los dos XDR de eventos).
  3. Una línea en `docs/deployment/CONTRACTS.md` junto al SAC, y el precheck `price + fee + RESERVE_MARGIN` de §10.3 que evita llegar al error del token en el caso normal.

### I2-SEC-05 (Baja) Archivado/TTL (I1-SEC-03)
- **Evidencia:** `lib.rs:17-18` `TTL_THRESHOLD = 30*DAY = 518 400`, `TTL_EXTEND_TO = 90*DAY = 1 555 200`. `testnet-evidence.json` `ttl.networkStateArchival`: `max_entry_ttl 3 110 400`, `min_persistent_ttl 120 960`. 518 400 > 120 960 y 1 555 200 < 3 110 400: aceptado por la red (el despliegue y las escrituras tuvieron éxito con esos valores). `docs/qa/evidence/G3/ttl-after-bump-send.txt`: instancia `liveUntil 7505954`, `Work(1)` `7505959`, restante ~1 555 000 ledgers (~90 días).
- **Residual:** (a) **no se probó el archivado real ni la restauración** (TC-124 NOT RUN: no es alcanzable antes de ~7 días en testnet); sigue siendo [H] que una entrada archivada hace fallar la tx y no se lee como ausente; (b) la parte "bump extiende" quedó sin observar (`bump_license` por `71d950e2...78bc4d` no cambió `liveUntil`, comportamiento esperado de `extend_ttl(threshold, extend_to)`); (c) 90 días desde 2026-11-27 vence ~2027-02-25: el demo se degrada si nadie hace `bump_*` pasados ~60 días; (d) `bump_*` no requiere auth (`lib.rs:493-537`), cualquiera paga la renta: no es un riesgo, es un servicio.
- **Mitigación para Inc 3:** si una simulación devuelve `restore_preamble`, el FE ejecuta el flujo de restauración y reintenta; documentar el procedimiento de `stellar contract restore` ya descrito por QA. Abierta, Baja, no explotable.

### I2-SEC-06 (Baja) Bindings
- **Evidencia:** `app/src/contract/index.ts:9-10` id y RPC fijos (públicos, testnet); `:12-22` `createLicenseRegistryClient` acepta `opts.contractId` y `opts.rpcUrl` sin validar contra `RPC_HOST_ALLOWLIST` de `app/src/config/network.ts:5` (el cliente no usa `loadNetworkConfig`); la passphrase sí es fija (`:17`). El id aparece en `index.ts:9`, `client.test.ts` y `docs/deployment/`: un redeploy exige cambiar 3 lugares. Los tres archivos de `src/` llevan `// @ts-nocheck` (`gen-bindings.sh:14`), lo que apaga el chequeo de tipos justo en código que maneja `i128` y errores.
- **Valoración:** passphrase e id fijos de testnet no son un hallazgo (datos públicos, testnet-only; Info). La generación con `npx --no-install @stellar/stellar-sdk generate` queda anclada al SDK ya instalado `17.4.0` (`gen-bindings.sh:11`), sin dependencias nuevas y sin red de npm; el fallback `stellar contract bindings typescript` está marcado como obsoleto: aceptable. El código generado no se escribió a mano. Los montos son `bigint` (verificado por BC). Las 10/10 pruebas de Vitest y `npm run build` los ejecutó el orquestador; yo no los repetí.
- **Recomendación:** la fábrica debe tomar `NetworkConfig` de `loadNetworkConfig(import.meta.env)` (host en allowlist, passphrase exacta) y comparar `contractId` con `VITE_CONTRACT_ID`; mantener una prueba que falle si el id del cliente difiere de `docs/deployment/CONTRACTS.md`; al regenerar, revisar el diff del código generado (viene de la spec on-chain, que es entrada no confiable si apunta a otro id).

### I2-SEC-07 (Baja) Estado demo alterado
- **Evidencia:** `get_license 2` (`work_id 1`, buyer outsider, `terms_version 2`, `price_paid 200000000`, `terms_hash abababab...abab`, `ai_training_allowed false`): una licencia legítima quedó atada a un hash placeholder, no al JSON canónico; obra 1 con `current_version 2` y consentimiento vigente `true` mientras las licencias dicen `false`.
- **Riesgo:** una demo o UI sobre la obra 1 mostraría consentimiento "IA permitida" y términos sin JSON verificable. El contrato es inmutable por diseño y no se puede corregir; sí se puede dejar de usar esa obra. INC2-BC-05 (obra canónica limpia) lo cubre; la obra 1 queda como evidencia de pruebas, no como demo.

### I2-SEC-08 (Info) SEC-03 y SEC-05
- Sin cambio: SEC-03 (squatting de contenido ajeno, inherente) y SEC-05 (strings y `terms_uri` no confiables) siguen diferidos. Datos on-chain actuales: `terms_uri ""`, título y descripción ficticios, sin datos personales; las direcciones G son públicas. Reglas para el FE en Inc 3: renderizar `title`, `description` y `terms_uri` solo como texto, enlazar únicamente `https:` con `rel="noopener noreferrer"`, mostrar el aviso de declaración propia del creador y el hash completo de los términos.

### I2-SEC-09 (Info) Controles positivos
Solo testnet; sin secretos; admin nulo y `payment_token` = SAC XLM; WASM = aprobado; pago, beneficiario, duplicadas e inmutabilidad verificados; replay no reaplica (caso 8: la red devolvió la tx original / `TRY_AGAIN_LATER`, sin segunda licencia ni cobro; no se observó `txBadSeq`, matiz ya declarado por QA); eventos `work_registered`, `consent_declared`, `terms_published`, `license_purchased` presentes. `cargo audit` no está instalado (`error: no such command: audit`): sin auditoría de advisories de Rust, límite heredado de INC1.

## 4. Recomendaciones para Inc 3

**Flujo wallet -> firmar -> enviar (compra):**
1. **Conexión:** verificar red antes de firmar (la wallet debe reportar testnet; si no, rechazar con mensaje claro). Cliente creado con `loadNetworkConfig` (I2-SEC-06). Nunca pedir ni guardar claves; ninguna variable `VITE_*` contiene secretos (van al bundle público).
2. **Construir:** `publicKey` = cuenta conectada y **fuente de la tx = comprador**, así no hay auth entry aparte que firmar. Los parámetros de `purchase` (`terms_version`, `expected_price`, `expected_terms_hash`) salen de una lectura fresca de `get_listing`/`get_terms`, mostrados al usuario (precio, versión, hash) antes de pedir la firma.
3. **Simular y precheck:** `simulateTransaction`; si hay `restore_preamble`, restaurar y reintentar; saldo del SAC >= `price + fee + RESERVE_MARGIN` antes de firmar. Los errores de simulación se mapean por emisor (I2-SEC-04): ningún fondo se mueve y no hay fee.
4. **Firmar:** `signTransaction` con la passphrase de testnet explícita. Distinguir los resultados de la wallet:
   - **Cancelación** (el usuario cierra o rechaza en el popup): estado inactivo, sin mensaje de fallo ni reintento automático; no se envió nada.
   - **Rechazo por política/estado de la wallet** (bloqueada, red o cuenta distinta, sin permiso): mensaje accionable, tampoco se envió nada.
   - **Falla técnica del firmante** (error inesperado): mensaje genérico con detalle técnico colapsable.
   Los códigos exactos de error dependen de la wallet o del kit elegido: [H], clasificarlos con pruebas contra la wallet real cuando se decida R-DEP1.
5. **Enviar y confirmar:** `sendTransaction` y sondear `getTransaction` por hash con tiempo máximo. `PENDING`/`NOT_FOUND`/`TRY_AGAIN_LATER` son **estado desconocido, no fallo**: no reconstruir ni reenviar otra tx sin antes consultar `find_license` (el contrato igualmente bloquea la duplicada con #13, pero el usuario podría pagar fee en vano). `FAILED` en cadena = fee cobrado, sin efecto (casos 1b/1d/10). **Éxito solo con `SUCCESS` de `getTransaction`** y luego verificar leyendo `get_license`; nunca por eventos de simulación o diagnósticos (I2-SEC-04, caso 6).
6. **Error #10:** mapear por `contract_id` de los eventos `error` según I2-SEC-04, con fixtures de `neg-6` y `neg-2a`; sin eventos, mensaje genérico.
7. **E2E y desarrollo:** identidades distintas por rol; un test de auth negativa no puede compartir keystore con la víctima (QA-D-01); sin pruebas hostiles contra la obra de la demo.
8. **Dependencias:** resolver R-DEP1 **antes** del primer commit con código de wallet; retirar ya la importación del kit de `sdk-smoke.ts`; gate `npm audit --omit=dev` sin altas explicadas; no usar `npm audit fix --force`.
9. **Datos no confiables (SEC-05):** reglas de I2-SEC-08. Pre-demo: obra canónica de BC-05 y `bump_instance`/`bump_work` si la demo se aleja de la fecha de despliegue.

## 5. Comandos ejecutados (todos de solo lectura)
- Herramienta Grep: patrones de mainnet/pubnet (scripts, app/src, docs/deployment), S-strkey (todo el repo), `secret|mnemonic|seed|private.?key` (scripts, bindings, docs/deployment, evidencia QA). Resultados en 2.1 y 2.2.
- `stellar --version` -> `stellar 30.0.1`.
- `stellar contract invoke --id CC75RHI4... --network testnet --source humanmade-deployer --send=no -- payment_token | admin | interface_version | get_work --work_id 1 | get_license --license_id 1|2 | work_license_count --work_id 1`; `... CDLZFC3S... -- balance --id <creator|buyer|outsider>`.
- `stellar contract fetch --id CC75RHI4... --network testnet --out-file <scratchpad>/onchain.wasm` + `sha256sum` -> `5ca0cdbf...8300f0`.
- `node scripts/stellar/rpc.mjs network | tx <hash>` para `5b3d3175...`, `68b57e01...`, `6a7dd954...`, `441358ba...`, `fde8e5aa...`, `5f23b8ab...`.
- `sha256sum scripts/stellar/demo/demo-content.txt` -> `159fc89f...94ef` (= `content_hash` on-chain).
- `StrKey.encodeContract` (`@stellar/stellar-sdk` local) sobre los hashes de contrato de los diagnostic events.
- `npm audit`, `npm audit --omit=dev`, `npm audit --json` (sin fix), `npm ls`, `npm view @stellar/freighter-api ...`, `npm view @creit.tech/stellar-wallets-kit ...`.
- `cargo audit --version` -> no instalado.
- `git check-ignore`/`git ls-files` para verificar la cobertura de `.gitignore` y que no hay identidades versionadas.
- Fueron bloqueados por el hook (falsos positivos sobre mi propio texto de búsqueda) dos comandos Bash; no busqué variantes del mismo comando y usé la herramienta Grep.

## 6. Veredicto G3

**Estado de ejecución: PASS. Veredicto de seguridad: GO para G3 (acotado al despliegue en testnet).**
- Fundamento: sin Críticas; el despliegue, los roles (admin nulo, `payment_token` = SAC XLM, WASM aprobado), el pago (monto, beneficiario, duplicadas, atomicidad), la inmutabilidad de licencias, testnet-only y la ausencia de secretos están verificados con evidencia propia on-chain. QA-D-01 es un problema de herramienta, no del contrato, sin pérdida de fondos.
- **Excepción declarada:** I2-SEC-01 (R-DEP1) está **Abierta y rated Alta**; no afecta al contrato ni a los artefactos revisados en G3, por lo que no bloquea este gate, pero **es BLOQUEANTE para la integración de wallet de Inc 3 y requiere su propia revisión de cierre**. Si el orquestador aplica la regla "ninguna Alta abierta" sin acotar por alcance, el veredicto pasa a **NO-GO** hasta resolver R-DEP1 o retirar el kit del bundle. Mi recomendación mínima es retirar la importación de `sdk-smoke.ts` antes de G4.
- Condiciones no bloqueantes antes de G4: estado demo limpio (BC-05, I2-SEC-07), regla del #10 en CONTRACT-INTERFACE §10.3 y en el FE (I2-SEC-04), aserción actor = `--source` en los scripts (I2-SEC-02), fábrica del cliente con la allowlist (I2-SEC-06), ajuste del hook y del proceso (I2-SEC-03), TC-124 de archivado cuando sea alcanzable (I2-SEC-05).
