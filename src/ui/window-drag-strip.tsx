/*
 * The strip at the top of the sidebar that stands in for the window's title
 * bar, which the Tauri shell hides. It keeps content clear of the traffic
 * lights and lets the window be dragged from where a title bar would be.
 * In a browser it is just a little padding. Panes have a toolbar there
 * instead, which drags the window too (./top-bar.tsx).
 */
export default function WindowDragStrip() {
  return <div data-tauri-drag-region className="h-7 shrink-0" />
}
