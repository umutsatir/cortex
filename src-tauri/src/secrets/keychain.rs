//! Generic passwords in the login Keychain, one item per account id.
//!
//! An item's access list is bound to the designated requirement of the app that made it
//! (Team ID + bundle id for Developer ID builds), so every signed update can read it
//! without asking for the login password.

use super::SecretStore;
use security_framework::base::Error;
use security_framework::passwords::{delete_generic_password, get_generic_password, set_generic_password};

/// `errSecItemNotFound`
const NOT_FOUND: i32 = -25300;

pub struct Keychain {
    service: &'static str,
}

impl Keychain {
    pub const fn new(service: &'static str) -> Self {
        Self { service }
    }
}

fn describe(e: Error) -> String {
    format!("Keychain error {}: {e}", e.code())
}

impl SecretStore for Keychain {
    fn get(&self, account_id: &str) -> Result<Option<String>, String> {
        match get_generic_password(self.service, account_id) {
            Ok(bytes) => String::from_utf8(bytes).map(Some).map_err(|e| e.to_string()),
            Err(e) if e.code() == NOT_FOUND => Ok(None),
            Err(e) => Err(describe(e)),
        }
    }

    fn set(&self, account_id: &str, secret: &str) -> Result<(), String> {
        set_generic_password(self.service, account_id, secret.as_bytes()).map_err(describe)
    }

    fn delete(&self, account_id: &str) -> Result<(), String> {
        match delete_generic_password(self.service, account_id) {
            Err(e) if e.code() != NOT_FOUND => Err(describe(e)),
            _ => Ok(()),
        }
    }
}
