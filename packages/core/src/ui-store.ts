import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"
import type { DaySlotPlace } from "./days"
import type { SyncStatus } from "./sync"
import {
  isSameView,
  type ListId,
  type PaneId,
  type PaneView,
  type TodoId,
} from "./schema"

// Everything about how the app currently looks, kept deliberately outside
// TinyBase. The TinyBase store holds the document — two tables — and its
// checkpoints therefore record document history and nothing else, which is
// the whole reason undo can be six one-line functions: there is no selection
// or column width in a checkpoint to travel back to.
//
// Two lifetimes live here. Layout and what the two panes show are the app's chrome
// and persist under their own key; the selection, the edit pair and the open
// task are session state that simply is not persisted — reopening the app
// should not restore a highlighted row, a half-typed title, or an editor.
//
// A todo's selection and edit mode are each an id/pane pair, so two panes can
// never both claim one; projects need no pane, there being one project list.
// Every pair resolves through the store, so a stale one — the row was
// deleted, the pane now shows another list — is inert and needs no cleanup.
// Editing implies selection (see editTodo), so the two pairs never disagree.

// What the two panes showed at one moment, either side possibly nothing.
// The app's history is a list of these, like a browser's: the sidebar fills
// both panes in one click, so one step back has to undo both.
interface Layout {
  left: PaneView | undefined
  right: PaneView | undefined
}

// Where the app has been and, after going back, where it can go forward
// to. Entries are resolved like the current views, so one naming a deleted
// list comes back as an empty pane.
interface History {
  back: Layout[]
  forward: Layout[]
}

const EMPTY_HISTORY: History = { back: [], forward: [] }

export type TodaySide = "backlog" | "week"

interface UiState {
  // Chrome (persisted).
  sidebarWidth: number
  // The right pane's width; unset, the two panes split the window evenly.
  rightPaneWidth: number | undefined
  // What the pane beside Today shows: the Backlog or This Week. Switched
  // from that pane's title (panes/today-side-switch.tsx).
  todaySide: TodaySide
  // What each pane of the split view shows, or nothing, in which case the
  // pane is a grey area. Read them through usePaneViews, which
  // resolves a view that can no longer be drawn to nothing.
  leftView: PaneView | undefined
  rightView: PaneView | undefined
  // Session (not persisted).
  // Back and forward through what the two panes showed. Read through
  // useHistory; move through goBack / goForward in operations/panes.ts.
  history: History
  // The pane last interacted with — clicked in, selected in, or opened into.
  // It is where a command with no row to work on applies (New task, New
  // section). Read it through activePane() in operations/selection.ts.
  activePaneId: PaneId | undefined
  selectedTodoId: TodoId | undefined
  selectedTodoPaneId: PaneId | undefined
  editingTodoId: TodoId | undefined
  editingTodoPaneId: PaneId | undefined
  editingProjectId: ListId | undefined
  // The pane whose find bar is open (⌘F), which is also what says it is
  // open at all. What is typed in it stays in the bar.
  findPaneId: PaneId | undefined
  // Bumped by every ⌘F, so a bar that is already open takes the keyboard
  // back.
  findRequest: number
  // While a task is dragged over a day's slot: the task, the day and which
  // slot (today's focus or a day of Weekly), so the slot can show it as it
  // will look once dropped. On a day of Weekly, also where among the
  // day's scheduled tasks it would go (counted without the task itself).
  planPreviewTodoId: TodoId | undefined
  planPreviewDay: string | undefined
  planPreviewPlace: DaySlotPlace | undefined
  planPreviewIndex: number | undefined
  // While a planned task's block is dragged: the task, the day and the
  // slot it came from. That slot keeps the block mounted (invisible), since
  // it is the drag's source, even after the drag takes the task off the day.
  planDragTodoId: TodoId | undefined
  planDragDay: string | undefined
  planDragPlace: DaySlotPlace | undefined
  // The project whose icon picker is open, which is also what says the picker
  // is open at all. One id rather than a flag per row: the picker is a single
  // modal, and a row cannot own whether it is on screen.
  iconPickerProjectId: ListId | undefined
  // The task the editor is showing, which fills the right column while it
  // is set. No pane id: there is one editor, and it always opens in that pane.
  openTodoId: TodoId | undefined
  // Where the document stood when that editor opened, so dismissing it can
  // put the document back. It is a checkpoint id rather than any document
  // content — the editor is a gesture, and this is the same thing a drag
  // keeps in a ref (see operations/editor.ts).
  openTodoCheckpointId: string | undefined
  // The tasks Jev is estimating right now (store/auto-estimate.ts), whose
  // badge shows a spinner meanwhile.
  estimatingTodoIds: TodoId[]
  // Whether the document is in step with the sync server (./sync.ts),
  // shown at the foot of the sidebar.
  syncStatus: SyncStatus
}

