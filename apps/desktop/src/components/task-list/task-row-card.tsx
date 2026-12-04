import type { ReactNode } from "react"
import { useCell } from "@focuslist/core/hooks"
import type { ListId, TodoId } from "@focuslist/core/schema"
import {
  displayName,
  TODO_PLACEHOLDER_TITLE,
} from "@focuslist/core/display-name"
import { projectIcon } from "../../ui/project-icons"
import { taskEstimate } from "../../ui/task-estimates"
import TerminalSpinner from "../../ui/terminal-spinner"
import { shownEstimate } from "@focuslist/core/operations/estimates"
import { useUiStore } from "@focuslist/core/ui-store"
import { useTodoCompletion } from "./use-todo-completion"
import SfIcon from "../../ui/sf-icon"
import { isFixedListKind } from "../../ui/fixed-lists"

// The row's visual card, the task-list counterpart of SidebarRowCard. It
// reads by id, so every rendering stays in sync. Children replace the title
// label (the edit input slots in here) so the row keeps identical dimensions
// in both modes.
export default function TaskRowCard({
  children,
  isEditing = false,
  isFocus = false,
  isSelected = false,
  onToggleFocus,
  todoId,
}: {
  children?: ReactNode
  isEditing?: boolean
  // Today's focus (panes/today-focus.tsx): its words are marked as with a
  // highlighter pen, with a star after them.
  isFocus?: boolean
  isSelected?: boolean
  // What the star does: given where pressing it can make the task the
  // focus, or take the focus away. Without it the star is only drawn on
  // the focus, and does nothing.
  onToggleFocus?: () => void
  todoId: TodoId
}) {
  const title = useCell("todos", todoId, "title")
  const notes = useCell("todos", todoId, "notes")
  const { isCompleted } = useTodoCompletion(todoId)

  if (title === undefined) {
    return null
  }

  const { isPlaceholder, text } = displayName(title, TODO_PLACEHOLDER_TITLE)
  // Whitespace is not a note: the icon says there is something to read.
  const hasNotes = (notes ?? "").trim() !== ""

  // The transition class rides along only in the editing state, so entering
  // edit mode animates but selection changes snap. It's scoped to
  // color/shadow — transitioning transform would fight the FLIP reorder
  // animation.
  const cardClass = isEditing
    ? "bg-white shadow-md transition-[background-color,box-shadow] duration-300"
    : isSelected
      ? "bg-blue-100"
      : ""

  const titleClass = isCompleted
    ? "text-neutral-400 line-through"
    : isPlaceholder
      ? "text-neutral-400"
      : "text-neutral-800"

  // A completed task's icon fades with its title rather than filling in, the
  // way a checkbox would: the line through the title is what says "done", and
  // the icon is what you aim at to undo it.
  return (
    <div
      className={`group flex cursor-default select-none items-center gap-2.5 rounded-lg px-3 py-2 text-sm ${cardClass}`}
    >
      <TaskCompletionControl text={text} todoId={todoId} />
      {children ?? (
        <span className={`flex-1 ${titleClass}`}>
          {isFocus ? (
            // A marker stroke over the whole height of the words, carried
            // onto every line when the title wraps.
            <span className="-ml-1 rounded-sm box-decoration-clone bg-amber-100 px-1 py-0.5">
              {text}
            </span>
          ) : (
            text
          )}
          <FocusStar
            isFocus={isFocus}
            isOffered={!isCompleted}
            onToggle={onToggleFocus}
            text={text}
          />
          {/* Rides inside the title, so the inline rename — which replaces
              this whole span — takes it off screen for as long as it lasts. */}
          {hasNotes && (
            <SfIcon
              className="ml-1.5 size-3 align-middle text-neutral-400"
              label="Has notes"
              name="note.text"
            />
          )}
        </span>
      )}
      {/* Last in both modes: the rename input replaces the title, which is
          what pushes the estimate to the edge, so it stays put while typing. */}
      <TaskEstimateBadge isMuted={isCompleted} todoId={todoId} />
    </div>
  )
}

// The star after the title. On the focus it is filled, and pressing it
// takes the focus away. On any other task an outline appears while the
// pointer is over the row, and pressing it makes the task the focus — not
// offered on a crossed-off task, which is no one's focus.
function FocusStar({
  isFocus,
  isOffered,
  onToggle,
  text,
}: {
  isFocus: boolean
  isOffered: boolean
  onToggle: (() => void) | undefined
  text: string
}) {
  const icon = isFocus ? (
    <SfIcon
      className="size-3.5 text-amber-400"
      label="Focus"
      name="star.fill"
    />
  ) : (
    <SfIcon className="size-3.5 text-neutral-400" name="star" />
  )

  if (onToggle === undefined) {
    return isFocus ? <span className="ml-1 align-[-2px]">{icon}</span> : null
  }
  if (!isFocus && !isOffered) {
    return null
  }
  return (
    <button
      aria-label={
        isFocus ? `Remove focus from ${text}` : `Set ${text} as focus`
      }
      className={`-my-1 ml-0.5 rounded p-0.5 align-[-4px] outline-none ${
        isFocus ? "" : "opacity-0 group-hover:opacity-100"
      }`}
      onClick={onToggle}
      // Pressing the star is not the start of a drag or a selection.
      onPointerDown={(event) => {
        event.stopPropagation()
      }}
      type="button"
    >
      {icon}
    </button>
  )
}

