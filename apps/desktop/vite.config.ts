import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv } from "vite"

// The automatic estimates (src/store/jev.ts) call TypeSafe's Jev with the key
// FoodMark already has, read from FoodMark's .env next to this checkout, so
// there is no second copy to keep in sync. TYPESAFE_API_KEY in the
// environment (or in a .env.local here) wins. The key ends up in the bundle:
// fine while the app only runs on this machine; a shared build needs a
// backend in front of Jev instead.
const FOODMARK_ENV_FILES = [
  "../../../foodmark/.env",
  "../../../foodmark/rails/.env",
]

function typesafeApiKey(mode: string): string {
  const fromEnv = loadEnv(mode, process.cwd(), "").TYPESAFE_API_KEY
  if (fromEnv) return fromEnv

  for (const file of FOODMARK_ENV_FILES) {
    const path = resolve(import.meta.dirname, file)
    if (!existsSync(path)) continue
    const match = /^TYPESAFE_API_KEY=["']?([^"'\s]+)/m.exec(
      readFileSync(path, "utf8"),
    )
    if (match?.[1]) return match[1]
  }
  return ""
}

export default defineConfig(({ mode }) => ({
  plugins: [
    react({
      babel: {
        plugins: [["babel-plugin-react-compiler", {}]],
      },
    }),
    tailwindcss(),
  ],
  define: {
    __TYPESAFE_API_KEY__: JSON.stringify(typesafeApiKey(mode)),
  },
  server: {
    // The Tauri shell loads the dev server from this exact address
    // (devUrl in src-tauri/tauri.conf.json), so the port must not drift.
    port: 5174,
    strictPort: true,
    // TypeSafe turns away requests from a browser origin, so in a plain
    // browser Jev is reached through the dev server, which drops the Origin
    // header on the way. The Mac app goes through the HTTP plugin instead.
    proxy: {
      "/typesafe": {
        target: "https://api.typesafe.ai",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/typesafe/, ""),
        configure: (proxy) => {
          proxy.on("proxyReq", (proxyRequest) => {
            proxyRequest.removeHeader("origin")
            proxyRequest.removeHeader("referer")
          })
        },
      },
    },
  },
}))
