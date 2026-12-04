import MainScreen from "./screens/main-screen"
import SignInScreen from "./screens/sign-in-screen"
import { useAccountStore } from "./store/account"
import StoreProvider from "./store/store-provider"

// Signing in comes first: the app only opens on an account, so what it
// shows is always what syncs.
export default function App() {
  const account = useAccountStore((state) => state.account)

  if (account === undefined) {
    return <SignInScreen />
  }
  return (
    <StoreProvider account={account} key={account.token}>
      <MainScreen />
    </StoreProvider>
  )
}
