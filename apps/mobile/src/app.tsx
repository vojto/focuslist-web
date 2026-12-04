import { StatusBar } from "expo-status-bar"
import { SafeAreaProvider } from "react-native-safe-area-context"
import HomeScreen from "./screens/home-screen"
import SignInScreen from "./screens/sign-in-screen"
import { useAccountStore } from "./store/account"
import StoreProvider from "./store/store-provider"

/*
 * The iPhone app. Like the Mac app it opens on an account: signing in
 * comes first, then today's tasks and the Backlog, synced with the Mac.
 */
export default function App() {
  const account = useAccountStore((state) => state.account)

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {account === undefined ? (
        <SignInScreen />
      ) : (
        <StoreProvider account={account} key={account.token}>
          <HomeScreen />
        </StoreProvider>
      )}
    </SafeAreaProvider>
  )
}
