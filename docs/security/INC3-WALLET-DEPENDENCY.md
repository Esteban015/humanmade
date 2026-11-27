# INC3-WALLET-DEPENDENCY: decisión de dependencia de wallet (R-DEP1)

Tarea: INC3-SEC-01 · Incremento 3, Fase A · Revisor: security-reviewer · Fecha de verificación: 2026-11-27
Alcance: solo lectura del repo; instalaciones únicamente en carpetas aisladas fuera del repo. Solo testnet. Esto es una revisión técnica del paquete, **no una auditoría profesional**.

Estado de ejecución: **PASS**
Decisión: **APROBADA CON CONDICIONES**: `@stellar/freighter-api@6.0.1` (versión exacta, sin rango).
Veredicto de seguridad sobre la alternativa: **GO** (0 vulnerabilidades, sin hallazgos Críticos ni Altos en ella).
Estado de R-DEP1 / I2-SEC-01: **sigue ABIERTA (Alta)** hasta que FE ejecute la sustitución y se verifiquen las condiciones C1..C8 (sección 6). Hasta entonces, para la integración de wallet el veredicto del repo es NO-GO.

## 1. Tabla de verificación de `@stellar/freighter-api`

| # | Punto | Resultado | Evidencia |
|---|---|---|---|
| 1 | Versión estable vigente | `latest = 6.0.1` (publicada 2025-12-03T22:04:25Z). `beta = 6.0.1-beta.0`. Sin `deprecated` en 6.0.1. Última versión publicada hace casi 12 meses | `npm view @stellar/freighter-api versions dist-tags time` |
| 1 | Mantenedor | Cuentas de la organización Stellar: `stellar-npm`, `stellar-npm-ci`, `quietbits` (iveta@stellar.org), `fnando_sdf`, `cassiomg` (stellar.org), más `jacekn` y `piyalbasu` (cuentas personales) | `npm view ... maintainers`; package.json `author: Stellar Development Foundation` |
| 1 | Licencia / repo | Apache-2.0; `github.com/stellar/freighter` (monorepo) | `npm view` |
| 1 | Integridad | `sha512-eqwakEqSg+zoLuPpSbKyrX0pG8DQFzL/J5GtbfuMCmJI+h+oiC9pQ5C6QLc80xopZQKdGt8dUAFCmDMNdAG95w==`; `npm audit signatures`: "5 packages have verified registry signatures" y "1 package has a verified attestation" | `npm view dist.integrity`; `npm audit signatures` |
| 1 | Scripts de instalación | Ninguno (`hasInstallScript` = 0 en el lockfile; `prepare` solo aplica al publicar) | grep del `package-lock.json` aislado |
| 2 | `isConnected` | `() => Promise<{isConnected: boolean} & {error?: FreighterApiError}>`. Solo indica si la extensión responde; no implica permiso | `build/@stellar/freighter-api/src/isConnected.d.ts` y `src/isConnected.ts` |
| 2 | `isAllowed` / `setAllowed` | `isAllowed(): {isAllowed: boolean}`; `setAllowed(): {isAllowed: boolean}` (abre el diálogo de permiso) | `isAllowed.d.ts`, `setAllowed.d.ts` |
| 2 | `requestAccess` | `() => Promise<{address: string} & {error?}>`. Pide permiso y devuelve la dirección. En error devuelve `address: ""` y `error` | `requestAccess.d.ts`, `src/requestAccess.ts` |
| 2 | `getAddress` | `() => Promise<{address: string} & {error?}>`. No pide permiso; falla con `error` si la app no está autorizada | `getAddress.d.ts` |
| 2 | `getNetwork` | `() => {network: string, networkPassphrase: string} & {error?}` | `getNetwork.d.ts` |
| 2 | `getNetworkDetails` | `() => {network, networkUrl, networkPassphrase, sorobanRpcUrl?} & {error?}` | `getNetworkDetails.d.ts`, `src/getNetworkDetails.ts` |
| 2 | `signTransaction` | `(transactionXdr: string, opts?: {networkPassphrase?: string; address?: string}) => Promise<{signedTxXdr: string; signerAddress: string} & {error?: FreighterApiError}>`. En error devuelve `signedTxXdr: ""`, `signerAddress: ""` y `error` | `signTransaction.d.ts`, `src/signTransaction.ts` |
| 2 | `WatchWalletChanges` | `new WatchWalletChanges(timeout = 3000)`; `.watch(cb)` hace polling cada `timeout` ms y llama `cb({address, network, networkPassphrase, error?})` ante cambio de cuenta o red; `.stop()` | `watchWalletChanges.d.ts` y `src/watchWalletChanges.ts` |
| 2 | Tipo de error | `FreighterApiError = {code: number; message: string; ext?: string[]}` | `build/@shared/api/types/types.d.ts` |
| 3 | Dependencias | Directas: `buffer@6.0.3`, `semver@7.7.1`. Transitivas: `base64-js@1.5.1`, `ieee754@1.2.1`. Total 5 paquetes; sin peerDependencies | `npm ls --all` (sección 3) |
| 4 | Compatibilidad con SDK 17.4.0 | Compatible por contrato de tipos: `SignTransaction` del SDK es `(xdr, opts?: {networkPassphrase?, address?, submit?, submitUrl?}) => Promise<{signedTxXdr, signerAddress?} & {error?: WalletError}>`; Freighter devuelve `{signedTxXdr, signerAddress, error?}` con `error = {code, message, ext?}`, que es la forma que consume `handleWalletError`. No hay dependencia entre ambos paquetes | `app/node_modules/@stellar/stellar-sdk/lib/esm/contract/types.d.ts:76-85` y `assembled_transaction.js:276-293` |
| 5 | Auth del invocador | El comprador es el source de la tx y el invocador del contrato; `buyer.require_auth()` y la sub-invocación del SAC quedan cubiertas por la firma de la tx (auth tipo source-account), por lo que no hace falta `signAuthEntry`. Pendiente [H] (ya declarado en el contrato): confirmar con simulación real, no solo `mock_all_auths` | `CONTRACT-INTERFACE.md` §5.1 (fila `purchase`, nota final); `INC3-INTEGRATION-GUIDE.md` §5, §9 |
| 6 | Detección de red | `getNetwork()` devuelve `networkPassphrase`; comparar con la passphrase de testnet antes de firmar. `signTransaction` acepta `opts.networkPassphrase` | `getNetwork.d.ts`, `signTransaction.d.ts` |
| 7 | Permisos | `requestAccess()` abre el diálogo y devuelve la dirección o `error`; `isAllowed()` consulta sin diálogo; `getAddress()` sin permiso devuelve `error` | `.d.ts` citados; la forma del error de denegación es [H] (ver punto 8) |
| 8 | Cancelación vs fallo | Clientes: el código de rechazo es `FreighterApiDeclinedError = {code: -4, message: "The user rejected this request."}`; `FreighterApiInternalError = {code: -1, message: "The wallet encountered an internal error. Please try again or contact the wallet if the problem persists."}`; `FreighterApiNodeError = {code: -1, message: "Node environment is not supported"}`. SDK 17.4.0 mapea -1 `InternalWalletError`, -2 `ExternalServiceError`, -3 `InvalidClientRequestError`, -4 `UserRejectedError` | `build/index.min.js.map` (sourcesContent de `extensionMessaging.ts`); `extensionMessaging.d.ts`; `assembled_transaction.js:282-292` |

