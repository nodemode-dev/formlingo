use tauri::{AppHandle, Manager, Runtime};

const FILE: &str = "titlebar.json";

#[cfg(target_os = "linux")]
fn file() -> std::path::PathBuf {
    crate::data_folder().join(FILE)
}

#[cfg(target_os = "linux")]
pub fn desktop_titlebar() -> bool {
    std::fs::read_to_string(file())
        .ok()
        .and_then(|text| serde_json::from_str::<serde_json::Value>(&text).ok())
        .and_then(|value| value.get("desktop").and_then(|on| on.as_bool()))
        .unwrap_or(false)
}

#[cfg(not(target_os = "linux"))]
pub fn desktop_titlebar() -> bool {
    false
}

pub fn decorated() -> bool {
    cfg!(target_os = "macos") || desktop_titlebar()
}

pub fn mode() -> &'static str {
    if cfg!(target_os = "macos") {
        "mac"
    } else if desktop_titlebar() {
        "desktop"
    } else {
        "own"
    }
}

#[tauri::command]
pub fn titlebar_get() -> serde_json::Value {
    serde_json::json!({ "mode": mode(), "desktop": desktop_titlebar(), "setting": cfg!(target_os = "linux") })
}

#[cfg(target_os = "linux")]
#[tauri::command]
pub fn titlebar_set<R: Runtime>(app: AppHandle<R>, desktop: bool) -> Result<serde_json::Value, String> {
    let path = file();
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    }
    std::fs::write(&path, format!("{{\"desktop\":{desktop}}}\n")).map_err(|e| e.to_string())?;
    if let Some(window) = app.get_webview_window("main") {
        window.set_decorations(desktop).map_err(|e| e.to_string())?;
    }
    Ok(titlebar_get())
}

#[cfg(not(target_os = "linux"))]
#[tauri::command]
pub fn titlebar_set<R: Runtime>(app: AppHandle<R>, desktop: bool) -> Result<serde_json::Value, String> {
    let _ = (app.get_webview_window("main"), desktop);
    Ok(titlebar_get())
}
