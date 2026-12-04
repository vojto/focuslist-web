# FocusList

A todo app for the Mac (and soon the iPhone), synced through Cloudflare.

| Folder          | What                                       |
| --------------- | ------------------------------------------ |
| `apps/desktop`  | The Mac app (Vite, React, Tauri)           |
| `apps/mobile`   | The iPhone app (Expo)                      |
| `apps/sync`     | The sync server (Cloudflare Worker)        |
| `apps/cli`      | `fl`, the command line                     |
| `packages/core` | Shared: data, operations, sync and sign-in |

```sh
npm install
npm run dev            # desktop app on :5174 + sync server on :8787
npm run deploy         # build the Mac app into /Applications
npm run deploy:sync    # deploy the sync server to Cloudflare
npm run ios -w @focuslist/mobile   # the iPhone app in the simulator
```

In development, sign-in codes are printed in the sync server's log.
