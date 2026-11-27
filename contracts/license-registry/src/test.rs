#![cfg(test)]
//! Tests unitarios de LicenseRegistry v0.2. Mapa regla de integridad -> test en el reporte INC1-BC-01.

use super::*;
use soroban_sdk::{
    testutils::{
        storage::{Instance as _, Persistent as _},
        Address as _, AuthorizedFunction, Events as _, Ledger as _, MockAuth, MockAuthInvoke,
    },
    token::{StellarAssetClient, TokenClient},
    vec, Address, BytesN, Env, Event, IntoVal, String, Symbol,
};

const PRICE: i128 = 25_000_000; // 2.5 XLM en stroops
const START_LEDGER: u32 = 5_000;
const START_TS: u64 = 1_000_000;

struct T {
    env: Env,
    id: Address,
    sac_id: Address,
    owner: Address,
    buyer: Address,
}

impl T {
    /// Entorno funcional: `mock_all_auths` activo.
    fn new() -> Self {
        let t = Self::new_strict();
        t.env.mock_all_auths();
        t
    }

    /// Entorno sin ningun mock de auth: cada test de auth fija sus autorizaciones.
    fn new_strict() -> Self {
        let env = Env::default();
        // ledger y timestamp distintos de 0 para que las copias se verifiquen de verdad
        env.ledger().with_mut(|l| {
            l.sequence_number = START_LEDGER;
            l.timestamp = START_TS;
        });
        let admin = Address::generate(&env);
        let sac_id = env
            .register_stellar_asset_contract_v2(admin.clone())
            .address();
        let id = env.register(LicenseRegistry, (Some(admin), sac_id.clone()));
        let owner = Address::generate(&env);
        let buyer = Address::generate(&env);
        T {
            env,
            id,
            sac_id,
            owner,
            buyer,
        }
    }

    fn c(&self) -> LicenseRegistryClient<'_> {
        LicenseRegistryClient::new(&self.env, &self.id)
    }
    fn tok(&self) -> TokenClient<'_> {
        TokenClient::new(&self.env, &self.sac_id)
    }
    fn mint(&self, to: &Address, amount: i128) {
        StellarAssetClient::new(&self.env, &self.sac_id).mint(to, &amount);
    }
    fn bal(&self, a: &Address) -> i128 {
        self.tok().balance(a)
    }
    fn s(&self, v: &str) -> String {
        String::from_str(&self.env, v)
    }
    fn h(&self, n: u8) -> BytesN<32> {
        BytesN::from_array(&self.env, &[n; 32])
    }
    fn terms_hash(&self, v: u32) -> BytesN<32> {
        self.h(0xA0 + v as u8)
    }

    fn register_for(&self, owner: &Address, n: u8) -> u64 {
        self.c()
            .register_work(owner, &self.h(n), &self.s("Obra"), &self.s("Descripcion"))
    }
    fn register(&self, n: u8) -> u64 {
        self.register_for(&self.owner.clone(), n)
    }
    fn consent(&self, work: u64, ai: bool) {
        self.c().declare_consent(&self.owner, &work, &true, &ai);
    }
    fn publish(&self, work: u64, expected: u32, price: i128) -> u32 {
        self.c().publish_terms(
            &self.owner,
            &work,
            &expected,
            &self.terms_hash(expected),
            &price,
            &self.s(""),
        )
    }
    /// Obra registrada con consentimiento y v1 publicada al precio PRICE.
    fn listed(&self, n: u8) -> u64 {
        let w = self.register(n);
        self.consent(w, true);
        self.publish(w, 1, PRICE);
        w
    }
    fn buy(&self, buyer: &Address, work: u64, v: u32, price: i128) -> u64 {
        self.c()
            .purchase(buyer, &work, &v, &price, &self.terms_hash(v))
    }
}

fn ledger_advance(env: &Env, ledgers: u32) {
    env.ledger().with_mut(|l| l.sequence_number += ledgers);
}

// ============================================================ inicializacion

mod init {
    use super::*;

    #[test]
    fn constructor_stores_config_and_zero_counters() {
        let t = T::new();
        assert_eq!(t.c().payment_token(), t.sac_id);
        assert!(t.c().admin().is_some());
        assert_eq!(t.c().work_count(), 0);
        assert_eq!(t.c().interface_version(), 2);
        assert_eq!(INTERFACE_VERSION, 2);
    }

    #[test]
    fn constructor_accepts_no_admin() {
        let env = Env::default();
        let sac = Address::generate(&env);
        let id = env.register(LicenseRegistry, (None::<Address>, sac.clone()));
        let c = LicenseRegistryClient::new(&env, &id);
        assert_eq!(c.admin(), None);
        assert_eq!(c.payment_token(), sac);
    }

    #[test]
    fn constructor_cannot_be_called_again() {
        let t = T::new();
        let args = (None::<Address>, Address::generate(&t.env)).into_val(&t.env);
        let r = t.env.try_invoke_contract::<(), soroban_sdk::Error>(
            &t.id,
            &Symbol::new(&t.env, "__constructor"),
            args,
        );
        assert!(r.is_err(), "el constructor no debe poder reejecutarse");
        // la config original sigue intacta
        assert_eq!(t.c().payment_token(), t.sac_id);
    }
}

// ================================================================== registro

mod register {
    use super::*;

    #[test]
    fn valid_registration_stores_work_index_and_event() {
        let t = T::new();
        t.env.ledger().with_mut(|l| l.timestamp = 1_700_000_000);
        let id = t.register(1);
        assert_eq!(id, 1);
        let w = t.c().get_work(&id);
        assert_eq!(w.id, 1);
        assert_eq!(w.owner, t.owner);
        assert_eq!(w.content_hash, t.h(1));
        assert_eq!(w.created_at, 1_700_000_000);
        assert_eq!(w.consent_declared_at, None);
        assert!(!w.consent_ai_training_allowed);
        assert_eq!(w.current_version, 0);
        assert!(w.active);
        assert_eq!(w.owner_seq, 0);
        assert_eq!(t.c().work_count(), 1);
        assert_eq!(t.c().owner_work_count(&t.owner), 1);
        assert_eq!(t.c().works_of_owner(&t.owner, &0, &20), vec![&t.env, 1u64]);
        // el evento corresponde a la ultima invocacion exitosa; verificamos otra obra
        let id2 = t.register(2);
        assert_eq!(id2, 2);
        assert_eq!(
            t.env.events().all().filter_by_contract(&t.id),
            [WorkRegistered {
                owner: t.owner.clone(),
                work_id: 2,
                content_hash: t.h(2),
            }
            .to_xdr(&t.env, &t.id)]
        );
        assert_eq!(t.c().get_work(&2).owner_seq, 1);
    }

    #[test]
    fn invalid_inputs_rejected() {
        let t = T::new();
        let long_title = "x".repeat(101);
        let long_desc = "y".repeat(281);
        assert_eq!(
            t.c()
                .try_register_work(&t.owner, &t.h(1), &t.s(&long_title), &t.s("d"))
                .unwrap_err()
                .unwrap(),
            Error::InvalidInput
        );
        assert_eq!(
            t.c()
                .try_register_work(&t.owner, &t.h(1), &t.s("t"), &t.s(&long_desc))
                .unwrap_err()
                .unwrap(),
            Error::InvalidInput
        );
        assert_eq!(
            t.c()
                .try_register_work(&t.owner, &t.h(0), &t.s("t"), &t.s("d"))
                .unwrap_err()
                .unwrap(),
            Error::InvalidInput
        );
        assert_eq!(t.c().work_count(), 0);
        assert_eq!(t.c().owner_work_count(&t.owner), 0);
    }

    #[test]
    fn boundary_lengths_accepted() {
        let t = T::new();
        let title = "x".repeat(100);
        let desc = "y".repeat(280);
        let id = t
            .c()
            .register_work(&t.owner, &t.h(1), &t.s(&title), &t.s(&desc));
        assert_eq!(id, 1);
    }

    #[test]
    fn duplicate_content_same_owner_rejected_other_owner_allowed() {
        let t = T::new();
        t.register(7);
        let err = t
            .c()
            .try_register_work(&t.owner, &t.h(7), &t.s("a"), &t.s("b"))
            .unwrap_err()
            .unwrap();
        assert_eq!(err, Error::DuplicateContent);
        assert_eq!(t.c().work_count(), 1);
        let other = Address::generate(&t.env);
        assert_eq!(t.register_for(&other, 7), 2);
        assert_eq!(t.c().get_work(&2).owner_seq, 0);
    }

    #[test]
    fn get_work_not_found() {
        let t = T::new();
        assert_eq!(
            t.c().try_get_work(&1).unwrap_err().unwrap(),
            Error::WorkNotFound
        );
    }

    #[test]
    fn work_counter_overflow_is_rejected() {
        let t = T::new();
        t.env.as_contract(&t.id, || {
            t.env
                .storage()
                .instance()
                .set(&DataKey::WorkCount, &u64::MAX);
        });
        assert!(t
            .c()
            .try_register_work(&t.owner, &t.h(1), &t.s("t"), &t.s("d"))
            .is_err());
        assert_eq!(t.c().owner_work_count(&t.owner), 0);
    }
}

// ============================================================== consentimiento

mod consent {
    use super::*;

    #[test]
    fn declare_consent_by_owner_and_event() {
        let t = T::new();
        t.env.ledger().with_mut(|l| l.timestamp = 500);
        let w = t.register(1);
        t.consent(w, true);
        let events = t.env.events().all(); // solo la ultima invocacion
        let wk = t.c().get_work(&w);
        assert!(wk.consent_ai_training_allowed);
        assert_eq!(wk.consent_declared_at, Some(500));
        assert_eq!(
            events.filter_by_contract(&t.id),
            [ConsentDeclared {
                work_id: w,
                owner: t.owner.clone(),
                ai_training_allowed: true,
            }
            .to_xdr(&t.env, &t.id)]
        );
    }

    #[test]
    fn consent_is_repeatable() {
        let t = T::new();
        let w = t.register(1);
        t.consent(w, true);
        t.env.ledger().with_mut(|l| l.timestamp = 900);
        t.consent(w, false);
        let wk = t.c().get_work(&w);
        assert!(!wk.consent_ai_training_allowed);
        assert_eq!(wk.consent_declared_at, Some(900));
    }

    #[test]
    fn third_party_cannot_declare_consent() {
        let t = T::new();
        let w = t.register(1);
        let attacker = Address::generate(&t.env);
        let e = t
            .c()
            .try_declare_consent(&attacker, &w, &true, &true)
            .unwrap_err()
            .unwrap();
        assert_eq!(e, Error::NotOwner);
        assert_eq!(t.c().get_work(&w).consent_declared_at, None);
    }

    #[test]
    fn rights_not_declared_rejected() {
        let t = T::new();
        let w = t.register(1);
        let e = t
            .c()
            .try_declare_consent(&t.owner, &w, &false, &true)
            .unwrap_err()
            .unwrap();
        assert_eq!(e, Error::ConsentRequired);
        assert_eq!(t.c().get_work(&w).consent_declared_at, None);
    }

    #[test]
    fn rights_not_declared_preserves_previous_consent() {
        let t = T::new();
        t.env.ledger().with_mut(|l| l.timestamp = 111);
        let w = t.register(1);
        t.consent(w, true);
        t.env.ledger().with_mut(|l| l.timestamp = 222);
        let e = t
            .c()
            .try_declare_consent(&t.owner, &w, &false, &false)
            .unwrap_err()
            .unwrap();
        assert_eq!(e, Error::ConsentRequired);
        let wk = t.c().get_work(&w);
        assert_eq!(wk.consent_declared_at, Some(111));
        assert!(wk.consent_ai_training_allowed);
    }

