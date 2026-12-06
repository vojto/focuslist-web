import { useRef, type ReactNode } from "react"
import { DragDropProvider } from "@dnd-kit/react"
import FindBar from "../components/panes/find-bar"
import TaskEditorPane from "../components/panes/task-editor-pane"
import ViewPane from "../components/panes/view-pane"
import ProjectIconDialog from "../components/sidebar/project-icon-dialog"
import Sidebar from "../components/sidebar/sidebar"
import { useTaskDnd } from "../components/task-list/use-task-dnd"
import { useAutoEstimates } from "../hooks/use-auto-estimates"
import { useOpenTodoId } from "../hooks/use-open-todo"
import { usePaneViews } from "../hooks/use-pane-view"
import { useKeyboard } from "../keyboard/use-keyboard"
import {
  LEFT_PANE_ID,
  RIGHT_PANE_ID,
  type Pane,
  type PaneId,
  type PaneView,
} from "@focuslist/core/schema"
import { setActivePane, useUiStore } from "@focuslist/core/ui-store"
import PaneSeparator from "../ui/pane-separator"
import { usePaneWidths } from "./use-pane-widths"

// The split view: the sidebar and two panes, always on screen. Each pane
// shows a view or, with nothing in it, a grey area. A sidebar row opens in
// the left pane. The task editor sits over the right pane whatever it was
// showing.
export default function MainScreen() {
  const { left: leftView, right: rightView } = usePaneViews()
  const openTodoId = useOpenTodoId()
  const { gridTemplateColumns, resizeRight, resizeSidebar } = usePaneWidths()

  // The panes showing a list right now, in left-to-right order — what the
  // keyboard arrows between and a drag can land on. The right pane is one of
  // them only while it is not covered by the editor.
  const panes = [
    listPane(LEFT_PANE_ID, leftView),
    openTodoId === undefined ? listPane(RIGHT_PANE_ID, rightView) : undefined,
  ].filter((pane) => pane !== undefined)
  useKeyboard(panes)
  useAutoEstimates()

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
        <Sidebar />
        <PaneSeparator label="Resize sidebar" onResize={resizeSidebar} />
        <PaneSlot paneId={LEFT_PANE_ID} view={leftView} />
        <PaneSeparator label="Resize right pane" onResize={resizeRight} />
        {openTodoId === undefined ? (
          <PaneSlot paneId={RIGHT_PANE_ID} view={rightView} />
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

// A pane's view. No close button for now: the panes move together, so
// neither can be emptied on its own. To bring the X back, pass `onClose`
// to ViewPane again (the panes still draw it when given one).
//
// Any press inside the pane makes it the active one, whatever it shows —
// which is where ⌘F opens its find bar.
function PaneSlot({
  paneId,
  title,
  view,
}: {
  paneId: PaneId
  title?: ReactNode
  view: PaneView
}) {
  const contentRef = useRef<HTMLDivElement>(null)
  const isFinding = useUiStore((state) => state.findPaneId === paneId)

  return (
    <div
      className="relative flex min-h-0 min-w-0 flex-col"
      onPointerDownCapture={() => {
        setActivePane(paneId)
      }}
    >
      <div className="flex min-h-0 flex-1 flex-col" ref={contentRef}>
        <ViewPane
          title={title}
          // onClose={() => {
          //   closePane(db, paneId)
          // }}
          paneId={paneId}
          view={view}
        />
      </div>
      {isFinding && <FindBar paneRoot={contentRef} />}
    </div>
  )
}
