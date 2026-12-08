//! Backup files: the user picks where to save or what to open; the JSON itself is made and
//! read by the frontend. The webview gets no file-system access of its own for this.

use std::path::Path;

use tauri::AppHandle;
use tauri_plugin_dialog::DialogExt;

/// Larger than any real backup; anything bigger is the wrong file.
const MAX_BACKUP_BYTES: u64 = 50 * 1024 * 1024;

/// Asks where to save `contents` (suggesting `file_name`) and writes it there.
/// Returns false when the user cancels.
#[tauri::command]
pub async fn backup_save(
    app: AppHandle,
    file_name: String,
    contents: String,
) -> Result<bool, String> {
    let Some(picked) = app
        .dialog()
        .file()
        .set_file_name(&file_name)
        .add_filter("JSON", &["json"])
        .blocking_save_file()
    else {
        return Ok(false);
    };
    let path = picked.into_path().map_err(|e| e.to_string())?;
    std::fs::write(&path, contents).map_err(|e| e.to_string())?;
    Ok(true)
}

/// Asks for a backup file and returns its text; None when the user cancels.
#[tauri::command]
pub async fn backup_open(app: AppHandle) -> Result<Option<String>, String> {
    let Some(picked) = app
        .dialog()
        .file()
        .add_filter("JSON", &["json"])
        .blocking_pick_file()
    else {
        return Ok(None);
    };
    let path = picked.into_path().map_err(|e| e.to_string())?;
    read_backup(&path).map(Some)
}

/// Reads a backup as UTF-8 text, refusing files too large to be one.
fn read_backup(path: &Path) -> Result<String, String> {
    let size = std::fs::metadata(path).map_err(|e| e.to_string())?.len();
    if size > MAX_BACKUP_BYTES {
        return Err(format!("file is {size} bytes, larger than a backup can be"));
    }
    std::fs::read_to_string(path).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_a_text_file() {
        let path = std::env::temp_dir().join("cortex-backup-read-test.json");
        std::fs::write(&path, "{\"format\":\"cortex-backup\"}").unwrap();
        assert_eq!(
            read_backup(&path).unwrap(),
            "{\"format\":\"cortex-backup\"}"
        );
        std::fs::remove_file(&path).unwrap();
    }

    #[test]
    fn refuses_a_missing_or_oversized_file() {
        assert!(read_backup(Path::new("/nonexistent/cortex-backup.json")).is_err());
        let path = std::env::temp_dir().join("cortex-backup-big-test.json");
        let file = std::fs::File::create(&path).unwrap();
        file.set_len(MAX_BACKUP_BYTES + 1).unwrap();
        assert!(read_backup(&path).is_err());
        std::fs::remove_file(&path).unwrap();
    }

    #[test]
    fn refuses_a_file_that_is_not_text() {
        let path = std::env::temp_dir().join("cortex-backup-binary-test.json");
        std::fs::write(&path, [0xff, 0xfe, 0x00]).unwrap();
        assert!(read_backup(&path).is_err());
        std::fs::remove_file(&path).unwrap();
    }
}