    #[test]
    fn consent_unknown_work() {
        let t = T::new();
        let e = t
            .c()
            .try_declare_consent(&t.owner, &99, &true, &true)
            .unwrap_err()
            .unwrap();
        assert_eq!(e, Error::WorkNotFound);
    }
}

// ================================================================ publicacion

mod publish {
    use super::*;

    #[test]
    fn publish_v1_v2_with_snapshot_event_and_listing() {
        let t = T::new();
        t.env.ledger().with_mut(|l| l.timestamp = 100);
        let w = t.register(1);
        t.consent(w, true);
        t.env.ledger().with_mut(|l| l.timestamp = 200);
        assert_eq!(t.publish(w, 1, PRICE), 1);
        assert_eq!(
            t.env.events().all().filter_by_contract(&t.id),
            [TermsPublished {
                work_id: w,
                version: 1,
                terms_hash: t.terms_hash(1),
                price: PRICE,
            }
            .to_xdr(&t.env, &t.id)]
        );
        let v1 = t.c().get_terms(&w, &1);
        assert_eq!(v1.price, PRICE);
        assert!(v1.ai_training_allowed);
        assert_eq!(v1.consent_declared_at, 100);
        assert_eq!(v1.published_at, 200);
        assert_eq!(v1.terms_hash, t.terms_hash(1));
        // redeclarar consentimiento no altera v1 (inmutable); v2 refleja el nuevo
        t.consent(w, false);
        assert_eq!(t.publish(w, 2, PRICE * 2), 2);
        let v1b = t.c().get_terms(&w, &1);
        assert!(v1b.ai_training_allowed);
        assert_eq!(v1b.price, PRICE);
        let v2 = t.c().get_terms(&w, &2);
        assert!(!v2.ai_training_allowed);
        assert_eq!(v2.price, PRICE * 2);
        assert_eq!(t.c().get_work(&w).current_version, 2);
        let l = t.c().get_listing(&w);
        assert_eq!(l.terms.version, 2);
        assert_eq!(l.work.id, w);
    }

    #[test]
    fn only_owner_can_publish() {
        let t = T::new();
        let w = t.register(1);
        t.consent(w, true);
        let attacker = Address::generate(&t.env);
        let e = t
            .c()
            .try_publish_terms(&attacker, &w, &1, &t.terms_hash(1), &PRICE, &t.s(""))
            .unwrap_err()
            .unwrap();
        assert_eq!(e, Error::NotOwner);
        assert_eq!(t.c().get_work(&w).current_version, 0);
    }

    #[test]
    fn publish_requires_work_and_consent() {
        let t = T::new();
        let e = t
            .c()
            .try_publish_terms(&t.owner, &5, &1, &t.terms_hash(1), &PRICE, &t.s(""))
            .unwrap_err()
            .unwrap();
        assert_eq!(e, Error::WorkNotFound);
        let w = t.register(1);
        let e = t
            .c()
            .try_publish_terms(&t.owner, &w, &1, &t.terms_hash(1), &PRICE, &t.s(""))
            .unwrap_err()
            .unwrap();
        assert_eq!(e, Error::ConsentRequired);
    }

    #[test]
    fn price_must_be_positive() {
        let t = T::new();
        let w = t.register(1);
        t.consent(w, true);
        for p in [0i128, -1, i128::MIN] {
            let e = t
                .c()
                .try_publish_terms(&t.owner, &w, &1, &t.terms_hash(1), &p, &t.s(""))
                .unwrap_err()
                .unwrap();
            assert_eq!(e, Error::InvalidPrice);
        }
        // precio minimo valido (1 stroop) y maximo
        assert_eq!(
            t.c()
                .publish_terms(&t.owner, &w, &1, &t.terms_hash(1), &1, &t.s("")),
            1
        );
        assert_eq!(
            t.c()
                .publish_terms(&t.owner, &w, &2, &t.terms_hash(2), &i128::MAX, &t.s("")),
            2
        );
    }

    #[test]
    fn invalid_hash_and_uri_rejected() {
        let t = T::new();
        let w = t.register(1);
        t.consent(w, true);
        let e = t
            .c()
            .try_publish_terms(&t.owner, &w, &1, &t.h(0), &PRICE, &t.s(""))
            .unwrap_err()
            .unwrap();
        assert_eq!(e, Error::InvalidInput);
        let uri = "u".repeat(201);
        let e = t
            .c()
            .try_publish_terms(&t.owner, &w, &1, &t.terms_hash(1), &PRICE, &t.s(&uri))
            .unwrap_err()
            .unwrap();
        assert_eq!(e, Error::InvalidInput);
        let uri_ok = "u".repeat(200);
        t.c()
            .publish_terms(&t.owner, &w, &1, &t.terms_hash(1), &PRICE, &t.s(&uri_ok));
    }

    #[test]
    fn stale_version_rejected_and_does_not_consume_version() {
        let t = T::new();
        let w = t.register(1);
        t.consent(w, true);
        t.publish(w, 1, PRICE);
        // repetir con el mismo expected_version (doble clic)
        let e = t
            .c()
            .try_publish_terms(&t.owner, &w, &1, &t.terms_hash(9), &(PRICE * 3), &t.s(""))
            .unwrap_err()
            .unwrap();
        assert_eq!(e, Error::StaleVersion);
        // saltar versiones y 0
        for bad in [0u32, 3, 100] {
            let e = t
                .c()
                .try_publish_terms(&t.owner, &w, &bad, &t.terms_hash(9), &PRICE, &t.s(""))
                .unwrap_err()
                .unwrap();
            assert_eq!(e, Error::StaleVersion);
        }
        assert_eq!(t.c().get_work(&w).current_version, 1);
        // la v1 no fue reescrita
        assert_eq!(t.c().get_terms(&w, &1).price, PRICE);
        assert_eq!(t.c().get_terms(&w, &1).terms_hash, t.terms_hash(1));
        assert_eq!(t.publish(w, 2, PRICE), 2);
    }

    #[test]
    fn too_many_versions() {
        let t = T::new();
        let w = t.register(1);
        t.consent(w, true);
        for v in 1..=MAX_VERSIONS {
            assert_eq!(t.publish(w, v, PRICE), v);
        }
        let e = t
            .c()
            .try_publish_terms(
                &t.owner,
                &w,
                &(MAX_VERSIONS + 1),
                &t.h(0xEE),
                &PRICE,
                &t.s(""),
            )
            .unwrap_err()
            .unwrap();
        assert_eq!(e, Error::TooManyVersions);
        assert_eq!(t.c().get_work(&w).current_version, MAX_VERSIONS);
    }

    #[test]
    fn get_terms_bounds_and_listing_errors() {
        let t = T::new();
        let w = t.register(1);
        assert_eq!(
            t.c().try_get_terms(&99, &1).unwrap_err().unwrap(),
            Error::WorkNotFound
        );
        // sin publicar: version 1 no existe, listing = NotPublished
        assert_eq!(
            t.c().try_get_terms(&w, &1).unwrap_err().unwrap(),
            Error::VersionNotFound
        );
        assert_eq!(
            t.c().try_get_listing(&w).unwrap_err().unwrap(),
            Error::NotPublished
        );
        assert_eq!(
            t.c().try_get_listing(&99).unwrap_err().unwrap(),
            Error::WorkNotFound
        );
        t.consent(w, true);
        t.publish(w, 1, PRICE);
        assert_eq!(
            t.c().try_get_terms(&w, &0).unwrap_err().unwrap(),
            Error::VersionNotFound
        );
        assert_eq!(
            t.c().try_get_terms(&w, &2).unwrap_err().unwrap(),
            Error::VersionNotFound
        );
        assert_eq!(
            t.c().try_get_terms(&w, &u32::MAX).unwrap_err().unwrap(),
            Error::VersionNotFound
        );
    }
}

// ================================================================== compra

mod purchase {
    use super::*;

    fn assert_nothing_changed(t: &T, w: u64, buyer: &Address, buyer_bal: i128, owner_bal: i128) {
        assert_eq!(t.bal(buyer), buyer_bal);
        assert_eq!(t.bal(&t.owner), owner_bal);
        assert_eq!(t.c().work_license_count(&w), 0);
        assert_eq!(t.c().buyer_license_count(buyer), 0);
        assert_eq!(t.c().find_license(&w, buyer, &1), None);
        assert_eq!(
            t.c().try_get_license(&1).unwrap_err().unwrap(),
            Error::LicenseNotFound
        );
    }

    #[test]
    fn valid_purchase_pays_exact_amount_and_stores_license() {
        let t = T::new();
        t.env.ledger().with_mut(|l| l.timestamp = 1234);
        let w = t.listed(1);
        t.env.ledger().with_mut(|l| {
            l.timestamp = 5678;
            l.sequence_number = 6_000;
        });
        t.mint(&t.buyer, PRICE + 7);
        let owner_before = t.bal(&t.owner);
        let buyer_before = t.bal(&t.buyer);
        let lid = t.buy(&t.buyer.clone(), w, 1, PRICE);
        let events = t.env.events().all(); // solo la ultima invocacion
        assert_eq!(lid, 1);
        assert_eq!(t.bal(&t.buyer), buyer_before - PRICE);
        assert_eq!(t.bal(&t.owner), owner_before + PRICE);
        assert_eq!(t.bal(&t.id), 0); // el contrato nunca retiene fondos

        // eventos de la compra: el del registro y (de otro contrato) el transfer del SAC
        assert_eq!(
            events.filter_by_contract(&t.id),
            [LicensePurchased {
                work_id: w,
                buyer: t.buyer.clone(),
                license_id: 1,
                owner: t.owner.clone(),
                terms_version: 1,
                terms_hash: t.terms_hash(1),
                price_paid: PRICE,
            }
            .to_xdr(&t.env, &t.id)]
        );
        assert!(!events.filter_by_contract(&t.sac_id).events().is_empty());

        let l = t.c().get_license(&lid);
        assert_eq!(l.id, 1);
        assert_eq!(l.work_id, w);
        assert_eq!(l.buyer, t.buyer);
        assert_eq!(l.owner, t.owner);
        assert_eq!(l.terms_version, 1);
        assert_eq!(l.terms_hash, t.terms_hash(1));
        assert_eq!(l.price_paid, PRICE);
        assert!(l.ai_training_allowed);
        assert_eq!(l.purchased_at, 5678);
        assert_eq!(l.ledger, 6_000);
        assert_eq!(l.consent_declared_at, 1234);
        assert_eq!((l.buyer_seq, l.work_seq), (0, 0));
        assert_eq!(t.c().find_license(&w, &t.buyer, &1), Some(1));
        assert_eq!(
            t.c().licenses_of_buyer(&t.buyer, &0, &20),
            vec![&t.env, 1u64]
        );
        assert_eq!(t.c().licenses_of_work(&w, &0, &20), vec![&t.env, 1u64]);
        assert_eq!(t.c().buyer_license_count(&t.buyer), 1);
        assert_eq!(t.c().work_license_count(&w), 1);
    }

