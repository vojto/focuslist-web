import type { ReactNode } from "react"
import { DragDropProvider } from "@dnd-kit/react"
import TaskEditorPane from "../components/panes/task-editor-pane"
import TodaySideSwitch from "../components/panes/today-side-switch"
import ViewPane from "../components/panes/view-pane"
import ProjectIconDialog from "../components/sidebar/project-icon-dialog"
import Sidebar from "../components/sidebar/sidebar"
import { useTaskDnd } from "../components/task-list/use-task-dnd"
import { useAutoEstimates } from "../hooks/use-auto-estimates"
import { useOpenTodoId } from "../hooks/use-open-todo"
import { usePaneViews } from "../hooks/use-pane-view"
import { useKeyboard } from "../keyboard/use-keyboard"
import {
  isSameView,
  LEFT_PANE_ID,
  RIGHT_PANE_ID,
  TODAY_VIEW,
  type Pane,
  type PaneId,
  type PaneView,
} from "../store/schema"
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
          <PaneSlot
            paneId={RIGHT_PANE_ID}
            // Beside Today, the pane can show the Backlog or This Week; its
            // title is the switch between them.
            title={
              isSameView(leftView, TODAY_VIEW) ? <TodaySideSwitch /> : undefined
            }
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

// A pane's view. No close button for now: the panes move together, so
// neither can be emptied on its own. To bring the X back, pass `onClose`
// to ViewPane again (the panes still draw it when given one).
function PaneSlot({
  paneId,
  title,
  view,
}: {
  paneId: PaneId
  title?: ReactNode
  view: PaneView
}) {
  return (
    <ViewPane
      title={title}
      // onClose={() => {
      //   closePane(db, paneId)
      // }}
      paneId={paneId}
      view={view}
    />
  )
}
