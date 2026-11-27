# HumanMade: estrategia de pruebas P0 (INC0B-QA-01)

Fecha: 2026-11-27. Autor: qa-sdet. Alcance: P0 (US-01..US-18), solo Testnet. Revisión **estática** de documentos: no se ejecutó ningún comando ni prueba (ver "Estado de evidencia"). Casos: `TEST-CASES.md`. Trazabilidad: `TRACEABILITY-MATRIX.md`.
Etiquetas: **[E]** evidencia en los documentos revisados, **[H]** hipótesis por verificar.

## 1. Estado de evidencia

Ningún TC fue ejecutado todavía: no hay código del contrato, de la app ni scripts. Toda columna "Obtenido" de `TEST-CASES.md` es "Pendiente". Este documento solo habilita el veredicto de **diseño** de G1. Los entornos (Rust, Stellar CLI, Node, Playwright) no se evalúan aquí: el gate G1 los separa del diseño y esta revisión no los verificó.

## 2. Principios

1. Lo financiero y la autorización van primero: prioridad **C** (crítica) = bloquea el gate; **A** = debe correr antes de G5; **B** = si sobra tiempo.
2. Un mock nunca es evidencia de una operación real. Las pruebas con `mock_all_auths`, SAC de prueba o signer de prueba se rotulan **simuladas**; la evidencia de G3/G4/G5 sale solo de testnet.
3. Cada regla de integridad de CONTRACT-INTERFACE §7 tiene al menos un TC negativo (ver matriz §B de la trazabilidad).
4. Los reviewers no corrigen código: los defectos van al dueño con ID `QA-nn` (lista en `TRACEABILITY-MATRIX.md` §C) y se reportan por RESULT.
5. Plazo ~1,5 días: se automatiza todo lo que corra sin humano (contrato, Vitest, E2E con signer de prueba); lo que depende de una extensión de wallet o de una persona queda manual con evidencia.

## 3. Niveles

| Nivel (código) | Qué es | Herramienta | Dueño de los tests | Corre en |
|---|---|---|---|---|
| **UC** | Unitarias del contrato (sin token real, o con SAC de testutils) | `cargo test` | BC | local + CI |
| **IC** | Integración contrato↔SAC dentro del test env (SAC registrado con `register_stellar_asset_contract_v2` [H: nombre en SDK 30], `StellarAssetClient::mint`) | `cargo test` | BC (QA revisa cobertura) | local + CI |
| **FE** | Unitarias y de componente del frontend | Vitest (+ Testing Library si FE la incluye) | FE | local + CI |
| **E2E** | Navegador contra testnet real | Playwright (`e2e/`) | QA | local; CI solo manual/nocturno (necesita claves de testnet) |
| **MAN** | Manual con wallet real y/o persona, con evidencia | Checklist + capturas | QA ejecuta o supervisa | local |
| **TN** | Validación de operaciones reales en testnet (CLI/script/RPC) | `stellar` CLI, `scripts/qa/` | BC ejecuta scripts de deploy; QA valida y verifica | local |
| **REV** | Revisión de texto, ABI o documento | Lectura + grep | QA | local |

### 3.1 UC: unitarias del contrato

- Mínimos obligatorios de CONTRACT-INTERFACE §7 (columna "Test mínimo"): TC-14, 17, 19, 20, 21, 22, 23, 24, 25 y el TC-10 (price 0 y -1). Más los errores alcanzables por función (TC-01..TC-13, 15, 16, 18), consultas (TC-28), TTL (TC-29/30), invariantes DATA-MODEL §4 (TC-31), constructor (TC-32), eventos (TC-33).
- Cada error se asserta con `try_*` y el código exacto (`Err(Ok(Error::X))`), no con `#[should_panic]` genérico.
- Cada rechazo se acompaña de **no-efecto**: saldos intactos, `LicenseCount`/`WorkCount` sin cambios, índices vacíos, sin evento.
- Se prueba el **orden de validación** de §5.1/§6 con entradas que violan dos reglas a la vez (TC-11, TC-15, TC-18).
- Criterio de calidad: ningún test debilitado para pasar; sin `#[ignore]` sin ID de defecto asociado.