    #[test]
    fn auth_subject_is_buyer_with_transfer_sub_invocation() {
        let t = T::new();
        let w = t.listed(1);
        t.mint(&t.buyer, PRICE);
        t.buy(&t.buyer.clone(), w, 1, PRICE);
        let auths = t.env.auths();
        assert_eq!(auths.len(), 1);
        assert_eq!(auths[0].0, t.buyer);
        let args = (&t.buyer, w, 1u32, PRICE, &t.terms_hash(1)).into_val(&t.env);
        assert_eq!(
            auths[0].1.function,
            AuthorizedFunction::Contract((t.id.clone(), Symbol::new(&t.env, "purchase"), args))
        );
        assert_eq!(auths[0].1.sub_invocations.len(), 1);
        let sub = &auths[0].1.sub_invocations[0];
        let sub_args = (&t.buyer, &t.owner, PRICE).into_val(&t.env);
        assert_eq!(
            sub.function,
            AuthorizedFunction::Contract((
                t.sac_id.clone(),
                Symbol::new(&t.env, "transfer"),
                sub_args
            ))
        );
    }

    #[test]
    fn insufficient_funds_fails_without_license_or_balance_change() {
        let t = T::new();
        let w = t.listed(1);
        t.mint(&t.buyer, PRICE - 1);
        let owner_before = t.bal(&t.owner);
        let r = t
            .c()
            .try_purchase(&t.buyer, &w, &1, &PRICE, &t.terms_hash(1));
        assert!(r.is_err());
        assert_nothing_changed(&t, w, &t.buyer, PRICE - 1, owner_before);
        // una invocacion fallida no deja eventos
        assert!(t.env.events().all().events().is_empty());
    }

    #[test]
    fn insufficient_funds_error_code_observed_in_test_env() {
        // [H] §8.5: codigo del SAC por balance insuficiente. Es una OBSERVACION del
        // test env (SDK 30.0.0), no una verdad de red: se imprime y solo se exige que falle.
        let t = T::new();
        let w = t.listed(1);
        t.mint(&t.buyer, 1);
        let direct = t.tok().try_transfer(&t.buyer, &t.owner, &PRICE);
        let direct_err = direct.unwrap_err();
        std::eprintln!(
            "OBSERVADO test env: SAC transfer sin fondos -> {:?}",
            direct_err
        );
        let via = t
            .c()
            .try_purchase(&t.buyer, &w, &1, &PRICE, &t.terms_hash(1))
            .unwrap_err();
        std::eprintln!("OBSERVADO test env: purchase sin fondos -> {:?}", via);
        assert_eq!(t.c().work_license_count(&w), 0);
    }

    #[test]
    fn failed_purchase_leaves_counters_aligned_for_next_one() {
        let t = T::new();
        let w = t.listed(1);
        t.mint(&t.buyer, PRICE - 1);
        assert!(t
            .c()
            .try_purchase(&t.buyer, &w, &1, &PRICE, &t.terms_hash(1))
            .is_err());
        t.mint(&t.buyer, 1);
        let lid = t.buy(&t.buyer.clone(), w, 1, PRICE);
        assert_eq!(lid, 1);
        let l = t.c().get_license(&lid);
        assert_eq!((l.buyer_seq, l.work_seq), (0, 0));
        assert_eq!(t.bal(&t.buyer), 0);
    }

    #[test]
    fn wrong_price_version_hash_rejected_without_charge() {
        let t = T::new();
        let w = t.listed(1);
        t.mint(&t.buyer, PRICE * 10);
        let owner_before = t.bal(&t.owner);
        let bal = t.bal(&t.buyer);
        let c = t.c();
        for p in [PRICE - 1, PRICE + 1, 0, -1, -PRICE] {
            let e = c
                .try_purchase(&t.buyer, &w, &1, &p, &t.terms_hash(1))
                .unwrap_err()
                .unwrap();
            assert_eq!(e, Error::PriceMismatch);
        }
        for v in [0u32, 2, u32::MAX] {
            let e = c
                .try_purchase(&t.buyer, &w, &v, &PRICE, &t.terms_hash(1))
                .unwrap_err()
                .unwrap();
            assert_eq!(e, Error::VersionMismatch);
        }
        let e = c
            .try_purchase(&t.buyer, &w, &1, &PRICE, &t.h(0x55))
            .unwrap_err()
            .unwrap();
        assert_eq!(e, Error::TermsHashMismatch);
        assert_nothing_changed(&t, w, &t.buyer, bal, owner_before);
    }

    #[test]
    fn new_version_after_buyer_accepted_v1_gives_version_mismatch() {
        // US-13 / regla 3
        let t = T::new();
        let w = t.listed(1);
        t.mint(&t.buyer, PRICE * 10);
        t.publish(w, 2, PRICE * 2);
        let bal = t.bal(&t.buyer);
        let e = t
            .c()
            .try_purchase(&t.buyer, &w, &1, &PRICE, &t.terms_hash(1))
            .unwrap_err()
            .unwrap();
        assert_eq!(e, Error::VersionMismatch);
        assert_eq!(t.bal(&t.buyer), bal);
        assert_eq!(t.c().work_license_count(&w), 0);
        // con v2 y su precio, funciona
        assert_eq!(t.buy(&t.buyer.clone(), w, 2, PRICE * 2), 1);
    }

    #[test]
    fn duplicate_purchase_rejected_but_new_version_allowed() {
        let t = T::new();
        let w = t.listed(1);
        t.mint(&t.buyer, PRICE * 10);
        assert_eq!(t.buy(&t.buyer.clone(), w, 1, PRICE), 1);
        let bal = t.bal(&t.buyer);
        let e = t
            .c()
            .try_purchase(&t.buyer, &w, &1, &PRICE, &t.terms_hash(1))
            .unwrap_err()
            .unwrap();
        assert_eq!(e, Error::AlreadyLicensed);
        assert_eq!(t.bal(&t.buyer), bal);
        assert_eq!(t.c().buyer_license_count(&t.buyer), 1);
        // otra version: licencia distinta y legitima
        t.publish(w, 2, PRICE * 2);
        assert_eq!(t.buy(&t.buyer.clone(), w, 2, PRICE * 2), 2);
        assert_eq!(t.c().buyer_license_count(&t.buyer), 2);
        assert_eq!(t.c().work_license_count(&w), 2);
        let l2 = t.c().get_license(&2);
        assert_eq!((l2.buyer_seq, l2.work_seq), (1, 1));
        // otro comprador, misma version: permitido
        let other = Address::generate(&t.env);
        t.mint(&other, PRICE * 2);
        assert_eq!(t.buy(&other, w, 2, PRICE * 2), 3);
        assert_eq!(t.c().get_license(&3).work_seq, 2);
        assert_eq!(t.c().get_license(&3).buyer_seq, 0);
    }

    #[test]
    fn self_purchase_not_published_and_unknown_work() {
        let t = T::new();
        t.mint(&t.owner, PRICE);
        t.mint(&t.buyer, PRICE);
        let w = t.register(1);
        // sin publicar
        let e = t
            .c()
            .try_purchase(&t.buyer, &w, &1, &PRICE, &t.terms_hash(1))
            .unwrap_err()
            .unwrap();
        assert_eq!(e, Error::NotPublished);
        t.consent(w, true);
        t.publish(w, 1, PRICE);
        let e = t
            .c()
            .try_purchase(&t.owner, &w, &1, &PRICE, &t.terms_hash(1))
            .unwrap_err()
            .unwrap();
        assert_eq!(e, Error::SelfPurchase);
        let e = t
            .c()
            .try_purchase(&t.buyer, &42, &1, &PRICE, &t.terms_hash(1))
            .unwrap_err()
            .unwrap();
        assert_eq!(e, Error::WorkNotFound);
        assert_eq!(t.bal(&t.owner), PRICE);
        assert_eq!(t.bal(&t.buyer), PRICE);
    }

    #[test]
    fn previous_licenses_immutable_after_new_version() {
        // regla 4 y 6
        let t = T::new();
        let w = t.listed(1);
        t.mint(&t.buyer, PRICE);
        let lid = t.buy(&t.buyer.clone(), w, 1, PRICE);
        let before = t.c().get_license(&lid);
        t.consent(w, false);
        t.publish(w, 2, PRICE * 5);
        let after = t.c().get_license(&lid);
        assert_eq!(before.terms_version, after.terms_version);
        assert_eq!(after.terms_version, 1);
        assert_eq!(after.terms_hash, t.terms_hash(1));
        assert_eq!(after.price_paid, PRICE);
        assert!(after.ai_training_allowed);
        assert_eq!(before.consent_declared_at, after.consent_declared_at);
        assert_eq!(t.c().find_license(&w, &t.buyer, &1), Some(lid));
        // Terms v1 intacta
        assert_eq!(t.c().get_terms(&w, &1).price, PRICE);
    }

    #[test]
    fn license_copies_ai_flag_of_accepted_version() {
        let t = T::new();
        let w = t.register(1);
        t.consent(w, false);
        t.publish(w, 1, PRICE);
        t.mint(&t.buyer, PRICE);
        let lid = t.buy(&t.buyer.clone(), w, 1, PRICE);
        assert!(!t.c().get_license(&lid).ai_training_allowed);
    }

    #[test]
    fn data_model_invariants_hold_after_several_purchases() {
        let t = T::new();
        let w1 = t.listed(1);
        let w2 = t.listed(2);
        let b2 = Address::generate(&t.env);
        t.mint(&t.buyer, PRICE * 4);
        t.mint(&b2, PRICE * 4);
        t.buy(&t.buyer.clone(), w1, 1, PRICE);
        t.buy(&t.buyer.clone(), w2, 1, PRICE);
        t.buy(&b2, w1, 1, PRICE);
        t.buy(&b2, w2, 1, PRICE);
        assert_eq!(t.c().buyer_license_count(&t.buyer), 2);
        assert_eq!(t.c().buyer_license_count(&b2), 2);
        assert_eq!(t.c().work_license_count(&w1), 2);
        assert_eq!(t.c().work_license_count(&w2), 2);
        t.env.as_contract(&t.id, || {
            let total: u64 = t
                .env
                .storage()
                .instance()
                .get(&DataKey::LicenseCount)
                .unwrap();
            assert_eq!(total, 4);
            let p = t.env.storage().persistent();
            for lid in 1..=total {
                let l: License = p.get(&DataKey::License(lid)).unwrap();
                assert_eq!(l.price_paid, PRICE);
                assert!(l.price_paid > 0);
                let k: u64 = p
                    .get(&DataKey::LicenseKey(
                        l.work_id,
                        l.buyer.clone(),
                        l.terms_version,
                    ))
                    .unwrap();
                assert_eq!(k, lid);
                let ob: u64 = p
                    .get(&DataKey::LicenseOfBuyer(l.buyer.clone(), l.buyer_seq))
                    .unwrap();
                assert_eq!(ob, lid);
                let ow: u64 = p
                    .get(&DataKey::LicenseOfWork(l.work_id, l.work_seq))
                    .unwrap();
                assert_eq!(ow, lid);
            }
        });
        // Work.owner_seq apunta al indice del titular
        for w in [w1, w2] {
            let work = t.c().get_work(&w);
            let ids = t.c().works_of_owner(&t.owner, &work.owner_seq, &1);
            assert_eq!(ids, vec![&t.env, w]);
        }
        assert_eq!(t.bal(&t.owner), PRICE * 4);
    }
}

// ============================================================ autorizaciones

