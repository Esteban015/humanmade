#![cfg(test)]
use super::*;
use soroban_sdk::Env;

#[test]
fn interface_version_is_2() {
    let env = Env::default();
    let id = env.register(LicenseRegistry, ());
    let client = LicenseRegistryClient::new(&env, &id);
    assert_eq!(client.interface_version(), 2);
}