### 3.2 Auth: al menos un test SIN `mock_all_auths` (obligatorio, prioridad C)

`mock_all_auths` oculta justo el defecto que importa (auth faltante o mal atada). Requisitos (TC-04, TC-07, TC-26, TC-27):

- Usar `env.mock_auths(&[MockAuth { address, invoke: &MockAuthInvoke { contract, fn_name, args, sub_invokes } }])` con **el árbol exacto**: `purchase` con `sub_invokes = [transfer(buyer, owner, price)]` del SAC. Debe pasar (TC-26).
- Negativos: (a) sin ninguna auth; (b) auth de un tercero con `buyer = víctima`; (c) auth con argumentos distintos de la llamada real (precio/versión/hash): la firma debe quedar atada a lo aceptado; (d) auth de `purchase` **sin** sub-invocación del `transfer`: debe fallar (confirma la cadena buyer→SAC, hipótesis [H] de CONTRACT-INTERFACE §5.1). Cada caso: error de auth y no-efecto.
- Los mismos negativos para `register_work`, `declare_consent` y `publish_terms` con auth del `owner` (suplantación del titular).
- Un test de auth con `mock_all_auths` no cuenta para este requisito.
- Confirmación real (no simulada) en testnet: TC-82 y TC-85.

### 3.3 IC: integración contrato↔SAC

SAC de testutils y el SAC nativo de testnet no son idénticos (reserva mínima, trustlines, cuentas inexistentes). Por eso IC prueba la lógica (atomicidad, saldos exactos, fallo de `transfer` revierte todo) y **TN** repite lo crítico contra el SAC de XLM real (TC-80..TC-86). Casos: éxito con saldos exactos (TC-14), fondos insuficientes y saldo = price-1 (TC-23), saldo = price exacto (TC-23b), propietario receptor intacto en fallos, `price` grande (TC-34).

### 3.4 FE: Vitest

Todo lo puro y determinista (prioridad C para hash y montos):

- SHA-256 con vectores conocidos (vacío `e3b0c442...b855`, "abc" `ba7816bf...15ad`) y comparación contra `node:crypto` en archivos de varios tamaños (TC-40).
- JSON canónico: orden de claves, sin espacios, UTF-8, enteros grandes como string, estabilidad ante cambio de orden de entrada, **vector dorado** fijado en el test (TC-41). El vector lo calcula FE con una segunda implementación independiente (p. ej. `node:crypto` + `sha256sum`) antes de congelarlo; QA lo revisa. No se inventa aquí.
- Precios: `bigint` end-to-end; parseo/formato de XLM↔stroops sin `Number`; rechazo de ≤0, vacío, más de 7 decimales, texto, > i128 (TC-42, TC-43).
- Mapeo de errores: códigos 1..17 del contrato (16 alcanzables en P0, `WorkInactive` es P1), fallo del SAC por balance → "fondos insuficientes" con faltante, errores de wallet y red (TC-44..TC-48).
- Componentes: gating de botones (aceptación, declaración), bloqueo comprador=creador, guard de doble clic, avisos legales, rótulo de mocks, enlace a Expert (TC-49..TC-56).
- Los bindings generados (`app/src/contract/`) no se testean unitariamente; se ejercitan en E2E/TN.

### 3.5 E2E: Playwright y qué es automatizable con wallets

**Realidad**: las extensiones de wallet (Freighter) en Playwright exigen Chromium con perfil persistente y extensión cargada, y su popup de firma es frágil [H: no verificado]. No lo prometemos en CI.

**Estrategia de dos niveles:**