mod auth {
    //! Autorizacion sin `mock_all_auths`. Cada rechazo se afirma como el error EXACTO que el
    //! test env (SDK 30.0.0) devuelve en una falla de auth: `Error(Context, InvalidAction)`
    //! (OBSERVADO; el host registra el evento de diagnostico de auth, pero el error final
    //! es de tipo Context). Es distinto de cualquier contract error (`Error(Contract, #n)`),
    //! y cada test comprueba ademas que el estado y los saldos no cambiaron.
    use super::*;
    use soroban_sdk::{
        contract, contractimpl,
        xdr::{ScErrorCode, ScErrorType},
        MuxedAddress, TryFromVal, Val,
    };

    fn auth_error() -> soroban_sdk::Error {
        soroban_sdk::Error::from_type_and_code(ScErrorType::Context, ScErrorCode::InvalidAction)
    }

    /// Invocacion cruda con E = soroban_sdk::Error: conserva el tipo del error del host.
    fn raw<R: TryFromVal<Env, Val>>(
        t: &T,
        f: &str,
        args: soroban_sdk::Vec<Val>,
    ) -> Result<R, soroban_sdk::Error> {
        match t.env.try_invoke_contract::<R, soroban_sdk::Error>(
            &t.id,
            &Symbol::new(&t.env, f),
            args,
        ) {
            Ok(Ok(v)) => Ok(v),
            Err(Ok(e)) => Err(e),
            _ => panic!("forma inesperada del resultado de la invocacion"),
        }
    }

    fn purchase_raw(
        t: &T,
        buyer: &Address,
        work: u64,
        price: i128,
    ) -> Result<u64, soroban_sdk::Error> {
        raw(
            t,
            "purchase",
            (buyer, work, 1u32, price, &t.terms_hash(1)).into_val(&t.env),
        )
    }

    /// Fija como unica auth la del `signer`: raiz `purchase(buyer, work, 1, PRICE, th1)` y,
    /// si `with_sub`, sub-invocacion `transfer(buyer, to, amt)` del SAC.
    #[allow(clippy::too_many_arguments)]
    fn mock_purchase(
        t: &T,
        signer: &Address,
        buyer: &Address,
        work: u64,
        to: &Address,
        amt: i128,
        with_sub: bool,
    ) {
        let sub = [MockAuthInvoke {
            contract: &t.sac_id,
            fn_name: "transfer",
            args: (buyer, to, amt).into_val(&t.env),
            sub_invokes: &[],
        }];
        t.env.mock_auths(&[MockAuth {
            address: signer,
            invoke: &MockAuthInvoke {
                contract: &t.id,
                fn_name: "purchase",
                args: (buyer, work, 1u32, PRICE, &t.terms_hash(1)).into_val(&t.env),
                sub_invokes: if with_sub { &sub } else { &[] },
            },
        }]);
    }

    /// Dos obras listadas (1 y 2) y comprador con saldo para dos compras.
    fn ready() -> (T, u64) {
        let t = T::new();
        let w = t.listed(1);
        t.listed(2);
        t.mint(&t.buyer, PRICE * 2);
        (t, w)
    }

    fn nothing_bought(t: &T, w: u64) {
        assert_eq!(t.c().work_license_count(&w), 0);
        assert_eq!(t.c().buyer_license_count(&t.buyer), 0);
        assert_eq!(t.bal(&t.buyer), PRICE * 2);
        assert_eq!(t.bal(&t.owner), 0);
    }

    #[test]
    fn purchase_without_any_auth_is_rejected_with_auth_error() {
        let (t, w) = ready();
        t.env.mock_auths(&[]);
        assert_eq!(purchase_raw(&t, &t.buyer, w, PRICE), Err(auth_error()));
        nothing_bought(&t, w);
    }

    #[test]
    fn purchase_with_exact_tree_including_sac_transfer_succeeds() {
        // confirma la cadena de auth buyer -> SAC sin mock_all_auths [H §8.5]
        let (t, w) = ready();
        mock_purchase(&t, &t.buyer, &t.buyer, w, &t.owner, PRICE, true);
        let r = purchase_raw(&t, &t.buyer, w, PRICE);
        let auths = t.env.auths(); // solo la ultima invocacion
        assert_eq!(r, Ok(1));
        assert_eq!(t.bal(&t.buyer), PRICE);
        assert_eq!(t.bal(&t.owner), PRICE);
        // el unico sujeto autorizado fue el comprador
        assert_eq!(auths.len(), 1);
        assert_eq!(auths[0].0, t.buyer);
    }

    #[test]
    fn purchase_without_sac_sub_invocation_auth_is_rejected() {
        // auth solo de la raiz: el transfer del SAC no queda cubierto
        let (t, w) = ready();
        mock_purchase(&t, &t.buyer, &t.buyer, w, &t.owner, PRICE, false);
        assert_eq!(purchase_raw(&t, &t.buyer, w, PRICE), Err(auth_error()));
        nothing_bought(&t, w);
    }

    #[test]
    fn purchase_signed_by_someone_else_is_rejected() {
        // TC-27(a): arbol exacto y valido, pero firmado por X y no por el comprador
        let (t, w) = ready();
        let attacker = Address::generate(&t.env);
        mock_purchase(&t, &attacker, &t.buyer, w, &t.owner, PRICE, true);
        assert_eq!(purchase_raw(&t, &t.buyer, w, PRICE), Err(auth_error()));
        nothing_bought(&t, w);
    }

    #[test]
    fn purchase_signed_only_by_owner_is_rejected() {
        let (t, w) = ready();
        mock_purchase(&t, &t.owner, &t.buyer, w, &t.owner, PRICE, true);
        assert_eq!(purchase_raw(&t, &t.buyer, w, PRICE), Err(auth_error()));
        nothing_bought(&t, w);
    }

    #[test]
    fn purchase_auth_bound_to_work_id() {
        // TC-27(c) limpio: el comprador firma la obra 1 y la tx invoca la obra 2.
        // La obra 2 tiene mismo precio, version y hash, asi que solo la auth la distingue.
        let (t, _) = ready();
        mock_purchase(&t, &t.buyer, &t.buyer, 1, &t.owner, PRICE, true);
        assert_eq!(purchase_raw(&t, &t.buyer, 2, PRICE), Err(auth_error()));
        assert_eq!(t.c().work_license_count(&2), 0);
        assert_eq!(t.c().work_license_count(&1), 0);
        assert_eq!(t.bal(&t.buyer), PRICE * 2);
        assert_eq!(t.bal(&t.owner), 0);
        // control: la firma sirve para la obra 1
        mock_purchase(&t, &t.buyer, &t.buyer, 1, &t.owner, PRICE, true);
        assert_eq!(purchase_raw(&t, &t.buyer, 1, PRICE), Ok(1));
    }

    #[test]
    fn purchase_auth_bound_to_expected_price() {
        // la firma cubre el expected_price aceptado
        let (t, w) = ready();
        mock_purchase(&t, &t.buyer, &t.buyer, w, &t.owner, PRICE, true);
        // la auth se exige antes que cualquier validacion: el error es de auth, no PriceMismatch
        assert_eq!(purchase_raw(&t, &t.buyer, w, PRICE + 1), Err(auth_error()));
        nothing_bought(&t, w);
    }

    #[test]
    fn transfer_destination_and_amount_are_covered_by_buyer_auth() {
        // TC-125 (C2, C4): el arbol del comprador cubre purchase correcto pero un
        // transfer con otro destino / otro monto: el cobro real no queda autorizado.
        let (t, w) = ready();
        let x = Address::generate(&t.env);
        for (to, amt) in [
            (x.clone(), PRICE),
            (t.owner.clone(), PRICE - 1),
            (t.owner.clone(), PRICE + 1),
        ] {
            mock_purchase(&t, &t.buyer, &t.buyer, w, &to, amt, true);
            assert_eq!(purchase_raw(&t, &t.buyer, w, PRICE), Err(auth_error()));
            nothing_bought(&t, w);
            assert_eq!(t.bal(&x), 0);
        }
        // la correcta pasa y cobra exactamente PRICE al titular
        mock_purchase(&t, &t.buyer, &t.buyer, w, &t.owner, PRICE, true);
        assert_eq!(purchase_raw(&t, &t.buyer, w, PRICE), Ok(1));
        assert_eq!(t.bal(&t.buyer), PRICE);
        assert_eq!(t.bal(&t.owner), PRICE);
        assert_eq!(t.bal(&x), 0);
    }

    // --- token permisivo: aisla el require_auth del propio contrato ----------------

    /// Token que NO exige auth en `transfer`. Con el, el unico control de auth del
    /// comprador que queda es el `buyer.require_auth()` de `purchase`.
    #[contract]
    pub struct OpenToken;

    #[contractimpl]
    impl OpenToken {
        pub fn transfer(_env: Env, _from: Address, _to: MuxedAddress, _amount: i128) {}
    }

    fn open_token_setup() -> (T, u64) {
        let env = Env::default();
        env.ledger().with_mut(|l| {
            l.sequence_number = START_LEDGER;
            l.timestamp = START_TS;
        });
        let token = env.register(OpenToken, ());
        let id = env.register(LicenseRegistry, (None::<Address>, token.clone()));
        let owner = Address::generate(&env);
        let buyer = Address::generate(&env);
        let t = T {
            env,
            id,
            sac_id: token,
            owner,
            buyer,
        };
        t.env.mock_all_auths();
        let w = t.listed(1);
        (t, w)
    }

    #[test]
    fn purchase_requires_buyer_auth_by_itself_even_if_token_does_not() {
        // Detecta la ausencia de `buyer.require_auth()` en purchase: el token no
        // exige nada, asi que sin ese control cualquiera podria "comprar" por otro.
        let (t, w) = open_token_setup();
        let args = || -> soroban_sdk::Vec<Val> {
            (&t.buyer, w, 1u32, PRICE, &t.terms_hash(1)).into_val(&t.env)
        };
        // (a) sin ninguna auth
        t.env.mock_auths(&[]);
        assert_eq!(raw::<u64>(&t, "purchase", args()), Err(auth_error()));
        // (b) auth de un tercero con el arbol de purchase exacto
        let attacker = Address::generate(&t.env);
        t.env.mock_auths(&[MockAuth {
            address: &attacker,
            invoke: &MockAuthInvoke {
                contract: &t.id,
                fn_name: "purchase",
                args: args(),
                sub_invokes: &[],
            },
        }]);
        assert_eq!(raw::<u64>(&t, "purchase", args()), Err(auth_error()));
        // (c) auth del titular
        t.env.mock_auths(&[MockAuth {
            address: &t.owner,
            invoke: &MockAuthInvoke {
                contract: &t.id,
                fn_name: "purchase",
                args: args(),
                sub_invokes: &[],
            },
        }]);
        assert_eq!(raw::<u64>(&t, "purchase", args()), Err(auth_error()));
        assert_eq!(t.c().work_license_count(&w), 0);
        assert_eq!(t.c().buyer_license_count(&t.buyer), 0);
        // (d) control: con la auth del comprador, la compra pasa
        t.env.mock_auths(&[MockAuth {
            address: &t.buyer,
            invoke: &MockAuthInvoke {
                contract: &t.id,
                fn_name: "purchase",
                args: args(),
                sub_invokes: &[],
            },
        }]);
        assert_eq!(raw::<u64>(&t, "purchase", args()), Ok(1));
    }

    // --- operaciones del titular ----------------------------------------------------

