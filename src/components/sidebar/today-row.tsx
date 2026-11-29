import { TODAY_LIST_ID } from "../../store/schema"
import { selectList } from "../../store/ui-store"
import ProjectRowCard from "./project-row-card"

/*
 * The sidebar's row for Today, sitting above the projects. Today is a list
 * like any other, so picking it shows it in the left pane. Unlike a project
 * it cannot be renamed, reordered or deleted, which is why it is not a
 * ProjectRow.
 */
export default function TodayRow({ isSelected }: { isSelected: boolean }) {
  return (
    <button
      aria-current={isSelected ? "true" : undefined}
      className="mb-4 block w-full outline-none"
      onClick={() => {
        selectList(TODAY_LIST_ID)
      }}
      type="button"
    >
      <ProjectRowCard
        isSelected={isSelected}
        label="Today"
        symbol="star.fill"
      />
    </button>
  )
}
