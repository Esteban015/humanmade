# HumanMade: modelo de datos y TTL (v0.2.1, alineado con CONTRACT-INTERFACE v0.2.1 FROZEN)

Cambio v0.2 -> v0.2.1 (INC1-SA-01): `Work.consent: Option<Consent>` pasa a `consent_declared_at: Option<u64>` + `consent_ai_training_allowed: bool` (el primero no compila en tests con SDK 30; semántica idéntica); el tipo `Consent` desaparece de la interfaz.

Cambios v0.1 -> v0.2: índices `Vec<u64>` reemplazados por clave por elemento + contador (SEC-01); campos `owner_seq`, `buyer_seq`, `work_seq`, `consent_declared_at`; TTL e invariantes actualizados.

Complementa `CONTRACT-INTERFACE.md` v0.2 (los tipos Rust canónicos están allí). Fuentes de TTL: skill `stellar-dev:smart-contracts` (development.md, "TTL management"), escrita contra protocolo 29 y valores de mainnet; **los límites de testnet no están verificados** [H].

## 1. Entidades

| Entidad | Tipo Rust | Descripción | Mutable |
|---|---|---|---|
| Config | `Config{admin: Option<Address>, payment_token: Address}` | Fijada en el constructor | No |
| Content/Work | `Work` | Obra registrada por un titular: hash del contenido, título, descripción, consentimiento (informativo: `consent_declared_at`, `consent_ai_training_allowed`), versión vigente, `owner_seq` | Solo `consent_declared_at`, `consent_ai_training_allowed`, `current_version`, `active` |
| TermsVersion | `TermsVersion` | Versión de términos: hash, precio, alcance, `terms_uri` | **Inmutable** |
| Listing | `Listing{work, terms}` | Vista (no se almacena): obra publicada + sus términos vigentes | n/a |
| License/Purchase | `License` | Licencia adquirida: copia de versión, hash, precio pagado, alcance IA y `consent_declared_at`; `buyer_seq`, `work_seq` | **Inmutable** |

Relaciones: Work 1..N TermsVersion; Work 1..N License; License -> (work_id, version) de la TermsVersion que el comprador aceptó (pero guarda copia propia de hash y precio, de modo que sobrevive a cualquier cambio).

## 2. Claves de storage y tipo

`#[contracttype] enum DataKey` (todas las variantes con payload van en el mismo enum):

| Clave | Valor | Tipo de storage | Notas |
|---|---|---|---|
| `Config` | `Config` | **instance** | Pequeño, global |
| `WorkCount` | `u64` | **instance** | Contador y siguiente id (`id = ++count`, ids desde 1) |
| `LicenseCount` | `u64` | **instance** | Idem |
| `Work(u64)` | `Work` | persistent | |
| `WorkByHash(Address, BytesN<32>)` | `u64` (work_id) | persistent | Unicidad `(owner, hash)` (US-02) |
| `Terms(u64, u32)` | `TermsVersion` | persistent | `(work_id, version)` |
| `License(u64)` | `License` | persistent | Por `license_id` |
| `LicenseKey(u64, Address, u32)` | `u64` (license_id) | persistent | Anti duplicado `(work_id, buyer, version)` (US-14) |
| `WorkOfOwner(Address, u32)` | `u64` (work_id) | persistent | Índice por elemento: posición 0-based `seq` de las obras del titular |
| `OwnerWorkCount(Address)` | `u32` | persistent | Contador = próxima posición libre |
| `LicenseOfBuyer(Address, u32)` | `u64` (license_id) | persistent | "Mis licencias", por posición |
| `BuyerLicenseCount(Address)` | `u32` | persistent | Contador |
| `LicenseOfWork(u64, u32)` | `u64` (license_id) | persistent | "Licencias vendidas" por obra, por posición |
| `WorkLicenseCount(u64)` | `u32` | persistent | Contador |

**Por qué persistent y no temporary:** temporary se **borra** al expirar sin posibilidad de restauración [E: skill]; una licencia o un registro de consentimiento no pueden desaparecer. **Por qué no todo en instance:** instance es una sola entrada con tope de tamaño (64KB serializados, valor mainnet [E: skill]) y per-user/unbounded no debe ir ahí. Instance solo guarda Config y contadores (tamaño fijo).