Fuentes: tarball `@stellar/freighter-api@6.0.1` instalado en `...\scratchpad\freighter-audit\node_modules\@stellar\freighter-api\` (ruta fuera del repo). Documentación oficial citada en el propio README del paquete: https://docs.freighter.app/ (no se pudo consultar: sin acceso web en esta sesión; el contrato de API se verificó contra los `.d.ts` y el código fuente del tarball, no contra esa página).

### Límites de lo verificado (marcados [H])
- **[H1]** La lógica de aceptar/rechazar, de validar `address` y de comprobar `networkPassphrase` vive en la **extensión** (el paquete solo envía mensajes `window.postMessage` al content script), no en el tarball. No se pudo confirmar desde el paquete que la extensión rechace una `address` distinta de la cuenta activa ni una passphrase que no coincida con su red. **El FE debe verificar por su cuenta** (condiciones C5 y C6) y QA debe probarlo manualmente con la extensión en testnet.
- **[H2]** No se verificó con una extensión real el `error` exacto de `requestAccess` denegado y de `getAddress` sin permiso. El código -4 está definido para el rechazo; el resto es [H]. FE debe tratar cualquier `error` como fallo y solo `code === -4` como "cancelado".
- **[H3]** El prompt del popup, la gestión de claves y el aislamiento de la extensión quedan fuera de este análisis.

## 2. Hallazgo de nomenclatura: `@stellar/varial-sdk`

| Id | Severidad | Hallazgo |
|---|---|---|
| I3-DEP-01 | **Media** (riesgo de mantenimiento, no bloqueante) | La documentación oficial de Stellar (`https://developers.stellar.org/docs/build/guides/freighter/prompt-to-sign-tx`, consultada hoy) dice: "`@stellar/varial-sdk` is the new name of `@stellar/freighter-api`. Dapps already using `@stellar/freighter-api` keep working, but new methods ship only in `@stellar/varial-sdk`." El registro npm confirma `@stellar/varial-sdk@7.0.0` (publicada 2026-10-28, `latest`, Apache-2.0, mismos mantenedores, mismo repo `stellar/freighter`, deps `buffer@6.0.3` + `semver@7.8.4`). Su README dice "previously published as `@stellar/freighter-api`". |
| | | Diferencia de API entre `freighter-api@6.0.1` y `varial-sdk@7.0.0` [E, diff de `.d.ts`]: solo se añade `disconnect`; `signTransaction`, `requestAccess`, `getAddress`, `getNetwork*`, `isAllowed`, `WatchWalletChanges` son idénticos. |
| | | Auditoría aislada de `varial-sdk@7.0.0`: 0 vulnerabilidades (0 info, 0 low, 0 moderate, 0 high, 0 critical), 5 paquetes. |
| | | Implicación: `freighter-api` queda congelada en 6.0.1 (sin releases desde 2025-12-03) y recibe solo compatibilidad de lo existente. Es aceptable para un MVP de hackathon con un pin exacto. |
| | | Recomendación: seguir la preferencia del usuario (`@stellar/freighter-api@6.0.1`), mantener la wallet detrás del adaptador `walletSign` (guía §8) para poder cambiar a `@stellar/varial-sdk@7.0.0` tocando un solo archivo si Freighter dejara de funcionar. Equivalente aceptable si el usuario prefiere el paquete vigente; en ese caso las condiciones C1..C8 se aplican con el nombre cambiado. |

