#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use serde_json::{Value, json};
use std::{sync::Mutex, time::Duration};
use tauri::State;

struct Sales {
    client: reqwest::Client,
    token: Mutex<Option<String>>,
}
fn permitted(path: &str) -> bool {
    matches!(
        path,
        "/sales/login"
            | "/sales/snapshot"
            | "/sales/inventory"
            | "/sales/undo"
            | "/sales/palette"
            | "/sales/lead"
            | "/sales/appearance"
    )
}
#[tauri::command]
async fn crm_http(
    path: String,
    body: Option<Value>,
    sales: State<'_, Sales>,
) -> Result<Value, String> {
    if !permitted(&path) {
        return Err("Unsupported sales action".into());
    }
    let url = format!("{}{}", include_str!("../endpoint.txt").trim(), path);
    let mut request = if let Some(body) = body {
        sales.client.post(url).json(&body)
    } else {
        sales.client.get(url)
    };
    let token = sales
        .token
        .lock()
        .map_err(|_| "Session unavailable")?
        .clone();
    if let Some(token) = token {
        request = request.bearer_auth(token);
    }
    let response = request
        .send()
        .await
        .map_err(|_| "Could not reach the live service. Check your connection.")?;
    let status = response.status().as_u16();
    let mut value: Value = response
        .json()
        .await
        .map_err(|_| "Invalid response from the live service")?;
    if status == 401 {
        *sales.token.lock().map_err(|_| "Session unavailable")? = None;
    }
    if path == "/sales/login" && status == 200 {
        let token = value
            .get("token")
            .and_then(Value::as_str)
            .ok_or("Sign-in response is incomplete")?
            .to_owned();
        *sales.token.lock().map_err(|_| "Session unavailable")? = Some(token);
        value
            .as_object_mut()
            .ok_or("Invalid sign-in response")?
            .remove("token");
    }
    if status >= 400 {
        value["status"] = json!(status);
    }
    Ok(value)
}
#[tauri::command]
fn crm_logout(sales: State<'_, Sales>) -> Result<(), String> {
    *sales.token.lock().map_err(|_| "Session unavailable")? = None;
    Ok(())
}
#[tauri::command]
fn crm_open_visitor() -> Result<(), String> {
    std::process::Command::new("explorer.exe")
        .arg("https://yuminoona.github.io/Yetbuilt/?building=aurora#tower/9")
        .spawn()
        .map_err(|e| e.to_string())?;
    Ok(())
}
fn main() {
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(15))
        .pool_idle_timeout(Duration::from_secs(60))
        .pool_max_idle_per_host(2)
        .https_only(true)
        .build()
        .expect("HTTP client");
    tauri::Builder::default()
        .manage(Sales {
            client,
            token: Mutex::new(None),
        })
        .invoke_handler(tauri::generate_handler![
            crm_http,
            crm_logout,
            crm_open_visitor
        ])
        .run(tauri::generate_context!())
        .expect("Could not start YetBuilt CRM");
}
#[cfg(test)]
mod tests {
    #[test]
    fn limits_native_requests_to_sales_actions() {
        assert!(super::permitted("/sales/snapshot"));
        for path in [
            "https://example.com",
            "/sales/../visitor/register",
            "/visitor/register",
            "/sales/snapshot?token=x",
        ] {
            assert!(!super::permitted(path));
        }
    }
}
