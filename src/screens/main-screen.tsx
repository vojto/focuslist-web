import { DragDropProvider } from "@dnd-kit/react"
import TaskEditorPane from "../components/panes/task-editor-pane"
import ViewPane from "../components/panes/view-pane"
import Sidebar from "../components/sidebar/sidebar"
import { useTaskDnd } from "../components/task-list/use-task-dnd"
import { useOpenTodoId } from "../hooks/use-open-todo"
import { usePaneViews } from "../hooks/use-pane-view"
import { useKeyboard } from "../keyboard/use-keyboard"
import { useDb } from "../store/hooks"
import { closePane } from "../store/operations/panes"
import { LEFT_PANE_ID, RIGHT_PANE_ID, type Pane } from "../store/schema"
import PaneSeparator from "../ui/pane-separator"
import { usePaneWidths } from "./use-pane-widths"

// The split view: a sidebar and two panes. The left pane is the primary one,
// where a list picked in the sidebar opens, and it always shows something.
// The right pane is the secondary one and is closed by default: its column is
// only there while it has something to show — a view opened in it, or the
// task editor, which sits over it whatever it was showing.
export default function MainScreen() {
  const db = useDb()
  const { left: leftView, right: rightView } = usePaneViews()
  const openTodoId = useOpenTodoId()
  const isRightOpen = rightView !== undefined || openTodoId !== undefined
  const { gridTemplateColumns, resizeSidebar, resizeRight } =
    usePaneWidths(isRightOpen)

  // The panes showing a view right now, in left-to-right order — what the
  // keyboard arrows between and a drag can land on. The right pane is not one of
  // them while it is closed or covered by the editor.
  const leftPane: Pane = { paneId: LEFT_PANE_ID, view: leftView }
  const rightPane: Pane | undefined =
    rightView === undefined || openTodoId !== undefined
      ? undefined
      : { paneId: RIGHT_PANE_ID, view: rightView }
  const panes = [leftPane, rightPane].filter((pane) => pane !== undefined)
  useKeyboard(panes)

  const { handleDrag, handleDragEnd, handleDragStart } = useTaskDnd(
    panes.map((pane) => pane.view.listId),
  )

  const handleCloseRight = () => {
    closePane(db, RIGHT_PANE_ID)
  }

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

        <ViewPane paneId={leftPane.paneId} view={leftPane.view} />

        {isRightOpen && (
          <>
            <PaneSeparator label="Resize right pane" onResize={resizeRight} />
            <RightColumn
              onClose={handleCloseRight}
              openTodoId={openTodoId}
              pane={rightPane}
            />
          </>
        )}
      </main>
    </DragDropProvider>
  )
}

// What the right column shows while it is open: the editor for an open task
// wins over the secondary pane's view.
function RightColumn({
  onClose,
  openTodoId,
  pane,
}: {
  onClose: () => void
  openTodoId: string | undefined
  pane: Pane | undefined
}) {
  if (openTodoId !== undefined) {
    return <TaskEditorPane todoId={openTodoId} />
  }
  if (pane === undefined) {
    return null
  }
  return <ViewPane onClose={onClose} paneId={pane.paneId} view={pane.view} />
}
