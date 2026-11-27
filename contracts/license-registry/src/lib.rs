#![no_std]
//! LicenseRegistry: consentimiento, licenciamiento y compensacion (CONTRACT-INTERFACE.md v0.2.1 FROZEN).
//! P1 (`set_active` / `WorkInactive`) NO esta implementado: el codigo de error 8 queda reservado.

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token, Address, BytesN,
    Env, String, Vec,
};

pub const INTERFACE_VERSION: u32 = 2;
pub const MAX_TITLE: u32 = 100;
pub const MAX_DESCRIPTION: u32 = 280;
pub const MAX_TERMS_URI: u32 = 200;
pub const MAX_VERSIONS: u32 = 32;
pub const MAX_PAGE: u32 = 20;
pub const DAY: u32 = 17_280;
pub const TTL_THRESHOLD: u32 = 30 * DAY;
pub const TTL_EXTEND_TO: u32 = 90 * DAY;

// ---------------------------------------------------------------- tipos

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Config {
    pub admin: Option<Address>,
    pub payment_token: Address,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Work {
    pub id: u64,
    pub owner: Address,
    pub content_hash: BytesN<32>,
    pub title: String,
    pub description: String,
    pub created_at: u64,
    pub consent_declared_at: Option<u64>,
    pub consent_ai_training_allowed: bool,
    pub current_version: u32,
    pub active: bool,
    pub owner_seq: u32,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct TermsVersion {
    pub work_id: u64,
    pub version: u32,
    pub terms_hash: BytesN<32>,
    pub price: i128,
    pub ai_training_allowed: bool,
    pub consent_declared_at: u64,
    pub terms_uri: String,
    pub published_at: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct License {
    pub id: u64,
    pub work_id: u64,
    pub buyer: Address,
    pub owner: Address,
    pub terms_version: u32,
    pub terms_hash: BytesN<32>,
    pub price_paid: i128,
    pub ai_training_allowed: bool,
    pub consent_declared_at: u64,
    pub purchased_at: u64,
    pub ledger: u32,
    pub buyer_seq: u32,
    pub work_seq: u32,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Listing {
    pub work: Work,
    pub terms: TermsVersion,
}

// --------------------------------------------------------------- errores

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    WorkNotFound = 1,
    LicenseNotFound = 2,
    DuplicateContent = 3,
    InvalidPrice = 4,
    ConsentRequired = 5,
    NotOwner = 6,
    NotPublished = 7,
    WorkInactive = 8,
    SelfPurchase = 9,
    VersionMismatch = 10,
    PriceMismatch = 11,
    TermsHashMismatch = 12,
    AlreadyLicensed = 13,
    InvalidInput = 14,
    TooManyVersions = 15,
    VersionNotFound = 16,
    StaleVersion = 17,
}

// --------------------------------------------------------------- eventos

#[contractevent]
pub struct WorkRegistered {
    #[topic]
    pub owner: Address,
    #[topic]
    pub work_id: u64,
    pub content_hash: BytesN<32>,
}

#[contractevent]
pub struct ConsentDeclared {
    #[topic]
    pub work_id: u64,
    #[topic]
    pub owner: Address,
    pub ai_training_allowed: bool,
}

#[contractevent]
pub struct TermsPublished {
    #[topic]
    pub work_id: u64,
    pub version: u32,
    pub terms_hash: BytesN<32>,
    pub price: i128,
}

#[contractevent]
pub struct LicensePurchased {
    #[topic]
    pub work_id: u64,
    #[topic]
    pub buyer: Address,
    pub license_id: u64,
    pub owner: Address,
    pub terms_version: u32,
    pub terms_hash: BytesN<32>,
    pub price_paid: i128,
}

// ---------------------------------------------------------------- storage

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum DataKey {
    Config,
    WorkCount,
    LicenseCount,
    Work(u64),
    WorkByHash(Address, BytesN<32>),
    Terms(u64, u32),
    License(u64),
    LicenseKey(u64, Address, u32),
    WorkOfOwner(Address, u32),
    OwnerWorkCount(Address),
    LicenseOfBuyer(Address, u32),
    BuyerLicenseCount(Address),
    LicenseOfWork(u64, u32),
    WorkLicenseCount(u64),
}

fn bump_instance_ttl(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(TTL_THRESHOLD, TTL_EXTEND_TO);
}

fn bump_key(env: &Env, key: &DataKey) {
    env.storage()
        .persistent()
        .extend_ttl(key, TTL_THRESHOLD, TTL_EXTEND_TO);
}

fn put<V: soroban_sdk::IntoVal<Env, soroban_sdk::Val>>(env: &Env, key: &DataKey, v: &V) {
    env.storage().persistent().set(key, v);
    bump_key(env, key);
}

fn next_id(env: &Env, key: DataKey) -> u64 {
    let n: u64 = env.storage().instance().get(&key).unwrap_or(0);
    let n = n.checked_add(1).expect("counter overflow");
    env.storage().instance().set(&key, &n);
    n
}

fn load_work(env: &Env, work_id: u64) -> Result<Work, Error> {
    env.storage()
        .persistent()
        .get(&DataKey::Work(work_id))
        .ok_or(Error::WorkNotFound)
}

fn load_config(env: &Env) -> Config {
    env.storage().instance().get(&DataKey::Config).unwrap()
}

fn count_u32(env: &Env, key: &DataKey) -> u32 {
    env.storage().persistent().get(key).unwrap_or(0)
}

fn zero_hash(env: &Env) -> BytesN<32> {
    BytesN::from_array(env, &[0u8; 32])
}

/// Devuelve los ids guardados en las posiciones `start .. min(start+limit_eff, count)`.
fn page_ids(
    env: &Env,
    count: u32,
    start: u32,
    limit: u32,
    key_of: impl Fn(u32) -> DataKey,
) -> Vec<u64> {
    let mut out = Vec::new(env);
    let limit_eff = limit.min(MAX_PAGE);
    let end = start.saturating_add(limit_eff).min(count);
    let mut i = start;
    while i < end {
        if let Some(id) = env.storage().persistent().get::<DataKey, u64>(&key_of(i)) {
            out.push_back(id);
        }
        i += 1;
    }
    out
}

// --------------------------------------------------------------- contrato

#[contract]
pub struct LicenseRegistry;

#[contractimpl]
impl LicenseRegistry {
    pub fn __constructor(env: Env, admin: Option<Address>, payment_token: Address) {
        env.storage().instance().set(
            &DataKey::Config,
            &Config {
                admin,
                payment_token,
            },
        );
        env.storage().instance().set(&DataKey::WorkCount, &0u64);
        env.storage().instance().set(&DataKey::LicenseCount, &0u64);
        bump_instance_ttl(&env);
    }

    // ------------------------------------------------------- escritura

    pub fn register_work(
        env: Env,
        owner: Address,
        content_hash: BytesN<32>,
        title: String,
        description: String,
    ) -> Result<u64, Error> {
        owner.require_auth();
        if title.len() > MAX_TITLE
            || description.len() > MAX_DESCRIPTION
            || content_hash == zero_hash(&env)
        {
            return Err(Error::InvalidInput);
        }
        let by_hash = DataKey::WorkByHash(owner.clone(), content_hash.clone());
        if env.storage().persistent().has(&by_hash) {
            return Err(Error::DuplicateContent);
        }
        let id = next_id(&env, DataKey::WorkCount);
        let count_key = DataKey::OwnerWorkCount(owner.clone());
        let seq = count_u32(&env, &count_key);
        let work = Work {
            id,
            owner: owner.clone(),
            content_hash: content_hash.clone(),
            title,
            description,
            created_at: env.ledger().timestamp(),
            consent_declared_at: None,
            consent_ai_training_allowed: false,
            current_version: 0,
            active: true,
            owner_seq: seq,
        };
        put(&env, &DataKey::Work(id), &work);
        put(&env, &by_hash, &id);
        put(&env, &DataKey::WorkOfOwner(owner.clone(), seq), &id);
        put(
            &env,
            &count_key,
            &(seq.checked_add(1).expect("seq overflow")),
        );
        bump_instance_ttl(&env);
        WorkRegistered {
            owner,
            work_id: id,
            content_hash,
        }
        .publish(&env);
        Ok(id)
    }

    pub fn declare_consent(
        env: Env,
        owner: Address,
        work_id: u64,
        rights_declared: bool,
        ai_training_allowed: bool,
    ) -> Result<(), Error> {
        owner.require_auth();
        let mut work = load_work(&env, work_id)?;
        if work.owner != owner {
            return Err(Error::NotOwner);
        }
        if !rights_declared {
            return Err(Error::ConsentRequired);
        }
        work.consent_declared_at = Some(env.ledger().timestamp());
        work.consent_ai_training_allowed = ai_training_allowed;
        put(&env, &DataKey::Work(work_id), &work);
        bump_instance_ttl(&env);
        ConsentDeclared {
            work_id,
            owner,
            ai_training_allowed,
        }
        .publish(&env);
        Ok(())
    }

    pub fn publish_terms(
        env: Env,
        owner: Address,
        work_id: u64,
        expected_version: u32,
        terms_hash: BytesN<32>,
        price: i128,
        terms_uri: String,
    ) -> Result<u32, Error> {
        owner.require_auth();
        let mut work = load_work(&env, work_id)?;
        if work.owner != owner {
            return Err(Error::NotOwner);
        }
        let consent_declared_at = work.consent_declared_at.ok_or(Error::ConsentRequired)?;
        if price <= 0 {
            return Err(Error::InvalidPrice);
        }
        if terms_hash == zero_hash(&env) || terms_uri.len() > MAX_TERMS_URI {
            return Err(Error::InvalidInput);
        }
        if work.current_version >= MAX_VERSIONS {
            return Err(Error::TooManyVersions);
        }
        if expected_version != work.current_version + 1 {
            return Err(Error::StaleVersion);
        }
        let v = expected_version;
        let terms = TermsVersion {
            work_id,
            version: v,
            terms_hash: terms_hash.clone(),
            price,
            ai_training_allowed: work.consent_ai_training_allowed,
            consent_declared_at,
            terms_uri,
            published_at: env.ledger().timestamp(),
        };
        put(&env, &DataKey::Terms(work_id, v), &terms);
        work.current_version = v;
        put(&env, &DataKey::Work(work_id), &work);
        bump_instance_ttl(&env);
        TermsPublished {
            work_id,
            version: v,
            terms_hash,
            price,
        }
        .publish(&env);
        Ok(v)
    }

    pub fn purchase(
        env: Env,
        buyer: Address,
        work_id: u64,
        terms_version: u32,
        expected_price: i128,
        expected_terms_hash: BytesN<32>,
    ) -> Result<u64, Error> {
        buyer.require_auth();
        let work = load_work(&env, work_id)?;
        if work.current_version == 0 {
            return Err(Error::NotPublished);
        }
        if !work.active {
            return Err(Error::WorkInactive);
        }
        if buyer == work.owner {
            return Err(Error::SelfPurchase);
        }
        if terms_version != work.current_version {
            return Err(Error::VersionMismatch);
        }
        let terms_key = DataKey::Terms(work_id, terms_version);
        let terms: TermsVersion = env
            .storage()
            .persistent()
            .get(&terms_key)
            .ok_or(Error::VersionNotFound)?;
        if expected_price <= 0 || expected_price != terms.price {
            return Err(Error::PriceMismatch);
        }
        if expected_terms_hash != terms.terms_hash {
            return Err(Error::TermsHashMismatch);
        }
        let lkey = DataKey::LicenseKey(work_id, buyer.clone(), terms_version);
        if env.storage().persistent().has(&lkey) {
            return Err(Error::AlreadyLicensed);
        }

        // Efectos
        let license_id = next_id(&env, DataKey::LicenseCount);
        let bcount_key = DataKey::BuyerLicenseCount(buyer.clone());
        let wcount_key = DataKey::WorkLicenseCount(work_id);
        let bseq = count_u32(&env, &bcount_key);
        let wseq = count_u32(&env, &wcount_key);
        let license = License {
            id: license_id,
            work_id,
            buyer: buyer.clone(),
            owner: work.owner.clone(),
            terms_version,
            terms_hash: terms.terms_hash.clone(),
            price_paid: terms.price,
            ai_training_allowed: terms.ai_training_allowed,
            consent_declared_at: terms.consent_declared_at,
            purchased_at: env.ledger().timestamp(),
            ledger: env.ledger().sequence(),
            buyer_seq: bseq,
            work_seq: wseq,
        };
        put(&env, &DataKey::License(license_id), &license);
        put(&env, &lkey, &license_id);
        put(
            &env,
            &DataKey::LicenseOfBuyer(buyer.clone(), bseq),
            &license_id,
        );
        put(
            &env,
            &bcount_key,
            &(bseq.checked_add(1).expect("seq overflow")),
        );
        put(&env, &DataKey::LicenseOfWork(work_id, wseq), &license_id);
        put(
            &env,
            &wcount_key,
            &(wseq.checked_add(1).expect("seq overflow")),
        );
        bump_key(&env, &DataKey::Work(work_id));
        bump_key(&env, &terms_key);
        bump_instance_ttl(&env);
        LicensePurchased {
            work_id,
            buyer: buyer.clone(),
            license_id,
            owner: work.owner.clone(),
            terms_version,
            terms_hash: terms.terms_hash.clone(),
            price_paid: terms.price,
        }
        .publish(&env);

        // Interaccion final
        let config = load_config(&env);
        token::TokenClient::new(&env, &config.payment_token).transfer(
            &buyer,
            &work.owner,
            &terms.price,
        );
        Ok(license_id)
    }

    // ----------------------------------------------------- mantenimiento

    pub fn bump_instance(env: Env) {
        bump_instance_ttl(&env);
    }

    pub fn bump_work(env: Env, work_id: u64) -> Result<(), Error> {
        let work = load_work(&env, work_id)?;
        bump_key(&env, &DataKey::Work(work_id));
        bump_key(
            &env,
            &DataKey::WorkByHash(work.owner.clone(), work.content_hash.clone()),
        );
        let mut v = 1;
        while v <= work.current_version {
            bump_key(&env, &DataKey::Terms(work_id, v));
            v += 1;
        }
        bump_key(
            &env,
            &DataKey::WorkOfOwner(work.owner.clone(), work.owner_seq),
        );
        bump_key(&env, &DataKey::OwnerWorkCount(work.owner.clone()));
        let wc = DataKey::WorkLicenseCount(work_id);
        if env.storage().persistent().has(&wc) {
            bump_key(&env, &wc);
        }
        Ok(())
    }

    pub fn bump_license(env: Env, license_id: u64) -> Result<(), Error> {
        let l: License = env
            .storage()
            .persistent()
            .get(&DataKey::License(license_id))
            .ok_or(Error::LicenseNotFound)?;
        bump_key(&env, &DataKey::License(license_id));
        bump_key(
            &env,
            &DataKey::LicenseKey(l.work_id, l.buyer.clone(), l.terms_version),
        );
        bump_key(&env, &DataKey::LicenseOfBuyer(l.buyer.clone(), l.buyer_seq));
        bump_key(&env, &DataKey::LicenseOfWork(l.work_id, l.work_seq));
        bump_key(&env, &DataKey::BuyerLicenseCount(l.buyer.clone()));
        bump_key(&env, &DataKey::WorkLicenseCount(l.work_id));
        Ok(())
    }

    // --------------------------------------------------------- consultas

    pub fn get_work(env: Env, work_id: u64) -> Result<Work, Error> {
        load_work(&env, work_id)
    }

    pub fn get_terms(env: Env, work_id: u64, version: u32) -> Result<TermsVersion, Error> {
        let work = load_work(&env, work_id)?;
        if version == 0 || version > work.current_version {
            return Err(Error::VersionNotFound);
        }
        env.storage()
            .persistent()
            .get(&DataKey::Terms(work_id, version))
            .ok_or(Error::VersionNotFound)
    }

    pub fn get_listing(env: Env, work_id: u64) -> Result<Listing, Error> {
        let work = load_work(&env, work_id)?;
        if work.current_version == 0 {
            return Err(Error::NotPublished);
        }
        if !work.active {
            return Err(Error::WorkInactive);
        }
        let terms = env
            .storage()
            .persistent()
            .get(&DataKey::Terms(work_id, work.current_version))
            .ok_or(Error::VersionNotFound)?;
        Ok(Listing { work, terms })
    }

    pub fn list_listings(env: Env, start: u64, limit: u32) -> Vec<Listing> {
        let mut out = Vec::new(&env);
        let limit_eff = limit.min(MAX_PAGE);
        if limit_eff == 0 {
            return out;
        }
        let count: u64 = env
            .storage()
            .instance()
            .get(&DataKey::WorkCount)
            .unwrap_or(0);
        let first = if start == 0 { 1 } else { start };
        let last = first.saturating_add(limit_eff as u64 - 1).min(count);
        let mut id = first;
        while id <= last {
            if let Ok(l) = Self::get_listing(env.clone(), id) {
                out.push_back(l);
            }
            id += 1;
        }
        out
    }

    pub fn work_count(env: Env) -> u64 {
        env.storage()
            .instance()
            .get(&DataKey::WorkCount)
            .unwrap_or(0)
    }

    pub fn get_license(env: Env, license_id: u64) -> Result<License, Error> {
        env.storage()
            .persistent()
            .get(&DataKey::License(license_id))
            .ok_or(Error::LicenseNotFound)
    }

    pub fn find_license(env: Env, work_id: u64, buyer: Address, version: u32) -> Option<u64> {
        env.storage()
            .persistent()
            .get(&DataKey::LicenseKey(work_id, buyer, version))
    }

    pub fn works_of_owner(env: Env, owner: Address, start: u32, limit: u32) -> Vec<u64> {
        let count = count_u32(&env, &DataKey::OwnerWorkCount(owner.clone()));
        page_ids(&env, count, start, limit, |i| {
            DataKey::WorkOfOwner(owner.clone(), i)
        })
    }

    pub fn licenses_of_buyer(env: Env, buyer: Address, start: u32, limit: u32) -> Vec<u64> {
        let count = count_u32(&env, &DataKey::BuyerLicenseCount(buyer.clone()));
        page_ids(&env, count, start, limit, |i| {
            DataKey::LicenseOfBuyer(buyer.clone(), i)
        })
    }

    pub fn licenses_of_work(env: Env, work_id: u64, start: u32, limit: u32) -> Vec<u64> {
        let count = count_u32(&env, &DataKey::WorkLicenseCount(work_id));
        page_ids(&env, count, start, limit, |i| {
            DataKey::LicenseOfWork(work_id, i)
        })
    }

    pub fn owner_work_count(env: Env, owner: Address) -> u32 {
        count_u32(&env, &DataKey::OwnerWorkCount(owner))
    }

    pub fn buyer_license_count(env: Env, buyer: Address) -> u32 {
        count_u32(&env, &DataKey::BuyerLicenseCount(buyer))
    }

    pub fn work_license_count(env: Env, work_id: u64) -> u32 {
        count_u32(&env, &DataKey::WorkLicenseCount(work_id))
    }

    pub fn payment_token(env: Env) -> Address {
        load_config(&env).payment_token
    }

    pub fn admin(env: Env) -> Option<Address> {
        load_config(&env).admin
    }

    pub fn interface_version(_env: Env) -> u32 {
        INTERFACE_VERSION
    }
}

#[cfg(test)]
extern crate std;

#[cfg(test)]
mod test;
