//! Calendar credentials (iCloud app-specific passwords, Google refresh tokens).
//!
//! Signed release builds on macOS keep them in the Keychain; the first launch moves
//! whatever an older version left in `secrets.json` there. Debug builds keep using the
//! file: a dev binary is ad-hoc signed and changes with every rebuild, so the Keychain
//! would ask for the login password each time. Never in the webview's localStorage.

mod file;
#[cfg(target_os = "macos")]
mod keychain;

use file::FileStore;
use std::path::PathBuf;
use std::sync::OnceLock;

pub trait SecretStore: Send + Sync {
    /// `Ok(None)` when nothing is stored for this account.
    fn get(&self, account_id: &str) -> Result<Option<String>, String>;
    fn set(&self, account_id: &str, secret: &str) -> Result<(), String>;
    /// Fine when nothing is stored for this account.
    fn delete(&self, account_id: &str) -> Result<(), String>;
}

static STORE: OnceLock<Box<dyn SecretStore>> = OnceLock::new();

/// Called once at startup with the app data directory.
pub fn init(dir: PathBuf) {
    let store = choose_store(FileStore::new(dir.join("secrets.json")));
    // `set` only fails if init ran before, and then the first store stays in use.
    let _ = STORE.set(store);
}

fn choose_store(file: FileStore) -> Box<dyn SecretStore> {
    #[cfg(target_os = "macos")]
    if !cfg!(debug_assertions) {
        let keychain = keychain::Keychain::new("com.umut.cortex");
        match move_all(&file, &keychain) {
            Ok(()) => return Box::new(keychain),
            // The file still holds everything; the next launch tries the move again.
            Err(e) => eprintln!("Keeping secrets.json, moving to the Keychain failed: {e}"),
        }
    }
    Box::new(file)
}

/// Copies every secret in `from` into `to`, then deletes the file. Leaves the file
/// untouched if any copy fails, so nothing is lost.
#[cfg_attr(not(target_os = "macos"), allow(dead_code))]
fn move_all(from: &FileStore, to: &dyn SecretStore) -> Result<(), String> {
    for (account_id, secret) in from.all()? {
        to.set(&account_id, &secret)?;
    }
    from.remove()
}

fn store() -> Result<&'static dyn SecretStore, String> {
    STORE.get().map(|s| s.as_ref()).ok_or_else(|| "Secret store is not initialised".to_string())
}

pub fn set(account_id: &str, secret: &str) -> Result<(), String> {
    store()?.set(account_id, secret)
}

/// `Ok(None)` when nothing is stored for this account.
pub fn get(account_id: &str) -> Result<Option<String>, String> {
    store()?.get(account_id)
}

pub fn delete(account_id: &str) -> Result<(), String> {
    store()?.delete(account_id)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::BTreeMap;
    use std::sync::Mutex;

    /// Keeps secrets in memory; refuses to store `fail_on`.
    struct MemoryStore {
        map: Mutex<BTreeMap<String, String>>,
        fail_on: Option<&'static str>,
    }

    impl SecretStore for MemoryStore {
        fn get(&self, id: &str) -> Result<Option<String>, String> {
            Ok(self.map.lock().unwrap().get(id).cloned())
        }
        fn set(&self, id: &str, secret: &str) -> Result<(), String> {
            if self.fail_on == Some(id) {
                return Err("refused".into());
            }
            self.map.lock().unwrap().insert(id.into(), secret.into());
            Ok(())
        }
        fn delete(&self, id: &str) -> Result<(), String> {
            self.map.lock().unwrap().remove(id);
            Ok(())
        }
    }

    fn file_with_two(name: &str) -> (PathBuf, FileStore) {
        let dir = std::env::temp_dir().join(format!("cortex-move-{name}-{}", std::process::id()));
        let file = FileStore::new(dir.join("secrets.json"));
        file.set("apple:a@b.c", "pw").unwrap();
        file.set("google:x@y.z", "tok").unwrap();
        (dir, file)
    }

    #[test]
    fn move_all_copies_then_deletes_the_file() {
        let (dir, file) = file_with_two("ok");
        let to = MemoryStore { map: Mutex::default(), fail_on: None };
        move_all(&file, &to).unwrap();
        assert_eq!(to.get("apple:a@b.c").unwrap().as_deref(), Some("pw"));
        assert_eq!(to.get("google:x@y.z").unwrap().as_deref(), Some("tok"));
        assert!(!dir.join("secrets.json").exists());
        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn move_all_keeps_the_file_when_a_copy_fails() {
        let (dir, file) = file_with_two("fail");
        let to = MemoryStore { map: Mutex::default(), fail_on: Some("google:x@y.z") };
        assert!(move_all(&file, &to).is_err());
        assert_eq!(file.all().unwrap().len(), 2);
        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn move_all_with_no_file_is_a_no_op() {
        let dir = std::env::temp_dir().join(format!("cortex-move-none-{}", std::process::id()));
        let to = MemoryStore { map: Mutex::default(), fail_on: None };
        move_all(&FileStore::new(dir.join("secrets.json")), &to).unwrap();
        assert!(to.map.lock().unwrap().is_empty());
    }
}