Límites de contenido (errores `InvalidInput`): título <= 100 bytes, descripción <= 280, `terms_uri` <= 200; `MAX_VERSIONS = 32` por obra (acota los bucles de TTL y el crecimiento).

Índices (SEC-01, v0.2): cada elemento es una entrada propia; el contador es una entrada pequeña de tamaño fijo. Escribir una licencia o una obra toca un número **constante** de entradas (no crece con N), así que `purchase` no se degrada con licencias previas y un atacante no puede inflar una entrada compartida. Las lecturas son paginadas: `limit <= MAX_PAGE = 20`, es decir <= 20 entradas + 1 contador por llamada (semántica en CONTRACT-INTERFACE §5.2). Un atacante aún puede crear entradas pagando su propio rent; el costo recae en él y no afecta a otros usuarios. Las posiciones se asignan secuencialmente y nunca se reutilizan ni se borran (sin huecos). Los contadores `u32` no pueden desbordar en la práctica; `overflow-checks = true` lo convertiría en trap (abort, sin cambios de estado): decisión en CONTRACT-INTERFACE §5.3, sin código de error nuevo.

## 3. Política de TTL (explícita)

Unidad: ledgers (~5 s; 17.280 por día [E: skill]).

```
DAY            = 17_280
TTL_THRESHOLD  = 30 * DAY     // si queda menos, se extiende
TTL_EXTEND_TO  = 90 * DAY     // nuevo TTL
```
`extend_ttl(threshold, extend_to)` es no-op si el TTL actual >= threshold; nunca acorta [E: skill]. Máximo de red ~180 días en mainnet (3.110.400 ledgers) [E: skill; testnet no verificado]: 90 días queda con margen. BC debe verificar con un test/invocación en testnet que 90 días no sea rechazado (`stellar network settings --network testnet` para ver `max_entry_ttl` [H: comando por confirmar]); si lo rechaza, bajar `TTL_EXTEND_TO`.

| Evento | Entradas que extiende (misma invocación) |
|---|---|
| Toda función de escritura | `instance` (Config + contadores) |
| `register_work` | `Work(id)`, `WorkByHash`, `WorkOfOwner(owner, seq)`, `OwnerWorkCount(owner)` |
| `declare_consent` | `Work(id)` |
| `publish_terms` | `Work(id)`, `Terms(id, v)` |
| `purchase` | `License(lid)`, `LicenseKey`, `LicenseOfBuyer(buyer, bseq)`, `BuyerLicenseCount(buyer)`, `LicenseOfWork(id, wseq)`, `WorkLicenseCount(id)`, `Work(id)`, `Terms(id, v)` |
| Funciones de lectura (`get_*`, `list_*`, `works_of_*`, `licenses_of_*`, `*_count`) | **ninguna** |

Justificación:
- Escritura: "quien escribe paga su propio estado" es el patrón estándar para datos por usuario [E: skill]. El comprador paga la extensión de lo que toca (costo mínimo en testnet).
- Lectura: no extiende. Las lecturas se hacen por `simulateTransaction` sin enviar tx; un `extend_ttl` dentro de una simulación no se persiste. Una lectura que extendiera obligaría a firmar y pagar por mirar.
- Instance en cada escritura: una sola entrada mantiene vivos Config y contadores; sin ella el contrato quedaría inutilizable aunque haya licencias. El **wasm/instancia** del contrato también necesita TTL: se extiende con la misma entrada de instance [H: el código del contrato es una entrada aparte; BC debe extenderlo con `stellar contract extend` o equivalente en el script de deploy, o por `ExtendFootprintTTLOp`].

### Mantenimiento y recuperación

