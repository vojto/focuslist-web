import {
  displayName,
  SECTION_PLACEHOLDER_NAME,
  TODO_PLACEHOLDER_TITLE,
} from "@focuslist/core/display-name"
import { useCell, useDb } from "@focuslist/core/hooks"
import { toggleTodoCompletion } from "@focuslist/core/operations/todos"
import type { TodoId } from "@focuslist/core/schema"
import { SymbolView } from "expo-symbols"
import { Pressable, StyleSheet, Text, View } from "react-native"

/*
 * One row of a list on the phone. A task has a circle to check it off and
 * its title, crossed out once done; the day's focus has a star after it,
 * as on the Mac. A section is a small heading.
 */
export default function TaskRow({
  isFocus = false,
  todoId,
}: {
  isFocus?: boolean
  todoId: TodoId
}) {
  const db = useDb()
  const type = useCell("todos", todoId, "type")
  const title = useCell("todos", todoId, "title")
  const isCompleted = useCell("todos", todoId, "isCompleted") === true

  if (type === "section") {
    return (
      <Text style={styles.section}>
        {displayName(title, SECTION_PLACEHOLDER_NAME).text}
      </Text>
    )
  }

  return (
    <Pressable
      onPress={() => {
        toggleTodoCompletion(db, todoId)
      }}
      style={styles.row}
    >
      <View style={[styles.circle, isCompleted && styles.circleDone]} />
      <Text
        numberOfLines={2}
        style={[styles.title, isCompleted && styles.titleDone]}
      >
        {displayName(title, TODO_PLACEHOLDER_TITLE).text}
      </Text>
      {isFocus ? (
        <SymbolView name="star.fill" size={16} tintColor="#f59e0b" />
      ) : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 11,
  },
  circle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: "#a3a3a3",
  },
  circleDone: { borderColor: "#3b82f6", backgroundColor: "#3b82f6" },
  title: { flex: 1, fontSize: 17, color: "#171717" },
  titleDone: { color: "#a3a3a3", textDecorationLine: "line-through" },
  section: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 4,
    fontSize: 13,
    fontWeight: "600",
    color: "#737373",
  },
})
