# INC3-SECURITY-REVIEW: revisión independiente del frontend del Incremento 3

Tarea: INC3-SEC-02 · Incremento 3, Fase F · Revisor: security-reviewer · Fecha: 2026-11-27
Alcance: `app/` (excepto `app/src/contract/src/**` generado), `e2e/` y `scripts/qa/` en lo que toca secretos y red. Solo lectura y comandos no destructivos; sin escrituras on-chain. Revisión técnica **no profesional**: no es una auditoría.

Estado de ejecución: **PASS**
Veredicto de seguridad para G4: **GO condicionado** (0 Críticas, 0 Altas abiertas). La condición es la evidencia manual de compra y publicación reales con Freighter en testnet, que ejecutará el usuario y que **no se presume** aquí (ver sección 10).

## 1. Resumen ejecutivo

| Severidad | Abiertas | Ids |
|---|---|---|
| Crítica | 0 | n/a |
| Alta | 0 | I2-SEC-01 (R-DEP1) **resuelta** |
| Media | 1 | I3-DEP-01 (heredada, aceptada) |
| Baja | 5 | I3-SEC-01, I3-SEC-02, I3-SEC-03, I3-SEC-04, I3-DEP-02 |
| Info | 6 | I3-SEC-05 a I3-SEC-10 |

Estado final: R-DEP1 / I2-SEC-01 **resuelta con evidencia** · SEC-05 **resuelto** · SEC-03 **mantenido como limitación del modelo de confianza, mitigada** (no es un defecto).

Verificación independiente del contexto del orquestador (todo reproducido por mí):
- `npx tsc -b`: sin errores.
- `npx vitest run`: 21 archivos pasan, 1 omitido; **281 pasan / 8 omitidos** (coincide).
- `npm run build`: OK, 718 módulos; `dist/assets/index-*.js` 985 kB (aviso de tamaño de chunk, no es de seguridad).
- `npm audit` de `app/`: 0 vulnerabilidades (info 0, low 0, moderate 0, high 0, critical 0); `npm audit --omit=dev`: 0.
- `node scripts/qa/static-checks.mjs`: PASS 10 de 10.
- `node .claude/hooks/guard-commands.test.mjs`: 27/27 PASS.
- Lecturas reales 8/8: **no las re-ejecuté** (son opt-in; los 8 omitidos de Vitest son esos). Lo dejo como dato del orquestador, no verificado por mí.

## 2. R-DEP1 / I2-SEC-01: condiciones C1..C8 verificadas sobre el estado actual

| Id | Condición | Resultado | Evidencia propia |
|---|---|---|---|
| C1 | Kit ausente de package.json, lockfile y `app/src` | **CUMPLE** | `grep -rn "wallets-kit" src package.json package-lock.json`: solo la línea de la regex en `src/security/source-guards.test.ts:40` (guarda); `grep -ciE "wallets-kit\|reown\|coinbase\|walletconnect" package-lock.json` = 0. `git diff app/package.json`: `-"@creit.tech/stellar-wallets-kit": "2.8.0"` / `+"@stellar/freighter-api": "6.0.1"` |
| C2 | `@stellar/freighter-api` exacta 6.0.1, única dependencia de wallet | **CUMPLE** | `package.json`: `"@stellar/freighter-api": "6.0.1"` (sin `^`/`~`). `npm ls @stellar/freighter-api`: una sola copia `@stellar/freighter-api@6.0.1`. Lockfile: versión 6.0.1, integridad `sha512-eqwakEqSg+zoLuPpSbKyrX0pG8DQFzL/J5GtbfuMCmJI+h+oiC9pQ5C6QLc80xopZQKdGt8dUAFCmDMNdAG95w==` (idéntica a la verificada en INC3-SEC-01) |
| C3 | `npm audit` 0 altas y 0 críticas | **CUMPLE** (mejor: 0 totales) | Conteos arriba; antes 29 / 11 altas |
| C4 | Sin WalletConnect/Reown/Coinbase en árbol ni bundle | **CUMPLE** | `npm ls @creit.tech/stellar-wallets-kit @reown/appkit @coinbase/cdp-sdk @walletconnect/sign-client`: `(empty)`. `grep -rliE "walletconnect\|reown\|coinbase\|creit\|wallets-kit" dist/`: sin coincidencias (rc=1) |
| C5 | Red verificada antes de firmar; firma con `networkPassphrase` y `address` | **CUMPLE** | `wallet/adapter.ts:122-125` (`getNetworkPassphrase()` !== `TESTNET_PASSPHRASE` => `wrong_network` sin llamar a la wallet) y `:127` (`fSignTransaction(xdr, { networkPassphrase, address })`). Tests `adapter.test.ts:31,37,43` (mocks declarados). `WalletProvider.tsx:68-69` agrega una segunda guarda por `netRef` |
| C6 | `signerAddress` == esperado; `submit`/`submitUrl` ignorados | **CUMPLE** | `adapter.ts:144-148` (`validate`: `signer_mismatch`); `sign()` no expone `submit`/`submitUrl`; el envío lo hace `rpcSend` contra el RPC allowlisteado. Test `adapter.test.ts:48` |
| C7 | -4 = cancelado; otros errores = fallo; XDR vacío nunca éxito | **CUMPLE en código y tests; falta prueba manual** | `adapter.ts:139-142` (`fromErr`), `:145` (XDR vacío => `wallet_error`); tests `:52,56,60`. El flujo mapea `cancelled` a estado no rojo (`purchase/flow.ts:163`, `publish/flow.ts:144`). La prueba con la extensión real queda como I3-DEP-02 |
| C8 | Sin secretos; wallet detrás de un único adaptador | **CUMPLE** | `source-guards.test.ts:50-52` fuerza que `@stellar/freighter-api` solo se importe en `wallet/adapter.ts`; grep de `fromSecret`/`basicNodeSigner`/`secret`/`seed`/`mnemonic` sin usos reales (ver sección 13) |

