# CONTRATO `LicenseRegistry`: interfaz v0.2.1 FROZEN

**Versión: v0.2.1 FROZEN (2026-11-27), congelada para el Inc 1** (parche de forma sobre v0.2, ver §0.1). Sustituye a v0.1. Fuente de verdad para blockchain-engineer (BC) y frontend-engineer (FE). Regla: BC implementa exactamente estas firmas, nombres, códigos de error y topics de eventos; cualquier cambio requiere v0.3 emitida por solution-architect (vía orquestador). Las discrepancias de API del SDK 30 que solo afecten a la forma (no a la semántica) se anotan como v0.2.1 sin descongelar.
Entorno: soroban-sdk 30.0.0, `#![no_std]`, build con `stellar contract build`. Modelo de datos y TTL: `DATA-MODEL.md`. Flujo: `ARCHITECTURE.md` §3.

## 0.1 Changelog v0.2 -> v0.2.1 (INC1-SA-01, parche de forma; sin cambio de semántica)

Causa (bloqueo de INC1-BC-01, evidencia de BC): `Work.consent: Option<Consent>` con `Consent` un `#[contracttype]` no compila en `cargo test` (feature `testutils`, soroban-sdk 30.0.0): `E0277: ScVal: TryFrom<&Option<Consent>>`. El macro genera `TryFrom<&Struct> for ScMap` y `stellar-xdr` solo implementa `From<&Option<T>>` para `T: Into<ScVal>`. El WASM compila; solo falla el crate de test. Repro de BC: `Option<Consent>` falla; `Vec<Consent>` y `Option<u64>` + `bool` compilan.

Cambios (únicos):
1. `Work.consent: Option<Consent>` se reemplaza por **`consent_declared_at: Option<u64>`** + **`consent_ai_training_allowed: bool`** (opción A de BC; `Option<u64>` es un tipo primitivo que sí tiene `Into<ScVal>`). Semántica: `None` = sin consentimiento declarado (equivale al antiguo `consent == None`); `Some(t)` = declarado en el timestamp `t` (= antiguo `Consent.declared_at`). `consent_ai_training_allowed` es `false` mientras `consent_declared_at == None` (invariante) y refleja la última declaración después.
2. El tipo `Consent` **deja de ser parte de la interfaz pública** (se elimina de §2). Si BC lo quiere como struct interno sin `#[contracttype]`, es libre de hacerlo; no puede aparecer en firmas, tipos almacenados ni eventos.
3. Semántica de overflow de contadores definida (§5.3).
No cambian: firmas, errores (siguen 1..=17), eventos (`ConsentDeclared` solo lleva `ai_training_allowed: bool` como data, nunca `Consent`; sin cambio), `TermsVersion`, `License`, claves de storage, `interface_version()` (sigue devolviendo **2**: la versión de interfaz es el nivel de compatibilidad de firmas; el patch no cambia ninguna firma ni código, y el único tipo afectado es la forma de `Work`, cuyo cambio de layout ya implica regenerar bindings, algo que FE hace igual al no haber contrato desplegado aún). Orden de campos de `Work` en §2.

## 0.2 Parche documental INC2-SA-01 (v0.2.1 sigue FROZEN; sin cambio de firmas, errores ni semántica del contrato)
- §10.3: la detección del emisor del error (`#10` = `VersionMismatch` de HumanMade vs. balance insuficiente del SAC) pasa de hipótesis [H] a regla normativa, con evidencia de INC2-QA-01 (`docs/qa/INC2-TESTNET-REPORT.md` §4); añade la trampa de `AssembledTransaction.result`. Cierra QA-D-02. Guía de implementación en `INC3-INTEGRATION-GUIDE.md`.

## 0.3 Parche documental INC3-SA-01 (v0.2.1 sigue FROZEN; sin cambio de firmas, errores ni semántica)
- §8.7 y §10.2: se elimina la referencia al archivo inexistente `scripts/stellar/deployments/testnet.json`. Fuentes reales de ids: `docs/deployment/CONTRACTS.md` y `docs/deployment/testnet-evidence.json`; en runtime el FE compara con constantes compiladas. Detalle normativo de configuración, URLs y plantilla en `INC3-INTEGRATION-GUIDE.md` §10 a §14.

## 0. Changelog v0.1 -> v0.2 y tabla de resolución

Cambios de interfaz (rompen v0.1; no hay código implementado aún):
1. `INTERFACE_VERSION = 2`; `interface_version()` devuelve 2.
2. Nuevas constantes `MAX_PAGE = 20` (reemplaza el tope 50 de `list_listings`).
3. `publish_terms` gana `expected_version: u32` (nuevo error `StaleVersion = 17`).
4. Índices `Vec<u64>` eliminados: una clave por elemento + contador. `works_of_owner`, `licenses_of_buyer`, `licenses_of_work` pasan a `(…, start: u32, limit: u32)`; nuevas `owner_work_count`, `buyer_license_count`, `work_license_count`.
5. `Work` gana `owner_seq: u32`; `License` gana `buyer_seq: u32` y `work_seq: u32` (posición en los índices; permiten a `bump_*` extender la entrada exacta).
6. `TermsVersion` y `License` ganan `consent_declared_at: u64` (copia durable de cuándo se declaró el consentimiento vigente).
7. `get_terms` con `version == 0` o `> current_version` devuelve `VersionNotFound` (definido).
8. Semántica de paginación y de `limit` fuera de rango definida (clamp, §5.2).
9. Errata `#[contracerror]` -> `#[contracterror]`.
10. §8.2 corregido; nueva §10 con obligaciones de FE que son parte del contrato de integración.

