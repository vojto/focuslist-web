import type { PaneId } from "../../store/schema"
import BottomBar from "../../ui/bottom-bar"
import PaneTopBar from "./pane-top-bar"

/*
 * The right pane while both panes are empty: a quiet grey area with no menu,
 * so a fresh window offers one menu (on the left) rather than two. Once the
 * left pane shows something, an empty right pane offers its own menu
 * (./empty-pane.tsx). It does not take the active pane: shortcuts keep
 * opening on the left.
 */
export default function IdlePane({ paneId }: { paneId: PaneId }) {
  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col bg-neutral-50">
      <PaneTopBar paneId={paneId} />
      <div className="flex-1" />
      <BottomBar />
    </section>
  )
}