    fn owner_tree<'a>(
        t: &'a T,
        signer: &'a Address,
        f: &'a str,
        args: soroban_sdk::Vec<Val>,
    ) -> MockAuth<'a> {
        // el MockAuthInvoke se aloja con Box::leak: es codigo de test y evita lifetimes cruzados
        let invoke: &'a MockAuthInvoke<'a> =
            std::boxed::Box::leak(std::boxed::Box::new(MockAuthInvoke {
                contract: &t.id,
                fn_name: f,
                args,
                sub_invokes: &[],
            }));
        MockAuth {
            address: signer,
            invoke,
        }
    }

    #[test]
    fn register_work_requires_exact_owner_auth() {
        let t = T::new();
        let attacker = Address::generate(&t.env);
        let args = || -> soroban_sdk::Vec<Val> {
            (&t.owner, &t.h(9), &t.s("t"), &t.s("d")).into_val(&t.env)
        };
        t.env.mock_auths(&[]);
        assert_eq!(raw::<u64>(&t, "register_work", args()), Err(auth_error()));
        t.env
            .mock_auths(&[owner_tree(&t, &attacker, "register_work", args())]);
        assert_eq!(raw::<u64>(&t, "register_work", args()), Err(auth_error()));
        assert_eq!(t.c().work_count(), 0);
        t.env
            .mock_auths(&[owner_tree(&t, &t.owner, "register_work", args())]);
        assert_eq!(raw::<u64>(&t, "register_work", args()), Ok(1));
        let auths = t.env.auths();
        assert_eq!(auths.len(), 1);
        assert_eq!(auths[0].0, t.owner);
    }

    #[test]
    fn publish_terms_requires_exact_owner_auth() {
        let t = T::new();
        let w = t.register(1);
        t.consent(w, true);
        let attacker = Address::generate(&t.env);
        let args = || -> soroban_sdk::Vec<Val> {
            (&t.owner, w, 1u32, &t.terms_hash(1), PRICE, &t.s("")).into_val(&t.env)
        };
        t.env.mock_auths(&[]);
        assert_eq!(raw::<u32>(&t, "publish_terms", args()), Err(auth_error()));
        t.env
            .mock_auths(&[owner_tree(&t, &attacker, "publish_terms", args())]);
        assert_eq!(raw::<u32>(&t, "publish_terms", args()), Err(auth_error()));
        assert_eq!(t.c().get_work(&w).current_version, 0);
        t.env
            .mock_auths(&[owner_tree(&t, &t.owner, "publish_terms", args())]);
        assert_eq!(raw::<u32>(&t, "publish_terms", args()), Ok(1));
        let auths = t.env.auths();
        assert_eq!(auths.len(), 1);
        assert_eq!(auths[0].0, t.owner);
    }

    #[test]
    fn declare_consent_requires_exact_owner_auth() {
        let t = T::new();
        let w = t.register(1);
        let attacker = Address::generate(&t.env);
        let args = || -> soroban_sdk::Vec<Val> { (&t.owner, w, true, true).into_val(&t.env) };
        t.env.mock_auths(&[]);
        assert_eq!(raw::<()>(&t, "declare_consent", args()), Err(auth_error()));
        t.env
            .mock_auths(&[owner_tree(&t, &attacker, "declare_consent", args())]);
        assert_eq!(raw::<()>(&t, "declare_consent", args()), Err(auth_error()));
        assert_eq!(t.c().get_work(&w).consent_declared_at, None);
        t.env
            .mock_auths(&[owner_tree(&t, &t.owner, "declare_consent", args())]);
        assert_eq!(raw::<()>(&t, "declare_consent", args()), Ok(()));
        let auths = t.env.auths();
        assert_eq!(auths.len(), 1);
        assert_eq!(auths[0].0, t.owner);
        assert!(t.c().get_work(&w).consent_declared_at.is_some());
    }

    // --- replay (C8) ----------------------------------------------------------------

    #[test]
    fn replay_with_identical_auth_is_rejected_without_second_charge() {
        let (t, w) = ready();
        mock_purchase(&t, &t.buyer, &t.buyer, w, &t.owner, PRICE, true);
        assert_eq!(purchase_raw(&t, &t.buyer, w, PRICE), Ok(1));
        let (bb, ob) = (t.bal(&t.buyer), t.bal(&t.owner));
        // (1) misma auth reinstalada: la auth pasa, la compra la frena AlreadyLicensed
        mock_purchase(&t, &t.buyer, &t.buyer, w, &t.owner, PRICE, true);
        let r = purchase_raw(&t, &t.buyer, w, PRICE);
        assert_eq!(
            r,
            Err(soroban_sdk::Error::from_contract_error(
                Error::AlreadyLicensed as u32
            ))
        );
        // (2) sin reinstalar la auth: las entradas mock ya fueron consumidas -> falla de auth
        let r2 = purchase_raw(&t, &t.buyer, w, PRICE);
        std::eprintln!("OBSERVADO test env: replay sin reinstalar auth -> {:?}", r2);
        assert!(r2.is_err());
        assert_eq!(t.bal(&t.buyer), bb);
        assert_eq!(t.bal(&t.owner), ob);
        assert_eq!(t.c().work_license_count(&w), 1);
        assert_eq!(t.c().buyer_license_count(&t.buyer), 1);
    }

    #[test]
    fn bump_and_queries_need_no_auth() {
        let t = T::new();
        let w = t.listed(1);
        t.env.mock_auths(&[]);
        let c = t.c();
        c.bump_instance();
        c.bump_work(&w);
        assert_eq!(c.work_count(), 1);
    }
}

// ===================================================================== TTL

mod ttl {
    use super::*;

    fn ttl_of(t: &T, key: DataKey) -> u32 {
        t.env
            .as_contract(&t.id, || t.env.storage().persistent().get_ttl(&key))
    }
    fn instance_ttl(t: &T) -> u32 {
        t.env
            .as_contract(&t.id, || t.env.storage().instance().get_ttl())
    }

    #[test]
    fn ttl_constants_match_policy() {
        assert_eq!(DAY, 17_280);
        assert_eq!(TTL_THRESHOLD, 518_400);
        assert_eq!(TTL_EXTEND_TO, 1_555_200);
    }

    #[test]
    fn writes_extend_ttl_to_90_days() {
        let t = T::new();
        let w = t.listed(1);
        assert_eq!(ttl_of(&t, DataKey::Work(w)), TTL_EXTEND_TO);
        assert_eq!(ttl_of(&t, DataKey::Terms(w, 1)), TTL_EXTEND_TO);
        assert_eq!(
            ttl_of(&t, DataKey::WorkByHash(t.owner.clone(), t.h(1))),
            TTL_EXTEND_TO
        );
        assert_eq!(
            ttl_of(&t, DataKey::WorkOfOwner(t.owner.clone(), 0)),
            TTL_EXTEND_TO
        );
        assert_eq!(
            ttl_of(&t, DataKey::OwnerWorkCount(t.owner.clone())),
            TTL_EXTEND_TO
        );
        assert_eq!(instance_ttl(&t), TTL_EXTEND_TO);
        // 90 dias no excede el maximo del entorno de test (max_entry_ttl)
        assert!(TTL_EXTEND_TO <= t.env.ledger().get().max_entry_ttl);

        t.mint(&t.buyer, PRICE);
        let lid = t.buy(&t.buyer.clone(), w, 1, PRICE);
        for k in [
            DataKey::License(lid),
            DataKey::LicenseKey(w, t.buyer.clone(), 1),
            DataKey::LicenseOfBuyer(t.buyer.clone(), 0),
            DataKey::BuyerLicenseCount(t.buyer.clone()),
            DataKey::LicenseOfWork(w, 0),
            DataKey::WorkLicenseCount(w),
        ] {
            assert_eq!(ttl_of(&t, k), TTL_EXTEND_TO);
        }
    }

    #[test]
    fn subsequent_writes_re_extend_when_below_threshold() {
        let t = T::new();
        let w = t.register(1);
        ledger_advance(&t.env, 70 * DAY); // quedan 20 dias (< threshold 30)
        assert_eq!(ttl_of(&t, DataKey::Work(w)), 20 * DAY);
        t.consent(w, true);
        assert_eq!(ttl_of(&t, DataKey::Work(w)), TTL_EXTEND_TO);
        assert_eq!(instance_ttl(&t), TTL_EXTEND_TO);
    }

    #[test]
    fn extend_is_noop_above_threshold() {
        let t = T::new();
        let w = t.register(1);
        ledger_advance(&t.env, 10 * DAY); // quedan 80 dias (> 30)
        t.consent(w, true);
        assert_eq!(ttl_of(&t, DataKey::Work(w)), 80 * DAY);
    }

    #[test]
    fn bump_work_extends_work_terms_and_index_entries() {
        let t = T::new();
        let w = t.listed(1);
        t.publish(w, 2, PRICE);
        ledger_advance(&t.env, 70 * DAY);
        let keys = [
            DataKey::Work(w),
            DataKey::Terms(w, 1),
            DataKey::Terms(w, 2),
            DataKey::WorkByHash(t.owner.clone(), t.h(1)),
            DataKey::WorkOfOwner(t.owner.clone(), 0),
            DataKey::OwnerWorkCount(t.owner.clone()),
        ];
        for k in keys.clone() {
            assert_eq!(ttl_of(&t, k), 20 * DAY);
        }
        t.c().bump_work(&w);
        for k in keys {
            assert_eq!(ttl_of(&t, k), TTL_EXTEND_TO);
        }
    }

    #[test]
    fn bump_license_extends_license_and_index_entries() {
        let t = T::new();
        let w = t.listed(1);
        t.mint(&t.buyer, PRICE);
        let lid = t.buy(&t.buyer.clone(), w, 1, PRICE);
        ledger_advance(&t.env, 70 * DAY);
        let keys = [
            DataKey::License(lid),
            DataKey::LicenseKey(w, t.buyer.clone(), 1),
            DataKey::LicenseOfBuyer(t.buyer.clone(), 0),
            DataKey::LicenseOfWork(w, 0),
            DataKey::BuyerLicenseCount(t.buyer.clone()),
            DataKey::WorkLicenseCount(w),
        ];
        for k in keys.clone() {
            assert_eq!(ttl_of(&t, k), 20 * DAY);
        }
        t.c().bump_license(&lid);
        for k in keys {
            assert_eq!(ttl_of(&t, k), TTL_EXTEND_TO);
        }
    }

    #[test]
    fn bump_work_without_versions_or_licenses_succeeds() {
        let t = T::new();
        let w = t.register(1); // sin consentimiento, versiones ni licencias
        ledger_advance(&t.env, 70 * DAY);
        t.c().bump_work(&w);
        assert_eq!(ttl_of(&t, DataKey::Work(w)), TTL_EXTEND_TO);
        assert_eq!(
            ttl_of(&t, DataKey::OwnerWorkCount(t.owner.clone())),
            TTL_EXTEND_TO
        );
    }

    #[test]
    fn bump_instance_extends_instance() {
        let t = T::new();
        ledger_advance(&t.env, 70 * DAY);
        assert_eq!(instance_ttl(&t), 20 * DAY);
        t.c().bump_instance();
        assert_eq!(instance_ttl(&t), TTL_EXTEND_TO);
    }

    #[test]
    fn bump_unknown_entries_fail() {
        let t = T::new();
        assert_eq!(
            t.c().try_bump_work(&1).unwrap_err().unwrap(),
            Error::WorkNotFound
        );
        assert_eq!(
            t.c().try_bump_license(&1).unwrap_err().unwrap(),
            Error::LicenseNotFound
        );
    }