const INITIAL_UI_STATE: UiState = {
  sidebarWidth: 224,
  rightPaneWidth: undefined,
  todaySide: "backlog",
  // A fresh app opens on two empty panes, filled from the sidebar.
  leftView: undefined,
  rightView: undefined,
  history: EMPTY_HISTORY,
  activePaneId: undefined,
  selectedTodoId: undefined,
  selectedTodoPaneId: undefined,
  editingTodoId: undefined,
  editingTodoPaneId: undefined,
  editingProjectId: undefined,
  findPaneId: undefined,
  findRequest: 0,
  planPreviewTodoId: undefined,
  planPreviewDay: undefined,
  planPreviewPlace: undefined,
  planPreviewIndex: undefined,
  planDragTodoId: undefined,
  planDragDay: undefined,
  planDragPlace: undefined,
  iconPickerProjectId: undefined,
  openTodoId: undefined,
  openTodoCheckpointId: undefined,
  estimatingTodoIds: [],
  syncStatus: "connecting",
}

const NO_STORAGE = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
}

export const useUiStore = create<UiState>()(
  persist(() => INITIAL_UI_STATE, {
    name: "focuslist-ui",
    // The phone has no localStorage, and no panes to remember: it keeps
    // nothing, rather than warning on every change that it can't.
    storage: createJSONStorage(() =>
      typeof localStorage === "undefined" ? NO_STORAGE : localStorage,
    ),
    partialize: ({
      sidebarWidth,
      rightPaneWidth,
      todaySide,
      leftView,
      rightView,
    }) => ({
      sidebarWidth,
      todaySide,
      rightPaneWidth,
      leftView,
      rightView,
    }),
  }),
)

// For the operations layer, which reads this state outside React.
export function uiState(): UiState {
  return useUiStore.getState()
}

// The writers. Plain functions rather than state members: components reach
// them without subscribing, and the operations layer without a hook.

// Only the active pane shows a selection: moving to another pane drops the
// row left highlighted in the one you came from.
export function setActivePane(paneId: PaneId) {
  useUiStore.setState(({ selectedTodoPaneId }) =>
    selectedTodoPaneId === paneId
      ? { activePaneId: paneId }
      : {
          activePaneId: paneId,
          selectedTodoId: undefined,
          selectedTodoPaneId: undefined,
        },
  )
}

// Find opens over one pane at a time; opening it in another moves it there.
export function openFind(paneId: PaneId) {
  useUiStore.setState(({ findRequest }) => ({
    findPaneId: paneId,
    findRequest: findRequest + 1,
  }))
}

export function closeFind() {
  useUiStore.setState({ findPaneId: undefined })
}

// Selecting a row is interacting with its pane, so the pane becomes active
// too — which is how arrowing sideways carries the active pane along.
export function selectTodo(todoId: TodoId, paneId: PaneId) {
  useUiStore.setState({
    activePaneId: paneId,
    selectedTodoId: todoId,
    selectedTodoPaneId: paneId,
  })
}

export function clearTodoSelection() {
  useUiStore.setState({
    selectedTodoId: undefined,
    selectedTodoPaneId: undefined,
  })
}

// Editing a todo selects it: the row being typed into is the row the app is
// pointing at, so the two pairs can never name different rows. That is what
// keeps a newly created task from leaving the highlight behind on whichever
// task was selected when it was created.
export function editTodo(todoId: TodoId, paneId: PaneId) {
  useUiStore.setState({
    activePaneId: paneId,
    selectedTodoId: todoId,
    selectedTodoPaneId: paneId,
    editingTodoId: todoId,
    editingTodoPaneId: paneId,
  })
}

