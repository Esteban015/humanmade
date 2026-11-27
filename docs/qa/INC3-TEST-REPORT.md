# INC3: informe de pruebas (BORRADOR)

Estado: borrador parcial. No contiene veredicto de gate (eso va en la validación final).

## Ejecución 1 (INC3-QA-02)

Las pruebas MOCK y las REAL se reportan por separado. Un resultado MOCK nunca es evidencia on-chain.

### A. Playwright (Chrome del sistema, `vite --mode e2e`, puerto 5199)

Corrida completa (149 tests, 3 viewports): **74 pasan, 49 fallan, 26 fixme**. El número de fallos incluye defectos del test que se corrigieron después, y no hubo una corrida completa posterior a las correcciones.

| Spec | Pasa | Falla | Fixme |
|---|---|---|---|
| landing | 9 | 0 | 0 |
| purchase (21 casos MOCK) | 21 | 0 | 0 |
| pending | 5 | 0 | 1 (N-05, depende de FE-03) |
| wallet | 8 | 0 | 1 (W-07, falta `signerAddress` en el seam) |
| config | 7 | 4 (test, corregidos) | 0 |
| terms | 4 | 3 (test, corregidos) | 1 (T-07) |
| links | 2 | 1 (L-02, app) | 0 |
| marketplace | 3 | 12 (test, `stubFns`) | 0 |
| routes | 2 | 4 | 0 |
| xss | 1 | 4 (test, `stubFns`) | 0 |
| responsive | 9 | 3 | 0 |
| a11y | 3 | 18 (axe, app) | 3 |
| creator, panels, seam | 0 | 0 | 12 + 6 + 2 |

Cada spec repite sus casos en los 3 viewports donde aplica.

Reejecuciones parciales tras corregir los tests (solo `desktop-1280`):
- Grupo M-0x/RT/T-0x/X/CF/A-06/A-08/L-02: 31 pasan, 6 fallan.
- Luego M-01, T-01 y CF-10 pasan, y RT-06 falla (app).
- No se reejecutaron tablet-768 ni mobile-360 después de las correcciones.

### B. Clasificación de fallos

**Defectos del test (corregidos)**
- `decodeInvoke` usaba el estilo de método del SDK. El SDK 17 usa propiedades (`func.invokeContract`, `.functionName`, `.args`). Eso rompía todos los `stubFns` (M-03/04/05, X-01..04, CF-06/07a/10).
- `isVisible({timeout})` no espera (RT-01/02).
- Regex `/v1\b/` contra `…términosv1XLM`, sin límite de palabra (M-01, T-01).
- T-02 y T-05: aserciones sobre texto que no existe en el nodo, y un `getByText` ambiguo.
- A-06: faltaba la wallet mock.
- A-08: no había modalidad de teclado.
- `route.fetch: Test ended`, carrera al cerrar el test (ahora se captura).
- Servidores de config inválida: se agregó `--bypass-lock` en `playwright.config.ts` (Vite 8 rechaza varios dev servers del mismo proyecto).

**Ambiente**
- Una primera corrida falló en masa con `ERR_CONNECTION_REFUSED`. Causa: `App.tsx` importaba `./pages/PublishPage`, que todavía no existía (FE trabajando en paralelo), y Vite cayó. Se descartó esa corrida.

**Defectos de app (se reportan, no se corrigieron)**