| Hallazgo | Estado | Resolución |
|---|---|---|
| SEC-01 (Media) índices sin tope | **Adoptado** | Clave por elemento + contador; consultas paginadas (cambio 4, 5; DATA-MODEL §2). `purchase` pasa a coste O(1) con N licencias. Lo mínimo: sin índice por fecha ni filtros |
| SEC-02 (Media) `expected_version` | **Adoptado** | Cambio 3. Verificación de términos en FE obligatoria antes de pagar: §10.1 (C20) |
| SEC-04 (Baja) `list_listings` <= 20 | **Adoptado** | `MAX_PAGE = 20` para todas las consultas paginadas |
| QA-07 (Media) `limit`/`start` | **Adoptado (clamp)** | §5.2. Clamp, no error: las consultas devuelven `Vec`, no `Result`; un error obligaría a cambiar firma y el FE no gana nada |
| QA-06 (Baja) §8.2 | **Adoptado** | §8.2 corregido; `get_terms` definido para versión 0/fuera de rango |
| QA-01 (Media) hash de tx | **Adoptado (eventos + evidencia)** | §10.4. Sin índice off-chain. Límite: retención de eventos del RPC |
| QA-03 (Media) precheck de fondos | **Adoptado** | §10.3: fórmula, detección del error del SAC |
| QA-08 (Media) / SEC-09 (Baja) fuente del consentimiento | **Adoptado** | Fuente de verdad = `terms.ai_training_allowed` de la versión vigente / `License`; `Work.consent` es informativo y mutable. §10.5. Opcional de SEC-09 adoptado: `consent_declared_at` (cambio 6) |
| SEC-06 (Baja) `payment_token` | **Adoptado (solo FE/doc)** | Sin validación posible on-chain; §10.2 |
| Errata `contracterror` | **Adoptado** | §3 |
| SEC-03 `works_with_hash` (opcional) | **Diferido a P1** | Fuera del alcance P0; mitigación de FE (avisos) intacta |
| SEC-05 rechazar `terms_uri` no vacío (opcional) | **Diferido** | No solicitado en esta ronda; `terms_uri` se escribe `""` en P0 y el FE no la renderiza como enlace (§10.6). Cambio compatible futuro |
| QA-02, QA-04, QA-05, QA-09, QA-10..15 | No aplican a la interfaz | Asignados a FE/PR/QA/BC en la matriz; QA-10 sigue siendo [H] en §5.1 |

Verificación de APIs [E = confirmado en la skill `stellar-dev:smart-contracts` (escrita contra SDK 29); **ninguna verificada aún contra SDK 30**; H = hipótesis. Compilar en el Inc 1 es verificación OBLIGATORIA de BC; ver §8]:
- `__constructor` [E]; `#[contractevent]` + `#[topic]` + `.publish(&env)` [E]; `#[contracterror]` con `#[repr(u32)]` [E]; `token::TokenClient::new(..).transfer(..)` (el alias `Client` no está verificado) [E]; `extend_ttl` instance `(threshold, extend_to)` y persistent `(&key, threshold, extend_to)` [E]; `Address::require_auth()` [E].
- `getEvents` de RPC devuelve por evento `txHash`, `topic`, `value`, `contractId` [E: docs oficiales del método, ejemplo de respuesta]. Retención ~7 días [E: skill; la del RPC público de SDF por confirmar, H].
- Códigos de error del SAC (p. ej. balance insuficiente = `Error(Contract, #10)`) y la forma exacta de los diagnostic events [H: BC/FE los confirman con TC-86].
- `Vec::push_back`, `saturating_add`/`checked_add` sobre `u32`/`u64`: Rust estándar, sin riesgo.
- Si algo no compila con esa forma: BC corrige a la API real y lo informa; no cambia la semántica.

## 1. Constantes

```rust
pub const INTERFACE_VERSION: u32 = 2;          // v0.2 / v0.2.1 (el patch no cambia firmas)
pub const MAX_TITLE: u32 = 100;                // bytes
pub const MAX_DESCRIPTION: u32 = 280;
pub const MAX_TERMS_URI: u32 = 200;
pub const MAX_VERSIONS: u32 = 32;
pub const MAX_PAGE: u32 = 20;                  // tope de `limit` en toda consulta paginada
pub const DAY: u32 = 17_280;                   // ledgers
pub const TTL_THRESHOLD: u32 = 30 * DAY;
pub const TTL_EXTEND_TO: u32 = 90 * DAY;
```

## 2. Tipos

