import { randomUUID } from "expo-crypto"
import { registerRootComponent } from "expo"
import App from "./src/app"

/*
 * The iPhone app's entry point. The shared operations name new rows with
 * crypto.randomUUID, which React Native lacks, so it is filled in first.
 */

const runtime = globalThis as { crypto?: { randomUUID?: () => string } }
runtime.crypto ??= {}
runtime.crypto.randomUUID ??= () => randomUUID()

registerRootComponent(App)
