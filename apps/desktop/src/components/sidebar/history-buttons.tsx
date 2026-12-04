import { useHistory } from "../../hooks/use-pane-view"
import { shortcutLabel } from "../../keyboard/keymap"
import { useDb } from "@focuslist/core/hooks"
import { goBack, goForward } from "@focuslist/core/operations/panes"
import SfIcon from "../../ui/sf-icon"
import ToolbarIconButton from "../../ui/toolbar-icon-button"

/*
 * Back and forward through what the two panes have shown, at the right end
 * of the sidebar's toolbar. One history for both panes, since a sidebar
 * click fills both.
 */
export default function HistoryButtons() {
  const db = useDb()
  const { canGoBack, canGoForward } = useHistory()

  return (
    <div className="ml-auto flex items-center gap-3 pr-1">
      <ToolbarIconButton
        aria-label="Back"
        disabled={!canGoBack}
        onClick={() => {
          goBack(db)
        }}
        title={`Back (${shortcutLabel("pane.back") ?? ""})`}
      >
        <SfIcon className="size-4" name="chevron.left" />
      </ToolbarIconButton>
      <ToolbarIconButton
        aria-label="Forward"
        disabled={!canGoForward}
        onClick={() => {
          goForward(db)
        }}
        title={`Forward (${shortcutLabel("pane.forward") ?? ""})`}
      >
        <SfIcon className="size-4" name="chevron.right" />
      </ToolbarIconButton>
    </div>
  )
}