    #[test]
    fn queries_do_not_extend_ttl() {
        let t = T::new();
        let w = t.listed(1);
        ledger_advance(&t.env, 70 * DAY);
        let _ = t.c().get_work(&w);
        let _ = t.c().get_listing(&w);
        let _ = t.c().list_listings(&1, &20);
        let _ = t.c().works_of_owner(&t.owner, &0, &20);
        let _ = t.c().owner_work_count(&t.owner);
        assert_eq!(ttl_of(&t, DataKey::Work(w)), 20 * DAY);
        assert_eq!(ttl_of(&t, DataKey::Terms(w, 1)), 20 * DAY);
    }
}

// ================================================================ paginacion

mod pagination {
    use super::*;

    // Supuesto documentado (DATA-MODEL §4.10, control C14): los contadores y posiciones
    // se leen con `unwrap_or(0)`. En el test env el archivado no se simula, por lo que
    // aqui no se prueba que un contador archivado no se lea como 0; en red, una escritura
    // que toque un contador archivado lo restaura via el footprint read-write (protocolo 23+).

    fn many_works(t: &T, n: u32) {
        for i in 1..=n {
            t.register(i as u8);
        }
    }

    #[test]
    fn works_of_owner_limit_clamp_and_ranges() {
        let t = T::new();
        many_works(&t, 25);
        let c = t.c();
        assert_eq!(c.owner_work_count(&t.owner), 25);
        assert_eq!(c.works_of_owner(&t.owner, &0, &0).len(), 0);
        assert_eq!(c.works_of_owner(&t.owner, &0, &1).len(), 1);
        assert_eq!(c.works_of_owner(&t.owner, &0, &20).len(), 20);
        assert_eq!(c.works_of_owner(&t.owner, &0, &21).len(), 20);
        assert_eq!(c.works_of_owner(&t.owner, &0, &u32::MAX).len(), 20);
        let first = c.works_of_owner(&t.owner, &0, &20);
        assert_eq!(first.get(0).unwrap(), 1);
        assert_eq!(first.get(19).unwrap(), 20);
        let rest = c.works_of_owner(&t.owner, &20, &20);
        assert_eq!(rest.len(), 5);
        assert_eq!(rest.get(0).unwrap(), 21);
        assert_eq!(rest.get(4).unwrap(), 25);
        assert_eq!(c.works_of_owner(&t.owner, &24, &20).len(), 1);
        assert_eq!(c.works_of_owner(&t.owner, &25, &20).len(), 0); // start == count
        assert_eq!(c.works_of_owner(&t.owner, &26, &20).len(), 0);
        assert_eq!(c.works_of_owner(&t.owner, &u32::MAX, &20).len(), 0); // sin overflow
        assert_eq!(c.works_of_owner(&t.owner, &u32::MAX, &u32::MAX).len(), 0);
        // owner sin obras
        let nobody = Address::generate(&t.env);
        assert_eq!(c.works_of_owner(&nobody, &0, &20).len(), 0);
        assert_eq!(c.owner_work_count(&nobody), 0);
    }

    #[test]
    fn licenses_indexes_paginate_and_clamp() {
        let t = T::new();
        // 22 obras listadas, el comprador compra todas
        for i in 1..=22u8 {
            t.listed(i);
        }
        t.mint(&t.buyer, PRICE * 22);
        for w in 1..=22u64 {
            t.buy(&t.buyer.clone(), w, 1, PRICE);
        }
        let c = t.c();
        assert_eq!(c.buyer_license_count(&t.buyer), 22);
        assert_eq!(c.licenses_of_buyer(&t.buyer, &0, &0).len(), 0);
        assert_eq!(c.licenses_of_buyer(&t.buyer, &0, &20).len(), 20);
        assert_eq!(c.licenses_of_buyer(&t.buyer, &0, &21).len(), 20);
        assert_eq!(c.licenses_of_buyer(&t.buyer, &0, &u32::MAX).len(), 20);
        assert_eq!(c.licenses_of_buyer(&t.buyer, &20, &20).len(), 2);
        assert_eq!(c.licenses_of_buyer(&t.buyer, &22, &20).len(), 0);
        assert_eq!(c.licenses_of_buyer(&t.buyer, &u32::MAX, &u32::MAX).len(), 0);
        // licenses_of_work: una obra con 22 compradores
        let w = 1u64;
        for _ in 0..21 {
            let b = Address::generate(&t.env);
            t.mint(&b, PRICE);
            t.buy(&b, w, 1, PRICE);
        }
        assert_eq!(c.work_license_count(&w), 22);
        assert_eq!(c.licenses_of_work(&w, &0, &u32::MAX).len(), 20);
        assert_eq!(c.licenses_of_work(&w, &20, &21).len(), 2);
        assert_eq!(c.licenses_of_work(&w, &22, &20).len(), 0);
        assert_eq!(c.licenses_of_work(&w, &u32::MAX, &20).len(), 0);
        // obra inexistente: vacio, sin error
        assert_eq!(c.licenses_of_work(&9999, &0, &20).len(), 0);
        assert_eq!(c.work_license_count(&9999), 0);
        // comprador sin licencias
        let nobody = Address::generate(&t.env);
        assert_eq!(c.licenses_of_buyer(&nobody, &0, &20).len(), 0);
    }

    #[test]
    fn list_listings_skips_gaps_and_handles_start_zero() {
        let t = T::new();
        // 1 listada, 2 sin publicar, 3 listada, 4 sin publicar, 5 listada
        for n in 1..=5u8 {
            let w = t.register(n);
            if n % 2 == 1 {
                t.consent(w, true);
                t.publish(w, 1, PRICE);
            }
        }
        let c = t.c();
        let ids = |l: soroban_sdk::Vec<Listing>| -> soroban_sdk::Vec<u64> {
            let mut out = soroban_sdk::Vec::new(&t.env);
            for x in l.iter() {
                out.push_back(x.work.id);
            }
            out
        };
        assert_eq!(ids(c.list_listings(&0, &20)), vec![&t.env, 1u64, 3, 5]);
        assert_eq!(ids(c.list_listings(&1, &20)), vec![&t.env, 1u64, 3, 5]);
        assert_eq!(ids(c.list_listings(&2, &2)), vec![&t.env, 3u64]); // ids 2..3
        assert_eq!(ids(c.list_listings(&2, &1)).len(), 0); // pagina vacia por hueco
        assert_eq!(ids(c.list_listings(&4, &20)), vec![&t.env, 5u64]);
        assert_eq!(c.list_listings(&6, &20).len(), 0); // start > WorkCount
        assert_eq!(c.list_listings(&u64::MAX, &20).len(), 0);
        assert_eq!(c.list_listings(&0, &0).len(), 0);
        assert_eq!(c.list_listings(&u64::MAX, &u32::MAX).len(), 0);
    }

    #[test]
    fn list_listings_clamps_to_20() {
        let t = T::new();
        for n in 1..=25u8 {
            t.listed(n);
        }
        let c = t.c();
        assert_eq!(c.list_listings(&0, &21).len(), 20);
        assert_eq!(c.list_listings(&0, &u32::MAX).len(), 20);
        assert_eq!(c.list_listings(&0, &20).len(), 20);
        let p2 = c.list_listings(&21, &20);
        assert_eq!(p2.len(), 5);
        assert_eq!(p2.get(4).unwrap().work.id, 25);
        assert_eq!(c.work_count(), 25);
    }
}

// ====================================================== cierre de brechas (INC1-BC-03)

mod gaps {
    use super::*;

    fn err<R, C>(
        r: Result<Result<R, soroban_sdk::ConversionError>, Result<C, soroban_sdk::InvokeError>>,
    ) -> C {
        match r {
            Err(Ok(e)) => e,
            _ => panic!("se esperaba un contract error"),
        }
    }

    // ---- I1-QA-02 / TC-110, TC-14: la licencia copia de la VERSION, no de Work -----

    #[test]
    fn license_copies_ai_flag_and_declared_at_from_accepted_version_not_from_work() {
        let t = T::new();
        let (t1, t2, t3) = (1_111u64, 2_222u64, 3_333u64);
        let w = t.register(1);
        // t1: consentimiento ai=true y publicacion de v1
        t.env.ledger().with_mut(|l| l.timestamp = t1);
        t.consent(w, true);
        t.publish(w, 1, PRICE);
        // t2: se re-declara ai=false SIN publicar v2
        t.env.ledger().with_mut(|l| l.timestamp = t2);
        t.consent(w, false);
        let work = t.c().get_work(&w);
        assert_eq!(work.consent_declared_at, Some(t2));
        assert!(!work.consent_ai_training_allowed);
        // t3: se compra v1
        t.env.ledger().with_mut(|l| l.timestamp = t3);
        t.mint(&t.buyer, PRICE);
        let lid = t.buy(&t.buyer.clone(), w, 1, PRICE);
        let l = t.c().get_license(&lid);
        assert!(l.ai_training_allowed, "debe copiar ai de la v1, no de Work");
        assert_eq!(
            l.consent_declared_at, t1,
            "debe copiar declared_at de la v1"
        );
        assert_eq!(l.purchased_at, t3);
        let v1 = t.c().get_terms(&w, &1);
        assert!(v1.ai_training_allowed);
        assert_eq!(v1.consent_declared_at, t1);
        // Work sigue reflejando la declaracion vigente, distinta de la licencia
        let work = t.c().get_work(&w);
        assert_eq!(work.consent_declared_at, Some(t2));
        assert!(!work.consent_ai_training_allowed);
    }

    // ---- I1-QA-06: error de purchase sin fondos == error del transfer directo ------

    #[test]
    fn purchase_without_funds_fails_with_same_error_as_direct_sac_transfer() {
        let t = T::new();
        let w = t.listed(1);
        t.mint(&t.buyer, PRICE - 1);
        let direct = err(t.tok().try_transfer(&t.buyer, &t.owner, &PRICE));
        let via = t
            .c()
            .try_purchase(&t.buyer, &w, &1, &PRICE, &t.terms_hash(1))
            .unwrap_err()
            .unwrap();
        // se compara la identidad de la falla, sin fijar el numero como verdad de red
        let via_raw: soroban_sdk::Error =
            match t.env.try_invoke_contract::<u64, soroban_sdk::Error>(
                &t.id,
                &Symbol::new(&t.env, "purchase"),
                (&t.buyer, w, 1u32, PRICE, &t.terms_hash(1)).into_val(&t.env),
            ) {
                Err(Ok(e)) => e,
                _ => panic!("se esperaba un error"),
            };
        assert_eq!(via_raw, direct);
        // visto por el cliente tipado de HumanMade, el mismo codigo se interpreta con su enum
        std::eprintln!(
            "OBSERVADO test env: direct={:?} via_tipado={:?}",
            direct,
            via
        );
        assert_eq!(t.c().work_license_count(&w), 0);
    }

    // ---- TC-34: precio i128::MAX ----------------------------------------------------

