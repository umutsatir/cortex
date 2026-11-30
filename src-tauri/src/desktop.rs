//! Desktop-only pieces: the menu bar item and the global quick-add shortcut.

use std::sync::Mutex;

use tauri::image::Image;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::{AppHandle, Manager, Runtime};

use crate::quick;
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut, ShortcutState};

const TRAY_ID: &str = "cortex";
const MAIN: &str = "main";
/// The shortcut currently registered for quick add, if any. The lock also serialises
/// changes, so two quick calls can't both try to register the same keys.
static QUICK_SHORTCUT: Mutex<Option<Shortcut>> = Mutex::new(None);

pub fn plugin() -> tauri::plugin::TauriPlugin<tauri::Wry> {
    tauri_plugin_global_shortcut::Builder::new()
        .with_handler(|app, shortcut, event| {
            let ours = QUICK_SHORTCUT.lock().map(|c| c.as_ref() == Some(shortcut)).unwrap_or(false);
            if ours && event.state() == ShortcutState::Pressed {
                quick::toggle(app);
            }
        })
        .build()
}

pub fn setup(app: &tauri::App) -> tauri::Result<()> {
    quick::build(app.handle())?;

    TrayIconBuilder::with_id(TRAY_ID)
        .icon(Image::from_bytes(include_bytes!("../icons/tray.png"))?)
        .icon_as_template(true)
        .tooltip("Cortex")
        .menu(&build_menu(app.handle(), &["Open Cortex", "Quick add…", "Quit Cortex"])?)
        .show_menu_on_left_click(true)
        .on_menu_event(|app, event| match event.id().as_ref() {
            "open" => show_main(app),
            "quick" => quick::show(app),
            "quit" => app.exit(0),
            _ => {}
        })
        .build(app)?;
    Ok(())
}

fn build_menu<R: Runtime>(app: &AppHandle<R>, labels: &[&str]) -> tauri::Result<Menu<R>> {
    let label = |i: usize, fallback: &'static str| labels.get(i).copied().unwrap_or(fallback);
    Menu::with_items(
        app,
        &[
            &MenuItem::with_id(app, "open", label(0, "Open Cortex"), true, None::<&str>)?,
            &MenuItem::with_id(app, "quick", label(1, "Quick add…"), true, None::<&str>)?,
            &PredefinedMenuItem::separator(app)?,
            &MenuItem::with_id(app, "quit", label(2, "Quit Cortex"), true, None::<&str>)?,
        ],
    )
}

fn show_main<R: Runtime>(app: &AppHandle<R>) {
    if let Some(w) = app.get_webview_window(MAIN) {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}

/// Menu bar item: visibility, the text next to the icon and the (translated) menu labels.
#[tauri::command]
pub fn tray_update(app: AppHandle, visible: bool, title: Option<String>, labels: Vec<String>) -> Result<(), String> {
    let tray = app.tray_by_id(TRAY_ID).ok_or("tray not found")?;
    let labels: Vec<&str> = labels.iter().map(String::as_str).collect();
    tray.set_menu(Some(build_menu(&app, &labels).map_err(|e| e.to_string())?))
        .map_err(|e| e.to_string())?;
    tray.set_title(title.as_deref()).map_err(|e| e.to_string())?;
    tray.set_visible(visible).map_err(|e| e.to_string())
}

/// Parses the frontend's shortcut string; the error is the code the frontend expects.
fn parse_shortcut(s: &str) -> Result<Shortcut, String> {
    s.parse::<Shortcut>().map_err(|_| "invalid".to_string())
}

/// Sets the quick-add shortcut ("Alt+Space", "Super+Shift+KeyK"), or turns it off with
/// `None`. Errors: "invalid" for keys that can't be parsed, "taken" when macOS won't give
/// them to us (another app already uses them); the shortcut is then off.
#[tauri::command]
pub fn set_quick_shortcut(app: AppHandle, shortcut: Option<String>) -> Result<(), String> {
    let wanted = shortcut.as_deref().map(parse_shortcut).transpose()?;
    let mut current = QUICK_SHORTCUT.lock().map_err(|e| e.to_string())?;
    if *current == wanted {
        return Ok(());
    }
    let gs = app.global_shortcut();
    if let Some(old) = current.take() {
        let _ = gs.unregister(old);
    }
    if let Some(sc) = wanted {
        gs.register(sc).map_err(|_| "taken".to_string())?;
        *current = Some(sc);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use tauri_plugin_global_shortcut::{Code, Modifiers};

    #[test]
    fn parses_the_frontends_shortcut_strings() {
        assert_eq!(parse_shortcut("Alt+Space"), Ok(Shortcut::new(Some(Modifiers::ALT), Code::Space)));
        assert_eq!(
            parse_shortcut("Super+Shift+KeyK"),
            Ok(Shortcut::new(Some(Modifiers::SUPER | Modifiers::SHIFT), Code::KeyK))
        );
        assert_eq!(
            parse_shortcut("Control+Alt+Digit1"),
            Ok(Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::Digit1))
        );
    }

    #[test]
    fn rejects_unparseable_keys_as_invalid() {
        assert_eq!(parse_shortcut("nonsense"), Err("invalid".to_string()));
        assert_eq!(parse_shortcut("Alt+"), Err("invalid".to_string()));
    }
}