## 3. Auditoría "antes" (estado actual del repo, solo lectura)

Comando: `cd app && npm audit --json` (guardado en el scratchpad, `before-audit.json`).

```
vulnerabilities: info 0, low 12, moderate 6, high 11, critical 0, total 29
dependencies:    prod 341, dev 86, optional 141, peer 32, total 550
Altas (11): @coinbase/cdp-sdk, @creit.tech/stellar-wallets-kit (directa), @reown/appkit,
  @reown/appkit-controllers, @reown/appkit-pay, @reown/appkit-scaffold-ui, @reown/appkit-ui,
  @reown/appkit-utils, @reown/appkit-wallet, abitype, zod
```
Coincide con I2-SEC-01 (29 / 11 altas). Observación: `app/node_modules/@stellar/freighter-api` es hoy la versión **6.0.0**, transitiva del kit, no una dependencia directa.

## 4. Auditoría de la alternativa aislada

Carpeta: `C:\Users\Esteban\AppData\Local\Temp\claude\4c55c1ef6375ae92\8c9a7a28-8f51-4938-bb7e-41214da1f1b8\scratchpad\freighter-audit\` (fuera del repo).

Comandos ejecutados y salida real:
```
npm init -y
npm install @stellar/freighter-api@6.0.1 --ignore-scripts
  -> added 5 packages, and audited 6 packages in 2s ; found 0 vulnerabilities
