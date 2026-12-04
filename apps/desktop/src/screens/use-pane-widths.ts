import {
  setRightPaneWidth,
  setSidebarWidth,
  useUiStore,
} from "@focuslist/core/ui-store"

// The screen is a grid: sidebar, separator, left pane, separator, right
// pane. The sidebar and the right pane have stored widths; the left pane
// takes what is left. With no right width stored, the two panes split the
// room evenly.
const MIN_SIDEBAR_WIDTH = 176
const MAX_SIDEBAR_WIDTH = 320
const MIN_CONTENT_WIDTH = 320
const SEPARATOR_WIDTH = 1

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum)
}

// Owns the column widths and the clamping a separator drag has to respect,
// so the screen itself is left with nothing but composition. Widths persist,
// so a resize writes straight to the UI store on every pointer move.
export function usePaneWidths() {
  const sidebarWidth = useUiStore((ui) => ui.sidebarWidth)
  const rightPaneWidth = useUiStore((ui) => ui.rightPaneWidth)
  const rightColumn =
    rightPaneWidth === undefined ? "minmax(0, 1fr)" : `${rightPaneWidth}px`

  return {
    gridTemplateColumns: `${sidebarWidth}px ${SEPARATOR_WIDTH}px minmax(0, 1fr) ${SEPARATOR_WIDTH}px ${rightColumn}`,

    resizeSidebar: (pointerX: number) => {
      setSidebarWidth(clamp(pointerX, MIN_SIDEBAR_WIDTH, MAX_SIDEBAR_WIDTH))
    },

    // Dragged from the right edge, so the pointer measures the right pane;
    // the maximum is whatever leaves the left pane its minimum.
    resizeRight: (pointerX: number) => {
      setRightPaneWidth(
        clamp(
          window.innerWidth - pointerX,
          MIN_CONTENT_WIDTH,
          window.innerWidth -
            sidebarWidth -
            MIN_CONTENT_WIDTH -
            SEPARATOR_WIDTH * 2,
        ),
      )
    },
  }
}
