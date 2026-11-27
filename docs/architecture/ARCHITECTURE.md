# HumanMade: arquitectura P0 (INC0B-SA-02)

Fecha: 2026-11-27. Estado: propuesta para G1. Solo testnet. Reutilización de componentes: ver `COMPONENT-REUSE.md` (no se repite). Decisión de stack: `ADR-001-STELLAR-STACK.md`. Modelo de datos y TTL: `DATA-MODEL.md`. Interfaz del contrato (fuente de verdad para BC y FE): `CONTRACT-INTERFACE.md` v0.2.1 FROZEN (ronda de corrección INC0B-SA-03: hallazgos SEC/QA incorporados).
Etiquetas: **[E]** evidencia (skill `stellar-dev:smart-contracts`, escrita contra protocolo 29, sin verificar aún contra SDK 30), **[H]** hipótesis, **[R]** recomendación.

## 1. Componentes

```
 Navegador (app/, Vite+React+TS, sitio estático)
   |-- Wallet (Stellar Wallets Kit 2.8.0 -> Freighter/otras; fallback freighter-api 6.x): firma
   |-- @stellar/stellar-sdk 17.4.0 + bindings TS generados del contrato: build / simulate / send
   |-- WebCrypto: SHA-256 del archivo y de los términos (local, nada se sube)
   v
 RPC Testnet  https://soroban-testnet.stellar.org/   (passphrase "Test SDF Network ; September 2015")
   v
 Contrato LicenseRegistry (Soroban, soroban-sdk 30.0.0)  --token.transfer-->  SAC de XLM nativo (SEP-41)
   v (txHash)
 Stellar Expert (testnet): enlace `https://stellar.expert/explorer/testnet/tx/<hash>` [H: confirmar formato al implementar]
