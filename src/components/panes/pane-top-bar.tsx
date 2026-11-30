import type { ReactNode } from "react"
import SfIcon from "../../ui/sf-icon"
import ToolbarIconButton from "../../ui/toolbar-icon-button"
import TopBar from "../../ui/top-bar"

/*
 * The top toolbar of a pane: its title and, for a pane showing something, a
 * button on the right that empties it. Back and forward live in the
 * sidebar's toolbar, since the history covers both panes.
 */
export default function PaneTopBar({
  children,
  onClose,
}: {
  children?: ReactNode
  onClose?: (() => void) | undefined
}) {
  return (
    <TopBar>
      {children}
      {onClose !== undefined && (
        <ToolbarIconButton
          aria-label="Close Pane"
          className="ml-auto mr-1"
          onClick={onClose}
        >
          <SfIcon className="size-4" name="xmark" />
        </ToolbarIconButton>
      )}
    </TopBar>
  )
}

// A pane's name in its toolbar, where a window's title would be. It takes no
// pointer events, so the window still drags from the title.
export function PaneTitle({
  children,
  isPlaceholder = false,
}: {
  children: ReactNode
  isPlaceholder?: boolean
}) {
  return (
    <h1
      className={`pointer-events-none flex min-w-0 items-center gap-1.5 truncate pl-2 text-sm font-semibold ${
        isPlaceholder ? "text-neutral-400" : "text-neutral-800"
      }`}
    >
      {children}
    </h1>
  )
}