    #[test]
    fn purchase_at_i128_max_price_fails_cleanly_for_lack_of_funds() {
        let t = T::new();
        let w = t.register(1);
        t.consent(w, true);
        t.publish(w, 1, i128::MAX);
        t.mint(&t.buyer, PRICE);
        let direct = err(t.tok().try_transfer(&t.buyer, &t.owner, &i128::MAX));
        let via: soroban_sdk::Error = match t.env.try_invoke_contract::<u64, soroban_sdk::Error>(
            &t.id,
            &Symbol::new(&t.env, "purchase"),
            (&t.buyer, w, 1u32, i128::MAX, &t.terms_hash(1)).into_val(&t.env),
        ) {
            Err(Ok(e)) => e,
            _ => panic!("se esperaba un error"),
        };
        assert_eq!(via, direct); // falla por saldo, sin overflow ni panic distinto
        assert_eq!(t.bal(&t.buyer), PRICE);
        assert_eq!(t.bal(&t.owner), 0);
        assert_eq!(t.c().work_license_count(&w), 0);
        assert_eq!(t.c().buyer_license_count(&t.buyer), 0);
        assert_eq!(
            t.c().try_get_license(&1).unwrap_err().unwrap(),
            Error::LicenseNotFound
        );
    }

    // ---- I1-QA-07: orden de validacion ---------------------------------------------

    #[test]
    fn tc11_publish_terms_validation_order() {
        let t = T::new();
        let w = t.register(1);
        t.consent(w, true);
        let w_noconsent = t.register(2);
        let x = Address::generate(&t.env);
        let c = t.c();
        let zero = t.h(0);
        // NotOwner antes que InvalidPrice
        assert_eq!(
            c.try_publish_terms(&x, &w, &1, &t.terms_hash(1), &0, &t.s(""))
                .unwrap_err()
                .unwrap(),
            Error::NotOwner
        );
        // WorkNotFound primero que todo
        assert_eq!(
            c.try_publish_terms(&t.owner, &99, &1, &zero, &0, &t.s(""))
                .unwrap_err()
                .unwrap(),
            Error::WorkNotFound
        );
        // ConsentRequired antes que InvalidPrice
        assert_eq!(
            c.try_publish_terms(&t.owner, &w_noconsent, &1, &t.terms_hash(1), &0, &t.s(""))
                .unwrap_err()
                .unwrap(),
            Error::ConsentRequired
        );
        // InvalidPrice antes que InvalidInput
        assert_eq!(
            c.try_publish_terms(&t.owner, &w, &1, &zero, &0, &t.s(""))
                .unwrap_err()
                .unwrap(),
            Error::InvalidPrice
        );
        // InvalidInput: hash cero y uri de 201 bytes
        assert_eq!(
            c.try_publish_terms(&t.owner, &w, &1, &zero, &PRICE, &t.s(""))
                .unwrap_err()
                .unwrap(),
            Error::InvalidInput
        );
        let uri = "u".repeat(201);
        assert_eq!(
            c.try_publish_terms(&t.owner, &w, &1, &t.terms_hash(1), &PRICE, &t.s(&uri))
                .unwrap_err()
                .unwrap(),
            Error::InvalidInput
        );
        // sin efecto en cada rechazo
        assert_eq!(c.get_work(&w).current_version, 0);
        assert_eq!(c.get_work(&w_noconsent).current_version, 0);
    }

    #[test]
    fn tc102_stale_version_is_the_last_validation() {
        let t = T::new();
        let full = t.register(1);
        t.consent(full, true);
        for v in 1..=MAX_VERSIONS {
            t.publish(full, v, PRICE);
        }
        let other = t.register(2);
        t.consent(other, true);
        t.publish(other, 1, PRICE);
        let noconsent = t.register(3);
        let c = t.c();
        // (a) obra en v32: TooManyVersions siempre, antes que StaleVersion
        for ev in [33u32, 99, 1, 0] {
            assert_eq!(
                c.try_publish_terms(&t.owner, &full, &ev, &t.terms_hash(1), &PRICE, &t.s(""))
                    .unwrap_err()
                    .unwrap(),
                Error::TooManyVersions
            );
        }
        // (b) price 0 con expected incorrecto -> InvalidPrice
        assert_eq!(
            c.try_publish_terms(&t.owner, &other, &5, &t.terms_hash(2), &0, &t.s(""))
                .unwrap_err()
                .unwrap(),
            Error::InvalidPrice
        );
        // (c) hash cero con expected incorrecto -> InvalidInput
        assert_eq!(
            c.try_publish_terms(&t.owner, &other, &5, &t.h(0), &PRICE, &t.s(""))
                .unwrap_err()
                .unwrap(),
            Error::InvalidInput
        );
        // (d) sin consentimiento con expected incorrecto -> ConsentRequired
        assert_eq!(
            c.try_publish_terms(&t.owner, &noconsent, &7, &t.terms_hash(1), &PRICE, &t.s(""))
                .unwrap_err()
                .unwrap(),
            Error::ConsentRequired
        );
        // y con todo lo demas valido, ahora si StaleVersion
        assert_eq!(
            c.try_publish_terms(&t.owner, &other, &5, &t.terms_hash(2), &PRICE, &t.s(""))
                .unwrap_err()
                .unwrap(),
            Error::StaleVersion
        );
        assert_eq!(c.get_work(&full).current_version, MAX_VERSIONS);
        assert_eq!(c.get_work(&other).current_version, 1);
    }

    #[test]
    fn tc117_purchase_validation_order() {
        let t = T::new();
        let unpublished = t.register(1);
        let w2 = t.listed(2);
        t.mint(&t.buyer, PRICE * 3);
        t.mint(&t.owner, PRICE);
        let (bb, ob) = (t.bal(&t.buyer), t.bal(&t.owner));
        let c = t.c();
        let bad_hash = t.h(0x77);
        // (a) terms_version=0 en obra sin publicar -> NotPublished
        assert_eq!(
            c.try_purchase(&t.buyer, &unpublished, &0, &PRICE, &t.terms_hash(1))
                .unwrap_err()
                .unwrap(),
            Error::NotPublished
        );
        // (b) el titular compra su obra con version y precio erroneos -> SelfPurchase
        assert_eq!(
            c.try_purchase(&t.owner, &w2, &9, &(PRICE + 1), &bad_hash)
                .unwrap_err()
                .unwrap(),
            Error::SelfPurchase
        );
        // (b2) version erronea y precio erroneo -> VersionMismatch primero
        assert_eq!(
            c.try_purchase(&t.buyer, &w2, &9, &(PRICE + 1), &bad_hash)
                .unwrap_err()
                .unwrap(),
            Error::VersionMismatch
        );
        // (c) version ok, precio y hash erroneos -> PriceMismatch antes que TermsHashMismatch
        assert_eq!(
            c.try_purchase(&t.buyer, &w2, &1, &(PRICE + 1), &bad_hash)
                .unwrap_err()
                .unwrap(),
            Error::PriceMismatch
        );
        // (d) expected_price = 0 y hash erroneo -> PriceMismatch
        assert_eq!(
            c.try_purchase(&t.buyer, &w2, &1, &0, &bad_hash)
                .unwrap_err()
                .unwrap(),
            Error::PriceMismatch
        );
        // (f) obra inexistente -> WorkNotFound
        assert_eq!(
            c.try_purchase(&t.buyer, &999, &1, &PRICE, &t.terms_hash(1))
                .unwrap_err()
                .unwrap(),
            Error::WorkNotFound
        );
        // todo lo anterior: sin efecto y sin cobro
        assert_eq!((t.bal(&t.buyer), t.bal(&t.owner)), (bb, ob));
        assert_eq!(c.work_license_count(&w2), 0);
        // (e) duplicada con hash erroneo -> TermsHashMismatch antes que AlreadyLicensed
        t.buy(&t.buyer.clone(), w2, 1, PRICE);
        assert_eq!(
            c.try_purchase(&t.buyer, &w2, &1, &PRICE, &bad_hash)
                .unwrap_err()
                .unwrap(),
            Error::TermsHashMismatch
        );
        // y con hash correcto la duplicada si es AlreadyLicensed
        assert_eq!(
            c.try_purchase(&t.buyer, &w2, &1, &PRICE, &t.terms_hash(1))
                .unwrap_err()
                .unwrap(),
            Error::AlreadyLicensed
        );
        assert_eq!(c.work_license_count(&w2), 1);
        assert_eq!(t.bal(&t.buyer), bb - PRICE);
    }

    #[test]
    fn tc118_register_work_validation_order() {
        let t = T::new();
        t.register(1);
        let long_title = "x".repeat(101);
        let c = t.c();
        assert_eq!(
            c.try_register_work(&t.owner, &t.h(1), &t.s(&long_title), &t.s("d"))
                .unwrap_err()
                .unwrap(),
            Error::InvalidInput
        );
        assert_eq!(
            c.try_register_work(&t.owner, &t.h(1), &t.s("ok"), &t.s("ok"))
                .unwrap_err()
                .unwrap(),
            Error::DuplicateContent
        );
        assert_eq!(c.work_count(), 1);
        assert_eq!(c.owner_work_count(&t.owner), 1);
    }

    // ---- I1-QA-08: TC-127 inmutabilidad de Work -------------------------------------

    #[test]
    fn tc127_work_immutable_fields_never_change() {
        let t = T::new();
        t.env.ledger().with_mut(|l| l.timestamp = 100);
        let w = t.register(1);
        let w0 = t.c().get_work(&w);
        // declare_consent
        t.env.ledger().with_mut(|l| l.timestamp = 200);
        t.consent(w, true);
        let w1 = t.c().get_work(&w);
        let mut exp = w0.clone();
        exp.consent_declared_at = Some(200);
        exp.consent_ai_training_allowed = true;
        assert_eq!(w1, exp);
        // publish_terms
        t.publish(w, 1, PRICE);
        let w2 = t.c().get_work(&w);
        exp.current_version = 1;
        assert_eq!(w2, exp);
        // re-declarar y publicar v2
        t.env.ledger().with_mut(|l| l.timestamp = 300);
        t.consent(w, false);
        t.publish(w, 2, PRICE * 2);
        exp.consent_declared_at = Some(300);
        exp.consent_ai_training_allowed = false;
        exp.current_version = 2;
        assert_eq!(t.c().get_work(&w), exp);
        // compra, bump y rechazos no alteran Work
        t.mint(&t.buyer, PRICE * 2);
        t.buy(&t.buyer.clone(), w, 2, PRICE * 2);
        t.c().bump_work(&w);
        let _ = t
            .c()
            .try_publish_terms(&t.owner, &w, &2, &t.terms_hash(9), &PRICE, &t.s(""));
        let x = Address::generate(&t.env);
        let _ = t.c().try_declare_consent(&x, &w, &true, &true);
        let fin = t.c().get_work(&w);
        assert_eq!(fin, exp);
        assert_eq!(fin.owner, t.owner);
        assert_eq!(fin.content_hash, t.h(1));
        assert_eq!(fin.id, w);
        assert_eq!(fin.created_at, 100);
        assert_eq!(fin.owner_seq, 0);
        assert!(fin.active);
    }

    // ---- I1-QA-08: TC-114 coste constante de purchase -------------------------------

    #[test]
    fn tc114_purchase_touches_constant_number_of_entries() {
        let t = T::new();
        let w = t.listed(1);
        let mut samples: std::vec::Vec<(u32, u32)> = std::vec::Vec::new();
        let mut done = 0u32;
        for target in [0u32, 10, 50] {
            while done < target {
                let b = Address::generate(&t.env);
                t.mint(&b, PRICE);
                t.buy(&b, w, 1, PRICE);
                done += 1;
            }
            let b = Address::generate(&t.env);
            t.mint(&b, PRICE);
            t.buy(&b, w, 1, PRICE);
            done += 1;
            let r = t.env.cost_estimate().resources();
            samples.push((r.memory_read_entries, r.write_entries));
        }
        std::eprintln!(
            "OBSERVADO test env: (lecturas, escrituras) con 0/10/50 previas = {:?}",
            samples
        );
        assert_eq!(samples[0], samples[1]);
        assert_eq!(samples[1], samples[2]);
        assert_eq!(t.c().work_license_count(&w), 51);
    }

