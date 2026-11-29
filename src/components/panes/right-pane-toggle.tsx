import { useDb } from "../../store/hooks"
import { hideRightPane, showRightPane } from "../../store/operations/panes"
import SfIcon from "../../ui/sf-icon"
import ToolbarButton from "../../ui/toolbar-button"

/*
 * The icon button in the upper right corner of the window that shows or
 * hides the right pane. It lives in a pane's top toolbar and follows the
 * window's right edge: in the left pane's toolbar while the right pane is
 * hidden, and in the right column's toolbar while it is showing.
 */
export default function RightPaneToggle({ isOpen }: { isOpen: boolean }) {
  const db = useDb()

  const handleClick = () => {
    if (isOpen) {
      hideRightPane(db)
    } else {
      showRightPane()
    }
  }

  return (
    <ToolbarButton
      aria-label={isOpen ? "Hide Secondary Pane" : "Show Secondary Pane"}
      className="ml-auto"
      onClick={handleClick}
    >
      {/* Larger than an icon beside a label: here the icon is the button. */}
      <SfIcon className="size-5" name="sidebar.right" />
    </ToolbarButton>
  )
}
