import { useCell, useDb } from "@focuslist/core/hooks"
import { setTodoEstimate } from "@focuslist/core/operations/todos"
import type { TodoId } from "@focuslist/core/schema"
import {
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSubmenu,
} from "../../ui/context-menu"
import { TASK_ESTIMATES, taskEstimate } from "../../ui/task-estimates"

// The row menu's estimate submenu: the whole catalog as one-of-many, led by
// Automatic — leaving the estimate to Jev, which is what a task starts with
// and the only way back to it. It names what Jev picked, so choosing an
// estimate by hand is a choice against something visible. Its own component
// so the row's menu stays a short list of what a task can do.
export default function TaskEstimateMenu({ todoId }: { todoId: TodoId }) {
  const db = useDb()
  const estimate = useCell("todos", todoId, "estimate")
  const autoEstimate = useCell("todos", todoId, "autoEstimate")
  const automatic =
    autoEstimate === undefined
      ? "Automatic"
      : `Automatic (${taskEstimate(autoEstimate).name})`

  return (
    <ContextMenuSubmenu label="Estimate">
      <ContextMenuRadioGroup
        onValueChange={(nextEstimate) => {
          setTodoEstimate(db, todoId, nextEstimate)
        }}
        value={estimate ?? ""}
      >
        <ContextMenuRadioItem value="">{automatic}</ContextMenuRadioItem>
        {Object.entries(TASK_ESTIMATES).map(([estimateName, { name }]) => (
          <ContextMenuRadioItem key={estimateName} value={estimateName}>
            {name}
          </ContextMenuRadioItem>
        ))}
      </ContextMenuRadioGroup>
    </ContextMenuSubmenu>
  )
}
