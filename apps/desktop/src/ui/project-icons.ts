interface ProjectIconOption {
  label: string
  // The SF Symbol to draw, by Apple's name: <SfIcon name={icon.symbol} />.
  symbol: string
}

// The icons a project can wear, in the order the picker shows them (loosely
// grouped: work, learning, making, home, body, odds and ends). Two dozen fits
// four rows of six with no scrolling — a list you can scan rather than search.
//
// The keys are what lands in the `icon` cell, so renaming one orphans every
// project already wearing it; add and retire icons instead. The labels are the
// only name a screen reader gets for a tile.
const ICONS = {
  checklist: { label: "Checklist", symbol: "checklist" },
  briefcase: { label: "Briefcase", symbol: "briefcase" },
  target: { label: "Target", symbol: "target" },
  folder: { label: "Folder", symbol: "folder" },
  lightbulb: { label: "Lightbulb", symbol: "lightbulb" },
  star: { label: "Star", symbol: "star" },

  book: { label: "Book", symbol: "book" },
  graduation: { label: "Graduation cap", symbol: "graduationcap" },
  code: { label: "Code", symbol: "chevron.left.forwardslash.chevron.right" },
  palette: { label: "Palette", symbol: "paintpalette" },
  pen: { label: "Pen", symbol: "pencil" },
  camera: { label: "Camera", symbol: "camera" },

  music: { label: "Music", symbol: "music.note" },
  house: { label: "House", symbol: "house" },
  cart: { label: "Shopping cart", symbol: "cart" },
  utensils: { label: "Utensils", symbol: "fork.knife" },
  wallet: { label: "Wallet", symbol: "wallet.bifold" },
  plane: { label: "Plane", symbol: "airplane" },

  car: { label: "Car", symbol: "car" },
  dumbbell: { label: "Dumbbell", symbol: "dumbbell" },
  heart: { label: "Heart", symbol: "heart" },
  leaf: { label: "Leaf", symbol: "leaf" },
  dog: { label: "Dog", symbol: "dog" },
  users: { label: "People", symbol: "person.2" },
} satisfies Record<string, ProjectIconOption>

// The same table for reading, keyed by anything: an `icon` cell holds whatever
// some version of the app once wrote there, so a lookup has to be allowed to
// miss. Writes go through the literal keys above, which is what makes
// DEFAULT_PROJECT_ICON below a name the catalog is known to have.
export const PROJECT_ICONS: Record<string, ProjectIconOption> = ICONS

// What a project with no icon of its own wears.
export const DEFAULT_PROJECT_ICON: keyof typeof ICONS = "checklist"

// Which icon a project is *actually* wearing, the counterpart of displayName()
// for names: the `icon` cell is optional, and nothing stops a document written
// by a later version from naming an icon this one has retired, so both resolve
// to the default rather than leaving a hole in the row. Answered as a key,
// because the picker needs to know which tile to mark and the rule for that is
// this one — projectIcon() is the same answer as something to draw.
export function projectIconName(iconName: string = DEFAULT_PROJECT_ICON) {
  return iconName in PROJECT_ICONS ? iconName : DEFAULT_PROJECT_ICON
}

export function projectIcon(iconName?: string): ProjectIconOption {
  return PROJECT_ICONS[projectIconName(iconName)] ?? ICONS[DEFAULT_PROJECT_ICON]
}
