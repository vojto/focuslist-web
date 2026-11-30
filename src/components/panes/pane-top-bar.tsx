import type { ReactNode } from "react"
import { usePaneHistory } from "../../hooks/use-pane-view"
import { shortcutLabel } from "../../keyboard/keymap"
import { useDb } from "../../store/hooks"
import { goBack, goForward } from "../../store/operations/panes"
import { LEFT_PANE_ID, type PaneId } from "../../store/schema"
import SfIcon from "../../ui/sf-icon"
import ToolbarButton from "../../ui/toolbar-button"
import TopBar from "../../ui/top-bar"

/*
 * The top toolbar of a pane: back and forward through what the pane has
 * shown, its title, and, for a pane showing something, a button on the
 * right that closes it back to its menu. The left
 * pane's toolbar starts after the window's traffic lights, which sit over it
 * now that there is no sidebar.
 */
export default function PaneTopBar({
  children,
  onClose,
  paneId,
}: {
  children?: ReactNode
  onClose?: (() => void) | undefined
  paneId: PaneId
}) {
  const db = useDb()
  const { canGoBack, canGoForward } = usePaneHistory(paneId)

  return (
    <TopBar>
      {/* Room for the traffic lights, which drags the window like the rest
          of the bar. */}
      {paneId === LEFT_PANE_ID && (
        <div className="w-16 shrink-0 self-stretch" data-tauri-drag-region />
      )}
      <ToolbarButton
        aria-label="Back"
        disabled={!canGoBack}
        onClick={() => {
          goBack(db, paneId)
        }}
        title={`Back (${shortcutLabel("pane.back") ?? ""})`}
      >
        <SfIcon className="size-4" name="chevron.left" />
      </ToolbarButton>
      <ToolbarButton
        aria-label="Forward"
        disabled={!canGoForward}
        onClick={() => {
          goForward(db, paneId)
        }}
        title={`Forward (${shortcutLabel("pane.forward") ?? ""})`}
      >
        <SfIcon className="size-4" name="chevron.right" />
      </ToolbarButton>
      {children}
      {onClose !== undefined && (
        <ToolbarButton
          aria-label="Close Pane"
          className="ml-auto"
          onClick={onClose}
        >
          {/* Larger than an icon beside a label: here the icon is the button. */}
          <SfIcon className="size-5" name="xmark" />
        </ToolbarButton>
      )}
    </TopBar>
  )
}

// A pane's name in its toolbar, where a window's title would be, after the
// back and forward buttons. It takes no pointer events, so the window still
// drags from the title.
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
