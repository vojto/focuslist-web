import { cloudflare } from "@cloudflare/vite-plugin"
import { defineConfig } from "vite"

/*
 * Runs and builds the sync server through Cloudflare's Vite plugin, which
 * reads cloudflare.config.ts. `npm run dev -w @focuslist/sync` serves it at
 * http://localhost:8787, the address the desktop app's dev build syncs with.
 */

export default defineConfig({
  plugins: [cloudflare()],
  server: { port: 8787, strictPort: true },
})