Funciones públicas **sin autenticación** (cualquiera puede extender cualquier entrada vía `ExtendFootprintTTLOp` sin contrato [E: skill], así que exigir auth no protege nada; el que llama paga):
- `bump_instance()`
- `bump_work(work_id)`: extiende `Work`, `WorkByHash`, `Terms(1..=current_version)`, `WorkOfOwner(owner, work.owner_seq)`, `OwnerWorkCount(owner)` y `WorkLicenseCount(id)` si existe.
- `bump_license(license_id)`: extiende `License`, `LicenseKey`, `LicenseOfBuyer(buyer, license.buyer_seq)`, `LicenseOfWork(work_id, license.work_seq)`, `BuyerLicenseCount(buyer)` y `WorkLicenseCount(work_id)`. Una página de índice solo es completa si todas sus entradas siguen vivas: el mantenimiento por elemento es responsabilidad de quien escribe o de `bump_*` (cualquiera puede llamarlas).
Si la entrada no existe (archivada o inexistente) devuelven `WorkNotFound`/`LicenseNotFound`: ver recuperación.

Recuperación de entradas archivadas:
1. Desde protocolo 23, una entrada persistent archivada incluida en el footprint **read-write** de una tx se restaura automáticamente (se paga el rent) [E: skill]. `purchase`, `publish_terms`, `bump_*` declaran esas entradas en read-write, así que la simulación del SDK/CLI las restaura.
2. Para lecturas de entradas archivadas: el FE debe detectar `restorePreamble` en la respuesta de `simulateTransaction` y enviar la tx de restauración (`RestoreFootprint`) antes de reintentar [H: comportamiento exacto de lecturas read-only sobre entradas archivadas por confirmar en testnet; el cliente generado puede traer helper de restore].
3. CLI: `stellar contract restore ...` existe para restaurar por clave [H: flags a confirmar con `--help`].
4. Temporary no se usa, así que nada se pierde sin recuperación. Orden: restaurar, luego `bump_*`.

Mantenimiento operativo P0: el script de deploy de BC llama `bump_instance` y `bump_work/bump_license` para las obras/licencias de la demo; el TTL de 90 días cubre ampliamente el hackathon y la evaluación. Fecha a registrar en `testnet.json`: ledger de deploy y TTL esperado.

Recordatorio: el TTL **no es un mecanismo de seguridad** (cualquiera lo extiende); nada en el modelo depende de la expiración.

## 4. Invariantes de datos (para tests de BC)
1. `Work.current_version <= MAX_VERSIONS` y `Terms(id, v)` existe para todo `1..=current_version`.
2. `WorkByHash(owner, h)` apunta a un `Work` con ese owner y hash.
3. Para cada `License(l)`: existe `LicenseKey(l.work_id, l.buyer, l.terms_version) == l.id`, `LicenseOfBuyer(l.buyer, l.buyer_seq) == l.id` y `LicenseOfWork(l.work_id, l.work_seq) == l.id`.
4. `License` y `TermsVersion` nunca se reescriben tras su creación.
5. `License.price_paid == Terms(work, version).price` en el momento de compra y `> 0`.
6. Saldo del comprador baja y el del dueño sube exactamente `price` (sin comisión en P0).
7. Contadores: `BuyerLicenseCount(b)` = número de licencias con `buyer == b`; `WorkLicenseCount(w)` = número de licencias de la obra `w`; `OwnerWorkCount(o)` = número de obras de `o`; las posiciones `0..count` existen todas, sin huecos ni duplicados; `LicenseCount` = suma de licencias.
8. `Work.owner_seq` apunta a `WorkOfOwner(owner, owner_seq) == id`.
9. `TermsVersion.ai_training_allowed` y `License.ai_training_allowed` son copias y nunca cambian aunque el consentimiento de `Work` se redeclare (CONTRACT-INTERFACE §10.5); `License.ai_training_allowed == Terms(work, version).ai_training_allowed`.
10. Una entrada de contador o índice archivada no debe leerse como 0/ausente dentro de una escritura (si no, se reutilizarían posiciones): verificar con test de avance de ledger (control C14) [H].
11. Consentimiento de `Work` (v0.2.1): `consent_declared_at == None` implica `consent_ai_training_allowed == false` y `current_version == 0` (no se puede publicar sin consentimiento); `Some(t)` implica `t <=` timestamp actual y `Terms(id, v).consent_declared_at <= t` para toda `v`.
