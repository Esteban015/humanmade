# HumanMade: plan de pruebas del Incremento 3 (INC3-QA-01)

Fecha: 2026-11-27 · Autor: qa-sdet · Solo testnet. Estado de la tarea: ver el retorno al orquestador.
Fuentes: `docs/architecture/INC3-INTEGRATION-GUIDE.md` (guia §4 a §14, Apendice A), `docs/security/INC3-WALLET-DEPENDENCY.md`, `docs/qa/TRACEABILITY-MATRIX.md`, `docs/qa/INC2-TESTNET-REPORT.md`, `docs/qa/TEST-CASES.md`, `docs/product/USER-STORIES.md`.

Este documento es **preparacion**: la base de Playwright (`e2e/`) y los scripts (`scripts/qa/`) existen y se verificaron como infraestructura, pero **ningun escenario del Inc 3 se ejecuto contra la app** (FE-01/02/03 no terminaron). Toda fila de resultados esta en "Pendiente".

## 1. Estrategia

### 1.1 Etiquetas (obligatorias en cada escenario)

| Etiqueta | Significado | Evidencia que produce |
|---|---|---|
| **[MOCK]** | Playwright determinista con la wallet mock (seam, §2) y el RPC interceptado (`e2e/support/rpc-mock.ts`). Las simulaciones de `purchase` provienen de **fixtures grabadas de testnet** (`scripts/qa/record-rpc-fixtures.mjs`); `sendTransaction`, `getTransaction` y `getLedgerEntries` de escritura son stubs sinteticos. | Resultado de UI. **Nunca** evidencia de una operacion on-chain. |
| **[REAL-AUTO]** | Automatico, sin mocks de datos ni firma: lecturas reales de testnet y/o chequeos sobre los artefactos reales (`app/src`, `dist/`, plantillas). Cuando hace falta una cuenta, la wallet mock aporta solo la **direccion**; `signCount` = 0. | Salida de Playwright / script. |
| **[MANUAL-FREIGHTER]** | Requiere que una persona firme con la extension real en testnet. | Hash de tx, capturas y conciliacion con `scripts/qa/reconcile-purchase.mjs`. |

### 1.2 Invariantes de seguridad de la suite (no negociables)

1. Solo testnet. Ninguna URL, passphrase ni cuenta de mainnet. La passphrase "de otra red" de los casos CF se arma por partes y es solo **entrada negativa**.
2. **Cero escrituras on-chain automaticas.** `RpcMock` bloquea `sendTransaction` sin stub explicito y la fixture `rpc` hace fallar el test si hubo uno. La wallet mock en modo `ok` devuelve el XDR recibido **sin firmar**: jamas es una tx valida.
3. Nunca se automatiza el ingreso de claves, seed phrases ni contrasenas de wallet. Ningun secreto en tests, fixtures, scripts ni docs. `scripts/qa/static-checks.mjs` busca patrones `S...` (clave secreta Stellar).
4. QA no firma con el Stellar CLI ni con el keystore local (lección QA-D-01). Las cuentas de prueba on-chain son **las del propio usuario en Freighter**, aisladas (cuentas nuevas de testnet, sin relacion con fondos reales). Las cuentas publicas de `CONTRACTS.md` se usan solo para lecturas o como direccion inyectada en el mock.
5. Un mock no es evidencia de una operacion real (CLAUDE.md). Todo hash que cite un reporte sale de una tx firmada por una persona y se concilia por RPC.

### 1.3 Estado on-chain de referencia (INC2, verificado de nuevo de forma read-only el 2026-11-27)

Contrato `CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV`; SAC XLM `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`. **Obra 2 (demo)**: v1, 100 000 000 stroops (10 XLM), `ai_training_allowed=false`, `work_license_count=0`, `terms_hash` `1cc70ae5...0791`. **Obra 1**: evidencia de QA alterada (v2 `abab...`, ai=true): la verificacion de terminos debe **fallar** (no hay plantilla que reproduzca ese hash). Licencia 1: comprador `GCCSOC...R33E`. Si se registran obras o compras nuevas, los oraculos de conteo (S3-PN-02) cambian: actualizar `e2e/support/env.ts` y este plan.

### 1.4 Ejecucion

Desde `e2e/` (navegador del sistema; **no** correr `npx playwright install`; Chrome por defecto, `E2E_CHANNEL=msedge` para Edge si esta instalado):

| Objetivo | Comando |
|---|---|
| Listar | `npx playwright test --list` |
| Solo mock | `npx playwright test --grep @mock` |
| Solo real-auto | `npx playwright test --grep @real-auto` |
| Un viewport | `npx playwright test --project=mobile-360` |
| Sin servidores de config invalida | `E2E_CONFIG_NEG=0 npx playwright test` |
| Build de produccion (seam ausente) | `E2E_TARGET=preview npx playwright test seam` |
| Tipos | `npm run typecheck` |
| Chequeos estaticos | `node ../scripts/qa/static-checks.mjs --require-dist` |

`playwright.config.ts` levanta la app con `webServer` (`npm --prefix ../app run dev -- --mode e2e` en el puerto 5199, mas 7 servidores con configuracion invalida en 5200 a 5206 para los casos CF; `E2E_TARGET=preview` hace `build` + `preview`). Proyectos: `desktop-1280` (todo), `tablet-768` y `mobile-360` (landing, marketplace, responsive y a11y). Los `webServer` los inicia y detiene Playwright (no quedan procesos).

### 1.5 Criterio de salida (G4, lado QA)

