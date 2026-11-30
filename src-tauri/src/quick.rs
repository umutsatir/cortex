//! The global quick-add box (⌥Space by default).
//!
//! On macOS it is an `NSPanel` with the non-activating style, like Spotlight or Raycast:
//! it takes keyboard focus without bringing Cortex (and its main window) to the front, which
//! macOS 14+ wouldn't allow a plain window to do anyway. When focus moves elsewhere (a click
//! into another app, another window) the panel resigns key and hides itself.

// The panel_event! macro needs the explicit `-> ()`.
#![allow(clippy::unused_unit)]

use tauri::{AppHandle, Emitter, LogicalPosition, LogicalSize, Manager, WebviewUrl, WebviewWindowBuilder};

pub const QUICK: &str = "quick";
/// Logical size of the panel. It's transparent; the box sits at the top with room around it
/// for its shadow and below it for the label suggestions.
const QUICK_W: f64 = 680.0;
const QUICK_H: f64 = 280.0;

#[cfg(target_os = "macos")]
tauri_nspanel::tauri_panel! {
    panel!(QuickPanel {
        config: {
            can_become_key_window: true,
            is_floating_panel: true
        }
    })

    panel_event!(QuickPanelEvents {
        window_did_resign_key(notification: &NSNotification) -> ()
    })
}

pub fn build(app: &AppHandle) -> tauri::Result<()> {
    let win = WebviewWindowBuilder::new(app, QUICK, WebviewUrl::App("index.html".into()))
        .title("Cortex Quick Add")
        .inner_size(QUICK_W, QUICK_H)
        .resizable(false)
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .skip_taskbar(true)
        .visible(false)
        .focused(false)
        .build()?;

    #[cfg(target_os = "macos")]
    {
        use std::sync::Arc;
        use tauri_nspanel::objc2_app_kit::{NSWindowCollectionBehavior, NSWindowStyleMask};
        use tauri_nspanel::{PanelLevel, WebviewWindowExt};

        let panel = win.to_panel::<QuickPanel>()?;
        let _ = panel.add_style_mask(NSWindowStyleMask::NonactivatingPanel);
        panel.set_level(PanelLevel::Floating.value());
        panel.set_has_shadow(false);
        panel.set_hides_on_deactivate(false);
        // Every Space, and on top of full-screen apps.
        panel.set_collection_behavior(
            NSWindowCollectionBehavior::CanJoinAllSpaces | NSWindowCollectionBehavior::FullScreenAuxiliary,
        );

        let events = QuickPanelEvents::new();
        let weak = Arc::downgrade(&panel);
        events.window_did_resign_key(move |_| {
            if let Some(p) = weak.upgrade() {
                p.hide();
            }
        });
        panel.set_event_handler(Some(events.as_ref()));
    }
    #[cfg(not(target_os = "macos"))]
    let _ = win;
    Ok(())
}

fn is_open(app: &AppHandle) -> bool {
    #[cfg(target_os = "macos")]
    {
        use tauri_nspanel::ManagerExt;
        app.get_webview_panel(QUICK).map(|p| p.is_visible()).unwrap_or(false)
    }
    #[cfg(not(target_os = "macos"))]
    {
        app.get_webview_window(QUICK).and_then(|w| w.is_visible().ok()).unwrap_or(false)
    }
}

pub fn toggle(app: &AppHandle) {
    if is_open(app) {
        hide(app);
    } else {
        show(app);
    }
}

pub fn show(app: &AppHandle) {
    let Some(win) = app.get_webview_window(QUICK) else { return };

    // Centre it on the screen the pointer is on, a bit above the middle. Positions are set in
    // points: physical pixels get converted with the window's own scale factor, which is wrong
    // as soon as the target screen has a different one.
    let monitors = app.available_monitors().unwrap_or_default();
    let monitor = app
        .cursor_position()
        .ok()
        .and_then(|p| {
            monitors.iter().find(|m| {
                let (pos, size) = (m.position(), m.size());
                p.x >= pos.x as f64
                    && p.x < pos.x as f64 + size.width as f64
                    && p.y >= pos.y as f64
                    && p.y < pos.y as f64 + size.height as f64
            })
        })
        .cloned()
        .or_else(|| app.primary_monitor().ok().flatten());
    if let Some(m) = monitor {
        let scale = m.scale_factor();
        let pos = m.position().to_logical::<f64>(scale);
        let size = m.size().to_logical::<f64>(scale);
        let _ = win.set_size(LogicalSize::new(QUICK_W, QUICK_H));
        let _ = win.set_position(LogicalPosition::new(
            pos.x + (size.width - QUICK_W) / 2.0,
            pos.y + size.height * 0.24,
        ));
    }

    // Shown fully transparent first: the page still shows the box as it was left last time
    // and only repaints once the panel is on screen (WebKit doesn't paint hidden windows).
    // The page resets the box, then calls `quick_reveal`; a timer reveals it regardless.
    #[cfg(target_os = "macos")]
    {
        use tauri_nspanel::ManagerExt;
        if let Ok(p) = app.get_webview_panel(QUICK) {
            p.set_alpha_value(0.0);
            p.show_and_make_key();
        }
        let handle = app.clone();
        let opened = OPENED.fetch_add(1, Ordering::Relaxed) + 1;
        std::thread::spawn(move || {
            std::thread::sleep(std::time::Duration::from_millis(250));
            if OPENED.load(Ordering::Relaxed) == opened {
                reveal(&handle);
            }
        });
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = win.show();
        let _ = win.set_focus();
    }
    let _ = win.emit_to(QUICK, "quick-show", ());
}

/// Counts opens, so the fallback timer of an earlier open doesn't act on a later one.
#[cfg(target_os = "macos")]
static OPENED: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
#[cfg(target_os = "macos")]
use std::sync::atomic::Ordering;

fn reveal(app: &AppHandle) {
    #[cfg(target_os = "macos")]
    {
        use tauri_nspanel::ManagerExt;
        let handle = app.clone();
        // AppKit calls belong on the main thread (the fallback timer runs on its own).
        let _ = app.run_on_main_thread(move || {
            if let Ok(p) = handle.get_webview_panel(QUICK) {
                p.set_alpha_value(1.0);
            }
        });
    }
    #[cfg(not(target_os = "macos"))]
    let _ = app;
}

/// Called by the page once the box is reset and its open animation can start.
#[tauri::command]
pub fn quick_reveal(app: AppHandle) {
    reveal(&app);
}

/// Hides the box. Cortex was never activated, so focus simply stays with (or returns to)
/// whatever app you were in.
pub fn hide(app: &AppHandle) {
    #[cfg(target_os = "macos")]
    {
        use tauri_nspanel::ManagerExt;
        if let Ok(p) = app.get_webview_panel(QUICK) {
            p.hide();
        }
    }
    #[cfg(not(target_os = "macos"))]
    if let Some(w) = app.get_webview_window(QUICK) {
        let _ = w.hide();
    }
}

/// Esc / Enter in the box, or a click on its empty surroundings.
#[tauri::command]
pub fn quick_close(app: AppHandle) {
    hide(&app);
}