export function stopEditingTodo() {
  useUiStore.setState({
    editingTodoId: undefined,
    editingTodoPaneId: undefined,
  })
}

// Both halves of the editor move together, so there is never a checkpoint to
// return to without an editor to return from. What opening and closing *mean*
// belongs to operations/editor.ts, which is the only caller.
export function openTodo(todoId: TodoId, checkpointId: string | undefined) {
  useUiStore.setState({
    openTodoId: todoId,
    openTodoCheckpointId: checkpointId,
  })
}

export function closeTodo() {
  useUiStore.setState({
    openTodoId: undefined,
    openTodoCheckpointId: undefined,
  })
}

// Changes what one or both panes show (undefined: nothing) and makes
// `activePaneId` the active pane. Like following a link: what the panes
// showed goes on the back list as one step, and the forward list is
// dropped. Showing what is already there is no step at all. Both panes may
// show the same view.
export function openViews(views: Partial<Layout>, activePaneId: PaneId) {
  useUiStore.setState((ui) => {
    const current: Layout = { left: ui.leftView, right: ui.rightView }
    const next: Layout = { ...current, ...views }
    if (
      isSameView(current.left, next.left) &&
      isSameView(current.right, next.right)
    ) {
      return { activePaneId }
    }
    return {
      activePaneId,
      leftView: next.left,
      rightView: next.right,
      history: { back: [...ui.history.back, current], forward: [] },
    }
  })
}

// One step back or forward. What the panes leave goes on the other list,
// so the two steps undo each other. Nothing to step to, nothing happens.
export function stepView(direction: "back" | "forward") {
  useUiStore.setState((ui) => {
    const { back, forward } = ui.history
    const current: Layout = { left: ui.leftView, right: ui.rightView }
    const isBack = direction === "back"
    const target = (isBack ? back : forward).at(-1)
    if (target === undefined) {
      return {}
    }
    const rest = (isBack ? back : forward).slice(0, -1)
    return {
      leftView: target.left,
      rightView: target.right,
      history: isBack
        ? { back: rest, forward: [...forward, current] }
        : { back: [...back, current], forward: rest },
    }
  })
}

export function setPlanPreview(
  preview:
    | { todoId: TodoId; day: string; place: DaySlotPlace; index?: number }
    | undefined,
) {
  useUiStore.setState({
    planPreviewTodoId: preview?.todoId,
    planPreviewDay: preview?.day,
    planPreviewPlace: preview?.place,
    planPreviewIndex: preview?.index,
  })
}

export function setPlanDrag(
  drag: { todoId: TodoId; day: string; place: DaySlotPlace } | undefined,
) {
  useUiStore.setState({
    planDragTodoId: drag?.todoId,
    planDragDay: drag?.day,
    planDragPlace: drag?.place,
  })
}

export function editProject(projectId: ListId | undefined) {
  useUiStore.setState({ editingProjectId: projectId })
}

// Which project the icon picker is for, and by being set at all, that it is
// open. Passing undefined closes it.
export function openIconPicker(projectId: ListId | undefined) {
  useUiStore.setState({ iconPickerProjectId: projectId })
}

export function setSidebarWidth(width: number) {
  useUiStore.setState({ sidebarWidth: width })
}

export function setTodaySide(side: TodaySide) {
  useUiStore.setState({ todaySide: side })
}

export function setRightPaneWidth(width: number) {
  useUiStore.setState({ rightPaneWidth: width })
}

// Called for every task the document touches, so it writes only on a change.
export function setTodoEstimating(todoId: TodoId, isEstimating: boolean) {
  const { estimatingTodoIds } = useUiStore.getState()
  if (estimatingTodoIds.includes(todoId) === isEstimating) return
  useUiStore.setState({
    estimatingTodoIds: isEstimating
      ? [...estimatingTodoIds, todoId]
      : estimatingTodoIds.filter((id) => id !== todoId),
  })
}

export function setSyncStatus(syncStatus: SyncStatus) {
  useUiStore.setState({ syncStatus })
}
