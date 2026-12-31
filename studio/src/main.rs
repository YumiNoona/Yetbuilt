#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod library;

use library::{Library, ProjectList, write_atomic};
use serde_json::Value;
use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{Manager, State};
use uuid::Uuid;

#[tauri::command]
async fn save_project(library: State<'_, Library>, project: Value) -> Result<(), String> {
    library.save(&project)
}
#[tauri::command]
async fn open_project(library: State<'_, Library>, id: Uuid) -> Result<Value, String> {
    library.load(id)
}
#[tauri::command]
async fn list_projects(library: State<'_, Library>) -> Result<ProjectList, String> {
    library.list()
}
#[tauri::command]
async fn remove_project(library: State<'_, Library>, id: Uuid) -> Result<(), String> {
    library.remove(id)
}
#[tauri::command]
async fn export_file(
    window: tauri::Window,
    title: String,
    tour: bool,
    package: Option<bool>,
    contents: String,
) -> Result<bool, String> {
    let ext = if tour { "html" } else if package.unwrap_or(false) { "yb" } else { "json" };
    let name: String = title
        .chars()
        .filter(|c| c.is_alphanumeric() || " -_".contains(*c))
        .take(80)
        .collect();
    let dialog = rfd::AsyncFileDialog::new()
        .set_parent(&window)
        .set_title("Save export")
        .set_file_name(format!(
            "{}.{ext}",
            if name.trim().is_empty() {
                "YetBuilt"
            } else {
                name.trim()
            }
        ))
        .add_filter(
            if tour {
                "Interactive tour"
            } else {
                "Editable project"
            },
            &[ext],
        );
    let Some(file) = dialog.save_file().await else {
        return Ok(false);
    };
    write_atomic(file.path(), contents.as_bytes())?;
    Ok(true)
}
#[tauri::command]
async fn preview_tour(app: tauri::AppHandle, id: Uuid, contents: String) -> Result<(), String> {
    let dir = app
        .path()
        .app_cache_dir()
        .map_err(|e| e.to_string())?
        .join("previews");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let path = dir.join(format!("{id}.html"));
    write_atomic(&path, contents.as_bytes())?;
    std::process::Command::new("explorer.exe")
        .arg(path)
        .spawn()
        .map_err(|e| e.to_string())?;
    Ok(())
}
fn sales_demo_url(value: &str) -> Result<tauri::Url, String> {
    let url = tauri::Url::parse(value).map_err(|_| "Invalid website URL")?;
    let local = matches!(url.host_str(), Some("localhost" | "127.0.0.1" | "[::1]"));
    if !url.username().is_empty()
        || url.password().is_some()
        || !(url.scheme() == "https" || url.scheme() == "http" && local)
    {
        return Err("Use HTTPS or HTTP on localhost".into());
    }
    Ok(url)
}
#[tauri::command]
fn open_sales_demo(url: String) -> Result<(), String> {
    let url = sales_demo_url(&url)?;
    std::process::Command::new("explorer.exe")
        .arg(url.as_str())
        .spawn()
        .map_err(|e| e.to_string())?;
    Ok(())
}
#[cfg(test)]
mod sales_tests {
    use super::sales_demo_url;
    #[test]
    fn validates_external_demo_links() {
        assert!(
            sales_demo_url("https://yuminoona.github.io/Yetbuilt/crm.html#import=demo").is_ok()
        );
        assert!(sales_demo_url("http://127.0.0.1:8475/crm.html").is_ok());
        for value in [
            "javascript:alert(1)",
            "file:///C:/Windows",
            "http://example.com",
            "https://user:password@example.com",
        ] {
            assert!(sales_demo_url(value).is_err());
        }
    }
}
#[tauri::command]
fn editor_ready(ready: State<'_, AtomicBool>) {
    ready.store(true, Ordering::Release);
}
#[tauri::command]
fn finish_close(window: tauri::Window) -> Result<(), String> {
    window.destroy().map_err(|e| e.to_string())
}

fn main() {
    let result = tauri::Builder::default()
        .manage(AtomicBool::new(false))
        .setup(|app| {
            let root = app.path().app_local_data_dir()?.join("projects");
            app.manage(Library::open(root).map_err(std::io::Error::other)?);
            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                if window.state::<AtomicBool>().load(Ordering::Acquire) {
                    if let Some(view) = window.get_webview_window("main") {
                        if view.eval("window.closeStudio()").is_ok() {
                            api.prevent_close();
                        }
                    }
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            save_project,
            open_project,
            list_projects,
            remove_project,
            export_file,
            preview_tour,
            open_sales_demo,
            editor_ready,
            finish_close
        ])
        .run(tauri::generate_context!());
    if let Err(error) = result {
        rfd::MessageDialog::new()
            .set_title("YetBuilt Studio")
            .set_description(error.to_string())
            .show();
    }
}
