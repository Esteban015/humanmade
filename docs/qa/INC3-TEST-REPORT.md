# INC3: informe de pruebas (INC3-QA-03, validación final automatizada)

Fecha: 2026-11-27. Checkpoint de la app: `a888f1e`. Solo testnet; sin escrituras on-chain, sin firmas y sin secretos. Las pruebas **MOCK** y las **REAL** se reportan por separado: un resultado MOCK nunca es evidencia on-chain.

**Estado de ejecución de la tarea: PASS** (se completó con evidencia; quedan acotaciones en "Pendiente").
**Veredicto QA para G4: GO condicionado** a la evidencia manual (ver sección 7). No hay defectos Críticos ni Altos abiertos.

## 1. Resumen

- Playwright, corrida completa única (3 viewports, Chrome del sistema, `vite --mode e2e`, puerto 5199): 156 tests. **150 pasan, 4 fallan, 2 omitidos** (`seam.spec`, que exige `E2E_TARGET=preview`).
- Clasificación de los 4 fallos:
  - 1 defecto de test/ambiente (S3-PN-03): corregido y reejecutado en `desktop-1280`, **pasa**.
  - 3 defecto de app (S3-RS-01/02/03 en `mobile-360`): DEF-RESP-1, abierto, severidad Media.
- `seam.spec` se ejecutó aparte con `E2E_TARGET=preview` (build de producción): **2 de 2 pasan** (solo `desktop-1280`).
- Ya no queda ningún `test.fixme` en `e2e/tests/`. Los 12 [MANUAL-FREIGHTER] no se esqueletaron como tests: están en la sección 6.
- Tras la corrida no hay procesos escuchando en 5199–5207 (solo conexiones TIME_WAIT). El puerto 5173 no se tocó.
- Límite honesto: la corrida completa se hizo **antes** de corregir S3-PN-03, y no se reejecutó completa después. Se reejecutaron solo S3-PN-03 (pasa) y el seam. La reejecución completa de los 3 viewports quedó sin hacer.

## 2. Conteos por spec (corrida completa, 3 viewports)

| Spec | Pasa | Falla | Fixme / omitido | Nota |
|---|---|---|---|---|
| landing | 9 | 0 | 0 | |
| purchase (21 casos MOCK) | 21 | 0 | 0 | |
| pending | 7 | 0 | 0 | N-05 y N-06 (nuevo, I3-SEC-03) convertidos |
| wallet | 9 | 0 | 0 | W-07 convertido |
| config | 11 | 0 | 0 | |
| terms | 8 | 0 | 0 | T-07 convertido |
| links | 3 | 0 | 0 | |
| marketplace | 15 | 0 | 0 | |
| routes | 6 | 0 | 0 | |
| xss | 5 | 0 | 0 | |
| responsive | 9 | 3 | 0 | RS-01/02/03 en mobile-360: DEF-RESP-1 |
| a11y | 24 | 0 | 0 | A-05 convertido; 0 violaciones axe critical/serious |
| creator | 13 | 0 | 0 | 12 `fixme` convertidos, más W-07 en `/publicar` |
| panels | 10 | 1 | 0 | PN-03 falló por deriva de estado: corregido, pasa |
| seam | 0 | 0 | 2 omitidos | Con `E2E_TARGET=preview`: 2 pasan (ejecución aparte) |

Los viewports pequeños (tablet-768 y mobile-360) solo corren las specs públicas (landing, marketplace, responsive, a11y).

## 3. MOCK vs REAL

**MOCK** (wallet mock + seam `__HM_TEST_RPC__`; la UI lo rotula "MOCK E2E"; no hay transacciones en la red):
- purchase (21), pending, wallet (menos W-09), creator (13, puerto de publicación de prueba), A-05/A-06, T-04/T-05/T-07, RC-04.
- Los errores #3, #5, #6 y #17 de `/publicar` usan eventos de diagnóstico **sintéticos**: `e2e/support/hm-events.ts` toma el fixture real `sim-purchase-self.json` y cambia solo el código de `ScError(Contract, N)`. Ejercitan el mapeo de mensajes, no el contrato.
- T-07 pide `get_listing(2)` a la RPC real e invierte solo el flag de consentimiento de `work` en la respuesta: es un MOCK parcial.
- S3-P-05 tiene **cobertura parcial**. El puerto mock no escribe en la cadena real, así que solo se verifica que el marketplace real no liste el id mock y que no exista "publicada" antes de publicar. La prueba de extremo a extremo es S3-R-05 (manual).

**REAL-AUTO** (lecturas reales de testnet; nada se firma ni se envía):
- landing, marketplace, detalle de obra, verificación de términos (T-02 y T-08 con la obra 1 alterada), paneles y licencia (RC-01/02/03/05, PN-00..05), config/rutas/XSS, W-09 y seam en preview.
- Las lecturas de `/panel/*` y `/licencia/:id` son reales, salvo RC-04, que usa el seam `licenseHash` y está rotulado MOCK.

**Comandos ejecutados (salida real):**

| Comando | Resultado |
|---|---|
| `cd app && npx tsc -b` | exit 0, sin errores |
| `npx vitest run` | 25 archivos pasan y 1 omitido; **302 tests pasan, 9 omitidos** (los omitidos son `realRead` sin la variable) |
| `npm run lint` (oxlint) | solo 2 warnings, ambos en bindings generados `src/contract/src/*`; 0 errores |
| `npm run build` | OK; `dist/` de producción |
| `HM_REAL_READ=1 npx vitest run src/data/realRead.test.ts --disableConsoleIntercept` | **9 de 9 pasan** (lecturas reales de testnet) |
| `node scripts/qa/static-checks.mjs` (sobre `dist/` recién construido) | **PASS 10 de 10**, incluido el chequeo de seam en `dist/` y R-DEP1 (freighter-api 6.0.1 exacta) |
| `node scripts/qa/check-terms-hashes.mjs` | **PASS 3 de 3** (`cf30a3ff…`, `1779cca2…`, `1779cca2…`) |

Los datos del dashboard de testnet cambian: `ACCOUNTS.outsider` (`GD4WGS…`) **ya tiene la licencia 2** (obra 1 v2, 20 XLM). Por eso S3-PN-03 usa ahora una dirección pública aleatoria por corrida.

## 4. Escenarios prioritarios del usuario

| Escenario | Estado |
|---|---|
| Marketplace lee obras reales de testnet | PASS (REAL-AUTO, 3 viewports) |
| Detalle de obra 2 + verificación de términos ok | PASS (REAL-AUTO) |
| Obra 1 alterada: mismatch y compra bloqueada | PASS (REAL-AUTO, T-03/T-08) |
| Conectar wallet (mock), red incorrecta, cambio de cuenta o red | PASS (MOCK) |
| Compra: éxito, cancelación, fondos insuficientes, versión, precio, hash, duplicada, doble clic, errores de envío, FAILED | PASS (MOCK, 21 casos) |
| Transacción pendiente y recarga | PASS (MOCK) |
| Recibo: hash local no verificable se rotula "sin verificar" y no se enlaza (I3-SEC-03) | PASS (MOCK, N-06) |
| Publicar obra: registrar, consentir, publicar, límites, errores #3/#5/#6/#17 | PASS (MOCK) |
| Paneles comprador y creador, licencia, `verify-form` | PASS (REAL-AUTO) |
| Accesibilidad: 0 axe critical/serious en todas las pantallas, incluidos `/publicar` y los paneles | PASS |
| Responsive 360 | **FAIL** (DEF-RESP-1) |
| **Compra real firmada con Freighter + conciliación** | **PENDIENTE (manual)** |
| **Publicación real firmada** | **PENDIENTE (manual)** |

## 5. Defectos y revalidación de la ronda 1

**Revalidación de los defectos de la ronda 1**