    // ---- I1-QA-04: TC-31 secuencia completa de invariantes -------------------------

    fn check_invariants(t: &T, owners: &[Address], buyers: &[Address], total_minted: i128) {
        t.env.as_contract(&t.id, || {
            let st = t.env.storage();
            let p = st.persistent();
            let wc: u64 = st.instance().get(&DataKey::WorkCount).unwrap();
            let lc: u64 = st.instance().get(&DataKey::LicenseCount).unwrap();
            // 1, 2, 8: obras
            for id in 1..=wc {
                let w: Work = p.get(&DataKey::Work(id)).unwrap();
                assert!(w.current_version <= MAX_VERSIONS);
                for v in 1..=w.current_version {
                    let tv: TermsVersion = p.get(&DataKey::Terms(id, v)).unwrap();
                    assert!(tv.price > 0);
                    assert_eq!((tv.work_id, tv.version), (id, v));
                }
                assert!(!p.has(&DataKey::Terms(id, w.current_version + 1)));
                let by: u64 = p
                    .get(&DataKey::WorkByHash(
                        w.owner.clone(),
                        w.content_hash.clone(),
                    ))
                    .unwrap();
                assert_eq!(by, id);
                let wo: u64 = p
                    .get(&DataKey::WorkOfOwner(w.owner.clone(), w.owner_seq))
                    .unwrap();
                assert_eq!(wo, id);
            }
            // 3, 4, 5, 9: licencias
            let mut seen_per_buyer: std::vec::Vec<(Address, u32)> = std::vec::Vec::new();
            for lid in 1..=lc {
                let l: License = p.get(&DataKey::License(lid)).unwrap();
                let tv: TermsVersion = p.get(&DataKey::Terms(l.work_id, l.terms_version)).unwrap();
                assert!(l.price_paid > 0);
                assert_eq!(l.price_paid, tv.price);
                assert_eq!(l.terms_hash, tv.terms_hash);
                assert_eq!(l.ai_training_allowed, tv.ai_training_allowed);
                assert_eq!(l.consent_declared_at, tv.consent_declared_at);
                let w: Work = p.get(&DataKey::Work(l.work_id)).unwrap();
                assert_eq!(l.owner, w.owner);
                assert_ne!(l.buyer, l.owner);
                let k: u64 = p
                    .get(&DataKey::LicenseKey(
                        l.work_id,
                        l.buyer.clone(),
                        l.terms_version,
                    ))
                    .unwrap();
                assert_eq!(k, lid);
                let b: u64 = p
                    .get(&DataKey::LicenseOfBuyer(l.buyer.clone(), l.buyer_seq))
                    .unwrap();
                assert_eq!(b, lid);
                let o: u64 = p
                    .get(&DataKey::LicenseOfWork(l.work_id, l.work_seq))
                    .unwrap();
                assert_eq!(o, lid);
                seen_per_buyer.push((l.buyer.clone(), l.buyer_seq));
            }
            // posiciones unicas por comprador
            for (i, a) in seen_per_buyer.iter().enumerate() {
                for b in seen_per_buyer.iter().skip(i + 1) {
                    assert!(a != b, "posicion de comprador duplicada");
                }
            }
            // 7: contadores y posiciones sin huecos
            let mut sum_buyers = 0u64;
            for b in buyers {
                let n: u32 = p.get(&DataKey::BuyerLicenseCount(b.clone())).unwrap_or(0);
                let real = (1..=lc)
                    .filter(|lid| {
                        p.get::<DataKey, License>(&DataKey::License(*lid))
                            .unwrap()
                            .buyer
                            == *b
                    })
                    .count() as u32;
                assert_eq!(n, real);
                for pos in 0..n {
                    assert!(p.has(&DataKey::LicenseOfBuyer(b.clone(), pos)));
                }
                assert!(!p.has(&DataKey::LicenseOfBuyer(b.clone(), n)));
                sum_buyers += n as u64;
            }
            assert_eq!(sum_buyers, lc);
            for w in 1..=wc {
                let n: u32 = p.get(&DataKey::WorkLicenseCount(w)).unwrap_or(0);
                let real = (1..=lc)
                    .filter(|lid| {
                        p.get::<DataKey, License>(&DataKey::License(*lid))
                            .unwrap()
                            .work_id
                            == w
                    })
                    .count() as u32;
                assert_eq!(n, real);
                for pos in 0..n {
                    assert!(p.has(&DataKey::LicenseOfWork(w, pos)));
                }
                assert!(!p.has(&DataKey::LicenseOfWork(w, n)));
            }
            let mut sum_owners = 0u64;
            for o in owners {
                let n: u32 = p.get(&DataKey::OwnerWorkCount(o.clone())).unwrap_or(0);
                let real = (1..=wc)
                    .filter(|id| p.get::<DataKey, Work>(&DataKey::Work(*id)).unwrap().owner == *o)
                    .count() as u32;
                assert_eq!(n, real);
                for pos in 0..n {
                    assert!(p.has(&DataKey::WorkOfOwner(o.clone(), pos)));
                }
                assert!(!p.has(&DataKey::WorkOfOwner(o.clone(), n)));
                sum_owners += n as u64;
            }
            assert_eq!(sum_owners, wc);
        });
        // 6: conservacion de saldos
        let mut sum = t.bal(&t.id);
        for a in owners.iter().chain(buyers.iter()) {
            sum += t.bal(a);
        }
        assert_eq!(sum, total_minted);
        assert_eq!(t.bal(&t.id), 0);
    }

    #[test]
    fn tc31_full_invariant_sequence() {
        let t = T::new();
        let a1 = t.owner.clone();
        let a2 = Address::generate(&t.env);
        let (b1, b2, b3) = (
            t.buyer.clone(),
            Address::generate(&t.env),
            Address::generate(&t.env),
        );
        let owners = [a1.clone(), a2.clone()];
        let buyers = [b1.clone(), b2.clone(), b3.clone()];
        let mut minted = 0i128;
        for (b, amt) in [(&b1, PRICE * 10), (&b2, PRICE * 10), (&b3, 1)] {
            t.mint(b, amt);
            minted += amt;
        }
        let c = t.c();
        // 3 obras: dos de a1 y una de a2
        t.env.ledger().with_mut(|l| l.timestamp = 10);
        let w1 = t.register_for(&a1, 1);
        let w2 = t.register_for(&a1, 2);
        let w3 = t.register_for(&a2, 3);
        c.declare_consent(&a1, &w1, &true, &true);
        c.declare_consent(&a1, &w2, &true, &false);
        c.declare_consent(&a2, &w3, &true, &true);
        let th = |v: u32| t.terms_hash(v);
        let uri = t.s("");
        c.publish_terms(&a1, &w1, &1, &th(1), &PRICE, &uri);
        c.publish_terms(&a1, &w2, &1, &th(1), &PRICE, &uri);
        c.publish_terms(&a2, &w3, &1, &th(1), &PRICE, &uri);
        check_invariants(&t, &owners, &buyers, minted);
        // compras validas
        t.env.ledger().with_mut(|l| l.timestamp = 20);
        c.purchase(&b1, &w1, &1, &PRICE, &th(1));
        c.purchase(&b2, &w1, &1, &PRICE, &th(1));
        c.purchase(&b1, &w3, &1, &PRICE, &th(1));
        check_invariants(&t, &owners, &buyers, minted);
        // re-declaracion y nuevas versiones (v2, v3) con precios distintos
        t.env.ledger().with_mut(|l| l.timestamp = 30);
        c.declare_consent(&a1, &w1, &true, &false);
        c.publish_terms(&a1, &w1, &2, &th(2), &(PRICE * 2), &uri);
        c.declare_consent(&a1, &w1, &true, &true);
        c.publish_terms(&a1, &w1, &3, &th(3), &(PRICE * 3), &uri);
        check_invariants(&t, &owners, &buyers, minted);
        // compras invalidas: no deben dejar rastro
        assert!(c.try_purchase(&b1, &w1, &1, &PRICE, &th(1)).is_err()); // version vieja
        assert!(c.try_purchase(&b1, &w1, &3, &PRICE, &th(3)).is_err()); // precio viejo
        assert!(c.try_purchase(&b3, &w2, &1, &PRICE, &th(1)).is_err()); // sin fondos
        assert!(c.try_purchase(&a1, &w2, &1, &PRICE, &th(1)).is_err()); // auto-compra
        assert!(c.try_purchase(&b2, &w2, &1, &PRICE, &th(9)).is_err()); // hash
        check_invariants(&t, &owners, &buyers, minted);
        // mas compras validas incl. versiones distintas de la misma obra
        t.env.ledger().with_mut(|l| l.timestamp = 40);
        c.purchase(&b1, &w1, &3, &(PRICE * 3), &th(3));
        c.purchase(&b2, &w1, &3, &(PRICE * 3), &th(3));
        c.purchase(&b2, &w2, &1, &PRICE, &th(1));
        assert!(c.try_purchase(&b2, &w2, &1, &PRICE, &th(1)).is_err()); // duplicada
        check_invariants(&t, &owners, &buyers, minted);
        // bump_* y re-declaraciones finales no rompen nada
        c.bump_work(&w1);
        c.bump_license(&1);
        c.declare_consent(&a1, &w2, &true, &true);
        check_invariants(&t, &owners, &buyers, minted);
        // invariante 9: las copias no cambian por redeclarar
        assert_eq!(
            c.get_license(&1).ai_training_allowed,
            c.get_terms(&w1, &1).ai_training_allowed
        );
        assert_eq!(c.get_license(&1).consent_declared_at, 10);
        assert_eq!(c.work_count(), 3);
        assert_eq!(c.buyer_license_count(&b1), 3);
        assert_eq!(c.buyer_license_count(&b2), 3);
        assert_eq!(c.buyer_license_count(&b3), 0);
    }
}

// ============================================================== P1 reservado

mod reserved {
    use super::*;

    #[test]
    fn work_inactive_code_is_reserved_and_frozen() {
        assert_eq!(Error::WorkInactive as u32, 8);
    }

    #[test]
    fn error_codes_match_frozen_interface() {
        assert_eq!(Error::WorkNotFound as u32, 1);
        assert_eq!(Error::LicenseNotFound as u32, 2);
        assert_eq!(Error::DuplicateContent as u32, 3);
        assert_eq!(Error::InvalidPrice as u32, 4);
        assert_eq!(Error::ConsentRequired as u32, 5);
        assert_eq!(Error::NotOwner as u32, 6);
        assert_eq!(Error::NotPublished as u32, 7);
        assert_eq!(Error::SelfPurchase as u32, 9);
        assert_eq!(Error::VersionMismatch as u32, 10);
        assert_eq!(Error::PriceMismatch as u32, 11);
        assert_eq!(Error::TermsHashMismatch as u32, 12);
        assert_eq!(Error::AlreadyLicensed as u32, 13);
        assert_eq!(Error::InvalidInput as u32, 14);
        assert_eq!(Error::TooManyVersions as u32, 15);
        assert_eq!(Error::VersionNotFound as u32, 16);
        assert_eq!(Error::StaleVersion as u32, 17);
    }
}
