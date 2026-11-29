/*
 * The native shell around the web app. Opens the window described in
 * tauri.conf.json and loads the Vite build into it. The only thing the
 * app needs from Rust is file access: the document is a JSON file in the app's
 * data folder, read and written from the web side (src/store/file-persister.ts).
 */
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_fs::init())
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