GO solo si: (a) todos los [MOCK] y [REAL-AUTO] en PASS (los `test.fixme` convertidos y ejecutados; ninguno oculto); (b) los [MANUAL-FREIGHTER] S3-B-16, S3-B-17, S3-W-10, S3-W-11, S3-B-18 en PASS con hash conciliado; (c) `static-checks` en PASS con `dist/` de produccion; (d) 0 violaciones axe critical/serious; (e) sin defectos criticos abiertos; (f) R-DEP1 cerrada por SEC (C1..C8). Cualquier faltante es NO-GO con lista.

## 2. Seam de wallet mock (contrato FIJADO por el orquestador; QA se alinea)

**Activacion:** solo en builds con `vite --mode e2e` o `vite build --mode e2e` (`import.meta.env.MODE === 'e2e'`). En produccion el codigo mock se elimina; FE verifica que `dist/` de `npm run build` no contenga `__HM_TEST_WALLET__` (QA lo re-verifica: S3-S-02 y S3-X-05).

**Contrato** (`window.__HM_TEST_WALLET__`, objeto opcional que el adaptador relee en CADA llamada; el test lo muta en caliente para simular cambio de cuenta o de red):

```ts
interface HmTestWallet {
  installed: boolean
  address?: string                 // G...
  networkPassphrase?: string
  signBehavior: 'ok' | 'cancel' | 'error'
  onSign?: (xdr: string) => void   // el test captura el XDR
}
```

| signBehavior | Respuesta del adaptador |
|---|---|
| `cancel` | `{error:{code:-4,message:'The user rejected this request.'}}` |
| `error` | `{error:{code:-1,message:'mock error'}}` |
| `ok` | `{signedTxXdr: xdr, signerAddress: address}` (XDR **sin firmar**, solo para la UI) |

