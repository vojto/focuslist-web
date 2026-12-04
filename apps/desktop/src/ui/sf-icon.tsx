const ICON_URLS = import.meta.glob<string>("../icons/*.svg", {
  eager: true,
  import: "default",
  query: "?url",
})

/*
 * Draws an SF Symbol by its Apple name: <SfIcon name="star.fill" />. This is
 * the app's only way to show an icon. The symbols are SVG files in src/icons,
 * exported with `npm run icon -- <name>`; a name with no file is a bug and
 * throws. The SVG is used as a mask over the current text color, so an icon
 * is sized with size-* and tinted with text-* like the text beside it.
 */
interface SfIconProps {
  className?: string
  // What the icon says when it stands alone. Leave it out for decoration
  // next to a text label.
  label?: string
  name: string
}

export default function SfIcon({ className = "", label, name }: SfIconProps) {
  const url = ICON_URLS[`../icons/${name}.svg`]
  if (url === undefined) {
    throw new Error(
      `No SF Symbol "${name}" in src/icons. Run: npm run icon -- ${name}`,
    )
  }
  const mask = `url("${url}") center / contain no-repeat`

  return (
    <span
      aria-hidden={label === undefined ? true : undefined}
      aria-label={label}
      className={`inline-block bg-current ${className}`}
      role={label === undefined ? undefined : "img"}
      style={{ mask, WebkitMask: mask }}
    />
  )
}