| ID | Sev. | Dónde / pasos | Esperado y obtenido | Responsable |
|---|---|---|---|---|
| DEF-A11Y-1 | Alta (axe serious) | `label-content-name-mismatch`, 1 nodo en todas las rutas (A-01..A-04, A-06). Candidato probable: `app/src/components/Layout.tsx:24`, `aria-label` del enlace de marca (`HumanMade: Inicio`) frente al texto visible. El nodo exacto **no se verificó**. | Criterio QA-14: 0 critical/serious. | FE |
| DEF-ERR-1 | Media | `/obra/18446744073709551615` (u64 válido e inexistente): `app/src/data/registry.ts` (~línea 85, mapeo de error) y `WorkDetailPage` (rama `contract-error`). | Se esperaba "No se encontró la obra" (#1). Se muestra "Obra no encontrada" + "No se pudo completar la operación" (genérico): el código #1 no se mapea. | FE |
| DEF-LINK-1 | Baja | Hash de tx en mayúsculas (`'B'*64`, seam `hash`) renderiza `<a>` en `pending-banner`. `components/ExplorerLink.tsx` / `lib/explorerUrl.ts`. | Se esperaba texto sin enlace. Un hash real del SDK es minúscula, por eso severidad baja. | FE |
| DEF-RT-1 | A confirmar | `/panel/creador` no tiene `h1` (RT-06). La app cambió durante la corrida. | Se esperaba h1 visible. | FE |
| DEF-BAL-1 | Media | `createRealPort().balance` (`app/src/purchase/port.ts`) lanza ante cuenta inexistente (ver REAL-AUTO a). | Se muestra `buy.fail.sim` ("No se pudo simular…") en vez de "Fondéala con Friendbot". | FE |
| A-08 | Por revisar | Foco de `terms-accept` sin `outline`/`box-shadow` computado con `.focus()` tras Shift+Tab. Se corrigió el test pero no hubo reejecución completa. Puede pasar o fallar. | | FE / QA |

### C. REAL-AUTO contra testnet (solo lectura, sin firmas ni envíos)

Script: `scripts/qa/validate-fe02-hypotheses.mjs`. Red verificada: `Test SDF Network ; September 2015`, protocolo 30.

**(a) `balance(id)` del SAC con `new Account(addr,'0')`**
- Buyer demo `GCCSOC…R33E`: simulación OK, `scvI128`, **99897346164 stroops**. La hipótesis se confirma.
- G inexistente (derivada de un hash fijo, sin clave): la simulación **falla** con `HostError: Error(Contract, #6)`, y `getAccount` da `Account not found`. La hipótesis "da 0" **no se confirma**. Es el origen de DEF-BAL-1.

**(b) Simulación de `purchase` de la obra 2 (v1, 10 XLM, hash `1cc70ae5…0791`), buyer como source**
- `isSuccess=true`, `retval="3"` (license_id que se asignaría; no se envió).
- `minResourceFee=2764873` stroops.
- Fee ensamblado: **2764973 stroops (0.2764973 XLM)**.
- 1 entrada de auth y 6 diagnostic events.
- `sent=false`.
- El default del seam (2653836) es cercano al valor real.

**(c) `getTransaction` de la tx FAILED `1b` (`fde8e5aa…41d5`)**
- La RPC cruda devuelve `diagnosticEventsXdr` (24 elementos) y también `events`.
- El SDK 17.4.0 devuelve `diagnosticEventsXdr` como `xdr.DiagnosticEvent[]` (24 elementos, `instanceof` true).
- El primer evento de error lo emite `CC75…PTBV` (HumanMade) con `scvError/sceAuth`, sin `contractCode`.
- `classifyContractError` lo clasificaría `unknown`, que es lo correcto.
- El mapper del FE (`rpcGetTransaction`) puede leer la forma real.

### D. Chequeos estáticos

- `scripts/qa/static-checks.mjs`: **PASS (10 de 10)**, incluido R-DEP1 (freighter-api 6.0.1 exacta, sin kit multi-wallet).
- El chequeo de seam en `dist/` solo vale si `dist/` es de producción. No se reconstruyó `dist/` en esta tarea.
- `scripts/qa/check-terms-hashes.mjs`: PASS (3 de 3).

### E. Pendiente
- Reejecución completa tras las correcciones, y reejecución de tablet y mobile.
- `fixme` que dependen de FE-02b/FE-03: creator (12), panels (6), A-05, N-05, T-07.
- W-07: pedir `signerAddress` en `HmTestWallet`.
- seam.spec: requiere `E2E_TARGET=preview`, no se corrió.
- Compra real firmada (S3-B-16): fase manual.