```rust
#[contracttype] #[derive(Clone)]
pub struct Config { pub admin: Option<Address>, pub payment_token: Address }

#[contracttype] #[derive(Clone)]
pub struct Work {
    pub id: u64,
    pub owner: Address,
    pub content_hash: BytesN<32>,       // SHA-256 del archivo, calculado en el FE
    pub title: String,
    pub description: String,
    pub created_at: u64,
    pub consent_declared_at: Option<u64>,      // v0.2.1: None hasta declare_consent; Some(env.ledger().timestamp()) de la última declaración. INFORMATIVO y mutable (§10.5)
    pub consent_ai_training_allowed: bool,     // v0.2.1: false mientras consent_declared_at == None; luego, valor de la última declaración. INFORMATIVO y mutable
    pub current_version: u32,           // 0 = sin publicar
    pub active: bool,                   // true al crear; false solo por set_active (P1)
    pub owner_seq: u32,                 // posición en WorkOfOwner(owner, seq); interno, inmutable
}

#[contracttype] #[derive(Clone)]
pub struct TermsVersion {
    pub work_id: u64,
    pub version: u32,                   // 1..=MAX_VERSIONS
    pub terms_hash: BytesN<32>,         // SHA-256 del JSON canónico (ARCHITECTURE §2.1)
    pub price: i128,                    // stroops (1 XLM = 10_000_000), > 0
    pub ai_training_allowed: bool,      // copia del consentimiento vigente al publicar (FUENTE DE VERDAD del alcance)
    pub consent_declared_at: u64,       // copia de Work.consent_declared_at (unwrap; Some garantizado por ConsentRequired) vigente al publicar
    pub terms_uri: String,              // "" en P0
    pub published_at: u64,
}

#[contracttype] #[derive(Clone)]
pub struct License {
    pub id: u64,
    pub work_id: u64,
    pub buyer: Address,
    pub owner: Address,                 // titular que cobró (copia)
    pub terms_version: u32,             // copia
    pub terms_hash: BytesN<32>,         // copia
    pub price_paid: i128,               // copia, exactamente lo transferido
    pub ai_training_allowed: bool,      // copia (prueba durable del alcance aceptado)
    pub consent_declared_at: u64,       // copia
    pub purchased_at: u64,              // timestamp del ledger
    pub ledger: u32,                    // secuencia del ledger (clave para ubicar la tx, §10.4)
    pub buyer_seq: u32,                 // posición en LicenseOfBuyer(buyer, seq); interno
    pub work_seq: u32,                  // posición en LicenseOfWork(work_id, seq); interno
}

#[contracttype] #[derive(Clone)]
pub struct Listing { pub work: Work, pub terms: TermsVersion }   // vista, no se almacena
```

## 3. Errores (`#[contracterror]`, `#[repr(u32)]`, códigos congelados)

```rust
#[contracterror] #[derive(Copy, Clone, Debug, Eq, PartialEq)] #[repr(u32)]
pub enum Error {
    WorkNotFound = 1,
    LicenseNotFound = 2,
    DuplicateContent = 3,     // mismo (owner, content_hash) ya registrado (US-02)
    InvalidPrice = 4,         // price <= 0 (US-04)
    ConsentRequired = 5,      // publicar sin consentimiento, o rights_declared == false (US-03)
    NotOwner = 6,             // el caller no es el titular de la obra
    NotPublished = 7,         // current_version == 0
    WorkInactive = 8,         // P1: despublicada (solo alcanzable con set_active)
    SelfPurchase = 9,         // buyer == owner (US-06)
    VersionMismatch = 10,     // purchase: terms_version != current_version (US-13)
    PriceMismatch = 11,       // purchase: expected_price != price vigente (US-13)
    TermsHashMismatch = 12,   // purchase: expected_terms_hash != hash vigente (US-13)
    AlreadyLicensed = 13,     // ya existe (work, buyer, version) (US-14)
    InvalidInput = 14,        // longitudes excedidas, hash todo ceros
    TooManyVersions = 15,     // current_version == MAX_VERSIONS
    VersionNotFound = 16,     // get_terms con versión 0 o > current_version
    StaleVersion = 17,        // publish_terms: expected_version != current_version + 1 (SEC-02)
}
```
**Colisión de códigos con el SAC:** los errores del SAC también llegan como `Error(Contract, #n)` (p. ej. balance insuficiente). `#10` es a la vez `VersionMismatch` y el error de balance del SAC [H]. El FE **no** puede mapear un `#n` sin saber qué contrato lo emitió: ver §10.3.

Fondos insuficientes (US-15): no es un error de HumanMade. Falla el `transfer` del SAC, la invocación completa se revierte y la simulación del FE lo detecta antes de firmar. BC **no** envuelve el transfer en `try_transfer` (firma de retorno no verificada en SDK 30; no aporta atomicidad). Precheck y mapeo: §10.3.

## 4. Eventos (`#[contractevent]`, default `data_format = "map"`)

