import type { PaneId } from "../../store/schema"
import { setActivePane } from "../../store/ui-store"
import BottomBar from "../../ui/bottom-bar"
import PaneTopBar from "./pane-top-bar"

/*
 * A pane with nothing in it: a quiet grey area. The sidebar is what fills
 * the left pane; the right one is filled from a sidebar row's right-click
 * menu, or by clicking it (which makes it the active pane) and then using a
 * shortcut.
 */
export default function IdlePane({ paneId }: { paneId: PaneId }) {
  return (
    <section
      className="flex h-full min-h-0 min-w-0 flex-col bg-neutral-50"
      onPointerDownCapture={() => {
        setActivePane(paneId)
      }}
    >
      <PaneTopBar paneId={paneId} />
      <div className="flex-1" />
      <BottomBar />
    </section>
  )
}
