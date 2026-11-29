import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [
    react({
      babel: {
        plugins: [["babel-plugin-react-compiler", {}]],
      },
    }),
    tailwindcss(),
  ],
  // The Tauri shell loads the dev server from this exact address
  // (devUrl in src-tauri/tauri.conf.json), so the port must not drift.
  server: { port: 5174, strictPort: true },
})