| Struct | Topics (el nombre snake_case es el primer topic) | Data | Emitido por |
|---|---|---|---|
| `WorkRegistered` | `work_registered`, `owner: Address`, `work_id: u64` | `content_hash: BytesN<32>` | `register_work` |
| `ConsentDeclared` | `consent_declared`, `work_id: u64`, `owner: Address` | `ai_training_allowed: bool` | `declare_consent` |
| `TermsPublished` | `terms_published`, `work_id: u64` | `version: u32`, `terms_hash: BytesN<32>`, `price: i128` | `publish_terms` |
| `LicensePurchased` | `license_purchased`, `work_id: u64`, `buyer: Address` | `license_id: u64`, `owner: Address`, `terms_version: u32`, `terms_hash: BytesN<32>`, `price_paid: i128` | `purchase` |
| `WorkActiveChanged` (P1) | `work_active_changed`, `work_id: u64` | `active: bool` | `set_active` |

Los eventos son efímeros en el RPC (~7 días); **el estado de licencias se lee de storage, nunca de eventos**. Los eventos solo se usan para recuperar el hash de la tx (§10.4). `LicensePurchased` ya contiene `license_id`, `work_id` y `buyer`, suficientes para identificar la tx exacta; no se añaden campos.

## 5. Funciones públicas

```rust
#[contractimpl]
impl LicenseRegistry {
    // Constructor: corre una vez, en el deploy. admin opcional; payment_token = SAC de XLM nativo.
    pub fn __constructor(env: Env, admin: Option<Address>, payment_token: Address);

    // --- Escritura ---
    pub fn register_work(env: Env, owner: Address, content_hash: BytesN<32>, title: String, description: String) -> Result<u64, Error>;
    pub fn declare_consent(env: Env, owner: Address, work_id: u64, rights_declared: bool, ai_training_allowed: bool) -> Result<(), Error>;
    pub fn publish_terms(env: Env, owner: Address, work_id: u64, expected_version: u32, terms_hash: BytesN<32>, price: i128, terms_uri: String) -> Result<u32, Error>;
    pub fn purchase(env: Env, buyer: Address, work_id: u64, terms_version: u32, expected_price: i128, expected_terms_hash: BytesN<32>) -> Result<u64, Error>;

    // --- Mantenimiento TTL (sin auth) ---
    pub fn bump_instance(env: Env);
    pub fn bump_work(env: Env, work_id: u64) -> Result<(), Error>;
    pub fn bump_license(env: Env, license_id: u64) -> Result<(), Error>;

    // --- Consultas (sin auth, sin extender TTL) ---
    pub fn get_work(env: Env, work_id: u64) -> Result<Work, Error>;
    pub fn get_terms(env: Env, work_id: u64, version: u32) -> Result<TermsVersion, Error>;  // WorkNotFound; VersionNotFound si version==0 o > current_version
    pub fn get_listing(env: Env, work_id: u64) -> Result<Listing, Error>;   // WorkNotFound / NotPublished / WorkInactive
    pub fn list_listings(env: Env, start: u64, limit: u32) -> Vec<Listing>; // ver §5.2
    pub fn work_count(env: Env) -> u64;
    pub fn get_license(env: Env, license_id: u64) -> Result<License, Error>;
    pub fn find_license(env: Env, work_id: u64, buyer: Address, version: u32) -> Option<u64>;
    pub fn works_of_owner(env: Env, owner: Address, start: u32, limit: u32) -> Vec<u64>;      // ver §5.2
    pub fn licenses_of_buyer(env: Env, buyer: Address, start: u32, limit: u32) -> Vec<u64>;   // ver §5.2
    pub fn licenses_of_work(env: Env, work_id: u64, start: u32, limit: u32) -> Vec<u64>;      // ver §5.2
    pub fn owner_work_count(env: Env, owner: Address) -> u32;
    pub fn buyer_license_count(env: Env, buyer: Address) -> u32;
    pub fn work_license_count(env: Env, work_id: u64) -> u32;
    pub fn payment_token(env: Env) -> Address;
    pub fn admin(env: Env) -> Option<Address>;
    pub fn interface_version(env: Env) -> u32;                              // devuelve 2

    // --- P1, NO requerido en Inc 1 (firma reservada; implementar solo si sobra tiempo) ---
    pub fn set_active(env: Env, owner: Address, work_id: u64, active: bool) -> Result<(), Error>;
}
```

### 5.1 Semántica y autenticación por función

