import { DragDropProvider } from "@dnd-kit/react"
import EmptyPane from "../components/panes/empty-pane"
import IdlePane from "../components/panes/idle-pane"
import TaskEditorPane from "../components/panes/task-editor-pane"
import ViewPane from "../components/panes/view-pane"
import ProjectIconDialog from "../components/view-picker/project-icon-dialog"
import { useTaskDnd } from "../components/task-list/use-task-dnd"
import { useOpenTodoId } from "../hooks/use-open-todo"
import { usePaneViews } from "../hooks/use-pane-view"
import { useKeyboard } from "../keyboard/use-keyboard"
import { useDb } from "../store/hooks"
import { closePane } from "../store/operations/panes"
import {
  LEFT_PANE_ID,
  RIGHT_PANE_ID,
  type Pane,
  type PaneId,
  type PaneView,
} from "../store/schema"
import PaneSeparator from "../ui/pane-separator"
import { usePaneWidths } from "./use-pane-widths"

// The split view: two equal panes, always on screen. Each shows a view or,
// with nothing in it, a menu of what it could show. The task editor sits
// over the right pane whatever it was showing.
export default function MainScreen() {
  const { left: leftView, right: rightView } = usePaneViews()
  const openTodoId = useOpenTodoId()
  const { gridTemplateColumns, resizeRight } = usePaneWidths()

  // The panes showing a list right now, in left-to-right order — what the
  // keyboard arrows between and a drag can land on. The right pane is one of
  // them only while it is not covered by the editor.
  const panes = [
    listPane(LEFT_PANE_ID, leftView),
    openTodoId === undefined ? listPane(RIGHT_PANE_ID, rightView) : undefined,
  ].filter((pane) => pane !== undefined)
  useKeyboard(panes)

  const { handleDrag, handleDragEnd, handleDragStart } = useTaskDnd(panes)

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
        <PaneSlot paneId={LEFT_PANE_ID} view={leftView} />
        <PaneSeparator label="Resize right pane" onResize={resizeRight} />
        {openTodoId === undefined ? (
          <PaneSlot
            isIdle={leftView === undefined}
            paneId={RIGHT_PANE_ID}
            view={rightView}
          />
        ) : (
          <TaskEditorPane todoId={openTodoId} />
        )}
      </main>
      {/* One picker for every project row, pointed at a project by the
          store. */}
      <ProjectIconDialog />
    </DragDropProvider>
  )
}

function listPane(paneId: PaneId, view: PaneView | undefined) {
  return view?.kind === "list" ? ({ paneId, view } satisfies Pane) : undefined
}

// A pane's view, or its menu when it has none. `isIdle` is for the right
// pane while the left one is empty too: then it is a blank grey area rather
// than a second menu.
function PaneSlot({
  isIdle = false,
  paneId,
  view,
}: {
  isIdle?: boolean
  paneId: PaneId
  view: PaneView | undefined
}) {
  const db = useDb()

  if (view === undefined) {
    return isIdle ? <IdlePane paneId={paneId} /> : <EmptyPane paneId={paneId} />
  }
  return (
    <ViewPane
      onClose={() => {
        closePane(db, paneId)
      }}
      paneId={paneId}
      view={view}
    />
  )
}