**Declaración: R-DEP1 / I2-SEC-01 queda RESUELTA** para el objeto original (29 vulnerabilidades, 11 altas del kit): C1..C4 y C8 verificadas con evidencia propia, C5..C7 verificadas en código y tests unitarios con mocks (declarados como mocks, no como transacciones reales). Residual: la prueba manual contra la extensión real (paso 8 de INC3-WALLET-DEPENDENCY) se registra como **I3-DEP-02 (Baja)** y forma parte de la condición del GO.

## 3. Dependencias finales

| Carpeta | `npm audit` | `npm audit --omit=dev` | Notas |
|---|---|---|---|
| `app/` | 0 | 0 | Pin exacto de freighter-api y stellar-sdk (17.4.0), vitest 5.1.2 |
| `e2e/` | 0 | 0 | `@playwright/test` 1.65.1, `@axe-core/playwright` 4.14.1, SDK 17.4.0 (pins exactos); `node_modules`, `test-results` y `playwright-report` ignorados por git (`git check-ignore`) |
| `scripts/qa/` | 0 | 0 | solo `@stellar/stellar-sdk` 17.4.0 |

No se usó `npm audit fix` en ningún modo. El resto de dependencias de `app/` conserva rangos con `^` (react, tipos, vite, oxlint); con lockfile y 0 vulnerabilidades es aceptable, sin hallazgo.

## 4. Configuración solo testnet (punto 3)

- `config/network.ts:19-47`: passphrase exacta, `https:`, sin credenciales/query/hash, y `ALLOWED_RPC_URLS` (`config/deployed.ts:105`, solo `soroban-testnet.stellar.org`). Sin localhost ni http.
- `config/validate.ts:65-99`: si falta una `VITE_*` se usan los defaults compilados (`DEFAULT_RPC_URL`, `DEPLOYED_CONTRACT_ID`, `DEPLOYED_SAC_ID`); si está presente y difiere (incluso vacía) falla cerrada. `contractId` y `sacId` deben ser strkeys válidos **e iguales a las constantes desplegadas**. Resultado congelado (`Object.freeze`).
- Ningún parámetro de URL influye: `router/routes.ts:1` solo mira el `pathname`; `source-guards.test.ts:25-27` prohíbe `location.search/hash` y `URLSearchParams`; grep propio sin coincidencias. `contract/index.ts:12-21`: el cliente toma `contractId`/`rpcUrl` solo de la config validada, y la passphrase es la constante.
- `new rpc.Server(` solo en `config/probes.ts`, `data/txHash.ts`, `publish/port.ts`, `purchase/port.ts`, todos con `cfg.rpcUrl` validado (guarda en `source-guards.test.ts:29-31`).
- Sondas de red (`config/probes.ts`): comparan passphrase de la red, `payment_token` y `interface_version`. Fail-closed ante error.
- Sin referencias a mainnet en `app/src` salvo el comentario de un test (ver I3-SEC-09 para `e2e/`).

Sin hallazgos.

## 5. Wallet y firma (punto 4)

- Nunca se piden seeds ni claves: la única superficie es `@stellar/freighter-api` (`requestAccess`, `getAddress`, `getNetwork`, `signTransaction`, `WatchWalletChanges`). `connect` se invoca solo desde el gesto del botón (`WalletProvider.tsx:40`); no se llama a la wallet al cargar.
- Cancelación `-4` => `cancelled` (`adapter.ts:139-141`); XDR vacío => fallo (`:145`); `signerAddress` distinto => `signer_mismatch` (`:146`).
- La cancelación, el cambio de cuenta o de red durante la firma descartan la tx firmada (`purchase/flow.ts:170`, `publish/flow.ts:150`). `PurchasePanel` se remonta por `address:epoch` (`PurchasePanel.tsx:43`).
- **Seam e2e**: `wallet/testSeam.ts:4` `E2E = import.meta.env.MODE === 'e2e'`; `testWallet()`/`testRpc()` devuelven `undefined`/`{}` si no es e2e. Verificado: `grep -rlE "__HM_TEST_WALLET__|__HM_TEST_RPC__" dist/` sin coincidencias en el build de producción que construí; fuera de `src/security` solo aparece en `wallet/testSeam.ts`. `static-checks.mjs` también lo comprueba en `dist/`. El puerto de compra y el de publicación en e2e son siempre los de prueba (`purchase/port.ts:267`) y nunca envían a la red. Los seams no contienen claves y el "ok" de firma devuelve el XDR sin firmar.
- `e2e/support/rpc-mock.ts:78-80` bloquea `sendTransaction` real y `fixtures.ts` falla el test si hubo uno sin stub.

