// Everything that describes how a strip looks. Pure data, so it can be saved in sessionStorage
// across the login redirect and re-rendered at any size.

export type LayoutId = 'vertical' | 'horizontal' | 'grid' | 'polaroid'
export type FilterId = 'none' | 'bw' | 'vintage' | 'grain'

export const LAYOUTS: { id: LayoutId; label: string }[] = [
  { id: 'vertical', label: 'Classic strip' },
  { id: 'horizontal', label: 'Wide strip' },
  { id: 'grid', label: 'Grid' },
  { id: 'polaroid', label: 'Polaroid' },
]

export const FILTERS: { id: FilterId; label: string }[] = [
  { id: 'none', label: 'Original' },
  { id: 'bw', label: 'Black & white' },
  { id: 'vintage', label: 'Vintage' },
  { id: 'grain', label: 'Film grain' },
]

export interface FrameDef {
  id: string
  label: string
  bg: [string, string] // gradient top and bottom
  ink: string // caption and date color
  swatch: string
}

export const FRAMES: FrameDef[] = [
  { id: 'classic-cream', label: 'Cream', bg: ['#fdeee4', '#f7dccd'], ink: '#8a1028', swatch: '#fdeee4' },
  { id: 'crimson', label: 'Crimson', bg: ['#a3162f', '#740c22'], ink: '#fdeee4', swatch: '#8a1028' },
  { id: 'blush', label: 'Blush', bg: ['#ffd6df', '#f7a9bb'], ink: '#740c22', swatch: '#f7a9bb' },
  { id: 'sakura', label: 'Sakura', bg: ['#ffe6ee', '#ffc9d9'], ink: '#a3162f', swatch: '#ffc9d9' },
  { id: 'midnight', label: 'Midnight', bg: ['#2a1620', '#4a1424'], ink: '#fdeee4', swatch: '#2a1620' },
  { id: 'film', label: 'Film', bg: ['#161012', '#161012'], ink: '#f4e3c8', swatch: '#161012' },
  { id: 'polka', label: 'Polka', bg: ['#fff3ea', '#fff3ea'], ink: '#c2405c', swatch: '#fff3ea' },
  { id: 'checker', label: 'Checker', bg: ['#ffffff', '#ffffff'], ink: '#8a1028', swatch: '#ffffff' },
  { id: 'mint', label: 'Mint', bg: ['#dff5ea', '#bfe8d3'], ink: '#1f5c47', swatch: '#bfe8d3' },
  { id: 'sunny', label: 'Sunny', bg: ['#fff1b8', '#ffd96b'], ink: '#7a4a00', swatch: '#ffd96b' },
]

export const FONTS: { id: string; label: string; css: string }[] = [
  { id: 'fraunces', label: 'Fraunces', css: '"Fraunces", serif' },
  { id: 'nunito', label: 'Nunito', css: '"Nunito", sans-serif' },
  { id: 'fredoka', label: 'Fredoka', css: '"Fredoka", sans-serif' },
  { id: 'georgia', label: 'Georgia', css: 'Georgia, serif' },
  { id: 'mono', label: 'Typewriter', css: '"Courier New", monospace' },
  { id: 'script', label: 'Script', css: '"Brush Script MT", "Segoe Script", cursive' },
]

export const STICKERS = ['🌸', '❤️', '⭐', '✨', '🎀', '🐰', '😎', '👑', '🍓', '🎈', '🌈', '💖', '🦋', '🍒', '☁️', '🎞️']

export const DOODLE_COLORS = ['#8a1028', '#ff5c8a', '#ffffff', '#1d1d1f', '#ffd24a', '#37b6a3', '#4a7cff']

export interface PlacedItem {
  id: string
  kind: 'sticker' | 'text'
  value: string
  x: number // center, 0 to 1 of the strip width
  y: number // center, 0 to 1 of the strip height
  size: number // 0 to 1 of the strip width
  font: string // font id (text only)
  color: string // text only
}

export interface Stroke {
  color: string
  size: number // 0 to 1 of the strip width
  points: [number, number][] // 0 to 1 of the strip width and height
}

export interface StripDesign {
  layout: LayoutId
  frameId: string
  filter: FilterId
  caption: string
  showDate: boolean
  items: PlacedItem[]
  strokes: Stroke[]
  // Back of the strip and time capsule
  backNote: string
  backSong: string
  backPlace: string
  unlockDate: string // yyyy-mm-dd, empty = not a time capsule
}

export const defaultDesign: StripDesign = {
  layout: 'vertical',
  frameId: 'classic-cream',
  filter: 'none',
  caption: '',
  showDate: true,
  items: [],
  strokes: [],
  backNote: '',
  backSong: '',
  backPlace: '',
  unlockDate: '',
}

export const MAX_PICKS = 4
export const MAX_CAPTION = 40

export const frameById = (id: string): FrameDef => FRAMES.find((f) => f.id === id) ?? FRAMES[0]
export const fontById = (id: string) => FONTS.find((f) => f.id === id) ?? FONTS[0]

export const newId = () => Math.random().toString(36).slice(2, 10)

// A time capsule can only open on a future day. Tomorrow is the earliest.
export function earliestUnlockDate(now = new Date()): string {
  const d = new Date(now)
  d.setDate(d.getDate() + 1)
  return toDateInput(d)
}

export function toDateInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// Opens at the start of that day in the user's own time zone
export function unlockDateToIso(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(y, m - 1, d, 0, 0, 0)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}