// How a task is crossed off, which depends on the list it is showing in. A
// project list holds only that project's tasks, so which project a row came
// from is never in question and the control is a plain checkbox. A fixed
// list (Today, Backlog, Icebox) mixes tasks from every project, and there
// the glyph saying where a row came from
// earns the spot — so it becomes the control itself rather than pushing a
// checkbox aside. One thing in the row's left column either way.
//
// A task created straight into a fixed list belongs to no project, so it has no glyph
// to show and falls back to the checkbox: a stand-in icon there would claim a
// project the task doesn't have.
//
// The list is read off the todo rather than passed down: a row only ever
// renders in the pane showing its list, so the row already knows.
function TaskCompletionControl({
  text,
  todoId,
}: {
  text: string
  todoId: TodoId
}) {
  const listId = useCell("todos", todoId, "listId")
  const kind = useCell("lists", listId ?? "", "kind")
  const projectId = useCell("todos", todoId, "projectId")
  const { isCompleted, toggleTodo } = useTodoCompletion(todoId)
  const isFixedList = isFixedListKind(kind)

  if (!isFixedList || projectId === undefined) {
    // Reaching here with a fixed list means the task has no project, so this
    // checkbox is sitting in the same column as other rows' project glyphs.
    // Those fade to grey when completed rather than filling in, so this one
    // does too: the box stays empty and only its tick greys in. In a project
    // list nothing shares that column, and the checkbox fills in as usual.
    const checkedClass = isFixedList
      ? "checked:bg-transparent checked:bg-checkmark-muted"
      : "checked:border-blue-500 checked:bg-blue-500 checked:bg-checkmark"

    return (
      <input
        aria-label={`Mark ${text} complete`}
        checked={isCompleted}
        className={`size-4 shrink-0 appearance-none rounded border border-neutral-300 bg-white bg-cover bg-center bg-no-repeat transition-colors duration-100 ${checkedClass}`}
        onChange={toggleTodo}
        type="checkbox"
      />
    )
  }

  // A completed task's icon fades with its title rather than filling in, the
  // way a checkbox would: the line through the title is what says "done", and
  // the icon is what you aim at to undo it. The negative margin keeps the tap
  // target bigger than the glyph without moving the row's layout.
  const iconClass = isCompleted
    ? "text-neutral-300"
    : "text-neutral-400 hover:text-neutral-600"

  return (
    <button
      aria-label={`Mark ${text} complete`}
      aria-pressed={isCompleted}
      className={`-m-1 shrink-0 rounded p-1 outline-none transition-colors ${iconClass}`}
      onClick={toggleTodo}
      type="button"
    >
      <TaskProjectIcon projectId={projectId} />
    </button>
  )
}

// What the task is expected to cost, parked at the row's right edge where it
// reads as a column of its own without taking width from the title. Drawn on
// every row — an unestimated task gets the dash NO_ESTIMATE draws, which is
// what says nobody has sized it yet. The estimate set by hand wins over
// Jev's; while Jev is still working one out, a spinner holds its place. A
// completed one fades with its title: what it was going to cost stopped
// mattering the moment it was crossed off.
function TaskEstimateBadge({
  isMuted,
  todoId,
}: {
  isMuted: boolean
  todoId: TodoId
}) {
  const manualEstimate = useCell("todos", todoId, "estimate")
  const autoEstimate = useCell("todos", todoId, "autoEstimate")
  const estimate = taskEstimate(shownEstimate(manualEstimate, autoEstimate))
  const isEstimating = useUiStore((state) =>
    state.estimatingTodoIds.includes(todoId),
  )

  if (isEstimating) {
    return (
      <TerminalSpinner className="shrink-0 text-xs font-medium text-neutral-400" />
    )
  }

  return (
    <span
      className={`shrink-0 text-xs font-medium ${estimate.className} ${isMuted ? "opacity-40" : ""}`}
    >
      {estimate.icon === undefined ? (
        estimate.label
      ) : (
        <SfIcon
          className="size-3.5"
          label={estimate.name}
          name={estimate.icon}
        />
      )}
    </span>
  )
}

// Which project a task came from — drawn only in a fixed list, where rows from
// different projects sit together and the question is worth answering. Only
// asked for a task that has a project; a project whose own icon is missing or
// unrecognized still resolves to the default icon. Its own component so
// resolving it stays out of the control's render.
function TaskProjectIcon({ projectId }: { projectId: ListId }) {
  const icon = projectIcon(useCell("lists", projectId, "icon"))

  return <SfIcon className="size-3.5" name={icon.symbol} />
}
