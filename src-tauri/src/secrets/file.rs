//! `secrets.json` in the app's data directory, readable only by the user (0600).
//!
//! Where credentials lived before builds were Developer ID signed, and still the store
//! for debug builds (see `mod.rs`). Release builds move its contents into the Keychain.

use super::SecretStore;
use std::collections::BTreeMap;
use std::fs;
use std::io::Write;
use std::path::PathBuf;
use std::sync::Mutex;

pub struct FileStore {
    path: PathBuf,
    lock: Mutex<()>,
}

impl FileStore {
    pub fn new(path: PathBuf) -> Self {
        Self { path, lock: Mutex::new(()) }
    }

    /// Every stored secret, by account id.
    pub fn all(&self) -> Result<BTreeMap<String, String>, String> {
        let _g = self.lock.lock().map_err(|e| e.to_string())?;
        self.load()
    }

    /// Deletes the file; fine when it doesn't exist.
    pub fn remove(&self) -> Result<(), String> {
        let _g = self.lock.lock().map_err(|e| e.to_string())?;
        match fs::remove_file(&self.path) {
            Err(e) if e.kind() != std::io::ErrorKind::NotFound => Err(e.to_string()),
            _ => Ok(()),
        }
    }

    fn load(&self) -> Result<BTreeMap<String, String>, String> {
        match fs::read_to_string(&self.path) {
            Ok(s) if s.trim().is_empty() => Ok(BTreeMap::new()),
            Ok(s) => serde_json::from_str(&s).map_err(|e| format!("Secret store is unreadable: {e}")),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(BTreeMap::new()),
            Err(e) => Err(e.to_string()),
        }
    }

    /// Writes atomically (temp file + rename) with owner-only permissions.
    fn save(&self, map: &BTreeMap<String, String>) -> Result<(), String> {
        if let Some(dir) = self.path.parent() {
            fs::create_dir_all(dir).map_err(|e| e.to_string())?;
        }
        let tmp = self.path.with_extension("json.tmp");
        let json = serde_json::to_vec_pretty(map).map_err(|e| e.to_string())?;
        {
            let mut opts = fs::OpenOptions::new();
            opts.write(true).create(true).truncate(true);
            #[cfg(unix)]
            {
                use std::os::unix::fs::OpenOptionsExt;
                opts.mode(0o600);
            }
            let mut f = opts.open(&tmp).map_err(|e| e.to_string())?;
            f.write_all(&json).map_err(|e| e.to_string())?;
            f.sync_all().map_err(|e| e.to_string())?;
        }
        fs::rename(&tmp, &self.path).map_err(|e| e.to_string())
    }
}

impl SecretStore for FileStore {
    fn get(&self, account_id: &str) -> Result<Option<String>, String> {
        let _g = self.lock.lock().map_err(|e| e.to_string())?;
        Ok(self.load()?.get(account_id).cloned())
    }

    fn set(&self, account_id: &str, secret: &str) -> Result<(), String> {
        let _g = self.lock.lock().map_err(|e| e.to_string())?;
        let mut map = self.load()?;
        map.insert(account_id.to_string(), secret.to_string());
        self.save(&map)
    }

    fn delete(&self, account_id: &str) -> Result<(), String> {
        let _g = self.lock.lock().map_err(|e| e.to_string())?;
        let mut map = self.load()?;
        if map.remove(account_id).is_some() {
            self.save(&map)?;
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn roundtrip_permissions_and_remove() {
        let dir = std::env::temp_dir().join(format!("cortex-secrets-{}", std::process::id()));
        let store = FileStore::new(dir.join("secrets.json"));
        assert_eq!(store.get("apple:a@b.c").unwrap(), None);
        store.set("apple:a@b.c", "pw1").unwrap();
        store.set("google:x@y.z", "tok").unwrap();
        assert_eq!(store.get("apple:a@b.c").unwrap().as_deref(), Some("pw1"));
        store.delete("apple:a@b.c").unwrap();
        assert_eq!(store.get("apple:a@b.c").unwrap(), None);
        assert_eq!(store.all().unwrap().len(), 1);
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let mode = fs::metadata(dir.join("secrets.json")).unwrap().permissions().mode();
            assert_eq!(mode & 0o777, 0o600);
        }
        store.remove().unwrap();
        store.remove().unwrap(); // already gone is fine
        assert!(store.all().unwrap().is_empty());
        let _ = fs::remove_dir_all(dir);
    }
}
