mod account;
mod backup;
mod caldav;
#[cfg(desktop)]
mod desktop;
#[cfg(desktop)]
mod quick;
mod events;
mod google;
mod ical;
mod loopback;
mod secrets;

/// Removes whatever credential is stored for an integration account.
#[tauri::command]
fn integration_forget(account_id: String) -> Result<(), String> {
    secrets::delete(&account_id)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    #[cfg(desktop)]
    let builder = builder.plugin(desktop::plugin());
    #[cfg(target_os = "macos")]
    let builder = builder.plugin(tauri_nspanel::init());
    builder
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_sql::Builder::default().build())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_dialog::init())
        .manage(google::TokenCache::default())
        .manage(account::PendingSignIn::default())
        .setup(|app| {
            use tauri::Manager;
            secrets::init(app.path().app_data_dir()?);
            #[cfg(desktop)]
            desktop::setup(app)?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            integration_forget,
            account::account_storage_get,
            account::account_storage_set,
            account::account_storage_remove,
            account::account_browser_sign_in,
            account::account_cancel_sign_in,
            backup::backup_save,
            backup::backup_open,
            caldav::caldav_connect,
            caldav::caldav_list_calendars,
            caldav::caldav_migrate_secret,
            caldav::caldav_get_events,
            google::google_is_configured,
            google::google_connect,
            google::google_cancel_connect,
            google::google_list_calendars,
            google::google_get_events,
            google::google_disconnect,
            desktop::tray_update,
            quick::quick_close,
            quick::quick_reveal,
            desktop::set_quick_shortcut,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
