import { DragDropProvider } from "@dnd-kit/react"
import TaskEditorPane from "../components/panes/task-editor-pane"
import TaskListPane from "../components/panes/task-list-pane"
import UnusedPane from "../components/panes/unused-pane"
import Sidebar from "../components/sidebar/sidebar"
import { useTaskDnd } from "../components/task-list/use-task-dnd"
import { useOpenTodoId } from "../hooks/use-open-todo"
import { useSelectedListId } from "../hooks/use-selected-list"
import { useKeyboard } from "../keyboard/use-keyboard"
import { useHasRow } from "../store/hooks"
import { LIST_PANE_ID, type Pane } from "../store/schema"
import PaneSeparator from "../ui/pane-separator"
import { usePaneWidths } from "./use-pane-widths"

// The split view: a sidebar and two columns. The left column shows the list
// picked in the sidebar. The right column shows the open task's editor and is
// otherwise unused — what else may go there is still to come, so each column
// below is simply "what it shows now, or the unused pane".
export default function MainScreen() {
  const { gridTemplateColumns, resizeSidebar, resizeRight } = usePaneWidths()
  const selectedListId = useSelectedListId()
  const openTodoId = useOpenTodoId()
  // Resolved against the document like every stored id: a deleted list is
  // no selection.
  const hasList = useHasRow("lists", selectedListId ?? "")
  const listId = hasList ? selectedListId : undefined

  // The task panes in left-to-right order, which is what the keyboard arrows
  // between and a drag can land on. A column showing anything else is not
  // one of them.
  const panes: Pane[] =
    listId === undefined ? [] : [{ listId, paneId: LIST_PANE_ID }]
  useKeyboard(panes)

  const { handleDrag, handleDragEnd, handleDragStart } = useTaskDnd(
    panes.map((pane) => pane.listId),
  )

  return (
    <DragDropProvider
      onDragStart={handleDragStart}
      onDragMove={handleDrag}
      onDragOver={handleDrag}
      onDragEnd={handleDragEnd}
    >
      <main
        className="grid h-dvh w-screen overflow-hidden bg-white"
        style={{ gridTemplateColumns }}
      >
        <Sidebar />

        <PaneSeparator label="Resize sidebar" onResize={resizeSidebar} />

        {listId !== undefined ? (
          <TaskListPane listId={listId} paneId={LIST_PANE_ID} />
        ) : (
          <UnusedPane message="No list selected" symbol="tray" />
        )}

        <PaneSeparator label="Resize right pane" onResize={resizeRight} />

        {openTodoId !== undefined ? (
          <TaskEditorPane todoId={openTodoId} />
        ) : (
          <UnusedPane message="Nothing open here" symbol="square.dashed" />
        )}
      </main>
    </DragDropProvider>
  )
}
