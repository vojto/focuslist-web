import { move } from "@dnd-kit/helpers"
import { DragDropProvider } from "@dnd-kit/react"
import type { DragEndEvent, DragOverEvent } from "@dnd-kit/react"
import { useRef } from "react"
import { shortcutLabel } from "../../keyboard/keymap"
import { useDb, useSliceRowIds } from "@focuslist/core/hooks"
import { reorderProjects } from "@focuslist/core/operations/lists"
import type { ListId } from "@focuslist/core/schema"
import { sealUndoStep } from "@focuslist/core/operations/undo"
import ProjectRow from "./project-row"

/*
 * The sidebar's projects, in order, each with the Cmd-number that opens it
 * (the first nine have one). Drag a row to reorder, double-click to rename,
 * right-click to open in the right pane, change the icon or delete.
 */
export default function ProjectList({
  onOpen,
  selectedListId,
}: {
  onOpen: (listId: ListId) => void
  selectedListId: ListId | undefined
}) {
  const db = useDb()
  const projectIds = useSliceRowIds("listsByKind", "project")
  // The store is the source of truth during the drag too: every reorder is
  // committed as it happens, and a canceled drag restores this snapshot.
  const preDragOrderRef = useRef<readonly string[] | null>(null)

  const handleDragStart = () => {
    preDragOrderRef.current = [...projectIds]
  }
  const handleDragOver = (event: DragOverEvent) => {
    reorderProjects(db, move([...projectIds], event))
  }
  const handleDragEnd = (event: DragEndEvent) => {
    if (event.canceled && preDragOrderRef.current !== null) {
      // Restoring the exact pre-drag positions leaves no net change, so the
      // checkpoint below sees nothing to seal.
      reorderProjects(db, preDragOrderRef.current)
    }
    // Seals the whole drag as one undo step (no-op when nothing changed).
    sealUndoStep(db, "Reorder projects")
    preDragOrderRef.current = null
  }

  return (
    <section aria-label="Projects">
      {/* A subtle line sets the projects apart from the fixed views above. */}
      <hr className="mx-3 border-neutral-200" />

      <DragDropProvider
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <nav aria-label="Projects" className="mt-4 space-y-0.5">
          {projectIds.map((projectId, index) => (
            <ProjectRow
              index={index}
              isSelected={projectId === selectedListId}
              key={projectId}
              onOpen={onOpen}
              projectId={projectId}
              shortcut={
                index < 9
                  ? shortcutLabel(`list.open${String(index + 1)}`)
                  : undefined
              }
            />
          ))}
        </nav>
      </DragDropProvider>
    </section>
  )
}