```

| Componente | Responsabilidad | Dueño |
|---|---|---|
| LicenseRegistry | Registro de obras, consentimiento, versiones de términos, compra atómica y licencias. Única fuente de verdad del estado | BC |
| SAC XLM | Mueve el pago. `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` (derivado localmente, falta confirmar on-chain, ver SETUP §4) | protocolo |
| Frontend | UI, hashing local, terms canónicos, firma, estados de error, enlaces a Expert | FE |
| Wallet | Custodia y firma. El FE nunca ve claves | tercero |
| RPC testnet | simulate/send/getTransaction/getEvents. Sin backend propio | SDF |
| Stellar Expert | Verificación pública de tx (paso 13) | tercero |

No hay backend, base de datos ni servicio de archivos. [R] Mantenerlo así: cada pieza extra es riesgo con 1 día de plazo.

## 2. Estrategia on-chain / off-chain

| Dato | Dónde | Motivo |
|---|---|---|
| Hash SHA-256 del contenido (32 B) | on-chain (`Work.content_hash`) | Prueba de existencia/integridad, no autoría |
| Título (<=100 B) y descripción (<=280 B) | on-chain, públicos | Necesarios para el listado sin backend. El FE advierte "no pongas datos personales" |
| Declaración de derechos y alcance (`ai_training_allowed`) | on-chain (booleano + timestamp) | Consentimiento verificable |
| Hash de términos + precio + versión | on-chain (`TermsVersion`) | Aceptación vinculada a versión (diferenciador) |
| Licencia (obra, comprador, versión, hash, precio, ledger) | on-chain (`License`) | US-10/11 |
| Archivo original | **nunca** sale del navegador | Privacidad, P1 US-22 |
| Texto completo de términos | off-chain, **reconstruible** (ver abajo) | Disponible y verificable sin backend |
| Datos personales sensibles | no se almacenan | Regla del SPEC §9 |
| Hash de la tx de compra | no lo conoce el contrato; sale de la respuesta de RPC, o de `getEvents` por el ledger de la licencia (evento `license_purchased`, ventana de retención del RPC); el equipo lo copia a la evidencia de demo | Ver §3 nota y CONTRACT-INTERFACE §10.4 |

### 2.1 Términos: JSON canónico reconstruible [R]
No hay backend para guardar un archivo por creador, y el repo estático no puede escribirse en runtime. Solución: los términos son **plantilla fija versionada + campos que ya están on-chain**, de modo que cualquiera regenera el JSON y comprueba el hash.

- Plantilla: `app/public/terms/hm-license-template-1.md` (texto legal base, inmutable una vez publicada). Su SHA-256 forma parte del JSON.
- JSON canónico (claves ordenadas lexicográficamente, sin espacios, UTF-8, enteros grandes como string decimal; RFC 8785 JCS suficiente) con exactamente estos campos:
  `schema="humanmade.terms/1"`, `template_sha256`, `contract_id`, `work_id` (string), `content_hash` (hex), `owner` (G...), `version` (número), `price_stroops` (string), `payment_asset` (id del SAC), `ai_training_allowed` (bool).
- `terms_hash = SHA-256(bytes del JSON canónico)`. Lo calcula el FE antes de `publish_terms` y se muestra al comprador (US-08). El contrato **no** puede verificar que el hash corresponda al JSON; solo lo almacena y lo compara con lo que el comprador aceptó. La verificación es del lado cliente ("Verificar términos" en la ficha, cualquiera puede repetirla).
- Condiciones libres por creador (texto propio): fuera de P0. `terms_uri` (opcional, vacío en P0) queda en la interfaz para P1.
- Persistencia: la plantilla vive en el repo y en el build estático (`app/dist`); si se cambia, es `template-2` y los hashes viejos siguen siendo válidos con su plantilla original. Mantener ambas en el repo.

### 2.2 Limitaciones (visibles en UI, US-17)
- Un hash no prueba autoría: solo que alguien conocía ese archivo al registrarlo. Si dos cuentas registran el mismo archivo, ambos registros coexisten (la unicidad es por `(owner, hash)`, no global; unicidad global permitiría squatting).
- El contrato no impide copiar, hacer scraping ni entrenar sin licencia: registra consentimiento y adquisiciones.
- Título y descripción on-chain son públicos e irrevocables.
- XLM de testnet sin valor real. La validez jurídica de la licencia no está evaluada [H].

## 3. Flujo P0 de 13 pasos (secuencia)

Notación: `FE` navegador, `W` wallet, `C` contrato, `RPC`. Toda escritura = `simulate` -> firma `W` -> `send` -> poll `getTransaction`. Rechazo en `W` = "firma cancelada" sin cambios (US-16).

| # | Paso | Actor | Operación | Tx |
|---|---|---|---|---|
| 1 | Conectar wallet creador | FE+W | Wallets Kit `openModal`/`getAddress`; verificar passphrase testnet | no |
| 2 | Registrar contenido | FE: SHA-256 local; C | `register_work(owner, content_hash, title, description)` -> `work_id` (`DuplicateContent` si repite) | si (1) |
| 3 | Declarar derechos | FE+C | `declare_consent(owner, work_id, rights_declared=true, ai_training_allowed)`; botón deshabilitado sin checkbox | si (2) |
| 4 | Definir condiciones y precio | FE (local) | Arma JSON canónico con `version = current_version+1` (= `expected_version`), calcula `terms_hash`, valida precio > 0 (stroops) | no |
| 5 | Publicar | FE+C | `publish_terms(owner, work_id, expected_version=current_version+1, terms_hash, price, terms_uri="")` -> `version`; la obra pasa a estar listada. `StaleVersion` si el doble clic/otra pestaña ya publicó | si (3) |
| 6 | Conectar wallet comprador | FE+W | Igual que 1 con otra cuenta; bloquear si `buyer == work.owner` | no |
| 7 | Seleccionar publicación | FE+C | `list_listings(start, limit<=20)` (paginado por id, páginas pueden venir con huecos; CONTRACT-INTERFACE §5.2) y `get_listing(work_id)`; lectura por simulate, sin firma | no |
| 8 | Aceptar versión | FE | Checkbox "acepto vN, hash..., precio..."; fija `terms_version`, `expected_price`, `expected_terms_hash` en memoria; recomputa y verifica el JSON (**obligatorio**: pago deshabilitado si no coincide, §10.1 de la interfaz). Alcance IA mostrado = `terms.ai_training_allowed`, no `work.consent_ai_training_allowed` | no |
| 9-10 | Pagar; creador recibe | FE+W+C+SAC | Precheck de fondos `price + fee + 2 XLM` (interfaz §10.3), luego `purchase(buyer, work_id, terms_version, expected_price, expected_terms_hash)`: valida, escribe licencia y `token.transfer(buyer -> owner, price)` en la misma invocación | si (4) |
| 11 | Licencia registrada | C | Misma tx que 9-10 (atomicidad: no hay licencia sin pago ni pago sin licencia) | (4) |
| 12 | Consultar resultado | FE+C | `licenses_of_buyer(buyer, start, limit)`, `licenses_of_work`/`works_of_owner` (paginados, con `*_count`), `get_license` | no |
| 13 | Verificar en Expert | FE | Enlace con el hash devuelto por `sendTransaction`/`getTransaction` (comprador) o recuperado de `getEvents` en el ledger de la licencia (creador); fuera de retención, solo ledger + contrato | no |

Creador firma 3 veces (2, 3, 5), comprador 1. [R] El FE encadena 2 y 3 en un asistente. Si la fricción molesta en demo, una v0.3 puede agregar una función combinada (no se hace ahora; v0.2 está congelada).

Nota sobre hash de tx (US-10 "tx", US-12; QA-01): el contrato no puede conocer el hash de su propia tx. La licencia guarda `ledger` y `purchased_at`; el hash lo aporta el RPC al comprador y queda en el evento `license_purchased`, que el FE (también el del creador) recupera con `getEvents` acotado al ledger exacto de la licencia. Retención limitada (~7 días [E: skill]): el FE además lo guarda en localStorage y el equipo copia los hashes a la evidencia de demo (fuente duradera). Sin índice off-chain. Detalle y límite: CONTRACT-INTERFACE §10.4.

### 3.1 Trazabilidad US -> componente

| US | Cubierta por |
|---|---|
| US-01/06 | FE wallet (Wallets Kit), chequeo de red; bloqueo `buyer==owner` en FE y `SelfPurchase` en contrato |
| US-02 | FE SHA-256; `register_work`; `DuplicateContent` |
| US-03 | `declare_consent`; `ConsentRequired` en `publish_terms`; aviso en FE |
| US-04 | `publish_terms` (versión inmutable nueva con hash+precio, `expected_version`); `InvalidPrice`, `StaleVersion`; JSON canónico en FE |
| US-05 | `publish_terms` + `list_listings` |
| US-07 | `get_listing`, `get_work`, `get_terms` |
| US-08 | FE (checkbox) + parámetros `terms_version`/`expected_terms_hash`/`expected_price` de `purchase` |
| US-09 | `purchase` -> `token.transfer` del SAC; saldos por RPC/SAC `balance` |
| US-10 | `License` escrita en `purchase` |
| US-11 | `licenses_of_buyer`, `works_of_owner`, `licenses_of_work` (paginados), `get_license` |
| US-12 | FE + Stellar Expert; hash por respuesta de RPC o `getEvents` (interfaz §10.4); límite = retención de eventos |
| US-13 | `VersionMismatch`, `PriceMismatch`, `TermsHashMismatch` |
| US-14 | `AlreadyLicensed` (clave `(work, buyer, version)`) + FE deshabilita el botón tras el primer clic |
| US-15 | FE precomprueba `balance >= price + fee + 2 XLM` y distingue el error del SAC por contrato emisor (interfaz §10.3); en contrato falla el `transfer` del SAC y revierte todo |
| US-16 | FE (manejo de rechazo de wallet), sin efecto on-chain |
| US-17 | FE (avisos) |
| US-18 | Proceso, no arquitectura |

## 4. Layout del repo

```
contracts/                         # BC. Cargo.toml de workspace en contracts/ (o raíz, decide BC)
  license-registry/                # crate `license-registry` (lib+cdylib), src/lib.rs, src/test.rs