| Función | `require_auth` | Orden de validación y efectos |
|---|---|---|
| `__constructor` | ninguna (el deployer ya firma el deploy) | Guarda `Config`, `WorkCount=0`, `LicenseCount=0`. El admin **no tiene funciones privilegiadas en v0.2** (reservado para P1/comisión; no hay upgrade ni pausa) |
| `register_work` | `owner` | `InvalidInput` (título/descr. > máx, hash todo ceros) -> `DuplicateContent` si existe `WorkByHash(owner, hash)` -> `id = ++WorkCount`; `seq = OwnerWorkCount(owner)` (0 si no existe); escribe `WorkOfOwner(owner, seq) = id` y `OwnerWorkCount(owner) = seq+1`; crea `Work{active=true, consent_declared_at=None, consent_ai_training_allowed=false, current_version=0, owner_seq=seq}`; extiende TTL; evento `WorkRegistered`. Devuelve `work_id` |
| `declare_consent` | `owner` | `WorkNotFound` -> `NotOwner` si `owner != work.owner` -> `ConsentRequired` si `rights_declared == false` -> guarda `consent_declared_at = Some(now)` y `consent_ai_training_allowed = ai_training_allowed`; puede repetirse; **afecta solo a versiones futuras**, no a las ya publicadas ni a licencias (§10.5); evento `ConsentDeclared` |
| `publish_terms` | `owner` | `WorkNotFound` -> `NotOwner` -> `ConsentRequired` si `consent_declared_at == None` -> `InvalidPrice` si `price <= 0` -> `InvalidInput` (hash ceros, uri larga) -> `TooManyVersions` si `current_version == MAX_VERSIONS` -> `StaleVersion` si `expected_version != current_version + 1` -> `v = expected_version`; escribe `Terms(id,v)` con snapshot de `ai_training_allowed` y `consent_declared_at`; `current_version = v`. No toca licencias. Evento `TermsPublished`. Devuelve `v`. La primera publicación = obra "en el marketplace" (US-05). Un doble clic o segunda pestaña recibe `StaleVersion` y no consume versión |
| `purchase` | `buyer` (la auth cubre los args: `work_id, terms_version, expected_price, expected_terms_hash`, así la firma queda atada a lo que el comprador aceptó) | Ver §6 |
| `bump_*` | ninguna | Extienden TTL según DATA-MODEL §3; error si la entrada no existe |
| consultas | ninguna | Solo lectura; no extienden TTL |
| `set_active` (P1) | `owner` + `NotOwner` | Solo cambia `active`; no toca licencias (regla 6) |

`purchase` valida que el `buyer` pase `require_auth` **antes** de cualquier lectura de estado relevante. El SAC exige además la auth de `buyer` para `transfer`; ambas quedan cubiertas por la misma firma de la tx (el árbol de autorización incluye la sub-invocación del SAC) [H: confirmar en test de integración con simulación real, no solo `mock_all_auths`; QA-10, controles C1/C2].

### 5.2 Paginación y semántica de `limit`/`start` (QA-07, SEC-01, SEC-04)

Regla común: **clamp, nunca error ni panic**. Todas las consultas paginadas devuelven `Vec` y son deterministas:
- `limit_eff = min(limit, MAX_PAGE)`. `limit == 0` -> `Vec` vacío. `limit > 20` se trata como 20 (el FE debe avanzar `start` según los elementos recibidos o el tamaño de página que pidió <= 20, nunca asumir que recibió `limit`).
- Los cálculos de rango usan `saturating_add`; un `start` enorme nunca hace overflow (devuelve vacío).
- **Índices por posición** (`works_of_owner`, `licenses_of_buyer`, `licenses_of_work`): `start` es una posición **0-based** en orden de inserción. Devuelve los ids de las posiciones `start .. min(start+limit_eff, count)`. `start >= count` -> vacío. `licenses_of_work` con `work_id` inexistente -> vacío (no `Result`; `work_license_count` = 0). Para saber el total: `owner_work_count`/`buyer_license_count`/`work_license_count`. Lecturas por llamada <= 20 entradas + 1 contador.
- **`list_listings(start, limit)`**: `start` es un **work id** (ids desde 1). `start == 0` se trata como 1. Examina los ids `start .. min(start+limit_eff-1, WorkCount)` y devuelve **solo los listados** (`current_version > 0 && active`), en orden de id; los demás se omiten (huecos: obras sin publicar o inactivas), así una página puede traer menos de `limit_eff` o ninguna aunque existan obras más adelante. `start > WorkCount` -> vacío. Paginación en FE: `start_next = start + limit_pedido` (limit_pedido <= 20) hasta `start > work_count()`. Lecturas <= 20 `Work` + 20 `Terms` + instance (~41 entradas; límite real de red por tx [H], verificar en C13).
- Coste de `purchase` con N licencias previas: constante (no lee ni reescribe ningún índice acumulado).

### 5.3 Overflow de contadores (INC1-SA-01)
Los contadores `u64` (`WorkCount`, `LicenseCount`) y `u32` (`OwnerWorkCount`, `BuyerLicenseCount`, `WorkLicenseCount` y las posiciones `owner_seq`/`buyer_seq`/`work_seq`) se incrementan con `checked_add(1).expect(..)` (coherente con `overflow-checks = true`). Decisión: **sin código de error nuevo**. El overflow es inalcanzable en la práctica: `u64` exigiría 1,8e19 registros y los `u32` 4,29e9 entradas de storage por owner/buyer/obra, cada una pagando rent. Si ocurriera, la tx hace trap: todos los efectos se revierten (falla cerrada, sin estado inconsistente ni reutilización de ids). Es un trap del VM, **no** un `Error(Contract, #n)`; el FE lo trata como error genérico. BC no necesita test (no es alcanzable sin pre-sembrar storage). Prohibido `saturating_add`/wrapping en contadores (reutilizaría posiciones). Los rangos de paginación siguen con `saturating_add` (§5.2).

## 6. `purchase`: algoritmo normativo

