// Everything that describes how a strip looks. Pure data, so it can be saved in sessionStorage
// across the login redirect and re-rendered at any size.

import { photoLayoutById, type PhotoLayoutId } from './layouts'

// The first four are the old layouts. Strips saved with them still render, but they are no longer offered.
export type LegacyLayoutId = 'vertical' | 'horizontal' | 'grid' | 'polaroid'
export type LayoutId = PhotoLayoutId | LegacyLayoutId
export type FilterId = 'none' | 'bw' | 'vintage' | 'grain'

export const isPhotoLayout = (id: LayoutId): id is PhotoLayoutId => !(id in LEGACY_LABELS)

const LEGACY_LABELS: Record<LegacyLayoutId, string> = {
  vertical: 'Classic strip',
  horizontal: 'Wide strip',
  grid: 'Grid',
  polaroid: 'Polaroid',
}

export const FILTERS: { id: FilterId; label: string }[] = [
  { id: 'none', label: 'Original' },
  { id: 'bw', label: 'Black & white' },
  { id: 'vintage', label: 'Vintage' },
  { id: 'grain', label: 'Film grain' },
]

// A frame drawn as artwork. The photos go in the windows of the art, so the art sits on top of them.
export interface FrameArt {
  src: string
  layout: PhotoLayoutId // the only layout whose photo count the art was drawn for
  aspect: number // width / height of the art
  slots: [number, number, number, number][] // photo windows as x, y, width, height, 0 to 1 of the art
}

export interface FrameDef {
  id: string
  label: string
  bg: [string, string] // gradient top and bottom
  ink: string // caption and date color
  swatch: string
  art?: FrameArt
  ribbon?: boolean // a pastel card with a motif; works with every layout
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
  // Special strips: a pastel card with a small motif
  { id: 'ribbon-cream', label: 'Cream Card', bg: ['#fff7e8', '#f5e4c4'], ink: '#8a1028', swatch: '#f5e4c4', ribbon: true },
  { id: 'ribbon-sakura', label: 'Sakura Card', bg: ['#ffdbe6', '#ffc2d4'], ink: '#a3162f', swatch: '#ffc2d4', ribbon: true },
  { id: 'ribbon-matcha', label: 'Matcha Card', bg: ['#e6f1cc', '#cde2a6'], ink: '#3f6b3a', swatch: '#cde2a6', ribbon: true },
  { id: 'ribbon-ocean', label: 'Ocean Card', bg: ['#e2eef9', '#bfd8ef'], ink: '#2f5d8a', swatch: '#bfd8ef', ribbon: true },
]

export const FONTS: { id: string; label: string; css: string }[] = [
  { id: 'fraunces', label: 'Fraunces', css: '"Fraunces", serif' },
  { id: 'nunito', label: 'Nunito', css: '"Nunito", sans-serif' },
  { id: 'fredoka', label: 'Fredoka', css: '"Fredoka", sans-serif' },
  { id: 'georgia', label: 'Georgia', css: 'Georgia, serif' },
  { id: 'mono', label: 'Typewriter', css: '"Courier New", monospace' },
  { id: 'script', label: 'Script', css: '"Brush Script MT", "Segoe Script", cursive' },
]

export const DOODLE_COLORS = ['#8a1028', '#ff5c8a', '#ffffff', '#1d1d1f', '#ffd24a', '#37b6a3', '#4a7cff']

// Keki expression stickers (transparent WebP, 384 px), from the Keki_Signature_Expression_Stickers folder.
// The file in src is the item's value.
const KEKI_STICKER_DIR = '/images/Keki_Signature_Expression_Stickers/stickers'
export const KEKI_STICKERS: { src: string; label: string }[] = [
  { name: 'Happy', id: 'keki-happy' },
  { name: 'Wink', id: 'keki-wink' },
  { name: 'Laughing', id: 'keki-laughing' },
  { name: 'In Love', id: 'keki-in-love' },
  { name: 'Shy', id: 'keki-shy' },
  { name: 'Surprised', id: 'keki-surprised' },
  { name: 'Sleepy', id: 'keki-sleepy' },
  { name: 'Playful', id: 'keki-playful' },
  { name: 'Crying', id: 'keki-crying' },
  { name: 'Grumpy', id: 'keki-grumpy' },
  { name: 'Cool', id: 'keki-cool' },
  { name: 'Kiss', id: 'keki-kiss' },
].map((s) => ({ src: `${KEKI_STICKER_DIR}/${s.id}.webp`, label: s.name }))

