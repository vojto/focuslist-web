import { dayKey } from "@focuslist/core/days"
import { useDb, useSliceRowIds } from "@focuslist/core/hooks"
import { addTodoWithTitle } from "@focuslist/core/operations/todos"
import { BACKLOG_LIST_ID, type TodoId } from "@focuslist/core/schema"
import { useSignOut } from "@focuslist/core/sign-out"
import type { SyncStatus } from "@focuslist/core/sync"
import { useUiStore } from "@focuslist/core/ui-store"
import { useState } from "react"
import {
  Alert,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import TaskRow from "../components/task-row"

const STATUS_LABELS: Record<SyncStatus, string> = {
  connecting: "Connecting…",
  synced: "Up to date",
  offline: "Offline",
}

/*
 * The phone app's one screen for now: what is on today (its focus first,
 * then what is scheduled), then the Backlog, with a field at the bottom
 * that adds to the Backlog. Tapping a task checks it off. The header says
 * whether the phone is in step with the server, and signs out.
 */
export default function HomeScreen() {
  const db = useDb()
  // Read once, like "this week" on the Mac: at launch.
  const [today] = useState(() => dayKey(new Date()))
  const focusIds = useSliceRowIds("todosByDay", today)
  const scheduledIds = useSliceRowIds("scheduledByDay", today)
  const backlogIds = useSliceRowIds("todosByList", BACKLOG_LIST_ID)
  const syncStatus = useUiStore((state) => state.syncStatus)
  const signOut = useSignOut()
  const [draft, setDraft] = useState("")

  const handleAdd = () => {
    const title = draft.trim()
    if (title !== "") {
      addTodoWithTitle(db, BACKLOG_LIST_ID, title)
    }
    setDraft("")
  }

  // Signing out drops the phone's copy, so it waits for a connection:
  // changes not yet synced would go with it.
  const handleSignOut = () => {
    if (syncStatus !== "synced") {
      Alert.alert(
        "Can't sign out while offline",
        "Your latest changes haven't synced yet.",
      )
      return
    }
    Alert.alert("Sign Out?", undefined, [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: () => void signOut() },
    ])
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.status}>{STATUS_LABELS[syncStatus]}</Text>
        <Pressable hitSlop={8} onPress={handleSignOut}>
          <Text style={styles.signOut}>Sign Out</Text>
        </Pressable>
      </View>
      <KeyboardAvoidingView behavior="padding" style={styles.body}>
        <ScrollView keyboardShouldPersistTaps="handled">
          <Section
            emptyLabel="Nothing planned for today."
            title="Today"
            todoIds={[...focusIds, ...scheduledIds]}
            focusIds={focusIds}
          />
          <Section
            emptyLabel="The Backlog is empty."
            title="Backlog"
            todoIds={backlogIds}
          />
        </ScrollView>
        <SafeAreaView edges={["bottom"]} style={styles.composer}>
          <TextInput
            onChangeText={setDraft}
            onSubmitEditing={handleAdd}
            placeholder="New task in Backlog"
            returnKeyType="done"
            style={styles.input}
            submitBehavior="submit"
            value={draft}
          />
        </SafeAreaView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

function Section({
  emptyLabel,
  focusIds = [],
  title,
  todoIds,
}: {
  emptyLabel: string
  focusIds?: readonly TodoId[]
  title: string
  todoIds: readonly TodoId[]
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {todoIds.length === 0 ? (
        <Text style={styles.empty}>{emptyLabel}</Text>
      ) : (
        todoIds.map((todoId) => (
          <TaskRow
            isFocus={focusIds.includes(todoId)}
            key={todoId}
            todoId={todoId}
          />
        ))
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "white" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  status: { fontSize: 13, color: "#a3a3a3" },
  signOut: { fontSize: 15, color: "#737373" },
  body: { flex: 1 },
  section: { marginBottom: 24 },
  sectionTitle: {
    paddingHorizontal: 20,
    paddingBottom: 4,
    fontSize: 28,
    fontWeight: "700",
    color: "#171717",
  },
  empty: {
    paddingHorizontal: 20,
    paddingVertical: 11,
    fontSize: 17,
    color: "#a3a3a3",
  },
  composer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#e5e5e5",
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  input: {
    borderRadius: 10,
    backgroundColor: "#f5f5f5",
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 17,
    marginBottom: 8,
  },
})
