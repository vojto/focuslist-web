import type { ReactNode } from "react"
import { useIsRightColumnOpen } from "../../hooks/use-pane-view"
import { RIGHT_PANE_ID, type PaneId } from "../../store/schema"
import TopBar from "../../ui/top-bar"
import RightPaneToggle from "./right-pane-toggle"

/*
 * The top toolbar of a pane: its title on the left and, when this toolbar
 * touches the window's upper right corner, the button that shows or hides
 * the right pane. Every pane and everything else that fills the right column
 * uses it, so the button is always in the corner, exactly once.
 */
export default function PaneTopBar({
  children,
  paneId,
}: {
  children?: ReactNode
  paneId: PaneId
}) {
  // The corner belongs to the right pane's toolbar, or to the left pane's
  // when there is no right column.
  const isRightPane = paneId === RIGHT_PANE_ID
  const isRightColumnOpen = useIsRightColumnOpen()

  return (
    <TopBar>
      {children}
      {(isRightPane || !isRightColumnOpen) && (
        <RightPaneToggle isOpen={isRightPane} />
      )}
    </TopBar>
  )
}

// A pane's name in its toolbar, where a window's title would be. The pl-6
// lines the text up with the task rows below (the toolbar's px-2 plus this
// makes the px-8 the rows' checkboxes sit at). It takes no pointer events,
// so the window still drags from the title.
export function PaneTitle({
  children,
  isPlaceholder = false,
}: {
  children: ReactNode
  isPlaceholder?: boolean
}) {
  return (
    <h1
      className={`pointer-events-none flex min-w-0 items-center gap-1.5 truncate pl-6 text-sm font-semibold ${
        isPlaceholder ? "text-neutral-400" : "text-neutral-800"
      }`}
    >
      {children}
    </h1>
  )
}
