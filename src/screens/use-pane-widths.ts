import { setProjectWidth, setSidebarWidth, useUiStore } from "../store/ui-store"

// The screen is a grid: sidebar, separator, left pane and, while the right
// pane is open, a second separator and the right pane. Only the two outer
// columns have stored widths; the left pane takes what is left.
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
export function usePaneWidths(isRightOpen: boolean) {
  const sidebarWidth = useUiStore((ui) => ui.sidebarWidth)
  const projectWidth = useUiStore((ui) => ui.projectWidth)
  const rightColumn = projectWidth ? `${projectWidth}px` : "minmax(0, 1fr)"

  const leftColumns = `${sidebarWidth}px ${SEPARATOR_WIDTH}px minmax(0, 1fr)`

  return {
    gridTemplateColumns: isRightOpen
      ? `${leftColumns} ${SEPARATOR_WIDTH}px ${rightColumn}`
      : leftColumns,

    resizeSidebar: (pointerX: number) => {
      setSidebarWidth(clamp(pointerX, MIN_SIDEBAR_WIDTH, MAX_SIDEBAR_WIDTH))
    },

    // Dragged from the right edge, so the pointer measures the right pane;
    // the maximum is whatever leaves the left pane its minimum.
    resizeRight: (pointerX: number) => {
      setProjectWidth(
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
