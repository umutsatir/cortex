//! The Cortex account (Supabase Auth). The frontend talks to Supabase; this side keeps the
//! session in the secret store and runs the browser part of Google and Apple sign-in.

use std::sync::{Arc, Mutex};
use std::time::Duration;

use tauri::{AppHandle, State};
use tauri_plugin_opener::OpenerExt;
use tokio::net::TcpListener;
use tokio::sync::Notify;

use crate::{loopback, secrets};

/// Fixed, because Supabase only sends the browser back to listed redirect URLs.
/// Keep in sync with `AUTH_PORT` in `src/lib/account.ts`.
const AUTH_PORT: u16 = 53682;
/// Long enough to find the email with the sign-in link.
const LOGIN_TIMEOUT: Duration = Duration::from_secs(600);

/// The sign-in waiting for the browser, so it can be cancelled.
#[derive(Default)]
pub struct PendingSignIn(Mutex<Option<Arc<Notify>>>);

/// Keys in the secret store for the account session, kept apart from calendar credentials:
/// the webview can only reach these.
fn session_key(key: &str) -> Result<String, String> {
    if key.is_empty() || key.len() > 200 || !key.chars().all(|c| c.is_ascii_alphanumeric() || "-_.".contains(c)) {
        return Err(format!("not an account storage key: {key}"));
    }
    Ok(format!("account:{key}"))
}

#[tauri::command]
pub fn account_storage_get(key: String) -> Result<Option<String>, String> {
    secrets::get(&session_key(&key)?)
}

#[tauri::command]
pub fn account_storage_set(key: String, value: String) -> Result<(), String> {
    secrets::set(&session_key(&key)?, &value)
}

#[tauri::command]
pub fn account_storage_remove(key: String) -> Result<(), String> {
    secrets::delete(&session_key(&key)?)
}

/// Binds the sign-in port, giving a sign-in that was just cancelled a moment to let go of it.
async fn bind() -> Result<TcpListener, String> {
    let mut last = String::new();
    for _ in 0..20 {
        match TcpListener::bind(("127.0.0.1", AUTH_PORT)).await {
            Ok(listener) => return Ok(listener),
            Err(e) => last = e.to_string(),
        }
        tokio::time::sleep(Duration::from_millis(50)).await;
    }
    Err(format!("Couldn't listen for the sign-in on port {AUTH_PORT}: {last}"))
}

/// Waits for the browser to come back with a sign-in code for `state` and returns it. With
/// `url` (Google, Apple) it opens that page first; without (an emailed link) it only waits.
/// Starting a sign-in cancels the one before.
#[tauri::command]
pub async fn account_browser_sign_in(
    app: AppHandle,
    pending: State<'_, PendingSignIn>,
    url: Option<String>,
    state: String,
    provider: String,
) -> Result<String, String> {
    let cancel = Arc::new(Notify::new());
    if let Some(previous) = pending.0.lock().ok().and_then(|mut slot| slot.replace(cancel.clone())) {
        previous.notify_one();
    }
    let listener = bind().await?;
    if let Some(url) = url {
        app.opener().open_url(&url, None::<&str>).map_err(|e| e.to_string())?;
    }

    let code = tokio::select! {
        r = loopback::wait_for_code(&listener, &state, &provider) => r,
        _ = cancel.notified() => Err(format!("{provider} sign-in was cancelled")),
        _ = tokio::time::sleep(LOGIN_TIMEOUT) => Err(format!("{provider} sign-in timed out")),
    };
    if let Ok(mut slot) = pending.0.lock() {
        // Only clear our own entry; a newer sign-in may have taken the slot.
        if slot.as_ref().is_some_and(|n| Arc::ptr_eq(n, &cancel)) {
            *slot = None;
        }
    }
    code
}

#[tauri::command]
pub fn account_cancel_sign_in(pending: State<'_, PendingSignIn>) {
    if let Some(n) = pending.0.lock().ok().and_then(|mut slot| slot.take()) {
        n.notify_one();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn session_keys_live_under_their_own_prefix() {
        assert_eq!(session_key("sb-abc-auth-token").unwrap(), "account:sb-abc-auth-token");
        assert_eq!(session_key("sb-abc-auth-token-code-verifier").unwrap(), "account:sb-abc-auth-token-code-verifier");
    }

    #[test]
    fn refuses_keys_that_could_reach_other_secrets() {
        assert!(session_key("").is_err());
        assert!(session_key("google:me@example.com").is_err());
        assert!(session_key("../secrets").is_err());
        assert!(session_key(&"a".repeat(201)).is_err());
    }
}