**Envio en modo e2e:** el adaptador NO envia nada a la red. FE expone un segundo seam opcional, `window.__HM_TEST_RPC__`, para simular `send`, `getTransaction` (PENDING/NOT_FOUND/SUCCESS/FAILED) y errores de simulacion con los eventos de diagnostico de `docs/qa/evidence/G3/neg-6` (SAC #10) y `neg-2a` (HM #10). **Forma exacta pendiente de FE-02**: `e2e/support/rpc-mock.ts#installRpcSeam` solo lo asigna y se ajusta al publicarse. Mientras tanto se mantiene el interceptor `page.route` (lecturas reales o fixtures de simulacion; `sendTransaction` real bloqueado).

**Condiciones para QA/FE:**
1. Las verificaciones de SEC (C5/C6/C7: passphrase exacta antes de firmar, `signerAddress == address esperada`, `-4` = cancelacion, `signedTxXdr` vacio nunca es exito) corren igual con wallet real o mock.
2. Como simula QA cada caso (`e2e/support/wallet-mock.ts`): no instalada = `installed:false`; conectada con X = `address:X`; red incorrecta = `networkPassphrase` ajena; cambio de cuenta o red = `setWallet(page, {...})`; cancelacion = `cancel`; error generico = `error`; firma OK = `ok`; **firmante distinto** = mutar `address` tras conectar, sin evento, y firmar en `ok`.
3. Observabilidad sin ampliar el contrato: `onSign` cuenta las firmas (`signCount`); las consultas del adaptador a la wallet se miden con un accessor sobre `installed` (`touchCount`; 0 = la app no toco la wallet). S3-W-06, los CF y S3-S-01 verifican `touchCount`, no llamadas por metodo.
4. Limites del seam fijado: no modela error de `requestAccess` denegado ni firma lenta. S3-W-08 usa `address` ausente; S3-B-11 se verifica con `signCount === 1` y boton deshabilitado tras el primer clic (pedir a FE firma diferida solo si resulta no determinista).
5. Prohibido ampliar el seam con claves, `Keypair` o "modo demo". En dev, si faltan `VITE_*`, la app usa las constantes desplegadas; la suite igual las inyecta para los casos CF.

## 3. Contratos de testeabilidad para FE (a pasar via orquestador)

### 3.1 Modo e2e y variables

La app arranca con las 4 variables `VITE_*` de guia §10.1 (la suite las inyecta por entorno del proceso). Los casos CF arrancan la app con cada variable invalida: la pantalla de config invalida debe aparecer **sin** montar wallet ni cliente.

### 3.2 Rutas propuestas (ajustables en `e2e/support/routes.ts`)

`/` landing · `/marketplace` · `/obra/:workId` · `/licencia/:licenseId` · `/crear` (registro + consentimiento + publicacion) · `/mis-licencias` · `/panel` (creador). Rutas desconocidas e ids invalidos: `route-not-found`.

### 3.3 `data-testid` requeridos

| Zona | testid (atributos extra) |
|---|---|
| Config / rutas | `config-error` (motivo corto, sin boton de continuar) · `route-not-found` |
| Wallet | `wallet-connect` · `wallet-status` (incluye "Testnet") · `wallet-address` (abreviada) · `wallet-install-hint` · `wallet-network-warning` |
| Marketplace | `marketplace` · `marketplace-loading` · `marketplace-error` (role=alert) · `listing-card` (`data-work-id`) · `listing-title` · `listing-price` |
| Detalle | `work-detail` · `terms-ai-scope` · `terms-verification` (`data-state` = `pending` \| `ok` \| `failed`) · `terms-accept` (checkbox) · `buy-button` · `buy-status` (aria-live, `data-state` = `idle` \| `signing` \| `submitting` \| `pending` \| `success` \| `error` \| `cancelled`) · `buy-error` · `pending-banner` |
| Recibo | `receipt` · `receipt-tx-link` · `license-id` |
| Creador | `register-form` · `register-file` · `register-hash` · `register-title` · `register-description` · `register-submit` · `consent-rights` · `consent-ai` · `publish-price` · `publish-submit` · `authorship-notice` |
| Paneles | `my-licenses` · `license-row` · `creator-panel` · `creator-work-row` · `creator-revenue` |

Los errores deben usar `role="alert"` o `aria-live`. Los enlaces a la tx y al contrato usan `explorerUrl.*` (guia §12). La cancelacion (`cancelled`) **no** es `role="alert"` rojo.

### 3.4 Plantillas

Las plantillas servidas en `/terms/hm-license-template-1.md` y `/terms/hm-license-template-demo.md` mantienen su SHA-256 (S3-T-06; `.gitattributes` ya las marca como no-texto). Los dos hashes se verifican con `node scripts/qa/check-terms-hashes.mjs` (PASS hoy sobre `app/public/terms/` y `docs/architecture/terms/`).

## 4. Escenarios

Notacion: **Precond** = precondicion, **Oraculo** = resultado esperado. Spec en `e2e/tests/`. Traza a TC (TEST-CASES), US o guia. Todos "Pendiente" (aun no ejecutados contra la app). Los `[MOCK]` y [REAL-AUTO] marcados `fixme` estan esqueletados y se activan al terminar FE-02/03; los que no son `fixme` estan implementados y corren cuando FE-01 cumpla los testids de §3.3.

### 4.1 Landing y marketplace (`landing`, `marketplace`)

| ID | Tipo | Precond | Pasos | Oraculo | Traza |
|---|---|---|---|---|---|
| S3-LD-01 | REAL-AUTO | App arriba, sin wallet | Abrir `/` | HTTP 200, `title`, `h1` y enlace al marketplace visibles; sin scroll horizontal; 0 `sendTransaction` | US-07 |
| S3-LD-02 | REAL-AUTO | Chrome sin Freighter | Abrir `/` | 0 errores de consola, sin `config-error`, landing operable sin wallet | guia §10.3 |
| S3-M-01 | REAL-AUTO | Testnet; obra 2 v1 10 XLM | Abrir `/marketplace` | `listing-card[data-work-id=2]` con titulo demo, "10" y "XLM", "v1"; sin loading/error colgados | US-05, TC-28 |
| S3-M-02 | REAL-AUTO | idem | Click en la tarjeta de la obra 2 | URL `/obra/2`; `work-detail` con titulo | US-07 |
| S3-M-03 | MOCK | Config ok | Tras el ConfigGate, `simulateTransaction` responde error; luego se restablece | `marketplace-error` (alert), sin tarjetas; al restablecer, lista real; sin exito falso | TC-67 |
| S3-M-04 | MOCK | Stub de `list_listings` con paginas vacias/huecos | Abrir marketplace | Avanza `start += limite` hasta `work_count()`; muestra la obra 25 | guia §3 paginacion |
| S3-M-05 | MOCK | Listings con precio 100000000, 1 e i128 grande | Abrir marketplace | "10", "0,0000001" y el grande sin `e+`, sin `NaN`, sin perdida (bigint) | guia §3 |

### 4.2 Wallet (`wallet`)

| ID | Tipo | Precond | Pasos | Oraculo | Traza |
|---|---|---|---|---|---|
| S3-W-01 | MOCK | `installed:false` | Click "Conectar" | `wallet-install-hint` con "Freighter"; 0 `role=alert` | US-01, SEC §5.3 |
| S3-W-02 | MOCK | wallet conectada con direccion X | Conectar | `wallet-address` abreviada (no la completa); `wallet-status` "Testnet" | US-01, TC-46/60 |
| S3-W-03 | MOCK | passphrase distinta | Conectar en `/obra/2` | `wallet-network-warning` "Testnet"; `buy-button` deshabilitado; `signCount` = 0 | US-01, TC-66 |
| S3-W-04 | MOCK | conectada como A | Cambiar a B con `setWallet` | direccion actualizada; aceptacion de terminos reiniciada; compra deshabilitada | SEC §5.2, US-06 |
| S3-W-05 | MOCK | conectada | Cambiar red a ajena y volver a testnet | aviso aparece y se retira; compra rehabilita solo tras volver | SEC §5.2 |
| S3-W-06 | MOCK | wallet instalada | Cargar pagina; luego click Conectar | `touchCount` = 0 al cargar y > 0 tras el gesto | SEC §5.3 |
| S3-W-07 | MOCK | conectada como buyer; `address` mutado sin evento; `ok` | Comprar | mensaje de wallet (guia §7 caso 2); sin hash; la tx no se envia | SEC C6 |
| S3-W-08 | MOCK | `address` ausente | Conectar | mensaje accionable; Conectar sigue habilitado | guia §7 |
| S3-W-09 | REAL-AUTO | Chrome sin extension, sin seam | Click "Conectar" | `wallet-install-hint`; sin `role=alert` | SEC §5.3 |
| S3-W-10 | MANUAL | Freighter en testnet | §5 paso 5 | Conecta y muestra direccion abreviada + Testnet | TC-61 |
| S3-W-11 | MANUAL | Freighter en red **no testnet** (Futurenet, sin firmar) | §5 paso 9 | Bloqueo + aviso; **ninguna firma ni tx** | TC-66b |
| S3-W-12 | MANUAL | 2 cuentas en Freighter | Cambiar de cuenta con la app abierta | UI sigue a la cuenta activa; compra requiere reaceptar | SEC [H1] |
| S3-W-13 | MANUAL | Freighter bloqueada | Pulsar Conectar | Mensaje accionable, sin error rojo ni estado colgado | SEC [H2] |

### 4.3 Registro, consentimiento y publicacion (`creator`)

| ID | Tipo | Precond | Pasos | Oraculo | Traza |
|---|---|---|---|---|---|
| S3-R-01 | MOCK | creador conectado | Elegir archivo aleatorio y registrar | `register-hash` == SHA-256 local; ninguna peticion lleva los bytes; solo RPC testnet | US-02, TC-40/71 |
| S3-R-02 | MOCK | stubs de `register_work` | Registrar con firma OK | obra registrada; hash de tx (stub, rotulado) visible | US-02, TC-60 |
| S3-R-03 | MOCK | sim de `register_work` = #3 | Registrar el mismo archivo | "Ya registraste este archivo..."; sin firma ni hash | US-02, TC-74a |
| S3-R-04 | MOCK | formulario | Titulo 101 bytes, descripcion 281, multibyte | Validacion en bytes antes de simular (#14); 0 firmas | guia §4.1 #14 |
| S3-R-05 | MANUAL | 2 cuentas propias | §5 paso 10 | `register_work`, `declare_consent` y `publish_terms` reales con hashes; obra aparece en el marketplace | TC-60, TC-61 |
| S3-C-01 | MOCK | obra registrada | Intentar publicar sin declarar | `publish-submit` deshabilitado; se habilita al marcar derechos | US-03, TC-73a |
| S3-C-02 | MOCK | pantallas de registro/publicacion/compra | Recorrer | Tres avisos de US-17 visibles, incluido "un hash no prueba autoria" | US-03/17, TC-52/70 |
| S3-C-03 | MOCK | sim = #5 | Publicar | "Debes declarar que tienes los derechos..." | guia §4.1 #5 |
| S3-P-01 | MOCK | formulario | Precio 0, vacio, -1, "abc" | Rechazo en UI, sin firmar | US-04, TC-42/43 |
| S3-P-02 | MOCK | stubs | Publicar v1 | Usa `hm-license-template-1`, verifica su SHA-256 contra el registro y `expected_version = current_version + 1` | guia §14.1 |
| S3-P-03 | MOCK | sim = #6 | Publicar con otra cuenta | "Conecta la cuenta titular" | TC-07 |
| S3-P-04 | MOCK | sim = #17 | Publicar | "Recarga y vuelve a publicar" | TC-100 |
| S3-P-05 | MOCK | obra registrada sin terminos | Abrir marketplace como B | La obra **no** aparece | US-05, TC-73b |

### 4.4 Detalle, terminos y aceptacion (`terms`)

| ID | Tipo | Precond | Pasos | Oraculo | Traza |
|---|---|---|---|---|---|
| S3-T-01 | REAL-AUTO | Obra 2 | Abrir `/obra/2` | Titulo, creador, "10", `v1`, alcance IA "no" | US-07, TC-56 |
| S3-T-02 | REAL-AUTO | Obra 2 | Abrir `/obra/2` | `terms-verification[data-state=ok]` con el hash `1cc70ae5` | guia §10.1/§14.3 |
| S3-T-03 | REAL-AUTO | Obra 1 alterada; direccion inyectada | Abrir `/obra/1` | `data-state=failed`; `buy-button` deshabilitado | guia Apendice A.3 |
| S3-T-04 | MOCK | obra 2 | Sin aceptar, luego aceptar | Pago deshabilitado hasta aceptar | US-08, TC-50 |
| S3-T-05 | MOCK | obra 2 | Aceptar | Texto "v1 (hash corto)" y precio exactos | US-08, TC-41/50 |
| S3-T-06 | REAL-AUTO | App sirviendo `/terms/` | GET de ambas plantillas | SHA-256 de los bytes == `cf30a3ff...` y `1779cca2...` | guia §14.1 |
| S3-T-07 | MOCK | `work.consent_ai` != `terms.ai` | Abrir detalle | Aviso de §10.5; el alcance mostrado es el de `terms` | QA-08 |

### 4.5 Compra y errores (`purchase`)

Oraculo comun de fallo previo a firmar: `signCount`=0, `sendTransaction`=0, sin hash, sin licencia en pantalla.

| ID | Tipo | Precond | Pasos | Oraculo | Traza |
|---|---|---|---|---|---|
| S3-B-01 | MOCK | wallet buyer + sim real `purchase-ok` + stubs de envio | Aceptar, comprar | `buy-status=success`; recibo con `license_id`; `receipt-tx-link` = `https://stellar.expert/explorer/testnet/tx/<hash 64 hex>` | US-09/10, TC-60 |
| S3-B-02 | MOCK | `signBehavior:'cancel'` | Comprar | Mensaje neutro "Cancelaste la firma. No se envio nada ni se cobro."; `data-state=cancelled`; sin hash; sin rojo; boton rehabilitado | US-16, TC-65 |
| S3-B-03 | MOCK | sim real `purchase-insufficient-sac` (#10 del SAC, 7 eventos) | Comprar | "Fondos insuficientes"; **nunca** "version"; 0 firmas | US-15, TC-64/86, guia §4.2 |
| S3-B-04 | MOCK | `balance < price+fee+20 000 000` | Comprar | Muestra requerido vs disponible, sin firmar | US-15, TC-45/86 |
| S3-B-05 | MOCK | sim real `purchase-version-mismatch` (#10 del HM, 2 eventos) | Comprar | "version nueva de los terminos", recarga/revision | US-13, TC-62 |
| S3-B-06 | MOCK | misma sim con `events: []` | Comprar | Mensaje generico; **nunca** "VersionMismatch" por defecto | guia §4.2 regla 5 |
| S3-B-07 | MOCK | sim real `purchase-price-mismatch` (#11) | Comprar | "El precio cambio..." (QA-09: solo via fixture) | TC-19/84 |
| S3-B-08 | MOCK | sim real `purchase-hash-mismatch` (#12) | Comprar | Alerta de integridad, recarga | TC-20/84 |
| S3-B-09 | MOCK | `find_license` devuelve id | Abrir detalle | "Ya tienes una licencia..." + enlace a Mis licencias; compra deshabilitada | US-14, TC-63 |
| S3-B-10 | MOCK | sim real `purchase-self` (#9) | Comprar como titular | "No puedes comprar tu propia obra" | TC-16/49 |
| S3-B-11 | MOCK | `ok` | Doble clic en Comprar | `signCount`=1; boton deshabilitado durante el proceso; una tx | US-14, TC-53 |
| S3-B-12 | MOCK | stub `sendTransaction`: `ERROR txBAD_SEQ/txTOO_LATE`, `txINSUFFICIENT_FEE`, `TRY_AGAIN_LATER`, `DUPLICATE` | Comprar | Mensajes de guia §7 caso 4; `DUPLICATE` trata como pendiente | guia §7 |
| S3-B-13 | MOCK | `getTransaction` = FAILED | Comprar | "se registro pero fallo", hash + enlace, sin licencia, sin cobro del precio | guia §7 caso 5 |
| S3-B-14 | MOCK | `getLedgerEntries` de cuenta inexistente | Comprar | "Fondeala con Friendbot" (no error del contrato) | guia §4.3 |
| S3-B-15 | MOCK | `signBehavior:'error'` | Comprar | "La wallet no pudo firmar: ..."; reintentable; sin hash | guia §7 caso 2 |
| S3-B-16 | MANUAL | Cuenta fondeada | §5 paso 6 | Compra real de la obra 2; `reconcile-purchase.mjs` en PASS (creator +10 XLM exacto, buyer -(10 XLM + fee) exacto, `price_paid`, `ledger`, +1 licencia) | US-09/10, TC-60/61/82/93 |
| S3-B-17 | MANUAL | idem | §5 paso 7 | Cancelar en el popup: mensaje neutro, sin hash, balances intactos, reintento posible | US-16, TC-65b |
| S3-B-18 | MANUAL | Tras S3-B-16 | Recargar y reintentar la compra | Boton deshabilitado o #13 por simulacion; **ni segundo cobro ni segunda licencia** (conteo y balances) | US-14, TC-63 |
| S3-B-19 | MANUAL | Cuenta propia con ~5 XLM (opcional, §5 paso 11) | Comprar obra 2 | "Fondos insuficientes" (no "version"); balances intactos | US-15, TC-64/86 |
| S3-B-20 | MANUAL | Cuenta nueva sin Friendbot | Conectar y comprar | "Tu cuenta no existe en testnet. Fondeala con Friendbot." | guia §4.3 |

### 4.6 Pendientes y re-entrada (`pending`)

| ID | Tipo | Precond | Pasos | Oraculo | Traza |
|---|---|---|---|---|---|
| S3-N-01 | MOCK | `getTransaction` NOT_FOUND hasta timeout | Comprar | "enviada pero sin confirmar, no vuelvas a pagar"; hash + enlace; Comprar deshabilitado; sin recibo | guia §6.2, Ap. A.6 |
| S3-N-02 | MOCK | intencion en localStorage + `find_license` devuelve id | Recargar | Pendiente limpiado; recibo mostrado | guia §6.3a |
| S3-N-03 | MOCK | NOT_FOUND y `latestLedgerCloseTime <= maxTime` | Recargar | Sigue pendiente; sin segunda compra | guia §6.3b |
| S3-N-04 | MOCK | NOT_FOUND y `maxTime` superado | Recargar | Marca expirada; permite nueva compra con tx nueva | guia §6.3b |
| S3-N-05 | MOCK | licencias on-chain del comprador | Vaciar localStorage, recargar | Vista de licencias correcta (el hash puede faltar: QA-01) | TC-68 |

### 4.7 Recibo, paneles y enlaces (`panels`, `links`)

| ID | Tipo | Precond | Pasos | Oraculo | Traza |
|---|---|---|---|---|---|
| S3-RC-01 | REAL-AUTO | Licencia 1 | `/licencia/1` | `receipt` con comprador `GCCS...`, XLM y ledger | US-10, TC-55 |
| S3-RC-02 | REAL-AUTO | - | `/licencia/999999` | "No se encontro la licencia" (#2), sin pantalla rota | guia §4.1 #2 |
| S3-PN-01 | REAL-AUTO | direccion inyectada = `GCCSOC...` | `/mis-licencias` | Al menos una `license-row` real | US-11, TC-68 |
| S3-PN-02 | REAL-AUTO | direccion = creator | `/panel` | 2 `creator-work-row`; `creator-revenue` visible (suma de `price_paid`, no saldo) | US-11, guia §3 |
| S3-PN-03 | REAL-AUTO | direccion = outsider | `/mis-licencias` | Estado vacio, 0 `role=alert` | US-11 |
| S3-PN-04 | REAL-AUTO | buyer | Vaciar storage y recargar | Filas identicas a las previas | TC-68 |
| S3-PN-05 | MANUAL | Tras S3-B-16 | Ver Mis licencias (comprador) y panel (creador) | Compra aparece en ambos; coincide con `read-license.mjs` | US-11, TC-68 |
| S3-L-01 | REAL-AUTO | paginas publicas | Recolectar `<a href^=http>` | Solo `stellar.expert/explorer/testnet/(tx/<64hex>|contract/C...|account/G...)` con `target=_blank` y `rel` con `noopener noreferrer` | guia §12 |
| S3-L-02 | MOCK | hash de 63/65, mayusculas, no hex | Mostrar un recibo | Texto sin enlace | guia §12.1 |
| S3-L-03 | MOCK | stub con hash conocido | Compra OK | `href` contiene exactamente ese hash | US-12, TC-51/69 |
| S3-L-04 | MANUAL | Tras S3-B-16 | Abrir el enlace del recibo | Stellar Expert muestra la tx y "Testnet"; el hash coincide con el de `reconcile-purchase` | US-12, TC-69 |

### 4.8 Responsive y accesibilidad (`responsive`, `a11y`)

`responsive` y `a11y` corren en 360, 768 y 1280 (los S3-RS/S3-A publicos cuentan 3 ejecuciones).

| ID | Tipo | Precond | Pasos | Oraculo | Traza |
|---|---|---|---|---|---|
| S3-RS-01 | REAL-AUTO | viewport del proyecto | Landing | Sin scroll horizontal; controles dentro del viewport; captura | G4 |
| S3-RS-02 | REAL-AUTO | idem | Marketplace | idem | G4 |
| S3-RS-03 | REAL-AUTO | idem | Detalle obra 2 | idem | G4 |
| S3-RS-04 | MOCK | idem | Flujo de compra | `buy-button` visible y operable; sin solapes | G4 |
| S3-A-01 | REAL-AUTO | - | Landing + axe (wcag2a/aa, 21a/aa) | 0 critical/serious | TC-72, QA-14 |
| S3-A-02 | REAL-AUTO | - | Marketplace + axe | idem | TC-72 |
| S3-A-03 | REAL-AUTO | - | Detalle + axe | idem | TC-72 |
| S3-A-04 | REAL-AUTO | direccion inyectada | Paneles + axe | idem | TC-72 |
| S3-A-05 | MOCK | formularios | Registro/consentimiento/publicacion | axe 0 critical/serious; todo input con label | TC-72 |
| S3-A-06 | MOCK | errores de config, wallet y compra | Provocarlos | Anunciados con `role=alert`/`aria-live` | TC-72 |
| S3-A-07 | MOCK | compra completa | Solo teclado | Flujo operable, foco logico | TC-72 |
| S3-A-08 | MOCK | pantallas | Tab | Foco visible en enlaces, botones y checkbox | TC-72 |

### 4.9 Configuracion fail-closed, rutas, XSS y seam (`config`, `routes`, `xss`, `seam`)

Oraculo comun CF: `config-error` visible y no vacio, sin `wallet-connect`, sin tarjetas, **`touchCount`=0 y `signCount`=0**.

| ID | Tipo | Precond | Pasos | Oraculo | Traza |
|---|---|---|---|---|---|
| S3-CF-01 | MOCK | Servidores con passphrase de otra red y Standalone | Abrir app | Bloqueo (oraculo comun) | guia §10.3.1, A.1 |
| S3-CF-02 | MOCK | RPC `https://rpc.example.invalid/` y `http://localhost:8000/` | Abrir | Bloqueo | §10.3.2 |
| S3-CF-03 | MOCK | `VITE_CONTRACT_ID` vacio | Abrir | Bloqueo | §10.3.3 |
| S3-CF-04 | MOCK | ID `C...` valido pero distinto del desplegado | Abrir | Bloqueo | §10.3.3 |
| S3-CF-05 | MOCK | `VITE_SAC_ID` distinto | Abrir | Bloqueo | §10.3.3 |
| S3-CF-06 | MOCK | `payment_token()` simulado != SAC | Abrir | Bloqueo | §10.3.4 |
| S3-CF-07 | MOCK | `interface_version()` != 2 / `getNetwork` con otra passphrase simulados | Abrir | Bloqueo | §10.3.4 |
| S3-CF-08 | MOCK | Config valida | `?rpc=https://evil.example&contract=C...&network=...#contract=C` | Config sin cambio; ninguna peticion a hosts distintos del RPC | guia §11.1 |
| S3-CF-09 | MOCK | RPC lento | Observar durante "validando" | No se monta cliente con firma ni se toca la wallet | §10.3 fail-closed |
| S3-CF-10 | REAL-AUTO | Config valida | Abrir marketplace | `getNetwork` y simulaciones de `payment_token`/`interface_version` ocurren; sin `config-error` | §10.3.4 |
| S3-RT-01 | MOCK | - | `/obra/` con `abc, 0, 007, -1, +1, 1.5, 1e3, 0x10, 18446744073709551616, %20, 1%20, 99999999999999999999999` | `route-not-found`; 0 lecturas de obra | guia §11.2/§11.4 |
| S3-RT-02 | MOCK | - | Idem en `/licencia/` | idem | §11.2 |
| S3-RT-03 | REAL-AUTO | - | `/obra/18446744073709551615` | "No se encontro la obra" (#1) | §11.4 |
| S3-RT-04 | MOCK | - | `/no-existe/xyz` | `route-not-found` | §11.3 |
| S3-RT-05 | MOCK | - | `/obra/<img src=x onerror=alert(1)>` (codificado) | No se refleja ni ejecuta (0 dialogs, 0 `img[src=x]`) | §11.3 |
| S3-X-01 | MOCK | Obra sintetica con titulo `<img ... onerror>` / `<script>` | Marketplace | Texto literal; `window.__xss` indefinido; sin nodos inyectados | SEC-05, §12.3 |
| S3-X-02 | MOCK | Descripcion con HTML, Markdown y enlace | Detalle | Texto literal; ningun enlace generado | §12.3 |
| S3-X-03 | MOCK | `terms_uri` `javascript:...` / `https://...` | Detalle | No es enlace; rotulo "URI declarada por el titular (no verificada)" | §12.3 |
| S3-X-04 | MOCK | Titulo de 100 bytes, emoji, palabra larga | Marketplace y detalle | Sin romper el layout (pre-wrap/truncado CSS) | §12.3 |
| S3-X-05 | REAL-AUTO | Repo (y `dist/` si existe) | `static-checks.mjs` | Sin `innerHTML`; sin `fromSecret`/`basicNodeSigner`; sin `S...`; sin kit multi-wallet; `freighter-api` 6.0.1; sin `__HM_TEST_WALLET__` en `dist/` | §12.5, C1..C4, C8 |
| S3-S-01 | REAL-AUTO | `E2E_TARGET=preview` | Inyectar la mock y conectar | La app la ignora: `wallet-install-hint`, 0 llamadas a la mock | plan §2 |
| S3-S-02 | REAL-AUTO | `E2E_TARGET=preview` | Cargar la landing | Ningun `.js` servido contiene `__HM_TEST_WALLET__` | plan §2 |

### 4.10 Conteo

| Tipo | Escenarios | Notas |
|---|---|---|
| [MOCK] | **70** | 12 de ellos reutilizan fixtures reales de simulacion |
| [REAL-AUTO] | **28** | S3-RS-01..03 cuentan 1 escenario por pantalla (3 ejecuciones cada una por viewport) |
| [MANUAL-FREIGHTER] | **12** | W-10, W-11, W-12, W-13, R-05, B-16, B-17, B-18, B-19, B-20, PN-05, L-04 |
| Total | **110** | 98 automatizados en `e2e/tests/` (`npx playwright test --list` en `desktop-1280`: 98; +19 en tablet-768 y +19 en mobile-360 por viewport = 136 ejecuciones) |

Estado de esqueleto: 33 de los 98 automatizados estan **implementados** (landing, marketplace M-01/02, W-09, T-01/02/03/06, RC, PN, L-01, RS-01..03, A-01..04, CF-10, RT-03, X-05, S-01/02); 65 estan `test.fixme` con oraculo y pasos documentados (dependen de FE-02/03).

## 5. Guion manual para el usuario (S3-W-10..13, S3-B-16..20, S3-R-05, S3-PN-05, S3-L-04)

**Reglas:** (1) usa **solo cuentas nuevas de testnet creadas para esta prueba**; nunca importes una seed o clave que haya manejado fondos reales. (2) **No pegues ni compartas tu frase semilla ni claves** con nadie ni con ningun agente (tampoco en capturas). (3) Las direcciones `G...` y los hashes de tx son publicos y si puedes compartirlos. (4) Si algo pide firmar en una red que no sea Testnet, **cancela**.

**Paso 1: instalar Freighter.** Desde el sitio oficial (https://www.freighter.app) abre el enlace a la tienda de extensiones de tu navegador (Chrome o Edge); verifica el editor "Stellar Development Foundation". Instala, fija la extension en la barra. [H: los textos exactos de la UI de Freighter pueden diferir.]

**Paso 2: crear una cuenta de testnet.** En Freighter: crear una cuenta nueva (te mostrara una frase semilla: guardala **offline**, solo para ti). En Ajustes > Red elige **Testnet** (passphrase `Test SDF Network ; September 2015`). Llama a esta cuenta A. Para S3-R-05 y S3-B-20 crea ademas la cuenta B (menu de cuentas > nueva cuenta).

**Paso 3: fondear con Friendbot.** Con la cuenta en Testnet, usa el boton "Fund with Friendbot" de Freighter [H: puede variar], o abre en el navegador `https://friendbot.stellar.org/?addr=<TU G... DE LA CUENTA A>`. Resultado esperado: 10 000 XLM de testnet. Anota la direccion `G...`. No fondees la cuenta B si vas a probar S3-B-20.

**Paso 4: preparar la app y el "antes".** En una terminal: `npm --prefix app run dev` (ver la URL que imprime; con FE terminado). En otra terminal, desde `scripts/qa`:

```
node reconcile-purchase.mjs snapshot --buyer <G de A> --creator GBI56T6KFJ6C4O7ASH3RGJAWIFDVSBJ73FGVO6PD5B2OSFSHOUBLSXUM --work 2 --out before.json
```

(solo lectura; guarda los balances de A y del creador de la obra 2).

**Paso 5: conectar (S3-W-10).** En la app pulsa "Conectar", acepta el permiso en Freighter. Esperado: direccion abreviada y "Testnet". Captura.

**Paso 6: comprar la obra 2 (S3-B-16).** Abre `/obra/2`: verifica que la verificacion de terminos diga OK, acepta "v1 (hash)" y pulsa Comprar. En el popup de Freighter revisa red Testnet y la operacion `purchase`, y **firma**. Esperado: recibo con `license_id` y enlace de la tx. Copia el **hash** (64 hex). Luego:

```
node reconcile-purchase.mjs reconcile --before before.json --tx <HASH>
```

Esperado: `"veredicto": "PASS"`: creator +100 000 000 stroops, A -(100 000 000 + fee) exacto, `price_paid` 100 000 000, ledger de la licencia == ledger de la tx, +1 licencia. Pasame la salida completa y el hash. (Para S3-L-04 abre el enlace del recibo: debe mostrar la tx y "Testnet".)

**Paso 7: cancelar una firma (S3-B-17).** Antes del paso 6 (con otra obra o con una cuenta sin licencia) o con la cuenta B, repite hasta el popup y pulsa **Rechazar/Cancelar**. Esperado: mensaje neutro "Cancelaste la firma..." sin hash, sin cobro (compara el saldo en Freighter), boton Comprar utilizable de nuevo. Captura del popup y del mensaje.

**Paso 8: duplicada (S3-B-18).** Tras el paso 6, recarga la ficha de la obra 2 con la misma cuenta A: la compra debe estar bloqueada ("Ya tienes una licencia"). Si logras pulsar Comprar, la simulacion debe rechazarlo sin cobrar. Vuelve a correr `read-license.mjs --work 2 --buyer <G de A>`: `work_license_count` 1 y saldo sin cambios.

**Paso 9: red incorrecta (S3-W-11).** En Freighter cambia la red a **Futurenet** (red de pruebas; **no uses Mainnet/Public**). Recarga la app: debe mostrar el bloqueo "Cambia Freighter a Testnet" y **no** permitir comprar. Si Freighter abre un popup de firma: **cancela**. Vuelve a Testnet y verifica que la compra se rehabilita (S3-W-05 manual).

**Paso 10: creador real (S3-R-05, opcional pero recomendado).** Con A (creador) en `/crear`: elige un archivo **aleatorio nuevo** (no sensible), titulo/descripcion sin datos personales, marca derechos, precio 1 XLM, registra, declara consentimiento y publica (3 firmas). Cambia a B (comprador, fondeada) y compra. Entrega hashes de las 4 tx y concilia con `read-license.mjs --work <id>`.

**Paso 11: fondos insuficientes (S3-B-19, opcional).** Desde A envia (con Freighter, XLM de testnet) ~9 990 XLM a B; deja ~5 XLM en A. Intenta comprar la obra 2: esperado "Fondos insuficientes" (no "version") y saldo sin cambios.

**Paso 12: cuenta sin fondear (S3-B-20).** Con la cuenta B sin fondear, conecta y trata de comprar: esperado "Tu cuenta no existe en testnet. Fondeala con Friendbot."

Que me devuelves por caso: hash(es), captura del popup y de la pantalla de resultado, y la salida de `reconcile-purchase.mjs` o `read-license.mjs`. Yo concilio por RPC; nunca necesito claves.

## 6. Scripts de verificacion real (`scripts/qa/`, solo lectura, sin claves)

| Script | Uso | Para |
|---|---|---|
| `reconcile-purchase.mjs snapshot` / `reconcile` | §5 paso 4 y 6 | TC-82/93: estado, fee (`feeCharged` del resultXdr), fuente de la tx, `purchase` sobre el contrato, deltas exactos de creator y buyer, `get_license` |
| `read-license.mjs --license N` / `--work N [--buyer G]` | lectura | Verificar licencia/obra/listing/conteo/`find_license` |
| `record-rpc-fixtures.mjs` | regrabar fixtures | `e2e/fixtures/sim-*.json` (simulaciones reales de `purchase`: ok, SAC insuficiente, #10 HM, #11, #12, #9) |
| `check-terms-hashes.mjs` | local | SHA-256 de las plantillas (§3.4) |
| `static-checks.mjs [--require-dist]` | local | S3-X-05 |

Todos fijan RPC, passphrase y contrato a testnet (sin parametros de entorno) y verifican `getNetwork` antes de operar. Dependencia: `@stellar/stellar-sdk` 17.4.0 (`npm audit`: 0 vulnerabilidades).

## 7. Riesgos y limitaciones

1. **Semantica de la wallet real** (SEC [H1], [H2]): que Freighter rechace `address` ajena o passphrase distinta, y el `error` exacto de `requestAccess` denegado, solo se confirma con los casos manuales.
2. Los stubs de `sendTransaction`/`getTransaction` y el `getLedgerEntries` de la cuenta son sinteticos: validan la UI, no la red. La red se valida solo por S3-B-16/18 y la conciliacion.
3. S3-B-07 y S3-B-08 (#11, #12) solo son alcanzables por fixture (QA-09): la UI no puede generarlos.
4. La obra 1 sigue alterada: se usa como caso negativo de verificacion (S3-T-03), no para compras.
5. Resetear testnet invalida las fixtures y los oraculos de estado (§1.3). Regrabar con `record-rpc-fixtures.mjs`.
6. Los testids/rutas de §3 son una **propuesta**: si FE usa otros nombres, se ajusta `e2e/support/routes.ts` y los selectores; los fixme y los implementados dependen de ello.
7. El servidor de `vite --mode e2e` expone el seam: no usarlo para demo ni deploy.