```
buyer.require_auth()
work  = Work(work_id)                       else WorkNotFound
work.current_version == 0                   -> NotPublished
!work.active                                -> WorkInactive
buyer == work.owner                         -> SelfPurchase
terms_version != work.current_version       -> VersionMismatch
terms = Terms(work_id, terms_version)       else VersionNotFound   (inalcanzable salvo corrupción)
expected_price <= 0 || != terms.price       -> PriceMismatch
expected_terms_hash != terms.terms_hash     -> TermsHashMismatch
LicenseKey(work_id, buyer, terms_version) existe -> AlreadyLicensed
# efectos (todo en storage antes de interactuar con el token)
license_id = ++LicenseCount
bseq = BuyerLicenseCount(buyer) (0 si no existe); wseq = WorkLicenseCount(work_id) (0 si no existe)
License{..., price_paid = terms.price, ai_training_allowed/consent_declared_at copiados de terms, buyer_seq=bseq, work_seq=wseq} escrito
LicenseKey; LicenseOfBuyer(buyer,bseq)=license_id; BuyerLicenseCount=bseq+1; LicenseOfWork(work_id,wseq)=license_id; WorkLicenseCount=wseq+1; extender TTL
LicensePurchased{...}.publish(&env)
# interacción final
TokenClient::new(&env, &config.payment_token).transfer(&buyer, &work.owner, &terms.price)
return license_id
```
El monto transferido es siempre `terms.price`, que debe ser igual a `expected_price`: el contrato **nunca** cobra más de lo aceptado. Si `transfer` falla, la invocación aborta y se revierten licencia, índices, contadores y evento. Los reintentos no desalinean contadores porque todo se revierte atómicamente.

## 7. Mapa de reglas de integridad -> implementación

| # | Regla | Función | Error / mecanismo | Test mínimo (BC) |
|---|---|---|---|---|
| 1 | Compra y transferencia atómicas | `purchase` | `TokenClient.transfer(buyer -> owner)` dentro de la misma invocación; el fallo del SAC revierte todo (incluidos contadores) | Comprador sin saldo: falla y `get_license`/índices/contadores intactos, saldo del dueño intacto. Éxito: saldos exactos |
| 2 | Precios enteros mínimos, > 0 | `publish_terms`, `purchase` | `price: i128` en stroops; `InvalidPrice`; `PriceMismatch` si `expected_price <= 0` | price 0, -1, y sin negativo en `purchase` |
| 3 | Comprador fija versión, precio y hash | `purchase` | `VersionMismatch`, `PriceMismatch`, `TermsHashMismatch` | Publicar v2 tras aceptar v1 -> `VersionMismatch`, saldo intacto (US-13) |
| 4 | Versiones nuevas no alteran licencias | `publish_terms`, `License` | `License` guarda `terms_version`, `terms_hash`, `price_paid`, `ai_training_allowed` propios; `Terms` inmutable (nunca se reescribe); `StaleVersion` impide reescribir/duplicar una versión | Comprar v1, publicar v2 con otro precio, `get_license` mantiene v1/precio v1; `publish_terms` repetido con el mismo `expected_version` -> `StaleVersion` |
| 5 | Anti duplicado | `purchase` | Clave `LicenseKey(work_id, buyer, version)` -> `AlreadyLicensed` | Segunda compra misma versión falla sin cobro; compra de v2 sí permitida |
| 6 | Licencias no se revocan | todas | No existe función que escriba/borre `License`; `set_active` (P1) solo cambia `Work.active` y bloquea compras nuevas (`WorkInactive`) | Licencia sigue legible tras `publish_terms` y tras `set_active(false)` |
| 7 | No afirmar autoría ni control de usos | docs/UI | Limitación documentada (ARCHITECTURE §2.2); sin lógica | Revisión de texto en UI (US-17) |

### Anti duplicado (regla 5): decisión y justificación (sin cambios respecto de v0.1)
Elegida la clave determinista **`(work_id, buyer, terms_version)`**, no un `purchase_id`/nonce. Motivos:
1. US-14 define el duplicado semánticamente, no por reintento. Con nonce, un doble clic con dos nonces pasaría ambas.
2. Sin estado ni parámetro extra.
3. Consistente con la protección de versión: comprar v2 más adelante es una licencia distinta y legítima. Si el producto quisiera una sola licencia por obra y comprador, bastaría `(work_id, buyer)`: **decisión de producto abierta**; v0.2 permite una licencia por versión.
4. Un reenvío idéntico de la misma tx lo frena además el número de secuencia de la cuenta.

`expected_terms_hash` es **obligatorio** (única desviación respecto del enunciado original). Análogamente, `expected_version` en `publish_terms` es obligatorio.

## 8. Notas para BC (Inc 1)