// One-tap starting looks. Each one sets the frame, filter, caption, date and any stickers,
// so the user only swaps in their photos. These are the four pastel card strips.
export interface PresetSticker {
  src: string // a Keki sticker file
  spot: 'footer-left' | 'footer-right' // where it sits, beside the brand mark in the footer
}

export interface StripPreset {
  id: string
  label: string
  swatch: string // shown on the button
  frameId: string
  filter: FilterId
  caption: string
  showDate: boolean
  stickers: PresetSticker[]
}

const keki = (id: string) => `${KEKI_STICKER_DIR}/${id}.webp`

// One-tap starting looks for the four pastel card strips. Each comes with two Keki stickers already
// placed in the footer, and the user can move, swap or remove them.
export const PRESETS: StripPreset[] = [
  {
    id: 'ribbon-cream',
    label: 'Classic Cream',
    swatch: '#f5e4c4',
    frameId: 'ribbon-cream',
    filter: 'vintage',
    caption: '',
    showDate: true,
    stickers: [
      { src: keki('keki-happy'), spot: 'footer-left' },
      { src: keki('keki-in-love'), spot: 'footer-right' },
    ],
  },
  {
    id: 'ribbon-sakura',
    label: 'Sakura Pink',
    swatch: '#ffc2d4',
    frameId: 'ribbon-sakura',
    filter: 'none',
    caption: '',
    showDate: true,
    stickers: [
      { src: keki('keki-shy'), spot: 'footer-left' },
      { src: keki('keki-playful'), spot: 'footer-right' },
    ],
  },
  {
    id: 'ribbon-matcha',
    label: 'Matcha Garden',
    swatch: '#cde2a6',
    frameId: 'ribbon-matcha',
    filter: 'none',
    caption: '',
    showDate: true,
    stickers: [
      { src: keki('keki-laughing'), spot: 'footer-left' },
      { src: keki('keki-cool'), spot: 'footer-right' },
    ],
  },
  {
    id: 'ribbon-ocean',
    label: 'Ocean Breeze',
    swatch: '#bfd8ef',
    frameId: 'ribbon-ocean',
    filter: 'none',
    caption: '',
    showDate: true,
    stickers: [
      { src: keki('keki-wink'), spot: 'footer-left' },
      { src: keki('keki-sleepy'), spot: 'footer-right' },
    ],
  },
]

export interface PlacedItem {
  id: string
  kind: 'sticker' | 'text' | 'image' // image: value is the file path of a Keki sticker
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
  layout: '4-photo-strip',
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

// The booth takes a few extra shots, so there is always something to choose from.
export const SPARE_SHOTS = 2
export const shotsFor = (photos: number) => photos + SPARE_SHOTS

// How many photos the chosen layout needs. Old layouts keep the old limit of four.
export const picksFor = (layout: LayoutId): number =>
  (isPhotoLayout(layout) ? photoLayoutById(layout)?.photos : undefined) ?? 4

export const frameById = (id: string): FrameDef => FRAMES.find((f) => f.id === id) ?? FRAMES[0]

// Artwork frames only fit the layout they were drawn for, so they are left out for the others
export const framesFor = (layout: LayoutId): FrameDef[] => FRAMES.filter((f) => !f.art || f.art.layout === layout)
export const fontById = (id: string) => FONTS.find((f) => f.id === id) ?? FONTS[0]

export const newId = () => Math.random().toString(36).slice(2, 10)

// Opens at the start of that day in the user's own time zone
export function unlockDateToIso(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(y, m - 1, d, 0, 0, 0)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}
