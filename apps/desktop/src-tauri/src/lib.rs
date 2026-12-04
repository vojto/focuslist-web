/*
 * The native shell around the web app. Opens the window described in
 * tauri.conf.json and loads the Vite build into it. The app needs two things
 * from Rust: file access, for the document (a JSON file in the app's data
 * folder, read and written from the web side, src/store/file-persister.ts),
 * and HTTP, for the automatic estimates (src/store/jev.ts). A webview's own
 * fetch is held to CORS, which the estimate service does not open to apps;
 * the HTTP plugin's requests come from Rust and are not.
 */
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_fs::init())
    .plugin(tauri_plugin_http::init())
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
