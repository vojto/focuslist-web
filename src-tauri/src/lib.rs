/*
 * The native shell around the web app. Opens the window described in
 * tauri.conf.json and loads the Vite build into it. The app itself needs
 * nothing from Rust yet: the document lives in the webview's localStorage.
 */
pub fn run() {
  tauri::Builder::default()
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
