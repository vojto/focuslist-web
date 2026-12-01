import { useEffect, useState } from "react"

// A small terminal-style spinner cycling braille frames, for a place where
// something is being worked out and a full progress indicator would be too
// loud — FoodMark's TerminalSpinner, brought over as is. It takes the color
// and size of the text around it. The frame is read off the clock rather
// than counted, so every spinner on screen turns in step.
const FRAMES = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"]
const FRAME_MS = 80

export default function TerminalSpinner({ className = "" }) {
  const [frame, setFrame] = useState(currentFrame)

  useEffect(() => {
    const interval = setInterval(() => {
      setFrame(currentFrame())
    }, FRAME_MS)
    return () => {
      clearInterval(interval)
    }
  }, [])

  return (
    <span
      aria-label="Estimating"
      className={`font-mono ${className}`}
      role="status"
    >
      {FRAMES[frame]}
    </span>
  )
}

function currentFrame(): number {
  return Math.floor(Date.now() / FRAME_MS) % FRAMES.length
}
