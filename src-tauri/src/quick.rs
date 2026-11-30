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

/// A monitor's frame in physical pixels and its scale factor: plain numbers, so the
/// placement maths can be tested without a running app.
#[derive(Debug, Clone, Copy, PartialEq)]
struct Screen {
    x: f64,
    y: f64,
    width: f64,
    height: f64,
    scale: f64,
}

impl From<&tauri::Monitor> for Screen {
    fn from(m: &tauri::Monitor) -> Self {
        let (pos, size) = (m.position(), m.size());
        Screen {
            x: pos.x as f64,
            y: pos.y as f64,
            width: size.width as f64,
            height: size.height as f64,
            scale: m.scale_factor(),
        }
    }
}

/// The screen under the cursor (physical pixels), else the primary one.
fn pick_screen(screens: &[Screen], cursor: Option<(f64, f64)>, primary: impl FnOnce() -> Option<Screen>) -> Option<Screen> {
    cursor
        .and_then(|(cx, cy)| {
            screens
                .iter()
                .find(|s| cx >= s.x && cx < s.x + s.width && cy >= s.y && cy < s.y + s.height)
                .copied()
        })
        .or_else(primary)
}

/// Top-left of the panel in logical points: centred horizontally, 24% down the screen.
fn quick_position(s: &Screen) -> (f64, f64) {
    let (x, y) = (s.x / s.scale, s.y / s.scale);
    let (width, height) = (s.width / s.scale, s.height / s.scale);
    (x + (width - QUICK_W) / 2.0, y + height * 0.24)
}

pub fn show(app: &AppHandle) {
    let Some(win) = app.get_webview_window(QUICK) else { return };

    // Centre it on the screen the pointer is on, a bit above the middle. Positions are set in
    // points: physical pixels get converted with the window's own scale factor, which is wrong
    // as soon as the target screen has a different one.
    let screens: Vec<Screen> = app.available_monitors().unwrap_or_default().iter().map(Screen::from).collect();
    let cursor = app.cursor_position().ok().map(|p| (p.x, p.y));
    let screen = pick_screen(&screens, cursor, || app.primary_monitor().ok().flatten().map(|m| Screen::from(&m)));
    if let Some(s) = screen {
        let (x, y) = quick_position(&s);
        let _ = win.set_size(LogicalSize::new(QUICK_W, QUICK_H));
        let _ = win.set_position(LogicalPosition::new(x, y));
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

#[cfg(test)]
mod tests {
    use super::*;

    /// A Retina laptop (2560×1600 px at 2×) with a 1× 1920×1080 display to its right.
    const LAPTOP: Screen = Screen { x: 0.0, y: 0.0, width: 2560.0, height: 1600.0, scale: 2.0 };
    const EXTERNAL: Screen = Screen { x: 2560.0, y: 0.0, width: 1920.0, height: 1080.0, scale: 1.0 };

    #[test]
    fn centres_on_a_retina_screen_in_points() {
        // 1280×800 pt: (1280 − 680) / 2 = 300, 800 × 0.24 = 192.
        assert_eq!(quick_position(&LAPTOP), (300.0, 192.0));
    }

    #[test]
    fn uses_the_screens_own_scale_factor() {
        // 2560 px at 1× is 2560 pt; (1920 − 680) / 2 = 620; 1080 × 0.24 = 259.2.
        let (x, y) = quick_position(&EXTERNAL);
        assert_eq!(x, 2560.0 + 620.0);
        assert!((y - 259.2).abs() < 1e-9);
    }

    #[test]
    fn picks_the_screen_under_the_cursor() {
        let screens = [LAPTOP, EXTERNAL];
        let no_primary = || None;
        assert_eq!(pick_screen(&screens, Some((100.0, 100.0)), no_primary), Some(LAPTOP));
        assert_eq!(pick_screen(&screens, Some((3000.0, 500.0)), no_primary), Some(EXTERNAL));
        // Right/bottom edges belong to the next screen (or none).
        assert_eq!(pick_screen(&screens, Some((2560.0, 0.0)), no_primary), Some(EXTERNAL));
        assert_eq!(pick_screen(&screens, Some((3000.0, 1080.0)), no_primary), None);
    }

    #[test]
    fn falls_back_to_the_primary_screen() {
        let screens = [LAPTOP, EXTERNAL];
        assert_eq!(pick_screen(&screens, None, || Some(LAPTOP)), Some(LAPTOP));
        assert_eq!(pick_screen(&screens, Some((-50.0, -50.0)), || Some(EXTERNAL)), Some(EXTERNAL));
        assert_eq!(pick_screen(&[], Some((10.0, 10.0)), || None), None);
    }

    #[test]
    fn does_not_ask_for_the_primary_when_the_cursor_screen_is_found() {
        let screen = pick_screen(&[LAPTOP], Some((1.0, 1.0)), || panic!("primary looked up"));
        assert_eq!(screen, Some(LAPTOP));
    }
}
