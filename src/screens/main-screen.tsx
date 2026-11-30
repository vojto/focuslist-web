import { DragDropProvider } from "@dnd-kit/react"
import TaskEditorPane from "../components/panes/task-editor-pane"
import EmptyPane from "../components/panes/empty-pane"
import ViewPane from "../components/panes/view-pane"
import Sidebar from "../components/sidebar/sidebar"
import { useTaskDnd } from "../components/task-list/use-task-dnd"
import { useOpenTodoId } from "../hooks/use-open-todo"
import { useIsRightColumnOpen, usePaneViews } from "../hooks/use-pane-view"
import { useKeyboard } from "../keyboard/use-keyboard"
import { useDb } from "../store/hooks"
import { closePane } from "../store/operations/panes"
import {
  LEFT_PANE_ID,
  RIGHT_PANE_ID,
  type Pane,
  type PaneView,
} from "../store/schema"
import PaneSeparator from "../ui/pane-separator"
import { usePaneWidths } from "./use-pane-widths"

// The split view: a sidebar and two panes. Either pane can show any view.
// The left pane is the primary one, where a row picked in the sidebar opens,
// and it always shows something.
// The right pane is the secondary one and is off by default. Its column is
// there while the pane is switched on (the toggle button, or opening a view
// in it) or while the task editor is up, which sits over it whatever it was
// showing.
export default function MainScreen() {
  const db = useDb()
  const { left: leftView, right: rightView } = usePaneViews()
  const openTodoId = useOpenTodoId()
  const isRightOpen = useIsRightColumnOpen()
  const { gridTemplateColumns, resizeSidebar, resizeRight } =
    usePaneWidths(isRightOpen)

  // The panes showing a list right now, in left-to-right order — what the
  // keyboard arrows between and a drag can land on. The right pane is one of
  // them only while it is on, showing a list, and not covered by the editor.
  const leftPane: Pane | undefined =
    leftView.kind === "list"
      ? { paneId: LEFT_PANE_ID, view: leftView }
      : undefined
  const rightPane: Pane | undefined =
    isRightOpen && rightView?.kind === "list" && openTodoId === undefined
      ? { paneId: RIGHT_PANE_ID, view: rightView }
      : undefined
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

        <ViewPane paneId={LEFT_PANE_ID} view={leftView} />

        {isRightOpen && (
          <>
            <PaneSeparator label="Resize right pane" onResize={resizeRight} />
            <RightColumn
              onClose={handleCloseRight}
              openTodoId={openTodoId}
              view={rightView}
            />
          </>
        )}
      </main>
    </DragDropProvider>
  )
}

// The right column's three states, in the order they win: the editor for an
// open task, then the secondary pane's view, then the list of things that
// could be opened there.
function RightColumn({
  onClose,
  openTodoId,
  view,
}: {
  onClose: () => void
  openTodoId: string | undefined
  view: PaneView | undefined
}) {
  if (openTodoId !== undefined) {
    return <TaskEditorPane todoId={openTodoId} />
  }
  if (view === undefined) {
    return <EmptyPane />
  }
  return <ViewPane onClose={onClose} paneId={RIGHT_PANE_ID} view={view} />
}
