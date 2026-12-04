import { useSignIn } from "@focuslist/core/use-sign-in"
import type { ComponentRef } from "react"
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"
import { accountApi, useAccountStore } from "../store/account"

/*
 * What the app shows until someone signs in: an email address, then the
 * six-digit code the server emails to it (@focuslist/core/use-sign-in).
 * The phone's twin of the desktop's sign-in screen.
 */
export default function SignInScreen() {
  const signIn = useSignIn(accountApi, useAccountStore.getState().setAccount)

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <View style={styles.form}>
        <Text style={styles.title}>Sign in to FocusList</Text>
        <Text style={styles.subtitle}>
          {signIn.isAwaitingCode
            ? `Enter the code we sent to ${signIn.email}.`
            : "Your tasks stay in sync on all your devices."}
        </Text>
        {signIn.isAwaitingCode ? (
          <TextInput
            autoComplete="one-time-code"
            key="code"
            keyboardType="number-pad"
            onChangeText={signIn.setCode}
            ref={focusOnMount}
            onSubmitEditing={() => void signIn.submit()}
            placeholder="123456"
            style={styles.input}
            textContentType="oneTimeCode"
            value={signIn.code}
          />
        ) : (
          <TextInput
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            key="email"
            keyboardType="email-address"
            onChangeText={signIn.setEmail}
            ref={focusOnMount}
            onSubmitEditing={() => void signIn.submit()}
            placeholder="you@example.com"
            returnKeyType="next"
            style={styles.input}
            textContentType="emailAddress"
            value={signIn.emailDraft}
          />
        )}
        {signIn.error === undefined ? null : (
          <Text style={styles.error}>{signIn.error}</Text>
        )}
        <Pressable
          disabled={signIn.isWorking}
          onPress={() => void signIn.submit()}
          style={[styles.button, signIn.isWorking && styles.buttonDisabled]}
        >
          {signIn.isWorking ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonLabel}>
              {signIn.isAwaitingCode ? "Sign In" : "Continue"}
            </Text>
          )}
        </Pressable>
        {signIn.isAwaitingCode ? (
          <Pressable onPress={signIn.startOver}>
            <Text style={styles.link}>Use a different email</Text>
          </Pressable>
        ) : null}
      </View>
    </KeyboardAvoidingView>
  )
}

// Puts the cursor in a field as soon as it shows, for each of the two steps.
function focusOnMount(input: ComponentRef<typeof TextInput> | null) {
  input?.focus()
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "#fafafa",
  },
  form: { paddingHorizontal: 32 },
  title: { fontSize: 24, fontWeight: "600", color: "#171717" },
  subtitle: { marginTop: 6, fontSize: 15, color: "#737373" },
  input: {
    marginTop: 24,
    borderWidth: 1,
    borderColor: "#d4d4d4",
    borderRadius: 10,
    backgroundColor: "white",
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 17,
  },
  error: { marginTop: 10, fontSize: 15, color: "#dc2626" },
  button: {
    marginTop: 16,
    alignItems: "center",
    borderRadius: 10,
    backgroundColor: "#171717",
    paddingVertical: 14,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonLabel: { fontSize: 17, fontWeight: "600", color: "white" },
  link: {
    marginTop: 16,
    textAlign: "center",
    fontSize: 15,
    color: "#737373",
  },
})