npm audit --json   (metadata)
  -> {"vulnerabilities":{"info":0,"low":0,"moderate":0,"high":0,"critical":0,"total":0},
      "dependencies":{"prod":6,"dev":0,"optional":0,"peer":0,"peerOptional":0,"total":5}}
npm audit --omit=dev --json -> total 0
npm audit signatures
  -> 5 packages have verified registry signatures ; 1 package has a verified attestation
npm ls --all
  -> freighter-audit@1.0.0
     └─┬ @stellar/freighter-api@6.0.1
       ├─┬ buffer@6.0.3
       │ ├── base64-js@1.5.1
       │ └── ieee754@1.2.1
       └── semver@7.7.1
```
Resultado: **0 vulnerabilidades** (antes 29 / 11 altas). Entorno: Node v25.9.0, npm 11.12.1. La auditoría refleja el estado de la base de avisos de npm al 2026-11-27; no es un análisis de código del paquete ni de la extensión.

## 5. Firma Soroban, red, permisos y errores: reglas normativas para FE

1. **Firma**: la compra la firma el comprador como source y como invocador; `signAuthEntry` no se usa. El adaptador es:
   ```ts
   const walletSign: SignTransaction = async (xdr, opts) => {
     // 1. precondición: red verificada (C5) y cuenta conectada igual a `expectedAddress`
     const r = await signTransaction(xdr, { networkPassphrase: TESTNET_PASSPHRASE, address: expectedAddress })
     if (r.error) return { signedTxXdr: '', error: r.error }   // el SDK lo tipa con handleWalletError
     if (r.signerAddress !== expectedAddress) return { signedTxXdr: '', error: { code: -3, message: 'Signer mismatch' } }
     return { signedTxXdr: r.signedTxXdr, signerAddress: r.signerAddress }
   }
   ```
   Se ignoran `opts.submit` y `opts.submitUrl` del SDK: **nunca** pedir a la wallet que envíe; el envío lo hace `tx.send()` contra el RPC allowlisteado.
2. **Red**: antes de conectar y antes de cada firma, `getNetwork()`; `networkPassphrase` debe ser exactamente `Test SDF Network ; September 2015` (la misma comparación que hace `getNetworkConfig()`). Si no coincide: bloquear la compra con "Cambia Freighter a Testnet". Reaccionar a `WatchWalletChanges` (cambio de cuenta o de red) deshabilitando la compra y limpiando el estado de la cuenta.
3. **Permisos**: `isConnected()` (¿extensión instalada?) -> `isAllowed()` -> si falso, `requestAccess()` solo por un gesto del usuario. No llamar `requestAccess` al cargar la página. Extensión ausente = mensaje de instalación, no error rojo.
4. **Mapeo de errores** (compatible con guía §7): `error.code === -4` -> "cancelado" (no rojo, sin reintento automático); cualquier otro `error` (-1, -2, -3, sin código o mensaje desconocido) -> "rechazado o fallo de wallet" con el `message`; excepción del RPC o de la simulación -> "fallo". Un `error` ausente con `signedTxXdr` vacío se trata como fallo, nunca como éxito.
5. **Cero secretos**: el FE no usa `Keypair.fromSecret` ni claves de `.env`; solo firma la wallet.

## 6. Paso a paso para frontend-engineer y condiciones para declarar R-DEP1 resuelto

Pasos (desde `C:\Users\Esteban\stellar-hackaton\app`, en este orden; no usar `npm audit fix --force`):
1. `npm uninstall @creit.tech/stellar-wallets-kit`
2. `npm install @stellar/freighter-api@6.0.1 --save-exact` (confirmar que `app/package.json` queda `"@stellar/freighter-api": "6.0.1"` sin `^`)
3. En `app/src/sdk-smoke.ts` borrar la línea `import { StellarWalletsKit } from '@creit.tech/stellar-wallets-kit'` y la propiedad `walletsKit`. Mantener o retirar el archivo según decida FE (el comentario ya lo prevé); no debe quedar ninguna referencia al kit en `app/src`.
4. `npm ls @creit.tech/stellar-wallets-kit @reown/appkit @coinbase/cdp-sdk @walletconnect/sign-client` debe indicar "(empty)".
5. `npm ls @stellar/freighter-api` debe mostrar una sola copia 6.0.1 (sin 6.0.0).
6. `npm audit --json` y `npm audit --omit=dev --json`; registrar los conteos.
7. `npm run build` y luego `grep -rliE "walletconnect|reown|coinbase|creit|wallets-kit" dist/` sin coincidencias.
8. Test manual, con Freighter en testnet, de cancelación (código -4), de red incorrecta y de cuenta distinta (para cubrir [H1] y [H2]).

Condiciones (las verificará SEC tras la sustitución; R-DEP1 se declara resuelto solo si se cumplen todas):

| Id | Condición | Evidencia esperada |
|---|---|---|
| C1 | `@creit.tech/stellar-wallets-kit` ausente de `app/package.json`, del lockfile y de `app/src` | `git diff` de package.json y lockfile, `grep -rn "wallets-kit" app/src app/package.json app/package-lock.json` vacío |
| C2 | `@stellar/freighter-api` fijada en la versión exacta `6.0.1` (sin `^` ni `~`) como única dependencia de wallet | `app/package.json` y `npm ls @stellar/freighter-api` |
| C3 | `npm audit` de `app/`: 0 altas y 0 críticas. Idealmente 0 en total; cualquier moderada o baja restante debe provenir de devDependencies y registrarse | Salida de `npm audit --json` con conteos, y `npm audit --omit=dev` = 0 altas/críticas |
| C4 | Ni WalletConnect, Reown ni Coinbase en el árbol ni en el bundle | `npm ls` (paso 4) y `grep` en `dist/` (paso 7) vacíos |
| C5 | Antes de firmar se verifica `getNetwork().networkPassphrase` contra la passphrase de testnet, y la firma pasa `networkPassphrase` y `address` | Test de unidad del adaptador con `signTransaction` falso (declarado como mock, no como tx real) y revisión de código |
| C6 | El adaptador compara `signerAddress` con el buyer/owner esperado y aborta antes de enviar si difieren; ignora `submit`/`submitUrl` | Test de unidad y revisión de código |
| C7 | `error.code === -4` se muestra como "cancelado" (no error, sin reintento); otros `error` como rechazo o fallo; `signedTxXdr` vacío nunca es éxito | Test de unidad de los tres casos y prueba manual con Freighter testnet |
| C8 | Sin secretos ni claves en `app/` (sin `Keypair.fromSecret`, `basicNodeSigner`, ni claves en `.env`/`VITE_*`); la wallet queda detrás de un único adaptador `walletSign` | `grep -rnE "fromSecret|basicNodeSigner|secret" app/src` y revisión |

Si alguna condición falla, la ronda de corrección va a FE; R-DEP1 permanece Alta abierta.

## 7. Resumen de hallazgos

| Id | Severidad | Estado | Resumen |
|---|---|---|---|
| I2-SEC-01 (R-DEP1) | Alta | Abierta hasta C1..C8 | Kit con 29 vulnerabilidades (11 altas); se resuelve con la sustitución |
| I3-DEP-01 | Media | Abierta, aceptada con mitigación | `freighter-api` renombrada a `@stellar/varial-sdk`; 6.0.1 congelada. Mitigación: pin exacto + adaptador único |
| I3-DEP-02 | Baja | Abierta | La validación de `address`/passphrase y la forma del `error` de denegación dependen de la extensión [H1][H2]; probar manualmente |
| I3-DEP-03 | Info | n/a | Mantenedores incluyen dos cuentas personales (`jacekn`, `piyalbasu`) además de las de la org; 0 scripts de instalación; firmas y atestación de registro verificadas |

Alternativa si Freighter fallara en la demo (no es necesaria hoy): `@stellar/varial-sdk@7.0.0` (0 vulnerabilidades, misma API más `disconnect`). No se recomienda volver a un kit multi-wallet.
