#![no_std]
use soroban_sdk::{contract, contractimpl};

/// Version de la interfaz (CONTRACT-INTERFACE.md v0.2).
pub const INTERFACE_VERSION: u32 = 2;

#[contract]
pub struct LicenseRegistry;

#[contractimpl]
impl LicenseRegistry {
    /// Esqueleto del bootstrap (INC0B-BC-01): sin logica de negocio.
    pub fn interface_version(_env: soroban_sdk::Env) -> u32 {
        INTERFACE_VERSION
    }
}

mod test;