| Nivel | Cómo firma | Qué prueba | Qué NO prueba |
|---|---|---|---|
| **E2E-auto** (Playwright) | Signer de prueba: la app, en un build con flag `VITE_E2E_SIGNER=1`, delega la firma en `window.__e2eSign(xdr, passphrase)`; Playwright lo implementa con `page.exposeFunction` y firma **en Node** con `@stellar/stellar-sdk` usando claves de testnet descartables | UI completa, flujo de 13 pasos con **transacciones reales en testnet**, negativos, errores de red (`page.route` abort), recarga, accesibilidad, avisos, que el archivo no se sube | La integración con la extensión de wallet real; el rechazo de firma se simula (el signer lanza el error de rechazo): rotulado **simulado** |
| **MAN** (con Freighter real) | La persona firma en la wallet | Conexión real, red incorrecta, cancelación real, flujo completo una vez (TC-61, TC-65b, TC-66b) | Automatización/regresión |

Requisitos que QA pide a FE/SA (defectos QA-02, QA-14):
1. Capa `wallet.ts` con interfaz de adaptador (ya prevista como fallback en ARCHITECTURE §6) y un adaptador de signer de prueba activable **solo** por flag de build/entorno, que **rechaza** cualquier passphrase que no sea la de testnet.
2. Las claves de los tests viven en variables de entorno (`E2E_CREATOR_SECRET`, `E2E_BUYER_SECRET`); nunca en el repo ni en el bundle (el secreto se usa solo en Node). En CI: secretos de testnet del repositorio, nunca para PRs de forks.
3. `data-testid` estables en: botón conectar, dirección, red, campos de registro, checkboxes de declaración/aceptación, botón publicar/pagar, mensajes de error/éxito, enlaces a Expert.
4. Unicidad de datos por corrida: cada ejecución genera bytes aleatorios para el archivo (si no, `DuplicateContent` por `(owner, hash)` rompe la repetibilidad).
5. Cuentas de prueba: se financian con Friendbot (testnet); una tercera cuenta con saldo mínimo para TC-64 [H: se crea fondeándola desde una cuenta de prueba con poco XLM]. Nada de fondos reales.

Pruebas negativas con dos sesiones: el "creador publica v2" (TC-62) se hace con un segundo contexto de Playwright o con CLI.

### 3.6 TN: validación de transacciones reales en testnet

Aplica a G3, G4, G5. Toda operación blockchain requiere, para ser evidencia:

1. **Hash de tx** (64 hex) devuelto por `sendTransaction`/CLI, y estado `SUCCESS` por `getTransaction`.
2. **Verificación pública**: apertura de `https://stellar.expert/explorer/testnet/tx/<hash>` [H: formato por confirmar] y captura; red = Testnet.
3. **Balances antes y después al stroop** para compras, con este procedimiento:
   - Leer el saldo nativo de comprador (B) y creador (C) inmediatamente antes de firmar. Fuente: SAC `balance` (`stellar contract invoke --id <SAC> -- balance --id <G...>`) y, como contraste, Horizon testnet (`balances[native]`), convertidos a `bigint` de stroops (1 XLM = 10_000_000).
   - Leer los mismos saldos después de `SUCCESS`, sin otras transacciones de esas cuentas en la ventana.
   - Obtener `fee_charged` real de la tx (Horizon `fee_charged` o resultado de `getTransaction` [H: campo exacto por confirmar]; el fee de recursos Soroban puede tener reembolso: se usa el cobrado, no el estimado).
   - Asserts: `ΔC == +price` exacto; `ΔB == -(price + fee_charged)` exacto; `price` == `License.price_paid` == `expected_price` aceptado.
   - Compra fallida: `ΔC == 0` y `ΔB == 0` si falló en simulación (no hay tx), o `ΔB == -fee_charged` si la tx se aplicó y falló.
4. **Estado on-chain**: `get_license`, `find_license`, `licenses_of_buyer/work` leídos por RPC coinciden con la UI.
5. **Identidad**: contract id y SAC id del run == `scripts/stellar/deployments/testnet.json` == `VITE_CONTRACT_ID`/`VITE_SAC_ID` de la app (TC-80).
6. Verificación de red: passphrase `Test SDF Network ; September 2015` y RPC `soroban-testnet.stellar.org`; cualquier otra red = NO-GO inmediato.

Los comandos de TN que correrán (propuestos, no ejecutados) están en el caso correspondiente. Las identidades (`stellar keys`) son de testnet y nunca se vuelcan a docs.

