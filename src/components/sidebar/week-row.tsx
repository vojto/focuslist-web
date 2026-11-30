import { usePaneViews } from "../../hooks/use-pane-view"
import { useDb } from "../../store/hooks"
import { toggleInRightPane } from "../../store/operations/panes"
import { isSameView, WEEK_VIEW } from "../../store/schema"
import ProjectRowCard from "./project-row-card"

/*
 * The sidebar's row for This Week, under Next. This Week is not a list, and
 * the left pane only shows lists, so the row does what its shortcut does:
 * shows This Week in the right pane, or hides it when it is already there.
 * It reads as selected while the right pane shows it.
 */
export default function WeekRow() {
  const db = useDb()
  const isSelected = isSameView(usePaneViews().right, WEEK_VIEW)

  return (
    <button
      aria-current={isSelected ? "true" : undefined}
      className="block w-full outline-none"
      onClick={() => {
        toggleInRightPane(db, WEEK_VIEW)
      }}
      type="button"
    >
      <ProjectRowCard
        isSelected={isSelected}
        label="This Week"
        symbol="calendar"
      />
    </button>
  )
}