1. Estructura: crate `license-registry` con `#[contract] pub struct LicenseRegistry;`. `crate-type = ["lib","cdylib"]`; perfil release como el de la skill; `overflow-checks = true`.
2. Tests (testutils): registrar un SAC de prueba con `env.register_stellar_asset_contract_v2(admin)` [E: confirmado por BC en las fuentes del SDK 30] y `StellarAssetClient::mint`. Cubrir las 7 reglas, **los 16 errores alcanzables en P0** (los 17 códigos menos `WorkInactive`, que solo es alcanzable con `set_active` (P1); `VersionNotFound` es alcanzable vía `get_terms`, pero **no** vía `purchase`) y las invariantes de DATA-MODEL §4. Un test sin `mock_all_auths` para confirmar la cadena de auth buyer -> SAC. Tests de paginación: `limit` 0, 20, 21 y `u32::MAX`; `start` = count y enorme; `list_listings` con `start = 0`, huecos y `start > WorkCount`.
3. Comisión 3%: **fuera de v0.2**. Punto de extensión: `Config` podría ganar `fee_bps`/`fee_recipient` en un v0.3 y `purchase` haría dos `transfer`. No implementar.
4. TTL: usar las constantes de §1; confirmar que 90 días no excede el máximo de testnet. `bump_work`/`bump_license` extienden también las entradas de índice exactas usando `owner_seq`/`buyer_seq`/`work_seq` (DATA-MODEL §3).
5. **APIs SDK 30 confirmadas por BC leyendo las fuentes (Inc 0B, sin cambio de firmas) [E]:** `register_stellar_asset_contract_v2`, `#[contractevent]`, `#[contracterror]`, `extend_ttl(&key, threshold, extend_to)`, `__constructor` + `env.register(Type, (args,))`. Resto: **Verificación obligatoria en compilación (Inc 1):** todo lo marcado [H] en la cabecera y en §5.1. Si una API de SDK 30 difiere, usar la real y notificar para anotar en v0.2.1 (sin cambiar la semántica).
6. Bindings: tras compilar, FE genera cliente TS con `npx @stellar/stellar-sdk generate --contract-id <C...> --network testnet --output-dir app/src/contract` (`stellar contract bindings typescript` está Deprecated en CLI 30.0.1; fallback). `u64`/`i128` llegan como `bigint`: no usar `number` para precios; `u32` (versiones, posiciones, contadores) llegan como `number`.
7. Contract-id y SAC id: BC los registra en `docs/deployment/CONTRACTS.md` y `docs/deployment/testnet-evidence.json` (parche INC3-SA-01: el archivo `scripts/stellar/deployments/testnet.json` citado antes **nunca existió**).

## 9. Límites declarados
- El contrato no verifica que `terms_hash` corresponda a un JSON ni que `content_hash` sea un SHA-256 real; ni que `payment_token` sea realmente el SAC esperado (§10.2).
- Un hash no prueba autoría; el contrato no impide usos no autorizados posteriores a la compra.
- Sin comisión, sin splits, sin desactivación (P1), sin transferencia de titularidad, sin reembolsos ni disputas.
- Paginación mínima: sin orden alternativo, sin filtros, sin búsqueda; `list_listings` puede devolver páginas con huecos o vacías (SEC-03: el spam lo agrava, no hay moderación).
- El hash de la tx de compra no está on-chain; recuperable solo mientras el RPC retenga el evento (§10.4).

## 10. Obligaciones de integración del FE (parte del contrato; verificables por QA)

### 10.1 Verificación de términos antes de pagar (SEC-02, control C20)
Antes de habilitar el botón de pago, el FE reconstruye el JSON canónico (ARCHITECTURE §2.1) con **datos leídos del contrato** (`work.content_hash`, `work.owner`, `terms.version`, `terms.price`, `terms.ai_training_allowed`, `VITE_CONTRACT_ID`, `payment_token()`) y el SHA-256 de la plantilla local; calcula `SHA-256` y exige: (a) igualdad con `terms.terms_hash`; (b) `price_stroops == terms.price`; (c) `ai_training_allowed == terms.ai_training_allowed`; (d) `version == terms.version`. Si algo falla, pago **deshabilitado** con mensaje explícito. Del lado del titular, antes de `publish_terms` el FE fija `version = expected_version = current_version + 1` en el JSON y usa ese mismo valor en la llamada; así un `StaleVersion` nunca deja una versión con JSON desalineado.

### 10.2 `payment_token` y contract id (SEC-06, control C21)
El contrato no puede validar que `payment_token` sea un SAC genuino. El FE fija `VITE_CONTRACT_ID` y `VITE_SAC_ID`; al arrancar compara `payment_token()` con `VITE_SAC_ID`, y `VITE_CONTRACT_ID`/`VITE_SAC_ID` con las constantes desplegadas compiladas en el código del FE (`TESTNET_CONTRACT_ID` y su SAC, copiadas de `docs/deployment/CONTRACTS.md` / `docs/deployment/testnet-evidence.json`; el FE no lee esos archivos en runtime); si no coinciden bloquea la app (fail-closed, validación completa en `INC3-INTEGRATION-GUIDE.md` §10). Una licencia solo tiene sentido respecto de un contract id concreto (se documenta en la UI).