### 3.7 Regresión

| Suite | Contenido | Cuándo |
|---|---|---|
| **R-fast** | `cargo test` completo + `vitest run` + lint/typecheck/build de la app | cada commit de BC/FE y en CI por PR |
| **R-smoke** | TC-60 (happy path) + TC-62 + TC-21/TC-83 (duplicada) + TC-64 (fondos) | antes de cada gate y tras cada corrección de defecto C/A |
| **R-full** | Todos los TC prioridad C y A, más TC-91 (checklist de regresión), TC-92 (escaneo) | G5 y G6 |

Regla: un defecto corregido agrega o conserva un TC que lo reproducía; su cierre exige el TC en verde (no la ausencia del síntoma).

### 3.8 CI (`.github/workflows/`, a crear en un incremento posterior)

Jobs previstos: `contract` (build wasm + `cargo test`), `app` (install, typecheck, lint, `vitest run`, `vite build`), `e2e` (solo `workflow_dispatch`/nocturno con secretos de testnet), `scan` (TC-92). Sin deploy a mainnet, sin secretos de mainnet, sin despliegue automático de contratos. Permisos mínimos (`contents: read`). No se crean ahora.

## 4. Gestión de evidencias

- Ruta: `docs/qa/evidence/<gate>/<TC-id>/` (se crea al ejecutar, no ahora).
- Por TC: `result.md` (fecha UTC, commit, versión de interfaz, entorno, resultado obtenido vs esperado, PASS/FAIL), y según el nivel: `*.txt` (salida de comando), `tx-<hash>.txt` (hash, ledger, enlace Expert, `fee_charged`), `balances.json` (antes/después en stroops, como string), `*.png` (capturas con la red visible), `trace.zip`/video de Playwright.
- Índice: `docs/qa/evidence/INDEX.md` por gate, con TC → archivos.
- Reglas: sin secretos ni frases semilla (revisar antes de guardar; direcciones públicas sí); una captura no reemplaza el hash; cada hash se contrasta contra el RPC/Expert; evidencia de otro commit/contrato no vale: se registra el commit y el contract id; si el contrato se redespliega, la evidencia anterior se marca **obsoleta**.
- Defectos: `docs/qa/DEFECTS.md` (se crea al ejecutar) con ID, severidad, pasos, agente responsable, TC de reproducción y estado. Severidades: **Crítica** (pérdida/cobro indebido, auth rota, licencia sin pago o pago sin licencia, mainnet/secretos), **Alta** (regla de integridad violada sin pérdida directa, flujo P0 imposible), **Media**, **Baja**.

## 5. Criterios de entrada y salida por gate

Criterios comunes de salida: ningún TC prioridad C fallido; 0 defectos Críticos/Altas abiertos; evidencia archivada según §4; reporte QA con tabla TC → resultado.

### G2 Smart Contract
- **Entrada**: G1 GO (diseño y entorno); interfaz v0.1 (o la v0.1.1/v0.2 vigente) congelada; crate compila; defectos QA-06/QA-07 resueltos o aceptados (afectan interfaz).
- **Ejecutar**: TC-01..TC-34 (UC/IC), TC-25 (REV).
- **Salida GO**: `cargo test` en verde con salida archivada; TC-04/07/26/27 (auth sin `mock_all_auths`) en verde; cada regla §7 con TC negativo en verde; invariantes TC-31 en verde; sin `#[ignore]` ni tests eliminados (diff de tests revisado); QA valida cobertura contra la matriz; SEC GO.
- **NO-GO**: cualquier TC C fallido; solo hay tests con `mock_all_auths`; regla §7 sin TC negativo; pago o licencia inconsistentes; hallazgo SEC Crítico/Alto.

