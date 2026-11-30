import { setRightPaneWidth, useUiStore } from "../store/ui-store"

// The screen is a grid: left pane, separator, right pane. Only the right
// pane has a stored width; the left pane takes what is left. With no width
// stored, the two split the window evenly.
const MIN_CONTENT_WIDTH = 320
const SEPARATOR_WIDTH = 1

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum)
}

// Owns the column widths and the clamping a separator drag has to respect,
// so the screen itself is left with nothing but composition. Widths persist,
// so a resize writes straight to the UI store on every pointer move.
export function usePaneWidths() {
  const rightPaneWidth = useUiStore((ui) => ui.rightPaneWidth)
  const rightColumn =
    rightPaneWidth === undefined ? "minmax(0, 1fr)" : `${rightPaneWidth}px`

  return {
    gridTemplateColumns: `minmax(0, 1fr) ${SEPARATOR_WIDTH}px ${rightColumn}`,

    // Dragged from the right edge, so the pointer measures the right pane;
    // the maximum is whatever leaves the left pane its minimum.
    resizeRight: (pointerX: number) => {
      setRightPaneWidth(
        clamp(
          window.innerWidth - pointerX,
          MIN_CONTENT_WIDTH,
          window.innerWidth - MIN_CONTENT_WIDTH - SEPARATOR_WIDTH,
        ),
      )
    },
  }
}