### 10.3 Precheck de fondos y mapeo del error del SAC (QA-03, US-15)
Orden: (1) leer `balance(buyer)` del SAC; (2) simular `purchase`; (3) calcular
`required = price + fee_tx + RESERVE_MARGIN`, con `fee_tx` = la comisión máxima que el FE pone en el sobre de la tx (= `minResourceFee` de la simulación + fee de inclusión del FE) y `RESERVE_MARGIN = 20_000_000` stroops (2 XLM, constante conservadora: cubre la reserva mínima de una cuenta de Friendbot con 0-2 subentradas; refinar con `numSubEntries` es opcional); (4) si `balance < required` -> "Fondos insuficientes" **sin firmar** (mensaje que muestra requerido y disponible); (5) si no, firmar. El precheck es conservador: puede rechazar un saldo "justo" que habría alcanzado; esa asimetría se acepta (nunca cobra de más ni deja una tx rota).
Detección del fallo del SAC (regla normativa, confirmada en testnet por INC2-QA-01, caso 6 vs caso 2; deja de ser [H]): si la simulación falla con `Error(Contract, #n)`, el FE decide por el **contrato emisor** de los diagnostic events (`simulateTransaction.events`; en `getTransaction`, `diagnosticEventsXdr`), **antes** de interpretar el código:
1. Si **algún** evento diagnostic de tipo `error` (topic[0] = `error`) tiene `contract_id == VITE_SAC_ID` -> error del token (balance insuficiente es `#10`, data `"resulting balance is not within the allowed range"`) y se muestra "Fondos insuficientes". No se usa la tabla de §3.
2. Si todos los eventos `error` tienen `contract_id == VITE_CONTRACT_ID` -> mapear `#n` con la tabla de §3.
3. Si no hay diagnostic events o no puede determinarse el emisor -> mensaje genérico "No se pudo completar la compra"; nunca "VersionMismatch" por defecto.
No usar el último evento `error` ni el texto del mensaje: el contrato HumanMade re-emite "contract call failed" y "VM call trapped" con `{"error":{"contract":10}}` tras el error del SAC, por lo que el último evento siempre apunta a HumanMade. **Trampa del cliente generado:** `AssembledTransaction.result` convierte `#10` en `Err({message:"VersionMismatch"})` por el nombre del enum de HumanMade (el `Err` no trae código ni emisor); el FE debe ejecutar la regla anterior **antes** de leer `result`/`unwrapErr()` en `purchase`. Una tx aplicada que falla puede cobrar fee de red; una simulación fallida no cuesta nada (QA-04). Guía de implementación: `INC3-INTEGRATION-GUIDE.md` §5.

### 10.4 Hash de la tx para "ver transacción" (QA-01, US-12)
Decisión (menor costo, sin backend ni cambios de contrato): **eventos + evidencia de demo**.
1. Tras comprar, el comprador ya conoce el hash (respuesta de `sendTransaction`) y el FE lo guarda en localStorage (comodidad, no fuente de verdad).
2. Para el creador, o el comprador sin localStorage: el FE llama `getEvents` con `startLedger = license.ledger`, `endLedger = license.ledger + 1`, filtro `contractIds=[VITE_CONTRACT_ID]` y topic `license_purchased` + `work_id` + `buyer`; elige el evento cuyo `license_id` coincide y toma su `txHash` [E: el evento incluye `txHash`]. La consulta por ledger exacto es barata y no ambigua.
3. Fuera de la retención del RPC (~7 días [E: skill]; el RPC público puede ser menor, H) el hash no se puede recuperar: el FE muestra el número de ledger de la licencia y el enlace al contrato en Stellar Expert, con el texto "el hash de la tx ya no está disponible en este RPC".
4. El equipo copia los hashes de las tx de la demo (registro, consentimiento, publicación, compra) al README/evidencia de demo (`docs/qa/`), que es la fuente duradera y sobrevive a un reinicio de testnet.
Límite declarado: US-12 se satisface para ambas partes dentro de la ventana de retención; después, solo con la evidencia externa. Alternativa descartada: índice off-chain (backend o archivo versionado): costo/riesgo desproporcionados para 1 día; la licencia on-chain no depende de ello.

### 10.5 Fuente de verdad del consentimiento (QA-08, SEC-09)
- La UI, las pruebas y la verificación de §10.1 usan **`terms.ai_training_allowed` de la versión vigente** (la que cubre el hash) y, para licencias, **`License.ai_training_allowed`** (copia de la versión aceptada): ésa es la prueba durable del alcance.
- `Work.consent_declared_at` / `Work.consent_ai_training_allowed` son la **declaración actual** del titular: informativa, mutable y sin historial duradero (los eventos expiran). Si `work.consent_ai_training_allowed != terms.ai_training_allowed`, el FE muestra un aviso ("la declaración actual del titular difiere de la versión publicada; publica una nueva versión para reflejarla"), pero no cambia lo cobrado ni la licencia.
- `declare_consent` es repetible (decisión aceptada: el titular puede cambiar de criterio; solo afecta a futuras versiones). `consent_declared_at` copiado en `TermsVersion` y `License` deja constancia durable de cuándo se hizo la declaración vigente al publicar/comprar.

### 10.6 Otros
- Consultas paginadas: respetar §5.2; mostrar "cargar más" y no asumir páginas llenas.
- Strings on-chain solo como texto; `terms_uri` no se muestra como enlace en P0 (SEC-05).
- Aserción de red y RPC testnet al arrancar (SEC-07).