### G3 Stellar Testnet
- **Entrada**: G2 GO; `stellar` CLI operativo; identidades testnet; wasm de G2.
- **Ejecutar**: TC-80, TC-81, TC-87, TC-88; TC-83/84/85/86 como pruebas negativas directas.
- **Salida GO**: contract id y SAC id registrados y verificados on-chain; ≥1 invocación real **por función crítica** (`register_work`, `declare_consent`, `publish_terms`, `purchase`, más una consulta y un `bump_*`) con hash, `SUCCESS` y verificación en Expert testnet; TC-83 (duplicada directa) y TC-85 (suplantación) rechazadas en testnet; `max_entry_ttl` verificado; QA verifica cada hash de forma independiente.
- **NO-GO**: tx fallida o no verificable, cualquier uso de mainnet, contrato desplegado distinto del probado en G2 (wasm hash distinto).

### G4 Marketplace & Purchase
- **Entrada**: G3 GO; bindings generados; app construida con el contract id de G3; defectos QA-01/02/03/08 resueltos o con workaround aprobado.
- **Ejecutar**: TC-40..TC-56 (FE), TC-60..TC-74 (E2E/MAN), TC-82 con montos exactos, TC-93.
- **Salida GO**: flujo P0 completo (13 pasos) con datos reales en testnet, una vez por E2E-auto (TC-60) y una vez manual con wallet real (TC-61); negativos US-13/14/15/16 en verde (TC-62..65 + TC-83/84/86); montos al stroop (TC-82); datos mock rotulados (TC-54); accesibilidad básica (TC-72); avisos US-17 (TC-70); reporte financiero QA+SEC; SEC GO.
- **NO-GO**: interfaz inventada, mock presentado como real, cualquier inconsistencia financiera, hash de UI que no resuelve en RPC/Expert.

### G5 Dashboards, Security & QA
- **Entrada**: G4 GO.
- **Ejecutar**: TC-68 (paneles on-chain), TC-90 (tester externo), TC-91 (regresión R-full), TC-92 (escaneo secretos/mainnet), TC-94 (ensayo de demo), re-ejecución de todos los C.
- **Salida GO**: paneles coinciden con el estado on-chain tras recarga; US-18 con registro (fecha, resultado, feedback); R-full verde; 0 Críticas/Altas abiertas; evidencias reproducibles (hash + commit + contract id); revisión final SEC.
- **NO-GO**: datos no trazables, defecto crítico abierto, test crítico fallido, evidencia obsoleta (contrato redesplegado sin re-ejecutar).

## 6. Protocolo de la prueba con tester externo (US-18, TC-90)

1. Persona ajena al equipo; instala Freighter (o la wallet soportada) en red Testnet; recibe cuenta fondeada con Friendbot (la crea ella o el equipo, nunca fondos reales).
2. Consentimiento verbal/escrito para registrar la sesión; registrar solo iniciales o seudónimo y fecha; sin datos personales en el repo.
3. Completa por sí misma los pasos relevantes (como creador y/o comprador) sin ayuda; el equipo solo observa y anota fricciones y ayudas dadas.
4. Se considera "completa el flujo" si llega al paso 13 (abre la tx en Expert) con su propia wallet; si necesitó ayuda, se registra cuál y en qué paso, y el resultado es "completó con ayuda".
5. Registro en `docs/qa/evidence/G5/TC-90/`: fecha UTC, versión/commit, hash(es) de tx, resultado, feedback textual, capturas sin datos sensibles.

## 7. Riesgos de prueba

| Riesgo | Mitigación |
|---|---|
| Testnet reseteada o inestable durante la demo | TC-88; evidencia con hash+captura archivada pronto; script de redeploy reproducible; ensayo TC-94 |
| Friendbot con límite de tasa | Fondear las cuentas con antelación; reutilizar cuentas; reservar saldo |
| Freighter no automatizable | Dos niveles E2E-auto/MAN (§3.5) |
| APIs de SDK 30 distintas de la skill (SDK 29) | BC valida al compilar; QA exige que tests usen la API real y registre la diferencia |
| Cobertura de tiempo (1,5 días) | Prioridades C/A/B; TC prioridad B se descartan primero (no los C) |
| Dependencia de sitio externo (Stellar Expert) | Verificación por hash en RPC es la evidencia primaria; Expert se verifica con captura y reintento |