scripts/stellar/                   # BC: build/deploy/invoke testnet; deployments/testnet.json (sin secretos)
app/                               # FE: Vite + React + TS
  src/contract/                    # bindings generados (FE los regenera; no se editan a mano)
  public/terms/hm-license-template-1.md
  .env.example                     # VITE_NETWORK_PASSPHRASE, VITE_RPC_URL, VITE_CONTRACT_ID, VITE_SAC_ID
docs/architecture/                 # SA
```

## 5. Deploy en testnet

Detalle de comandos: `COMPONENT-REUSE.md` §5 (corregido para constructor). Secuencia y responsables:
1. Smoke "hello" (BC, ya recomendado) para validar identidad + Friendbot + build + deploy.
2. BC: `stellar contract build`; `stellar contract deploy --wasm ... --source-account hm-deployer --network testnet -- --payment_token <SAC> [--admin <G...>]` (el constructor corre en el deploy; no hay `init` separable ni reinicializable [E]).
3. BC confirma el SAC on-chain (invocación `symbol` o `balance`) y escribe `scripts/stellar/deployments/testnet.json` (contract id, wasm hash, SAC id, fecha, sin secretos).
4. FE: bindings con `npx @stellar/stellar-sdk generate --contract-id <C...> --network testnet --output-dir app/src/contract --overwrite` (o `--wasm target/wasm32v1-none/release/license_registry.wasm` [H: ruta de salida según el workspace]) [E: README js-stellar-sdk]; el subcomando `stellar contract bindings typescript` (CLI 30.0.1) está Deprecated pero sigue disponible como alternativa [E: `--help`, BC].
5. FE publica estático (GitHub Pages por QA/orquestador, o `vite preview` de respaldo).
6. [H] Testnet se reinicia periódicamente (reset de red): congelar el deploy final al cierre, registrar tx de evidencia (hash + captura) y tener un script de redeploy reproducible.

## 6. Riesgos de arquitectura
- Wallets Kit v2 recién publicado: fallback `@stellar/freighter-api` 6.x (cambia solo la capa `wallet.ts`).
- Archivado de entradas en lecturas: el FE debe manejar `restorePreamble` de simulate (ver DATA-MODEL §3, recuperación). Un contador archivado no debe leerse como 0 en una escritura (DATA-MODEL §4 inv. 10, C14).
- Índices por clave de elemento + contador, paginados (<= 20): `purchase` es O(1) con N licencias. Pendiente de medir (C13): lecturas por tx de `list_listings` con 20 ids (~41 entradas [H]). Páginas de `list_listings` con huecos por spam (SEC-03), sin moderación.
- Sin verificación on-chain de que el `terms_hash` corresponde al JSON: confianza en el cliente; mitigado por reconstrucción pública.
- Skill escrita contra SDK 29; BC debe validar las APIs en SDK 30 al compilar (verificación obligatoria, CONTRACT-INTERFACE §8.5).
- Consentimiento mutable (`declare_consent` repetible): la fuente de verdad del alcance es `terms.ai_training_allowed` / `License`, no el consentimiento actual de `Work` (interfaz §10.5).
- Códigos `Error(Contract, #n)` colisionan entre HumanMade y el SAC; el FE mapea según el contrato emisor (interfaz §10.3).