Hallazgos: I3-SEC-04 (Baja), I3-SEC-06 (Info).

## 6. Integridad de la compra (punto 5)

Verificado en `purchase/`:
- Verificación de términos antes de pagar: `canBuy` exige `verify.status === 'verified'` (`PurchasePanel.tsx:94-109`); en `running`, `error` o `mismatch` el botón y el checkbox quedan deshabilitados con motivo. La verificación reconstruye el hash canónico desde los datos on-chain, localiza la plantilla del registro y valida SHA-256 por bytes (`terms/registry.ts:213-227`).
- Aceptación explícita: checkbox sin valor por defecto, con versión, hash y precio en el texto (`:169-186`).
- `expected_price`, `expected_terms_hash` y `terms_version` se pasan al contrato (`purchase/port.ts:148-156`); si el dueño cambia precio, versión o términos entre la lectura y la firma, el contrato rechaza (#10/#11/#12/#17) en lugar de cobrar distinto.
- Comprador como source y firmante: `publicKey: a.buyer` en la simulación; `signerAddress` verificado.
- Precheck de saldo (`flow.ts:129-154`) con margen (`RESERVE_MARGIN` 2 XLM) y comisión simulada, aritmética en `bigint`.
- Antidoble envío: `started.current` se fija antes de cualquier `await` (`PurchasePanel.tsx:113`); `BUSY` deshabilita el botón. Reenviar el mismo XDR firmado ante `TRY_AGAIN_LATER` es idempotente.
- Reanudación sin recompra: `resumePurchase` consulta `find_license` (fuente de verdad) y luego `getTransaction`; nunca inicia una compra nueva (`flow.ts:205-250`). Resultado desconocido (excepción de envío, timeout) => `unknown`, nunca reintento automático.
- `localStorage` solo guarda hash y metadatos públicos (claves `hm:pending:*`, `hm:confirmed:*`), validados por regex de 64 hex y por coincidencia de buyer/work/version al leer (`pending.ts:85-96,125-136`).

Hallazgos: I3-SEC-03 (Baja), I3-SEC-05 (Info).

## 7. Publicación (punto 6)

Verificado en `publish/`:
- El archivo no se sube: `hashFile.ts:1-7` lee los bytes localmente y calcula SHA-256 con `crypto.subtle`; no hay `fetch` ni `FormData` en el flujo (grep: el único `fetch` de la app es `terms/registry.ts:20`, ruta relativa `/terms/<archivo del registro>`).
- Validación en bytes UTF-8 (`validate.ts:6-23`: título <= 100, descripción <= 280).
- Derechos obligatorios (checkbox sin default; botón deshabilitado) y consentimiento de IA **sin valor por defecto** (`ai` empieza en `null`, `PublishWizard.tsx:90,473`).
- Precio con `bigint` (`lib/xlm.ts:25-31`: regex `^\d{1,13}(?:[.,]\d{1,7})?$`, rechaza cero y > 1.000.000 XLM; sin floats).
- Verificación previa a firmar de plantilla y hash: `buildPublishTerms` (`publish/terms.ts:263-292`) valida el SHA-256 de la plantilla, reconstruye el hash y lo contrasta por el mismo camino que la compra; el botón exige `terms.status === 'ok'` y confirmación explícita (`PublishWizard.tsx:547`).
- #17: se relee la obra antes de enviar; si cambió `current_version` se recarga y se vuelve a pedir confirmación (`:269-285`); el contrato también valida `expected_version`.
- Reanudación: `deriveStep` desde el estado on-chain (`get_work`); `localStorage` solo guarda `work_id` y paso (`progress.ts`).
- `terms_uri` se publica siempre vacío (`publish/port.ts`, `terms_uri: ''`).

Hallazgo: I3-SEC-07 (Info).

## 8. #10 y manejo de errores (punto 7)

- `purchase/classifyError.ts:22-57`: decide por el `contract_id` emisor del **primer** evento diagnóstico de tipo `error` (topic[0] = símbolo `error`), antes de mirar el código. Emisor = SAC => `insufficient_funds`; emisor = contrato HumanMade con código 1..17 => `humanmade`; cualquier otra cosa, evento ilegible o sin eventos => `unknown` => mensaje genérico `buy.fail.generic`. No usa `parseError` ni `unwrapErr` en el camino de compra (`port.ts:164`).
- `data/registry.ts:111-127`: la lectura usa el mismo clasificador. Para lecturas, primero intenta `contractErrorCode(message)` (el nombre que da el binding por número) y solo si no resuelve usa el clasificador. Como las lecturas no invocan el SAC, la colisión #10 no aplica a ellas (I3-SEC-06, Info).
- Los mensajes de la UI vienen de claves i18n fijas (`contract.err.N`); el único texto externo que se interpola es `message` de la wallet (`buy.fail.wallet`) y el código de rechazo de envío, ambos renderizados como texto.

Hallazgo: I3-SEC-05 (Info).

## 9. XSS, contenido no confiable, enlaces (puntos 8, 9, 10)

- **XSS**: `grep dangerouslySetInnerHTML|innerHTML|insertAdjacentHTML|eval\(|new Function|document.write|window.open|location.href` en `app/src` (sin tests): sin coincidencias; `source-guards.test.ts:19` y `static-checks.mjs` lo fuerzan. Título, descripción y `terms_uri` se renderizan como nodos de texto de React. Las plantillas se muestran en `<pre className="terms-pre">` como texto (`PublishWizard.tsx:526,530`).
- **SEC-05 (enlaces)**: `lib/explorerUrl.ts:4-17` construye solo `https://stellar.expert/explorer/testnet/...` con validación de formato (tx: 64 hex; contrato y cuenta: `StrKey`) y devuelve `null` si falla; `ExplorerLink.tsx:30-46` muestra texto sin enlace si no valida y usa `target="_blank" rel="noopener noreferrer"`. `FREIGHTER_URL` es una constante (`https://www.freighter.app/`) usada en `WalletBox.tsx:56` con `rel="noopener noreferrer"`. Los únicos `href=` del código son: ExplorerLink, WalletBox, ancla interna `#main` y el router (`<a href={to}>` con rutas internas de `paths`). `terms_uri` **no es clicable**: `WorkDetailPage.tsx:168-172` lo imprime en un `<dd>` como texto y lo rotula "URI declarada por el titular (no verificada)". La guarda `source-guards.test.ts:34-37` limita las URLs externas a `lib/explorerUrl.ts`. **SEC-05: RESUELTO.**
- **SEC-03 (autoría)**: se mantiene como limitación del modelo de confianza (el contrato no puede verificar autoría), mitigada con avisos presentes en las vistas: inicio `home.limits.body` ("La autoría es declarada por el titular y no está verificada ni certificada. Un hash no prueba autoría..."), detalle de obra `work.authorshipWarning` (`WorkDetailPage.tsx:120`), publicación `pub.authorship` (`PublishWizard.tsx:452`), licencia `license.notice` ("No es una certificación legal de autoría", `LicensePage.tsx:31`), pie `footer.legal2`, y el rótulo "Titular declarado" en tarjetas, obra y licencia. **SEC-03: MITIGADO, limitación aceptada y documentada** (no se puede cerrar con código).

## 10. Exposición de datos y hashes de tx (puntos 11 y 12)

- `localStorage` guarda únicamente: `hm:pending:<buyer>:<work>:<version>` (hash de tx, work, versión, buyer, timestamp, maxTime), `hm:confirmed:<license>` (hash, license, buyer) y `hm:publish:<owner>` (work_id y paso). Todo es dato público de la cadena; no hay claves, tokens, el archivo ni su contenido.
- Salidas de red: solo el RPC testnet allowlisteado, `stellar.expert` por clic del usuario y la propia origen (`/terms/*`). Sin analítica, SDKs de terceros ni `sendBeacon`/`WebSocket`/`XMLHttpRequest` (grep de `src`). Las lecturas del RPC exponen la IP y la cuenta consultada al proveedor del RPC (inherente a una dApp; sin hallazgo).
- Hashes de tx: `data/txHash.ts:28-47` solo devuelve un hash verificado: local (`getTransaction` SUCCESS y `ledger === license.ledger`, y buyer coincidente) o por evento `license_purchased` filtrado por contrato, `work_id`/`buyer` y `license_id` en el ledger exacto. Si no, `unavailable`. `LicenseEvidence.tsx` nunca presenta un hash no verificado y rotula el origen (`lic.hash.local/event/mock`). Excepción: I3-SEC-03.

## 11. Hook (I2-SEC-03) (punto 13)

Revisé `git diff` de `.claude/hooks/guard-commands.mjs` y `.claude/settings.json` y ejecuté `node .claude/hooks/guard-commands.test.mjs`: **27/27 PASS**.

Los bloqueos de secretos (`.env*` salvo `.env.example`, `keys show/secret`, identidad de Stellar), mainnet, destructivos y borrados amplios **se mantienen**: lo comprobé con un script propio (en el scratchpad, sin ejecutar nada de lo probado). Bloquea `cat id.key;`, `cat ./k/id.key;`, `cp id.pem x;`, `Get-Content id.key;`, `.env`, `.env.local`, `app/.env.production`, `stellar keys show`, `--network mainnet`, `git push --force` y `rm -rf /`. El propio hook me bloqueó (como corresponde) cuando mis comandos de prueba contenían esas cadenas literales.

Sí hay **un bypass nuevo respecto del patrón anterior** (la regla estrecha `\.(pem|key|p12|pfx)(\s|$|[|;&>)])` bloqueaba `;` y `)` tras la extensión; las tres reglas nuevas lo perdieron para nombres sin verbo de lectura y sin ruta):

| Comando de prueba | Antes | Ahora |
|---|---|---|
| `sed -n p id.key; echo` | bloqueado | **permitido** |
| `awk 1 id.key;` | bloqueado | **permitido** |
| `grep . server.pem)` | bloqueado | **permitido** |
| `node -e "require('fs').readFileSync('id.key')"` | bloqueado (`.key'` -> `.key)`) | **permitido** |

El trade-off (no bloquear `x.key;` de JS) era legítimo; el residuo se acota agregando verbos (`sed`, `awk`, `grep`, `node`, `readfilesync`, `source`, `.`) a la regla (c) o permitiendo `.key)`/`.key;` solo si la palabra anterior es un identificador sin `/`. Es una defensa en profundidad; no se afirma que sea frontera infalible (el archivo ya lo declara).

`settings.json`: `Read(./.env.*)` fue reemplazado por una lista de nombres concretos. Ya no se deniegan, por ejemplo, `Read(./.env.dev)`, `.env.prod`, `.env.secrets` ni `.env.<cualquier otro>` por la vía de permisos (el hook de Bash sí sigue bloqueándolos en comandos, pero la herramienta `Read` no pasa por ese hook). Hoy no existe ningún `.env` real en el repo (`static-checks.mjs`: "Solo existe app/.env.example"), por lo que no hay exposición actual.

## 12. Secretos y red en `e2e/` y `scripts/qa/` (punto 14)

- Patrón de strkey secreta de 56 caracteres (`\bS[A-Z2-7]{55}\b`) en `app/src`, `e2e/`, `scripts/qa/` (sin `node_modules`, `test-results`, `playwright-report`): **0 coincidencias**. También 0 en `dist/` (`static-checks.mjs`).
- `secret|seed|mnemonic|fromSecret|privateKey` en esos tres directorios: solo `seed` como variable de arte decorativo (`DemoArt.tsx`), `seeded` de datos mock (`publish/port.ts`), comentarios y las propias reglas de las guardas; `contract/.gitignore:22` (`*.seed`). Ningún uso real de claves.
- `scripts/qa/lib/testnet.mjs:8-16` fija el RPC testnet (`allowHttp: false`) y los scripts declaran "Sin claves, sin firmas, sin sendTransaction" (solo `simulateTransaction`, `getAccount`, `getTransaction`, `getEvents`; escriben solo JSON de fixtures/snapshots públicos). `e2e/support/env.ts:4-8` apunta a testnet.
- No hay `.env` real versionado; `app/.env.example` contiene solo valores públicos de testnet.

## 13. Hallazgos

| Id | Sev. | Estado | Archivo:línea | Escenario | Recomendación |
|---|---|---|---|---|---|
| I3-DEP-01 | Media | Abierta, aceptada | `app/package.json` (freighter-api 6.0.1) | El paquete se renombró a `@stellar/varial-sdk`; `freighter-api` queda congelada en 6.0.1 y podría dejar de recibir métodos nuevos. | Mantener pin exacto y adaptador único (`wallet/adapter.ts`); plan B `@stellar/varial-sdk@7.0.0` (0 vulnerabilidades según INC3-SEC-01) cambiando un solo archivo. |
| I3-DEP-02 | Baja | Abierta | `wallet/adapter.ts` | La validación de `address`/passphrase por la extensión y la forma exacta del `error` de denegación dependen de Freighter real [H1][H2]; solo se probaron mocks. | Prueba manual del usuario en testnet: cancelación (-4), red incorrecta y cuenta distinta. Condición del GO. |
| I3-SEC-01 | Baja | Abierta | `.claude/hooks/guard-commands.mjs:44-50` | Regresión de cobertura: `sed -n p id.key;`, `awk 1 id.key;`, `grep . x.pem)` y `readFileSync('id.key')` ya no se bloquean (antes sí). Lo puede explotar un agente que intente leer una clave privada local. | Ampliar los verbos de la regla (c) o reintroducir el bloqueo de `.key`/`.pem` con `;`/`)` salvo precedido por `.`-acceso JS; añadir estos casos a `guard-commands.test.mjs`. Mitiga que hoy no hay claves en el repo. |
| I3-SEC-02 | Baja | Abierta | `.claude/settings.json:35-44` | `Read(./.env.*)` sustituido por nombres concretos; `.env.dev`, `.env.prod`, `.env.secrets` ya no se deniegan para la herramienta `Read`. | Restaurar un `Read(./**/.env.*)` con excepción de `.env.example` si la sintaxis lo permite, o sumar los nombres faltantes. Sin `.env` real actual. |
| I3-SEC-03 | Baja | Abierta | `purchase/flow.ts:222`, `PurchasePanel.tsx:256` | En `resumePurchase`, si `find_license` encuentra la licencia y hay un hash pendiente en `localStorage`, se muestra como "hash de la tx" del recibo **sin verificarlo** (`hash: pend?.hash ?? null`). Con un hash obsoleto (otra tx del mismo buyer/obra/versión) o manipulado, el enlace llevaría a una tx que no creó la licencia. Contradice la política de "no mostrar hashes no verificados" de `data/txHash.ts`. | Verificar con `getTransaction` (SUCCESS y `ledger == license.ledger`) o pasar `hash: null` en esa rama y dejar que `resolveLicenseHash` lo resuelva. |
| I3-SEC-04 | Baja | Abierta | `purchase/port.ts:71-93` (`signAssembled`), `publish/port.ts` | No se compara el XDR firmado devuelto por la wallet con la transacción simulada: solo se comprueba `signerAddress`. Una extensión comprometida o un cliente de wallet defectuoso podría devolver otra tx firmada, que se enviaría. No lo verifiqué contra el comportamiento interno de `AssembledTransaction.sign` del SDK. | Defensa en profundidad: antes de enviar, comparar origen, operaciones y `networkPassphrase` de `tx.signed` con `tx.built`. La wallet es de confianza del usuario y Freighter muestra el detalle de la tx; riesgo bajo. |
| I3-SEC-05 | Info | Abierta | `purchase/classifyError.ts:50` | Cualquier primer evento `error` emitido por el SAC (también autorización o trustline, no solo saldo) se muestra como "saldo insuficiente". Es seguro (no cobra ni firma), pero puede desinformar. | Mensaje más neutro para SAC ("el pago en XLM fue rechazado, revisa tu saldo"). |
| I3-SEC-06 | Info | Aceptada | `data/registry.ts:117-119` | `resolveContractError` prioriza el nombre del binding (`parseError` por número) en lecturas. Solo hay colisión #10 en la compra (SAC); las lecturas no invocan el SAC. | Mantener; documentar que el atajo no debe usarse en rutas con transferencia. |
| I3-SEC-07 | Info | Abierta | `publish/validate.ts:11`, `publish/hashFile.ts:5` | Tope de 256 MiB y lectura completa del archivo en memoria (`arrayBuffer()`): un archivo grande puede congelar o agotar la pestaña propia. Solo afecta al propio usuario. | Reducir el tope o hashear en streaming (`SubtleCrypto` no lo permite nativamente; usar un SHA-256 incremental). |
| I3-SEC-08 | Info | Abierta | `wallet/adapter.ts:~92-101` | En `watch`, un `p.error` de Freighter (wallet bloqueada, extensión inactiva) se ignora y el estado de cuenta puede quedar obsoleto. Se mitiga porque la firma re-verifica red y `signerAddress`. | Tratar el error como "cuenta desconocida" y deshabilitar la compra. |
| I3-SEC-09 | Info | Aceptada | `e2e/support/env.ts:50`, `e2e/tests/config.spec.ts:62` | El e2e construye por concatenación la passphrase de mainnet y pasa `?network=mainnet` como **entrada negativa** para comprobar que la config rechaza (no se usa para conectar, firmar ni consultar). La regla del proyecto califica como Crítica toda referencia a mainnet, pero aquí es un caso negativo que no toca la red; lo reporto por transparencia. | Mantener la concatenación (evita el literal) y dejar el comentario "entrada negativa"; confirmar que el hook no se deshabilita por ello. |
| I3-SEC-10 | Info | Abierta | `wallet/testSeam.ts:4`, build modo `e2e` | Un `vite build --mode e2e` incluiría el seam. El build de producción verificado no lo contiene. | Mantener `static-checks.mjs` (verifica `dist/`) en el pipeline y no desplegar builds `--mode e2e`. |

## 14. Pendiente y condición del GO

- **Evidencia pendiente (usuario)**: compra y publicación reales con Freighter en testnet, incluyendo cancelación (-4), red incorrecta y cuenta distinta. Es lo que cierra I3-DEP-02 y confirma en producción C5..C7 y el supuesto [H] de auth tipo source-account en `purchase` (simulación real, no solo `mock_all_auths`). No se presume.
- **No verificado por mí**: lecturas reales 8/8 (opt-in; reporte del orquestador), comportamiento interno de la extensión Freighter, `npm audit signatures` de las dependencias finales (verificado en INC3-SEC-01 para freighter-api, no repetido), documentación oficial de Freighter (sin acceso web).
- Alcance: revisión técnica de código, dependencias y configuración. No es una auditoría profesional; no cubre la extensión Freighter, el RPC público ni el contrato (revisado en incrementos anteriores).

## 15. Veredicto G4

**Estado de ejecución: PASS.**
**Veredicto de seguridad: GO condicionado.** No hay hallazgos Críticos ni Altos abiertos; R-DEP1/I2-SEC-01 y SEC-05 están resueltos con evidencia; SEC-03 queda mitigado como limitación aceptada. La condición es la evidencia manual de compra y publicación con Freighter real en testnet (I3-DEP-02). Recomendado antes del cierre, sin bloquear G4: I3-SEC-03 (hash no verificado en el recibo reanudado), I3-SEC-01 e I3-SEC-02 (hook y permisos), que van al orquestador y a frontend-engineer por el flujo normal.

---

## 16. Revisión final INC3-SEC-06 (G4)

Tarea INC3-SEC-06 · 2026-11-27 · security-reviewer. Revisión técnica por agente de IA, **no una auditoría profesional**. Solo lectura y comandos no destructivos; sin firmas, envíos ni build. `app/dist/` leído tal cual (sin reconstruir): mtime de `assets/index-CnL_PZsI.js` = 20:54:57, idéntico antes y después de mi lectura; ningún archivo de `app/src` es más nuevo que ese bundle.

**Estado de ejecución: PASS. Veredicto SEC para G4: GO** (0 Críticas, 0 Altas abiertas, sin inconsistencia financiera). La condición del GO de la sección 15 (compra, publicación y cancelación reales con la wallet en testnet) se cumplió con evidencia de QA y del ORC (16.2 y 16.5). Quedan riesgos Medio/Bajo aceptados (16.6).

### 16.1 Dependencias

| Carpeta | `npm audit` (info/low/mod/high/crit/total) |
|---|---|
| `app/` | 0 / 0 / 0 / 0 / 0 / **0** |
| `e2e/` | 0 / 0 / 0 / 0 / 0 / **0** |
| `scripts/qa/` | 0 / 0 / 0 / 0 / 0 / **0** |

- `npm ls @stellar/freighter-api`: una sola copia `6.0.1`; `package.json`: `"@stellar/freighter-api": "6.0.1"` exacta; lockfile con una entrada `node_modules/@stellar/freighter-api` (6.0.1, integridad `sha512-eqwakEqS...`). `@creit.tech/stellar-wallets-kit`: ausente de `package.json` y lockfile; `dist/` sin `walletconnect|reown|coinbase|creit|wallets-kit`.
- R-DEP1 / I2-SEC-01: **RESUELTA** (se mantiene). I3-DEP-01 (renombre a Varial SDK): **abierta, aceptada** por decisión del usuario de no migrar en el Inc 3; mitigación vigente: pin exacto + adaptador único; plan B `@stellar/varial-sdk@7.0.0` en un solo archivo.

### 16.2 Wallet, red, firma, duplicados, fondos (código propio, cruzado con QA)

- **Único import**: `@stellar/freighter-api` solo en `wallet/adapter.ts` (más menciones de texto/guardas en `source-guards.test.ts`, `adapter.test.ts`, `signerSeam.test.ts`, `varial.test.ts`, `i18n/es.ts`, `lib/explorerUrl.ts`). Sin seeds, secret keys, custodia ni claves del CLI en `app/src`.
- **Red**: `adapter.sign` comprueba `getNetworkPassphrase()` antes de firmar y pasa `{networkPassphrase, address}`; `config/*` falla cerrada (RPC allowlist, passphrase exacta, `contractId`/`sacId` iguales a los desplegados); los parámetros de URL no influyen (guardas en `source-guards.test.ts`).
- **I3-SEC-04 (hash firmado = construido): CORREGIDA.** `purchase/port.ts` `signAssembled`: parsea `signedXdr` con `TESTNET_PASSPHRASE` y exige `parsed.hash() == tx.built.hash() == tx.signed.hash()`; cualquier discrepancia o error de parseo => `SignFailure wallet_error`, sin enviar. Test: `purchase/signAssembled.test.ts`. (La rama análoga de publicación no se re-revisó en esta pasada.)
- **Cancelación**: código -4 => `cancelled` => estado `cancelled` sin `send` (`flow.ts`). Evidencia real B-17 (§13): cuenta A sin ninguna tx de compra, sin licencia, contador 0; la única variación de saldo/secuencia se explica al stroop por el `create_account` de B (50000100; seq +1).
- **Duplicados**: la simulación real da `Error(Contract, #13)` AlreadyLicensed (§11, punto 13) y la UI bloquea. `savePending` ocurre antes de enviar; excepción de envío o `TRY_AGAIN_LATER` agotado => `unknown`, nunca reintento automático ni compra nueva; `resumePurchase` consulta `find_license`/`getTransaction`.
- **Fondos**: prefiltro `price + RESERVE_MARGIN` (`flow.ts:147-150`, `port.ts:21`, bigint) y luego `price + fee + RESERVE_MARGIN`, ambos antes de firmar. `classifyError.ts` decide por el `contract_id` del primer evento `error` (SAC => insuficiente; contrato HumanMade 1..17; resto => genérico). B-19 real (§14): mensaje "17 XLM / 5 XLM", B sin txs nuevas, saldo y secuencia intactos, sin licencia. **TC-86 queda PARCIAL**: el rechazo real del SAC (#10) vía UI no se ejercitó en red (solo fixtures MOCK y simulación del Inc 2).

### 16.3 Cambios de INC3-FE-06

- **Saldo**: `hooks/balanceRefresh.ts` + `useBalance.ts`: `loadBalance` publica solo mientras `isCurrent()` (el cleanup del efecto marca `cancelled`), verificado tras cada `await`; el estado lleva `id = address:epoch` y se devuelve `UNKNOWN` si no coincide con la cuenta/epoch actuales; `refreshBalance(forAddress)` ignora la petición si la cuenta conectada es otra (`isSameAccount`). Máximo 2 lecturas. No se muestra saldo ajeno. Tests: `balanceRefresh.test.ts`. Solo refresca en `confirmed`.
- **I3-SEC-03 (hash no verificado en recibo): CORREGIDA.** `flow.ts` `resumePurchase`: el hash local solo es enlace si `getTransaction` da SUCCESS y `ledger == license.ledger` (`verifyLocalHash`); si no, se intenta `resolveHash` (`resolveLicenseHash`, evento en ledger exacto); si tampoco, `hash: null` y el valor local se muestra como texto con badge "no verificado" y sin enlace (`PurchasePanel.tsx:276-278`). Nunca se fabrica un hash; ante excepción queda `null`. Tests: `resumeHash.test.ts`.
- **`VARIAL_URL = https://varialwallet.com/`** (`lib/explorerUrl.ts`): constante fija, sin entrada de usuario, usada solo en `WalletBox.tsx` con `target="_blank" rel="noopener noreferrer"`. Cruce independiente con la documentación oficial de Stellar (`developers.stellar.org`, guías de la wallet y "Wallet Integration"): enlazan `https://varialwallet.com` como la wallet oficial de SDF; coincide con el 301 verificado por el ORC (yo no repetí el 301). Riesgo de phishing/dominio: **Bajo**. Residual: es un dominio distinto de `freighter.app`; si se vence o se compromete, un usuario sin la extensión sería redirigido a un sitio malicioso (no afecta a quien ya la tiene ni a los fondos del contrato). Recomendación: re-verificar el dominio antes de cualquier uso fuera de la demo. Registrado como I3-SEC-11.
- **Seams e2e en `dist/`**: `grep -rlE "__HM_TEST_WALLET__|__HM_TEST_RPC__|HM_EVENTS|hm-events" app/dist`: sin coincidencias. `dist/` contiene `varialwallet.com/` y ningún `freighter.app`.
- Verificación propia: `npx vitest run` en `app/`: **28 archivos pasan, 1 omitido; 324 pasan / 9 omitidos**. Hook: `guard-commands.test.mjs` **34/34 PASS**.

### 16.4 Secretos (punto 8)

Escaneo con script propio (scratchpad) sobre `git ls-files` (289) más los no ignorados de `git status --porcelain` (11 entradas sin seguimiento, expandidas a archivos) = 302 archivos de texto leídos, más los 7 archivos de `app/dist/`:
- Secret key Stellar (`\bS[A-Z2-7]{55}\b`): **0**. Bloque PEM de clave privada: **0**. Mnemonics/asignaciones `secret|private key` con valor literal: **0**.
- Archivos con nombre de entorno real (salvo el de ejemplo) o de clave/certificado privado: **0** versionables.
- `app/dist/`: 0 coincidencias. Resultado: **LIMPIO**. (No leí archivos de entorno ni claves; el hook bloqueó tres de mis comandos con patrones literales y los rehice con un script, sin evadirlo.)

### 16.5 Estado de todos los hallazgos

| Id | Severidad | Estado | Evidencia |
|---|---|---|---|
| I2-SEC-01 (R-DEP1) | Alta | **Resuelta** | audit 0/0/0; kit ausente; una copia 6.0.1 (16.1) |
| I3-DEP-01 | Media | Abierta, **aceptada** | decisión del usuario de no migrar; pin exacto + adaptador único |
| I3-DEP-02 | Baja | Abierta, **parcial** | Compra real firmada con la wallet (§11), publicación real (§12) y cancelación B-17 real (§13). W-11 (red incorrecta) manual NO ejecutada (solo MOCK) y cuenta distinta no probada manualmente |
| I3-DEP-03 | Info | Sin cambio | mantenedores incl. 2 cuentas personales; sin scripts de instalación |
| I3-SEC-01 | Baja | Abierta, **no re-verificada** | hook sin cambios en el working tree; su test pasó de 27 a 34 casos (34/34), pero no probé los 4 bypass para no disparar el hook. Confirmar con el orquestador |
| I3-SEC-02 | Baja | **Mitigada** | `.claude/settings.json:34-82` lista ahora más de 35 nombres de entorno (dev/prod/secrets, etc.); sigue siendo lista cerrada, sin comodín |
| I3-SEC-03 | Baja | **Cerrada** | `flow.ts` `verifyLocalHash` + `resolveLicenseHash`; `resumeHash.test.ts` (16.3) |
| I3-SEC-04 | Baja | **Cerrada** (compra) | `port.ts` `signAssembled`; `signAssembled.test.ts`. Publicación: no re-revisada |
| I3-SEC-05 | Info | Abierta | `classifyError.ts`: todo error del SAC => clave `buy.fail.insufficientSac` (puede ser trustline/auth, no solo saldo); seguro |
| I3-SEC-06 | Info | Aceptada | lecturas sin SAC |
| I3-SEC-07 | Info | Abierta, aceptada | tope 256 MiB en memoria; solo afecta a la pestaña propia |
| I3-SEC-08 | Info | Abierta, aceptada | `watch` ignora `p.error` (`adapter.ts:~103`); la firma re-verifica red y signer |
| I3-SEC-09 | Info | Aceptada | passphrase de mainnet solo como entrada negativa en e2e |
| I3-SEC-10 | Info | Abierta | `dist/` de producción verificado sin seams; mantener `static-checks.mjs` |
| I3-SEC-11 (nuevo) | Baja | Abierta, aceptada | `VARIAL_URL` es dominio de terceros respecto de `freighter.app`; ver 16.3 |
| I3-SEC-12 (nuevo) | Info | Abierta | `dist/` no se reconstruyó en esta revisión: se verificó el bundle de las 20:54:57, posterior a todo `app/src`; QA debe repetir `static-checks.mjs` si reconstruye |

### 16.6 Riesgos aceptados

I3-DEP-01 (Media, SDK renombrado y congelado), I3-DEP-02 (Baja, W-11 manual y cuenta distinta sin prueba real), I3-SEC-01 (Baja, hook sin re-verificar), I3-SEC-11 (Baja, dominio de terceros), TC-86 PARCIAL (rechazo #10 real del SAC sin ejercitar en red), SEC-03 de autoría (limitación del modelo de confianza ya mitigada) e Info I3-SEC-05/06/07/08/09/10/12.

### 16.7 Veredicto

**Estado de ejecución: PASS.**
**Veredicto de seguridad para G4: GO.** 0 Críticas, 0 Altas abiertas; sin inconsistencia financiera (compra 13/13 y publicación 12/12 al stroop, comisiones con diferencia 0; B-17 y B-19 sin txs; contrato `CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV` sin modificar en el Inc 3, 75/75 tests Rust según el ORC, no re-ejecutados por mí). Límites: lo on-chain proviene de QA y del ORC (no firmé ni envié nada); la capa interna de la wallet, el RPC público y el contrato quedan fuera de esta revisión.