| ID | Resultado | Evidencia |
|---|---|---|
| DEF-A11Y-1 (`aria-label` de `.brand`) | **CERRADO** | A-01..A-06 pasan en 3 viewports; 0 axe critical/serious |
| DEF-ERR-1 (#1 WorkNotFound) | **CERRADO** | Las rutas de obra/licencia inexistente muestran "no encontrada" (`work-not-found`, `license-not-found`) |
| DEF-BAL-1 (`noAccount`) | **CERRADO** | `wallet-no-account` y B-14 pasan (MOCK). El caso real S3-B-20 sigue siendo manual |
| DEF-LINK-1 (hash en mayúsculas sin enlace) | **CERRADO** | links.spec pasa 3 de 3 |
| DEF-RT-1 (un h1 por vista) | **CERRADO** | routes 6 de 6, y `h1` en los paneles |
| A-08 (`:focus-visible`) | **CERRADO** | a11y 24 de 24 |
| I3-SEC-03 (hash local verificado o "sin verificar") | **CERRADO** (MOCK) | N-06 y RC-03/04; nunca se enlaza un hash no verificado |
| I3-SEC-04 (XDR firmado = simulado) | **Cubierto solo por tests unitarios** | `app/src/purchase/signAssembled.test.ts` (vitest 302 pasan). El seam mock no puede alterar el XDR, así que no hay E2E |

**Defectos abiertos**

| ID | Sev. | Dónde / pasos | Esperado y obtenido | Responsable |
|---|---|---|---|---|
| DEF-RESP-1 | **Media** | Viewport 360 px, cualquier pantalla pública (landing, marketplace, detalle). Sonda: el enlace "Mis licencias" del `nav` del encabezado tiene `right=419.6` con `left=331.4` y `width=88`, en un viewport de 360. El documento no desborda; el control queda recortado. Probable: `app/src/components/Layout.tsx` y `app/src/index.css` (nav del encabezado). El archivo exacto **no se verificó**. | S3-RS-01/02/03: ningún botón, enlace o input debe quedar fuera del viewport. Hay 1 que sí. Se desconoce si la nav tiene scroll interno | FE |

No hay defectos Críticos ni Altos abiertos.

## 6. Trazabilidad TC-86, TC-87 y TC-124

- **TC-86: PARCIAL.** Heredado de G3 (emisor SAC confirmado en red; saldo exacto sin ejecutar). En Inc 3, S3-B-03 y S3-B-04 pasan con el fixture real de simulación (#10 del SAC) y siguen siendo MOCK. S3-B-19 (saldo real insuficiente) es manual y está pendiente.
- **TC-87: PARCIAL.** Sin cambios (`max_entry_ttl` verificado; el aumento de `liveUntil` no es observable).
- **TC-124: PENDIENTE (no ejecutado).** El archivado real no es alcanzable (TTL de ~90 días) y no hay escenario en Inc 3.

## 7. Casos manuales pendientes (12 [MANUAL-FREIGHTER])

W-10, W-11, W-12, W-13, R-05, B-16, B-17, B-18, B-19, B-20, PN-05 y L-04. No se ejecutó ninguno. Se esperan hashes y la conciliación con `scripts/qa/reconcile-purchase.mjs`.

**Guion (resumen fiel de `INC3-TEST-PLAN.md` §5).** Reglas: solo cuentas nuevas de testnet; nunca compartir frase semilla ni claves; las direcciones `G…` y los hashes de tx son públicos; cancelar cualquier firma que no sea de Testnet.
1. Instalar Freighter desde el sitio oficial (editor Stellar Development Foundation).
2. Crear la cuenta A en Freighter, red Testnet (la B para R-05 y B-20).
3. Fondear A con Friendbot (`https://friendbot.stellar.org/?addr=<G de A>`). No fondear B si se prueba B-20.
4. Tomar el "antes" con `snapshot` (comando abajo).
5. **W-10:** conectar en la app. Esperado: dirección abreviada y "Testnet".
6. **B-16 y L-04:** en `/obra/2`, términos OK, aceptar y Comprar; firmar en Freighter. Copiar el hash y correr `reconcile`. Esperado: `"veredicto": "PASS"`, creator +100 000 000 stroops, A −(100 000 000 + fee) exacto, ledger de la licencia = ledger de la tx, +1 licencia. Abrir el enlace del recibo: debe mostrar la tx en Testnet.
7. **B-17:** repetir hasta el popup y Rechazar. Esperado: mensaje neutro "Cancelaste la firma…", sin hash, balances intactos, Comprar reutilizable.
8. **B-18:** recargar `/obra/2` con A tras la compra. Esperado: compra bloqueada ("Ya tienes una licencia"), sin segundo cobro ni segunda licencia.
9. **W-11:** cambiar Freighter a Futurenet (nunca Mainnet). Esperado: bloqueo "Cambia Freighter a Testnet" y sin compra; cancelar cualquier popup. **W-12:** con 2 cuentas, cambiar de cuenta con la app abierta: la UI sigue a la activa y se pide re-aceptar. **W-13:** con Freighter bloqueada, pulsar Conectar: mensaje accionable.
10. **R-05 y PN-05:** con A en **`/publicar`** (el guion del plan dice `/crear`, pero la ruta real es `/publicar`): archivo aleatorio nuevo, derechos, precio 1 XLM, registrar, consentir y publicar (3 firmas). Con B comprar. Entregar los 4 hashes.
11. **B-19 (opcional):** dejar ~5 XLM en A y comprar la obra 2. Esperado: "Fondos insuficientes" (no "versión").
12. **B-20:** con B sin fondear: "Tu cuenta no existe en testnet. Fondéala con Friendbot."

## 8. Prueba con tester externo: NO realizada

No se hizo ninguna prueba con una persona externa al equipo. Toda la evidencia de esta tarea proviene de automatización y de lecturas reales de solo lectura.

## 9. Archivos de test cambiados en esta tarea

`e2e/tests/{creator,panels,pending,wallet,terms,a11y}.spec.ts`; `e2e/support/{flow,wallet-mock}.ts`; nuevo `e2e/support/hm-events.ts`. No se tocó `app/`.

Incidente menor: el hook `guard-commands` bloqueó un comando Bash (falso positivo por la cadena `.key.`/`key` dentro de un script de edición de mi propio test, "private key material"). No se evadió: el cambio se aplicó con la herramienta Edit sobre un archivo de `e2e/`, sin ninguna operación de claves.

## 10. Regresión INC3-QA-04 (post FE-05)

**Fecha y hora:** 2026-11-27, 17:43 a 17:49 (UTC-3); duración de la corrida 326 s.
**Comando exacto** (desde `e2e/`): `npx playwright test --retries=1 --reporter=json` (JSON redirigido a un archivo temporal fuera del repo). `--retries=1` hace que Playwright clasifique como flaky un test que falla y luego pasa en el reintento; el `--reporter=json` reemplaza al reporter de la config (`list` + `html`). Se usó el `webServer` de la config (`vite --mode e2e`, puerto 5199) y Chrome del sistema. No se tocó el puerto 5173 (en uso por el usuario). Sin transacciones reales: solo los seams `__HM_TEST_WALLET__` y `__HM_TEST_RPC__`.

**Totales (estadísticas nativas de Playwright):** aprobados 154, fallidos 0, omitidos 2, flaky 0. Total 156.

| Proyecto | Aprobados | Fallidos | Omitidos | Flaky | Total |
|---|---|---|---|---|---|
| desktop-1280 | 114 | 0 | 2 | 0 | 116 |
| tablet-768 | 20 | 0 | 0 | 0 | 20 |
| mobile-360 | 20 | 0 | 0 | 0 | 20 |
| **Total** | **154** | **0** | **2** | **0** | **156** |

**Diferencia contra 156:** ninguna; el total coincide con QA-03. Respecto de QA-03 (150 aprobados, 4 fallidos), los 4 fallidos pasan ahora: los 3 de DEF-RESP-1 (nav a 360 px) y PN-03 (defecto del test, ya corregido).

**Omitidos (2, esperados):** `seam.spec.ts` S3-S-01 y S3-S-02 (desktop-1280). Se omiten por diseño: requieren `E2E_TARGET=preview` (build de producción) y esta corrida usó el modo dev-e2e. No se ejecutaron en esta regresión; su evidencia sigue siendo la de corridas previas con `preview`, no repetida aquí.

**Fallidos / flaky:** ninguno.

**Conclusión:** la regresión completa pasa (154/156 aprobados, 0 fallidos, 0 flaky, 2 omitidos por diseño). DEF-RESP-1 queda verificado como corregido en los 3 viewports. Esto no cubre los 12 casos [MANUAL-FREIGHTER] pendientes ni las operaciones reales en testnet (la suite usa seams, es MOCK). Al terminar no quedó ningún proceso escuchando en 5199 (solo conexiones TIME_WAIT residuales). `app/` no fue modificado por esta tarea (el `app/src/index.css` modificado en git ya lo estaba antes).


## 11. Validación manual con Varial: compra real (INC3-QA-05)

**Fecha:** 2026-11-27. **Estado de ejecución:** PASS (conciliación completada con evidencia). **No es un veredicto de G4:** G4 no se aprueba aquí (ver 11.6).
**Alcance:** solo lecturas y simulaciones contra el RPC de testnet (`https://soroban-testnet.stellar.org/`) y Horizon testnet (solo lectura del historial de las dos cuentas). Sin firmar ni enviar nada, sin claves, sin tocar `app/` ni `e2e/`, sin repetir Playwright. La compra la hizo el usuario con Varial (antes Freighter): es una operación real de testnet, no un mock.

**Evidencia:** [tx `6039b79b...ce561937` en Stellar Expert](https://stellar.expert/explorer/testnet/tx/6039b79b18567a749dbe7568782d8078ea0f9b260244a03bc14f0889ce561937).
**Comandos (desde `scripts/qa/`):**
1. `node reconcile-purchase.mjs reconcile --before ../../docs/orchestration/inc3-manual/before-purchase.json --tx 6039b79b18567a749dbe7568782d8078ea0f9b260244a03bc14f0889ce561937` -> `"veredicto": "PASS"`, 11 de 11 checks `ok: true`.
2. `node verify-manual-purchase.mjs` (script nuevo de solo lectura, `scripts/qa/verify-manual-purchase.mjs`): eventos, estado del contrato, simulaciones de `purchase` e historial de las cuentas.
3. `node read-license.mjs --work N --buyer G...` para N = 1..4 (estado de las obras, usado en 11.7).

### 11.1 Los 13 puntos (valores reales)

| # | Punto | Resultado | Valor observado |
|---|---|---|---|
| 1 | Estado de la tx | PASS | `SUCCESS` (`getTransaction`) |
| 2 | Ledger | PASS | 5958001; `createdAt` 1795813649 = 2026-11-27T21:07:29Z (coincide con las 21:07 UTC informadas) |
| 3 | Fuente de la tx = comprador | PASS | `GDHXX235...DG3V` |
| 4 | Creador correcto | PASS | `license.owner`, `work.owner` y destinatario del `transfer` = `GBI56T6K...SXUM` |
| 5 | Transferencia exacta | PASS | SAC `transfer` de `GDHXX235...` a `GBI56T6K...`, 100000000 stroops (10 XLM); creador +100000000 exacto |
| 6 | `fee_charged` real | PASS | **2751371 stroops** (fee declarado 3166055; reembolso de 414684 según el evento `fee` del SAC: 3166055 - 414684 = 2751371) |
| 7 | Saldos inicial/final y deltas | PASS | Comprador 100000000000 -> 99897248629 (**-102751371** = -(100000000 + 2751371)). Creador 100294270524 -> 100394270524 (**+100000000**) |
| 8 | `get_license(3)` | PASS | buyer `GDHXX235...`, work_id 2, terms_version 1, price_paid 100000000, ledger 5958001, owner `GBI56T6K...`, ai_training_allowed false |
| 9 | Versión de términos | PASS | `license.terms_version` = 1 = `get_terms(2,1).version`; `work.current_version` = 1 |
| 10 | `terms_hash` | PASS | `1cc70ae542e19ff8c77e71717e86a8f7fad3e4bddf4a13de6675a28766820791` = esperado = `get_terms(2,1).terms_hash` |
| 11 | Evento `license_purchased` del contrato HM | PASS | topics `[license_purchased, 2, GDHXX235...]`, data `{license_id 3, owner GBI56T6K..., price_paid 100000000, terms_hash 1cc70ae5..., terms_version 1}`, mismo `txHash` |
| 12 | Evento `transfer` del SAC | PASS | contrato `CDLZFC3S...GYSC`, topics `[transfer, GDHXX235..., GBI56T6K..., native]`, value 100000000 |
| 13 | Prevención de duplicados | PASS | `find_license(2, comprador, 1)` = 3. Simulación (sin firmar ni enviar; fuente = dirección pública del comprador) de `purchase(comprador, 2, 1, 100000000, 1cc70ae5...)` -> `HostError: Error(Contract, #13)` = `AlreadyLicensed` (CONTRACT-INTERFACE §3). Hallazgo adicional: la misma simulación con el creador como comprador da `Error(Contract, #9)` = `SelfPurchase` |

Otras comprobaciones de `reconcile-purchase.mjs`: la operación es `purchase` sobre `CC75RHI4...PTBV`; contador de licencias de la obra 2: 0 -> 1; `license.ledger` = ledger de la tx.

### 11.2 Otras txs entre el ledger 5957934 y la compra

No hubo. Historial de ambas cuentas por Horizon (`/accounts/{G}/transactions`, filtrado desde el ledger 5957929): una sola tx para cada una, la compra (ledger 5958001). Por eso los deltas cierran al stroop sin ajustes. Matiz: el saldo "final" se leyó al ledger más reciente y no en el 5958001; es equivalente porque no hay txs intermedias.

### 11.3 Veredicto de la conciliación: PASS

13/13 puntos PASS. Montos exactos en unidades mínimas, sin inconsistencias financieras, una sola licencia (id 3), un solo cobro. No hay defectos financieros ni de contrato.

### 11.4 Resultados manuales informados por el usuario (QA solo verificó lo on-chain)

| Caso | Resultado | Nota |
|---|---|---|
| Detección de Varial | PASS | Informado por el usuario |
| Conexión | PASS | Informado |
| Detección de testnet | PASS | Informado |
| Saldo inicial | PASS | Informado; coincide con la foto previa (100000000000 stroops = 10000 XLM) |
| Consulta de la obra 2 | PASS | Informado; coincide con `get_work(2)` y `get_listing(2)` |
| Verificación del hash de términos | PASS | Informado; el hash on-chain coincide con el esperado (punto 10) |
| Solicitud de confirmación en Varial | PASS | Informado. **Sin captura de la ventana de Varial** (evidencia declarada, no gráfica) |
| Firma y adquisición | PASS | Respaldado por la tx real |
| Recibo | PASS | Informado; los datos coinciden con on-chain |
| Mensaje "Ya tienes esta licencia" | PASS | Informado; consistente con `find_license` = 3 |
| Consulta pública de la licencia 3 y verificación visual de condiciones | PASS | Informado |
| Cancelación de firma | **NOT RUN** | Ver 11.7 |
| Bloqueo por red incorrecta | **NOT RUN** | Ver 11.7 |

### 11.5 Hallazgos para investigar (sin corregir; lectura de `app/` solo lectura)

| ID | Hallazgo | Severidad | ¿Bloquea G4? |
|---|---|---|---|
| BUG-UI-01 | El saldo del encabezado sigue en 10000 XLM tras la compra (real: 9989,7248629 XLM) | Media | No por sí solo; corregir, o aceptar explícitamente como riesgo documentado, antes de G4 (cifra financiera desactualizada, sin inconsistencia on-chain) |
| BUG-UI-02 | El detalle de obra dice "hash de tx no disponible", pero la verificación pública (`/licencia/3`) sí lo muestra | Baja | No (el hash es verificable en la página pública y en Expert) |
| UX-01 | Términos de la obra demo: placeholder en inglés | Baja (contenido) | No |
| UX-02 | Título y descripción de la obra en inglés | Baja (contenido) | No |
| UX-03 | El checkbox de aceptación sigue visible tras adquirir la licencia | Baja | No |
| UX-04 | Exceso de información técnica | Baja | No |
| UX-05 | La obra demo principal no permite entrenamiento de IA | Informativo (decisión de producto, no defecto) | No |

**Hipótesis BUG-UI-01 (no reproducida; solo lectura de código).** El saldo del encabezado lo calcula `useBalance` (`app/src/hooks/useBalance.ts:9-26`), invocado desde `WalletBox` (`app/src/components/WalletBox.tsx:13`). El efecto depende solo de `[address, enabled, id]` con `id = address:epoch` (líneas 11 y 24). `epoch` solo se incrementa en `app/src/wallet/WalletProvider.tsx` (líneas 30, 35, 55 y 69) al cambiar de cuenta o de red, conectar o desconectar. Nada en el flujo de compra (`app/src/purchase/flow.ts`, `poll` líneas 92-126; `PurchasePanel.tsx`) invalida ni reconsulta ese saldo al confirmarse la licencia. El saldo leído al conectar (10000 XLM) queda fijo hasta recargar o reconectar. Es consistente con la foto previa (100000000000 stroops) y con que el saldo on-chain ya es 99897248629.
Arreglo probable (a decidir por FE): exponer un refresco (por ejemplo un contador de "compra confirmada" o `refreshBalance` en el contexto de wallet) y llamarlo al emitir el estado `confirmed`.

**Hipótesis BUG-UI-02 (no reproducida).** El recibo del detalle se pinta en `app/src/purchase/PurchasePanel.tsx:254-264`: si `state.hash` es nulo y no hay `unverifiedHash`, muestra `buy.receipt.hashUnknown` ("El hash de la transacción no está disponible; la licencia se leyó del contrato", `app/src/i18n/es.ts:276`). En la re-entrada ("Ya tienes esta licencia"), `resumePurchase` (`app/src/purchase/flow.ts:225-250`) solo conoce el hash por el pendiente de localStorage (`loadPending`), que ya se borró con `clearPending` al confirmar (líneas 109 y 233); con `pend` nulo emite `hash: null` (línea 245). El panel de detalle no llama a `resolveLicenseHash` (`app/src/data/txHash.ts:28-44`), que sí recupera el hash por el hash local confirmado o por el evento `license_purchased`; esa ruta solo la usan `BuyerPanel` y `LicensePage` (vía `panels/useHash.ts`), y por eso la verificación pública sí lo muestra. No se comprobó en el navegador qué estado exacto vio el usuario.

**UX-01/UX-02:** no se resuelven modificando la obra 2 ni sus términos o hashes históricos (inmutables on-chain). La vía es publicar una obra nueva con título, descripción y términos en español (`get_terms(2,1).terms_uri` = `""`). **UX-05:** para demostrar una licencia con entrenamiento de IA permitido, publicar una obra nueva con ese consentimiento; no cambiar la obra 2.

### 11.6 Estado para G4

No se aprueba G4 en esta tarea. Quedan cubiertos con evidencia real: compra end-to-end en testnet desde la UI, montos exactos al stroop y compra duplicada (UI y simulación). Siguen pendientes los casos negativos que G4 exige: **firma rechazada** (B-17), **fondos insuficientes en red** (B-19, TC-86) y **red incorrecta** (W-11), además de la revisión SEC y la decisión sobre BUG-UI-01.

### 11.7 Estrategia para los pendientes: cancelación de firma y red incorrecta

Hechos verificados hoy (lectura y simulación, sin firmar):
- **Obra 2:** el comprador ya la tiene (v1, `find_license` = 3): la UI bloquea y la simulación da `#13`; no sirve para llegar al popup. El creador `GBI56T6K...` tampoco puede comprarla: simulación `Error(Contract, #9)` `SelfPurchase`, regla `buyer == work.owner` (CONTRACT-INTERFACE §6). Es decir, el dueño no puede comprar su propia obra.
- **Obra 1:** owner = el mismo creador `GBI56T6K...`; versión vigente 2, precio 200000000 (20 XLM), ai_training false, 2 licencias; `find_license(1, comprador, 2)` = null. El comprador **aún no la licenció** en su versión vigente y no es el owner: la simulación no falla por duplicado ni por auto-compra y la UI debería llegar al popup de firma.
- Las obras 3 y 4 no existen (`Error(Contract, #1)`).

| Opción | Pros | Contras |
|---|---|---|
| A. Obra 1 con la cuenta actual del comprador | Sin preparación; costo cero si se cancela; reutiliza `reconcile-purchase.mjs` y `read-license.mjs` para probar que no hubo cambios | Un clic erróneo en "Aprobar" compraría 20 XLM de testnet (sin valor real, pero cambia el estado); depende de que la UI verifique el hash de términos v2 de la obra 1 (QA no lo verificó on-chain en esta tarea) |
| B. Obra nueva publicada por el usuario con otra cuenta | Obra limpia y en español; además cubre R-05/PN-05 | 3 firmas de publicación, más pasos y más estado; mezcla objetivos; innecesaria para estos dos casos |
| C. Cuenta de prueba independiente (segunda cuenta en Varial, fondeada con Friendbot) | Aísla del comprador principal | Trabajo extra; ni la cancelación ni la red incorrecta dependen de la cuenta |

**Recomendación: opción A (obra 1, cuenta actual del comprador).** Respaldo: opción C solo si la UI bloquea la obra 1 por hash de términos. Ninguno de los dos casos envía una tx.

Pasos manuales (solo testnet; nunca mainnet):
1. Foto previa (recomendada). Desde `scripts/qa/`: `node reconcile-purchase.mjs snapshot --buyer GDHXX235Z2MFNYQJ7ALZNFS4JQPCXZWIJBVXZWUBMAKUFPCAR7ENDG3V --creator GBI56T6KFJ6C4O7ASH3RGJAWIFDVSBJ73FGVO6PD5B2OSFSHOUBLSXUM --work 1 --out <ruta>/before-cancel.json`.
2. **B-17 (cancelación):** con Varial en Testnet y la cuenta del comprador, abrir `/obra/1`. Esperar "Verificado" en los términos. Aceptar y pulsar Comprar. Cuando Varial muestre la solicitud, comprobar que sea Testnet, contrato `CC75RHI4...PTBV` y función `purchase`; tomar una captura de la ventana (sin datos secretos) y pulsar **Rechazar/Cancelar** (no Aprobar). Esperado: mensaje neutro de cancelación, sin hash, "Comprar" reutilizable, sin licencia ni cobro. Capturar también la UI.
3. Verificar que no pasó nada: `node read-license.mjs --work 1 --buyer GDHXX235Z2MFNYQJ7ALZNFS4JQPCXZWIJBVXZWUBMAKUFPCAR7ENDG3V` debe seguir con `work_license_count` 2 y `find_license` null; un segundo `snapshot` debe dar los mismos saldos de comprador y creador (delta 0, sin fee).
4. **W-11 (red incorrecta):** en Varial cambiar la red a **Futurenet** (nunca Mainnet). Si Varial no ofrece Futurenet, el caso queda BLOCKED y se anota; Mainnet no se usa como sustituto. Recargar `/obra/1` o esperar el aviso en vivo. Esperado: bloqueo "Cambia a Testnet", Comprar deshabilitado y ningún popup de firma. Si apareciera un popup, **Rechazar** y registrarlo como defecto. Volver a Testnet y comprobar que la UI se recupera.
5. Registrar ambos resultados en este informe (PASS/FAIL) con capturas.

Único riesgo real: aprobar por error en el paso 2. Si ocurriera, se concilia con `reconcile` (usando el snapshot del paso 1) y se registra; no es mainnet ni valor real.

### 11.8 Recomendación sobre publicar manualmente ahora

Sí, el usuario puede publicar ahora una obra nueva desde `/publicar` (R-05/PN-05): la compra real quedó conciliada, no hay defectos Críticos ni Altos y BUG-UI-01/02 son visuales. Condiciones sugeridas: título, descripción y términos en español (UX-01/02); decidir a conciencia el consentimiento de IA (UX-05); no tocar la obra 2; guardar los hashes de las 3 firmas para conciliarlos; tener presente que el saldo del encabezado puede estar desactualizado (BUG-UI-01) y comprobarlo con `read-license.mjs` o Expert. Esto no sustituye los pendientes de 11.6.

**Archivos de esta tarea:** `scripts/qa/verify-manual-purchase.mjs` (nuevo), `docs/qa/INC3-TEST-REPORT.md` (esta sección), `docs/qa/TRACEABILITY-MATRIX.md`.

## 12. Validación manual con Varial: publicación real de la obra 3 (INC3-QA-06)

Fecha de verificación: 2026-11-27. Solo lecturas en testnet (RPC `getTransaction`, `getEvents`, `simulateTransaction` de funciones de lectura, Horizon). Sin firmar ni enviar. Script: `scripts/qa/verify-manual-publish.mjs` (nuevo; `node verify-manual-publish.mjs` desde `scripts/qa/`). No se tocaron `app/`, `e2e/`, plantillas, términos históricos ni hashes.

### 12.1 Verificación on-chain (12 puntos)

Las tres txs tienen origen `GDHXX235...R7ENDG3V` (la cuenta del usuario), 1 operación `invokeHostFunction` sobre el contrato `CC75RHI4...56GVPTBV`.

| # | Punto | Estado | Valor real |
|---|---|---|---|
| 1 | Estado de cada tx | PASS | register `5f1e92b7...ea31630`: SUCCESS, ledger 5959671, 2026-11-27T23:26:39Z. consent `7f942abd...91832e`: SUCCESS, ledger 5959683, 23:27:39Z. publish `c3934c60...99c5a4b`: SUCCESS, ledger 5959706, 23:29:34Z. Fuente de las 3: la cuenta del usuario (confirmado) |
| 2 | Titular | PASS | `get_work(3).owner` = `GDHXX235Z2MFNYQJ7ALZNFS4JQPCXZWIJBVXZWUBMAKUFPCAR7ENDG3V` |
| 3 | `content_hash` | PASS | `e7010ed606297318d5121322463fbb4ce31a0c9703891d6eae32f786142b41fa`. Coincide con el argumento de `register_work` (bytes `e7010ed6...`) y con el evento `work_registered`. Título "Colores de la Quebrada"; la descripción dice "Imagen generada con IA para demostrar el flujo..." |
| 4 | Consentimiento | PASS | Función invocada `declare_consent(owner, 3, rights_declared=true, ai_training_allowed=true)`; `consent_declared_at` = 1795822059 (= 2026-11-27T23:27:39Z, ledger 5959683) |
| 5 | IA permitida | PASS | `consent_ai_training_allowed` = true; `terms.ai_training_allowed` = true |
| 6 | Precio | PASS | `terms.price` = 150000000 (15 XLM); también en el evento y en el argumento de `publish_terms` |
| 7 | Versión | PASS | `current_version` = 1; `terms.version` = 1 |
| 8 | `terms_hash` on-chain | PASS | `9cf50f3d8f3712a28c09ae151c6d1b28346f27bb9536fa680c1818c0a89505d6`, igual al informado, al argumento de `publish_terms` y al evento. `terms_uri` = "" |
| 9 | Plantilla y JSON canónico | PASS | SHA-256 de `app/public/terms/hm-license-template-1.md` = `1779cca243007472c25bc9c5d785aae74f52d408de329e0fab6660b0de53d078` (coincide). JSON `humanmade.terms/1` reconstruido (10 claves, ordenadas, `payment_asset` = `payment_token()` = `CDLZFC3S...HGCYSC`): SHA-256 = `9cf50f3d...05d6`, **igual al terms_hash on-chain** |
| 10 | Eventos | PASS | register: `work_registered` [owner, 3] data `{content_hash}`. consent: `consent_declared` [3, owner] data `{ai_training_allowed:true}`. publish: `terms_published` [3] data `{price:150000000, terms_hash:9cf50f3d..., version:1}`. Un evento por tx, emitido por el contrato HM; topics y data conforme a CONTRACT-INTERFACE §4 |
| 11 | Disponibilidad | PASS | `get_listing(3)` OK (work + terms v1), `work.active` = true, `work_license_count(3)` = 0 |
| 12 | Fees y conciliación | PASS | Ver 12.2 |

JSON canónico verificado:
`{"ai_training_allowed":true,"content_hash":"e7010ed6...b41fa","contract_id":"CC75RHI4...GVPTBV","owner":"GDHXX235...DG3V","payment_asset":"CDLZFC3S...HGCYSC","price_stroops":"150000000","schema":"humanmade.terms/1","template_sha256":"1779cca2...3d078","version":1,"work_id":"3"}`

### 12.2 Fees y conciliación

| Operación | Ledger | `fee_charged` (stroops) |
|---|---|---|
| `register_work` | 5959671 | 2657287 |
| `declare_consent` | 5959683 | 21753 |
| `publish_terms` | 5959706 | 877162 |
| **Σ** | | **3556202** (0,3556202 XLM) |

Saldo de partida (INC3-QA-05) 99897248629 − 3556202 = **99893692427**. Saldo actual leído del SAC: **99893692427**. Diferencia 0: PASS. Horizon: después del ledger 5958001 (la compra, tx `6039b79b...ce561937`) la cuenta solo tiene estas 3 txs; no hay otras. El saldo del encabezado de la UI puede mostrar un valor desactualizado (BUG-UI-01).

Nota: si el usuario fondea la cuenta B con 5 XLM (12.6), el saldo bajará por fuera de estas 3 txs; se explica con Horizon. Esta conciliación se hizo antes de ese fondeo.

Enlaces: [register](https://stellar.expert/explorer/testnet/tx/5f1e92b707cc986e24c0bd9acb2a56590ec27c12b4559dd58e5b48029ea31630), [consent](https://stellar.expert/explorer/testnet/tx/7f942abd73358de3e0b46d4160492bd37d1fe3b9101a4734be34d699a491832e), [publish](https://stellar.expert/explorer/testnet/tx/c3934c60aea725e2bd1d7496e05019b3b9f08b41d82934ccff1cdba0999c5a4b).

### 12.3 Resultados manuales informados por el usuario (QA solo verificó lo on-chain de 12.1; sin capturas de Varial)

| Paso | Estado |
|---|---|
| Selección de archivo | PASS |
| Límite de 280 bytes | PASS |
| Registro | PASS (respaldado por tx real) |
| Declaración de derechos | PASS |
| Consentimiento de IA | PASS (respaldado por tx real) |
| Validación de precio | PASS |
| Términos dinámicos | PASS |
| Plantilla completa en español | PASS |
| JSON canónico y hash | PASS (hash reconstruido por QA, punto 9) |
| Aceptación explícita | PASS |
| Publicación | PASS (respaldado por tx real) |
| Confirmación | PASS |
| `get_listing` | PASS (verificado por QA, punto 11) |

### 12.4 Hallazgos (sin corregir)

| ID | Hallazgo | Severidad |
|---|---|---|
| UX-06 | Las condiciones solo se personalizan con los campos existentes | Baja |
| UX-07 | Sin vista previa del archivo | Baja |
| UX-08 | Declaración futura de contenido generado o asistido por IA | Baja (mejora de producto) |
| UX-09 | Términos en Markdown crudo | Baja |
| UX-10 | JSON canónico: mejor en detalles técnicos desplegables | Baja |
| UX-11 | Avisar que los términos aparecen tras ingresar un precio válido | Baja |

BUG-UI-03: **descartado por el usuario** (los términos sí aparecen al ingresar el precio).

### 12.5 Decisiones del usuario

- BUG-UI-01 (saldo del encabezado desactualizado) se corrige **antes de G4**.
- BUG-UI-02 (hash "no disponible" en el detalle) se corrige **antes del release**.
- Ambas correcciones, después de terminar las pruebas manuales.

### 12.6 Corrección de la estrategia de §11.7

- La obra 1 **no sirve para B-17**. Su `terms_hash` on-chain v2 es `abab...ab`, un valor sintético de QA del Inc 2 que no se puede reconstruir con ninguna plantilla registrada. `verifyTerms` devuelve `mismatch` y `PurchasePanel.tsx:96-101` bloquea la compra con `buy.blocked.mismatch` antes de la firma. Dato aportado por el orquestador (snapshot del ledger 5959722); QA no lo re-verificó en esta tarea. Se descarta la opción A de §11.7.
- Nueva estrategia:
  - **B-17 (cancelar firma) y W-11 (red incorrecta):** cuenta independiente A, creada en Varial y fondeada con Friendbot, sobre la obra 3 (15 XLM, titular el usuario) o la obra 2.
  - **B-19 (fondos insuficientes):** cuenta independiente B fondeada con 5 XLM desde la cuenta principal (pago o `createAccount` hecho por el usuario en Varial), intentando la obra 2 (10 XLM). Se espera el bloqueo por el prefiltro de saldo de `flow.ts:149` antes de la firma, sin tx.
- Al fondear B, el saldo de la cuenta principal bajará fuera de las 3 txs de publicación; se explicará con Horizon al conciliar. No afecta el resultado de 12.2.

### 12.7 Estado

Publicación real de la obra 3: 12/12 puntos PASS. No se aprueba G4 en esta tarea. Siguen pendientes B-17, B-19, W-11 (y el resto de §11.6), la revisión SEC y la corrección de BUG-UI-01.

**Archivos de esta tarea:** `scripts/qa/verify-manual-publish.mjs` (nuevo), `docs/qa/INC3-TEST-REPORT.md` (esta sección), `docs/qa/TRACEABILITY-MATRIX.md`.

## 13. Pruebas negativas manuales: B-17, preparación de B-19 y evaluación de W-11 (INC3-QA-07)

**Fecha:** 2026-11-27. **Estado de ejecución:** PASS (verificación con evidencia; solo lecturas, sin firmar ni enviar txs). **No es un veredicto de G4:** G4 no se aprueba aquí.
Herramientas: `scripts/qa/reconcile-purchase.mjs snapshot`, `read-license.mjs`, Horizon testnet (`https://horizon-testnet.stellar.org`). Lecturas entre los ledgers 5959878 y 5959881. Contrato `CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV`.

### 13.1 B-17 (cancelación de firma), cuenta A sobre la obra 3

Informado por el usuario: ventana de Varial en "Test Net", comisión estimada 0.3285657 XLM, Cancel; HumanMade mostró "Cancelaste la firma. No se envió nada ni se cobró." y permite reintentar. Funcional: PASS (informe del usuario; sin captura).

| # | Verificación | Esperado (foto previa, ledger 5959795) | Obtenido | Resultado |
|---|---|---|---|---|
| 1 | Saldo de A | 100000000000 | **99949999900** (−50000100) | Difiere. Explicado por el `create_account` de B (ver 13.2): −50000000 −100 de fee. Ninguna compra |
| 2 | `find_license(3, A, 1)` | null | null | PASS |
| 3 | `work_license_count(3)` | 0 | 0 | PASS |
| 4 | Ops y txs de A en Horizon | solo `create_account` de Friendbot; secuencia 25597068781289472 | 2 txs: Friendbot `b7f97898de37b35f24174f4d075abaf8aeca0f098fd3c49f1fc35b08e85614d4` (ledger 5959782, 10000 XLM, fee 100) y `create_account` hacia B `162b088c0bf7b48df06db7cec5331d6cb4a68ef20e2c8f260b5f779a58b9523c` (ledger 5959860, fee 100). Secuencia actual 25597068781289473 (+1) | Difiere solo por esa tx. Ninguna `invoke_host_function`; ninguna tx de compra |

**Hallazgo (discrepancia con el informe del usuario):** el usuario dijo que los 5 XLM los envió la cuenta principal. On-chain el origen es la **cuenta A** (`funder` y `source_account` = A). La principal no cambió: saldo 199893692427 y secuencia 25580859574714372, idénticos a la foto previa. Lo más probable es que la cuenta activa de Varial al enviar era A. No afecta a B-17, pero el relato y la foto de B-19 deben usar este origen.

**Conclusión B-17: PASS.** Funcional según lo informado; on-chain no hay ninguna tx de compra de A, la licencia no existe, el contador sigue en 0 y la única diferencia de saldo y secuencia de A se explica exacta al stroop por la tx de creación de B (50000000 + 100 = 50000100; secuencia +1). La cancelación no generó comisión. Falta captura de la ventana de Varial (igual que en otras pruebas manuales).

### 13.2 Cuenta B (`GAEFL5HPICMNGLQ5JHDI3QW4JY7VNTM3G34KPJ2EADXQVXCWW7WXAO6D`)

| Dato | Valor |
|---|---|
| Existe | Sí |
| Tx de creación | `162b088c0bf7b48df06db7cec5331d6cb4a68ef20e2c8f260b5f779a58b9523c`, ledger 5959860, 2026-11-27T23:42:24Z |
| Tipo, monto, origen | `create_account`, starting_balance 5.0000000 XLM (50000000 stroops), origen y funder **A** |
| Saldo | 50000000 stroops (buying y selling liabilities 0) |
| Secuencia | 25597403788738560 |
| subentries, sponsoring, sponsored | 0, 0, 0 |
| Base reserve (ledger 5959878) | 5000000 stroops (0.5 XLM) |
| Reserva mínima | (2 + 0 + 0 − 0) × 5000000 = 10000000 (1 XLM) |
| Disponible | 50000000 − 10000000 = **40000000 stroops (4 XLM)** |

### 13.3 Predicción de B-19 (B compra la obra 2)

- Obra 2: v1, activa, precio 100000000, `work_license_count` 1, `find_license(2, B, 1)` null.
- Necesario: precio 100000000 más comisión estimada (del orden de 0.33 XLM, como en B-17) frente a 40000000 disponibles y 50000000 totales. Faltan unos 6 XLM.
- **Prefiltro** (`app/src/purchase/flow.ts:147-150`): `prefilter = price + RESERVE_MARGIN` = 100000000 + 20000000 = 120000000. Compara contra `balance`, que viene de la simulación de `balance` del SAC nativo (`app/src/purchase/port.ts:164`): es el **saldo total**, no el disponible (no descuenta reserva ni liabilities). `RESERVE_MARGIN` (2 XLM) es el margen para reserva y comisión. 50000000 < 120000000, así que corta **antes de simular y antes de firmar**.
- **UI esperada:** estado `failed`, kind `insufficient`, mensaje `buy.fail.insufficient` (`PurchasePanel.tsx:25-29` formatea con `formatXlm`): "Fondos insuficientes. Necesitas al menos 12 XLM (precio + comisión + reserva) y tienes 5 XLM. No se firmó nada." (formato exacto de `formatXlm` por confirmar). Sin popup de Varial, sin tx, B queda en 50000000.
- Aviso: como el prefiltro es local, esta prueba **no ejercita** el rechazo en red (SAC `#10` / `insufficient_funds`), que solo cubren los fixtures MOCK de S3-B-03 y S3-B-04. Para TC-86 en red haría falta un saldo total entre el precio+fee real y el prefiltro (más de 100000000 + fee y menos de 120000000). Con B actual el caso valida el prefiltro (S3-B-19 parcial), no la simulación. Decisión de alcance para el orquestador y el usuario.

### 13.4 Delta de la principal frente a la foto previa

Principal `GDHXX235Z2MFNYQJ7ALZNFS4JQPCXZWIJBVXZWUBMAKUFPCAR7ENDG3V`: foto 199893692427; actual **199893692427**. Delta **0**. Secuencia 25580859574714372, sin cambios (última tx propia: publish `c3934c60aea725e2bd1d7496e05019b3b9f08b41d82934ccff1cdba0999c5a4b`). No envió los 5 XLM; la hipótesis "−50000000 − fee" **no se cumple**. El envío fue de A (13.1). Para A: −50000000 − 100 = −50000100, que sí cierra con el saldo actual.

### 13.5 Foto previa de B-19

Archivo: `docs/qa/evidence/inc3-b19-before.json` (ledger 5959880). Valores: buyer B, creator `GBI56T6KFJ6C4O7ASH3RGJAWIFDVSBJ73FGVO6PD5B2OSFSHOUBLSXUM`, obra 2, versión 1, precio 100000000, `buyerBalance` 50000000, `creatorBalance` 100394270524, `workLicenseCount` 1, `existingLicenseId` null. Secuencia de B 25597403788738560 (Horizon). Obra 2 activa. Tras B-19 se espera B en 50000000, creador en 100394270524 y contador en 1.
Lectura adicional (fuera del JSON): A tras B-17, obra 3, ledger 5959881: saldo 99949999900, contador 0, `find_license` null.

### 13.6 Evaluación de W-11 (red incorrecta), sin ejecutar nada nuevo

**Evidencia automatizada existente**
- E2E (MOCK) `e2e/tests/wallet.spec.ts`: `S3-W-03` (TC-66) abre con el wallet mock en passphrase STANDALONE: aparece `wallet-network-warning` con "Testnet", `buy-button` deshabilitado y `signCount` = 0. `S3-W-05` cambia de red en sesión: aviso en vivo y se rehabilita al volver a Testnet.
- Vitest `app/src/wallet/adapter.test.ts`: con `getNetwork` de Futurenet, `sign` devuelve `{ok:false, kind:'wrong_network'}` sin llamar a firmar (`adapter.ts:129-130`). `WalletProvider.tsx:23,49` calcula `wrongNetwork` comparando el `networkPassphrase` con `TESTNET_PASSPHRASE`; `BuyerPanel.tsx:144` y `WalletBox.tsx` bloquean y avisan (`wallet.wrongNetwork`). QA-03 y QA-04 (§2, §4, §10) lo registran como PASS (MOCK).

**Qué cubre:** detección por `networkPassphrase`, bloqueo de Comprar, ausencia de firma y recuperación al volver a Testnet, con una wallet simulada.

**Qué no cubre:** cómo informa realmente Varial su red al cambiarla (valor de `getNetwork` y su actualización, que HumanMade consulta por polling) ni que Varial no abra popup. Es riesgo de integración, no de la lógica. En §11 W-11 figura NOT RUN.

**Limitación manual:** la estrategia §11.7 pide Futurenet. Si Varial no lo ofrece, el caso queda BLOCKED y no se sustituye por Mainnet (prohibido).

**Alternativas manuales sin mainnet (a confirmar en la UI de Varial; QA no las verificó):**
1. Futurenet, si Varial lo lista.
2. Red personalizada o local en Varial (nombre, URL y passphrase propios; por ejemplo la passphrase de Standalone apuntando a un RPC inexistente). Sirve para ver el aviso, no para firmar.
3. Alterar el passphrase de HumanMade es cambiar código: fuera del alcance de QA.

**Clasificación propuesta:** `S3-W-11` = **PASS automatizado (MOCK) con limitación manual documentada**; la parte manual con Varial queda **PENDIENTE/BLOCKED** hasta confirmar si Varial ofrece Futurenet o una red personalizada. No se marca PASS real.

### 13.7 Estado

B-17 PASS (informado más on-chain, con la discrepancia del origen de los 5 XLM documentada). B-19 preparado, con la limitación de 13.3. W-11 sin cambio real. G4 sigue sin aprobarse: faltan B-19, W-11 manual, W-12, W-13, R-05, PN-05, SEC y BUG-UI-01.

**Archivos de esta tarea:** `docs/qa/evidence/inc3-b19-before.json` (nuevo), `docs/qa/INC3-TEST-REPORT.md` (esta sección), `docs/qa/TRACEABILITY-MATRIX.md`.

## 14. B-19 final y cierre de pruebas manuales (INC3-QA-08)

**Fecha:** 2026-11-27. **Estado de ejecución:** PASS (solo lecturas en testnet; sin firmar ni enviar txs). **No es un veredicto de G4.**
Herramienta nueva: `scripts/qa/verify-b19-final.mjs`. Evidencia: `docs/qa/evidence/inc3-b19-after.json` (ledger 5959962).

### 14.1 B-19 ejecutado por el usuario

Cuenta B (5 XLM) sobre la **obra 3** (v1, 15 XLM). Mensaje de la app: "Fondos insuficientes. Necesitas al menos 17 XLM (precio + comisión + reserva) y tienes 5 XLM. No se firmó nada." Funcional: PASS (informe del usuario; sin captura).

| # | Verificación | Esperado | Obtenido (ledger 5959962) | Resultado |
|---|---|---|---|---|
| 1 | Saldo de B | 50000000 | 50000000 | PASS |
| 2 | Secuencia de B | 25597403788738560 | 25597403788738560 | PASS |
| 3 | Txs y ops de B en Horizon | solo `create_account` (`162b088c…523c`) | 1 tx (ledger 5959860, 1 op `create_account`); ninguna otra | PASS |
| 4 | `find_license(3, B, 1)` | null | null | PASS |
| 5 | `work_license_count(3)` | 0 (igual al snapshot del ledger 5959795) | 0 | PASS |
| 6 | `work_license_count(2)` | 1 | 1 | PASS |
| 7 | `find_license(2, B, 1)` | null | null | PASS |

### 14.2 Desvío respecto del plan

Plan: foto previa sobre la obra 2 (`inc3-b19-before.json`, precio 100000000). Ejecutado: obra 3 (precio 150000000). La conclusión es equivalente porque el prefiltro (`app/src/purchase/flow.ts:147-150`) solo evalúa `balance < price + RESERVE_MARGIN` sobre el saldo total, sin depender de la obra; con B en 50000000 ambos casos cortan antes de simular y firmar. Los 17 XLM = 150000000 + `RESERVE_MARGIN` (20000000, `app/src/purchase/port.ts:21`, solo lectura) = 170000000 stroops. En la obra 2 habrían sido 12 XLM. La foto de la obra 2 sigue válida y la lectura posterior (filas 6 y 7) muestra que tampoco cambió. La foto previa de la obra 3 viene de §13.1 (ledger 5959795/5959881, contador 0); no existe un JSON previo propio de la obra 3, limitación menor.

### 14.3 Nivel de cobertura de TC-86 (PARCIAL, sin cambio)

- **Cubierto (bloqueo preventivo del frontend):** prefiltro local, verificado manual (mensaje exacto con 17 y 5 XLM) y on-chain (B sin tx nueva, sin licencia, contador intacto, saldo y secuencia sin cambios).
- **No cubierto en red:** el rechazo del SAC (`Error(Contract, #10)`, fondos insuficientes) solo está cubierto con fixtures/simulación de Vitest (S3-B-03, S3-B-04, MOCK) y con la evidencia de simulación del Inc 2 (emisor SAC confirmado por `contract_id`, G3). No hay evidencia de un rechazo real en red vía UI: el prefiltro lo impidió y no se firmó nada. Tampoco se ejecutaron los subcasos de saldo exacto (P+fee+RESERVE_MARGIN−1).
- **Estado: TC-86 PARCIAL.** No es PASS completo.

### 14.4 W-11 (red incorrecta)

Automatizada (MOCK): PASS (S3-W-03, S3-W-05, `adapter.test.ts`). Manual con Varial: **NO EJECUTADA** (no se obtuvo evidencia con Futurenet). No se usó Mainnet. Limitación documentada: no se verificó cómo informa Varial su red ni la ausencia de popup. **No es PASS manual.**

### 14.5 Resumen de casos manuales del Inc 3

| Caso | Resultado | Tipo de evidencia |
|---|---|---|
| Compra real (S3-B-16, S3-B-18; obra 2, licencia 3, tx `6039b79b…1937`) | PASS | manual (informe, sin captura) + on-chain (§11) |
| Publicación real (obra 3, 12/12 puntos) | PASS | manual (informe, sin captura) + on-chain (§12) |
| B-17 (cancelar firma) | PASS | manual (informe) + on-chain (§13.1) |
| B-19 (fondos insuficientes, prefiltro) | PASS | manual (informe) + on-chain (§14.1); rechazo SAC en red no ejercitado |
| W-11 automatizado | PASS | automatizada (MOCK) |
| W-11 manual con Varial | NO EJECUTADA | sin evidencia (Futurenet no obtenido) |

Pendientes para G4 (sin cambio): W-12, W-13, R-05, PN-05, SEC, BUG-UI-01 y W-11 manual (limitación aceptada o decisión del orquestador).

## 15. Regresión final y veredicto QA G4 (INC3-QA-09)

**Fecha:** 2026-11-27. **Estado de ejecución:** PASS (solo lecturas; ninguna tx firmada ni enviada). **Veredicto QA para G4: GO (con limitaciones declaradas en 15.5).** SEC emite su veredicto por separado; G4 exige ambos.
Evidencia del ORC (no repetida por QA): `cargo clean` + `cargo test --workspace` = 75/75 PASS.

### 15.1 Ejecución tras FE-06 (automatizada real, ejecutada por QA)

| Comprobación | Resultado |
|---|---|
| `npx vitest run` (app/) | 324 pasan, 9 omitidos (28 archivos pasan, 1 omitido). Coincide con lo reportado por FE |
| `npx tsc -b` | exit 0, sin errores |
| `npm run lint` (oxlint) | 0 errores, 2 warnings en código generado (`contract/src/client.ts`, `types.ts`) |
| `npm run build` | OK (719 módulos). `dist/` sin `__HM_TEST_RPC__`/`__HM_TEST_WALLET__`; contiene `varialwallet.com` |
| `node scripts/qa/static-checks.mjs` | 10/10 PASS (también sobre el `dist/` recién construido) |
| `node scripts/qa/check-terms-hashes.mjs` | 3/3 PASS |
| Playwright `--retries=1`, puerto 5199, dev `--mode e2e` | **158 pasan, 2 omitidos, 0 fallidos, 0 flaky** (160 tests). `desktop-1280`: 120 = 118 pasan + 2 omitidos (S3-S-01/02, que solo corren con `E2E_TARGET=preview`); `tablet-768`: 20/20 pasan; `mobile-360`: 20/20 pasan |
| S3-S-01 y S3-S-02 con `E2E_TARGET=preview` (build de producción, `desktop-1280`) | **2/2 PASS** (automatizada real): el build de producción ignora la wallet mock (aviso de instalación, `touch`=0, `sign`=0) y el bundle no contiene `__HM_TEST_WALLET__` |

Nota: la suite completa corrió contra dev `--mode e2e`; solo los dos tests de seam corrieron contra el build de producción (no se repitió toda la suite en preview, no pedido).

### 15.2 Validación de los defectos corregidos en FE-06

| Defecto | Evidencia | Tipo | Resultado |
|---|---|---|---|
| BUG-UI-01 (saldo tras tx) | `balanceRefresh.test.ts` (lógica pura: reintento, descarte de respuestas obsoletas, cuenta actual) | Vitest, lógica pura | PASS |
| BUG-UI-01 compra | E2E `S3-B-01b`: el seam relee `balance` en cada llamada; se cambia 1000 a 989 XLM antes de pulsar Comprar y el encabezado pasa a 989 tras `success` | Automatizada con MOCK/seam | PASS |
| BUG-UI-01 publicación | E2E `S3-R-02b`: tras `register_work` confirmado el encabezado pasa de 1000 a 999 XLM | Automatizada con MOCK/seam | PASS (solo `register_work`; `declare_consent` y `publish_terms` cubiertos por el mismo cableado en Vitest, sin spec E2E propio) |
| BUG-UI-01 real | Sin verificación manual del refresco en Varial con saldo real tras FE-06. El defecto se halló en la compra real (§11.5) | Manual: NOT RUN | No hay PASS manual |
| BUG-UI-02 (hash en re-entrada) | `resumeHash.test.ts` (hash verificado vía evento; no verificable da `null`; nunca se fabrica uno; sin `resolveHash` queda `null`) | Vitest, puertos MOCK | PASS |
| BUG-UI-02 E2E | `S3-B-09b`: tras comprar en la sesión y re-entrar por navegación SPA con seam `licenseHash` `found`, el recibo muestra el enlace `.../tx/<hash>` y no "no está disponible"; firmas = 1 (la re-entrada no firma). `S3-B-09c`: tras recargar, sin hash verificable, sin enlace | Automatizada con MOCK/seam | PASS |
| Textos Varial | `i18n/varial.test.ts` (Vitest) y E2E `S3-W-01` (aviso con Varial; enlace a `https://varialwallet.com/`, `_blank`, `noopener noreferrer`) | Vitest + automatizada con MOCK | PASS |

**Limitación del seam (no es un defecto del producto):** el puerto MOCK de compra solo conoce la licencia comprada en la sesión (`getLicense` falla tras `page.reload()`). Por eso la re-entrada de BUG-UI-02 se prueba con navegación SPA (desmontar y remontar), no con recarga. El rótulo MOCK del recibo es el de página (`e2e-banner`); el recibo no lleva marca propia. La ruta `out_of_retention` de BUG-UI-02 queda cubierta solo por Vitest. La re-entrada real con hash recuperado por evento en la red no se ejecutó (la compra real de la licencia 3 es anterior a FE-06; no se repitió).

### 15.3 Specs de `e2e/` modificados

`wallet.spec.ts` (W-01: `/Varial/` y aserción del enlace; W-08: texto "Varial"; W-09 y comentarios), `seam.spec.ts` (título S3-S-01), `links.spec.ts` (comentario; S3-L-01 sigue válido: no abre el aviso de instalación), `purchase.spec.ts` (nuevos S3-B-01b, S3-B-09b, S3-B-09c), `creator.spec.ts` (nuevo S3-R-02b). Sin tests borrados, debilitados ni omitidos. Ningún spec falló por defecto de producto.

### 15.4 Tabla final de criterios G4 (`QUALITY-GATES.md`)

| Criterio G4 | Evidencia | Tipo | Resultado |
|---|---|---|---|
| UI con wallet en testnet | Compra real (§11) y publicación real (§12) firmadas con Varial en testnet; 118 specs desktop con wallet mock | Manual + on-chain; automatizada con MOCK | PASS |
| Lectura real del contrato | Specs `@real-auto` (marketplace, detalle, verificación de términos, paneles) contra `CC75RHI4...PTBV` en testnet | Automatizada real | PASS |
| Datos mock rotulados | `e2e-banner` en modo e2e; seam `licenseHash` rotula MOCK (S3-RC-04); `dist/` sin seams (S3-S-01/02, static-checks) | Automatizada | PASS |
| Accesibilidad básica | `a11y.spec.ts` S3-A-01..08 (axe sin critical/serious, teclado, foco, anuncio de errores) | Automatizada real (axe) | PASS. Sin prueba con lector de pantalla ni tester externo |
| Compra E2E en testnet | QA-05: 13/13 puntos on-chain (obra 2, licencia 3, tx `6039b79b…1937`) | Manual + on-chain | PASS |
| Montos exactos al stroop | QA-05 §11.1 (13/13) y QA-06 §12 (12/12); fees conciliados | On-chain | PASS |
| Fondos insuficientes | B-19 manual + on-chain (§14.1, prefiltro: necesita 17 XLM, tiene 5, sin firma); SAC #10 en Rust y en Vitest/E2E S3-B-03/04 con fixture real | Manual + on-chain; Rust; Vitest/E2E MOCK | PASS parcial: **TC-86 PARCIAL** (el rechazo real del SAC en red vía UI no se ejercitó) |
| Firma rechazada | B-17 manual + on-chain (§13.1); S3-B-02 | Manual + on-chain; automatizada MOCK | PASS |
| Versión o precio cambiados | E2E S3-B-05..08 (fixtures de simulación reales, MOCK), tests Rust (75/75, ORC) y G3 on-chain | Automatizada MOCK; Rust; on-chain | PASS |
| Compra duplicada | Simulación on-chain `Error(Contract, #13)` (§11.1 punto 13) y Rust; UI "Ya tienes esta licencia" (S3-B-09) | On-chain (simulación) + Rust; MOCK | PASS |
| Publicación real | QA-06: 12/12 puntos on-chain (obra 3) | Manual + on-chain | PASS |

### 15.5 Limitaciones y no ejecutado

- **NOT RUN (no convertir en PASS):** W-11 manual (red incorrecta con Varial; automatizada MOCK sí PASS), W-12, W-13 y PN-05. El usuario decidió no ampliar la batería manual.
- **TC-86 PARCIAL:** sin rechazo real del SAC (#10) en red vía UI ni subcasos de saldo exacto.
- No hubo prueba con tester externo; los resultados manuales son informes del usuario, sin capturas, contrastados con lecturas on-chain.
- BUG-UI-01 sin reverificación manual en Varial tras FE-06; E2E de publicación solo para `register_work`.
- Suite completa solo en dev `--mode e2e`; producción verificada con S3-S-01/02 y `static-checks`.
- UX-01..UX-11 (Baja) abiertos, sin corregir.

### 15.6 Defectos

Nuevos en esta tarea: ninguno. Cerrados por verificación: BUG-UI-01 (Media) y BUG-UI-02 (Baja) con el alcance de 15.2. Críticos o Altos abiertos: ninguno conocido por QA.

### 15.7 Justificación del veredicto

**GO (QA) para G4:** todo criterio obligatorio tiene evidencia, el flujo P0 (publicar, comprar) se ejecutó con datos reales en testnet con montos exactos al stroop, los cuatro casos negativos tienen evidencia, no hay defectos críticos ni de contrato abiertos y la regresión final está en verde (Vitest 324, Playwright 158 con 0 fallidos, Rust 75/75 del ORC). Condiciones: las limitaciones de 15.5 (TC-86 PARCIAL; W-11 manual, W-12, W-13 y PN-05 NOT RUN) se aceptan de forma explícita; si el orquestador o el usuario no las aceptan, el veredicto pasa a NO-GO. G4 sigue sujeto al GO de SEC.
