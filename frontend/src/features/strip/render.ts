// Draws a strip onto a canvas. The editor preview and the saved image both use this one function,
// so what you see is exactly what you get.

import {
  KEKI_STICKERS,
  fontById,
  frameById,
  isPhotoLayout,
  type FilterId,
  type FrameArt,
  type FrameDef,
  type LayoutId,
  type StripDesign,
} from './design'
import { photoLayoutById, type PhotoLayout } from './layouts'

interface Cell {
  x: number
  y: number
  w: number
  h: number
  rotate: number // radians
}

interface Geometry {
  width: number
  height: number
  cells: Cell[]
  footerY: number // top of the caption area
  footerH: number
  card: boolean // polaroid cards
  overlay?: FrameArt // artwork frame, drawn over the photos
}

const M = 40 // outer margin
const GAP = 20

// The new layouts: slots are fractions of the paper, so the paper is scaled to a ~1000px long side.
// The caption and date go in a footer under the paper.
function photoGeometry(layout: PhotoLayout): Geometry {
  const k = 1000 / Math.max(layout.paper.width, layout.paper.height)
  const w = Math.round(layout.paper.width * k)
  const h = Math.round(layout.paper.height * k)
  const footerH = Math.max(100, Math.round(h * 0.1))
  const cells = layout.slots.map((s) => ({ x: s.x * w, y: s.y * h, w: s.width * w, h: s.height * h, rotate: 0 }))
  return { width: w, height: h + footerH, cells, footerY: h, footerH, card: false }
}

// Artwork frames keep the shape of their art, so the strip is as long as the art is
const ART_HEIGHT = 1000
function artGeometry(art: FrameArt): Geometry {
  const h = ART_HEIGHT
  const w = Math.round(art.aspect * h)
  const footerH = Math.max(100, Math.round(h * 0.1))
  const cells = art.slots.map(([x, y, sw, sh]) => ({ x: x * w, y: y * h, w: sw * w, h: sh * h, rotate: 0 }))
  return { width: w, height: h + footerH, cells, footerY: h, footerH, card: false, overlay: art }
}

export function geometry(layout: LayoutId, n: number, frameId = 'classic-cream'): Geometry {
  const frame = frameById(frameId)
  if (frame.art && frame.art.layout === layout) return artGeometry(frame.art)

  const photo = isPhotoLayout(layout) ? photoLayoutById(layout) : undefined
  if (photo) return photoGeometry(photo)

  const count = Math.max(1, Math.min(4, n))
  const tilt = (i: number) => ((i % 2 === 0 ? -1.6 : 1.6) * Math.PI) / 180

  if (layout === 'horizontal') {
    const w = 390
    const h = 293
    const footerH = 100
    const cells = Array.from({ length: count }, (_, i) => ({ x: M + i * (w + GAP), y: M, w, h, rotate: 0 }))
    return { width: M * 2 + count * w + (count - 1) * GAP, height: M + h + footerH, cells, footerY: M + h, footerH, card: false }
  }

  if (layout === 'grid') {
    const cols = count === 1 ? 1 : 2
    const w = cols === 1 ? 520 : 300
    const h = cols === 1 ? 390 : 225
    const rows = Math.ceil(count / cols)
    const footerH = 104
    const cells = Array.from({ length: count }, (_, i) => ({
      x: M + (i % cols) * (w + GAP),
      y: M + Math.floor(i / cols) * (h + GAP),
      w,
      h,
      rotate: 0,
    }))
    const gridH = rows * h + (rows - 1) * GAP
    return { width: M * 2 + cols * w + (cols - 1) * GAP, height: M + gridH + footerH, cells, footerY: M + gridH, footerH, card: false }
  }

  if (layout === 'polaroid') {
    const cols = count === 1 ? 1 : 2
    const cardW = 340
    const cardH = 410
    const rows = Math.ceil(count / cols)
    const footerH = 100
    const cells = Array.from({ length: count }, (_, i) => ({
      x: M + (i % cols) * (cardW + GAP),
      y: M + Math.floor(i / cols) * (cardH + GAP),
      w: cardW,
      h: cardH,
      rotate: count === 1 ? 0 : tilt(i),
    }))
    const gridH = rows * cardH + (rows - 1) * GAP
    return { width: M * 2 + cols * cardW + (cols - 1) * GAP, height: M + gridH + footerH, cells, footerY: M + gridH, footerH, card: true }
  }

  // vertical (classic strip)
  const w = 520
  const h = 390
  const footerH = 110
  const cells = Array.from({ length: count }, (_, i) => ({ x: M, y: M + i * (h + GAP), w, h, rotate: 0 }))
  const gridH = count * h + (count - 1) * GAP
  return { width: M * 2 + w, height: M + gridH + footerH, cells, footerY: M + gridH, footerH, card: false }
}

export const stripSize = (layout: LayoutId, n: number, frameId?: string) => {
  const g = geometry(layout, n, frameId)
  return { width: g.width, height: g.height }
}

// Footer lines, measured from the top of the footer. Pure, so the spacing can be tested without a canvas.
export const PILL_HEIGHT = 42
export function footerPositions(footerH: number, hasCaption: boolean) {
  return {
    captionY: footerH * 0.18,
    pillY: footerH * (hasCaption ? 0.58 : 0.45),
    dateY: footerH - 12,
  }
}

// Artwork frames are loaded once, then kept. renderStrip draws them only once they are here.
const artCache = new Map<string, HTMLImageElement>()

export function loadFrameArt(frame: FrameDef): Promise<void> {
  const art = frame.art
  if (!art || artCache.has(art.src)) return Promise.resolve()
  return loadImage(art.src).then((img) => {
    artCache.set(art.src, img)
  })
}

// Keki sticker images work the same way: loaded once, drawn once they are here.
const stickerCache = new Map<string, HTMLImageElement>()

export function loadKekiStickers(): Promise<void> {
  const missing = KEKI_STICKERS.filter((s) => !stickerCache.has(s.src))
  return Promise.all(
    missing.map((s) =>
      loadImage(s.src).then((img) => {
        stickerCache.set(s.src, img)
      }),
    ),
  ).then(() => undefined)
}

// Same random numbers every time, so the grain does not change between preview and final
function seeded(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Pixel filters work in every browser (ctx.filter is missing in older Safari)
function applyFilter(ctx: CanvasRenderingContext2D, w: number, h: number, filter: FilterId, seed: number) {
  if (filter === 'none') return
  const img = ctx.getImageData(0, 0, w, h)
  const d = img.data
  const rand = seeded(seed)
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i]
    const g = d[i + 1]
    const b = d[i + 2]
    if (filter === 'bw') {
      const y = Math.min(255, (0.299 * r + 0.587 * g + 0.114 * b - 128) * 1.1 + 128)
      d[i] = d[i + 1] = d[i + 2] = y
    } else if (filter === 'vintage') {
      const nr = 0.393 * r + 0.769 * g + 0.189 * b
      const ng = 0.349 * r + 0.686 * g + 0.168 * b
      const nb = 0.272 * r + 0.534 * g + 0.131 * b
      d[i] = Math.min(255, nr * 0.85 + r * 0.15 + 8)
      d[i + 1] = Math.min(255, ng * 0.85 + g * 0.15 + 4)
      d[i + 2] = Math.min(255, nb * 0.8 + b * 0.2)
    } else {
      const noise = (rand() - 0.5) * 60
      d[i] = Math.max(0, Math.min(255, r * 1.04 + noise))
      d[i + 1] = Math.max(0, Math.min(255, g + noise))
      d[i + 2] = Math.max(0, Math.min(255, b * 0.96 + noise))
    }
  }
  ctx.putImageData(img, 0, 0)
}

function drawCover(ctx: CanvasRenderingContext2D, img: CanvasImageSource, sw: number, sh: number, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / sw, h / sh)
  const cw = w / scale
  const ch = h / scale
  ctx.drawImage(img, (sw - cw) / 2, (sh - ch) / 2, cw, ch, x, y, w, h)
}

// A small cluster of petals, placed by hand rather than scattered
function petalCluster(ctx: CanvasRenderingContext2D, cx: number, cy: number, angles: number[]) {
  for (const a of angles) {
    ctx.save()
    ctx.translate(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9)
    ctx.rotate(a)
    ctx.beginPath()
    ctx.ellipse(0, 0, 8, 4.5, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}

// Details on the card. Each theme gets one deliberate motif, placed in a corner or along an edge.
function drawCardDecor(ctx: CanvasRenderingContext2D, frame: FrameDef, x: number, y: number, w: number, h: number) {
  ctx.save()
  if (frame.id === 'ribbon-sakura') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'
    petalCluster(ctx, x + 26, y + 28, [0.7, 2.0, 3.4])
    petalCluster(ctx, x + w - 26, y + h - 26, [0.2, 1.3, 2.6])
  } else if (frame.id === 'ribbon-cream') {
    // Cream: a gold keyline inside the card, like printed stationery
    ctx.strokeStyle = 'rgba(190, 140, 60, 0.6)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.roundRect(x + 15, y + 15, w - 30, h - 30, 9)
    ctx.stroke()
  }
  ctx.restore()
}

// Pastel card frames: cream paper around a rounded card, with a fine keyline and one motif per theme
function drawPastelCard(ctx: CanvasRenderingContext2D, g: Geometry, frame: FrameDef) {
  // The card fills the whole image, so a saved picture is just the box with nothing around it
  const w = g.width
  const h = g.height
  const grad = ctx.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, frame.bg[0])
  grad.addColorStop(1, frame.bg[1])
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  // Fine keyline just inside the edge
  ctx.save()
  ctx.strokeStyle = frame.ink
  ctx.globalAlpha = 0.22
  ctx.lineWidth = 1.2
  ctx.strokeRect(8, 8, w - 16, h - 16)
  ctx.restore()

  drawCardDecor(ctx, frame, 0, 0, w, h)
}

function drawBackground(ctx: CanvasRenderingContext2D, g: Geometry, frameId: string) {
  const frame = frameById(frameId)
  if (frame.ribbon) {
    drawPastelCard(ctx, g, frame)
    return
  }
  const grad = ctx.createLinearGradient(0, 0, 0, g.height)
  grad.addColorStop(0, frame.bg[0])
  grad.addColorStop(1, frame.bg[1])
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, g.width, g.height)

  if (frameId === 'polka') {
    ctx.fillStyle = 'rgba(194, 64, 92, 0.22)'
    for (let y = 12; y < g.height; y += 36) {
      for (let x = ((y / 36) % 2) * 18 + 6; x < g.width; x += 36) {
        ctx.beginPath()
        ctx.arc(x, y, 6, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  } else if (frameId === 'checker') {
    ctx.fillStyle = 'rgba(138, 16, 40, 0.14)'
    const s = 28
    for (let y = 0; y < g.height; y += s) {
      for (let x = 0; x < g.width; x += s) {
        if (((x / s) + (y / s)) % 2 === 0) ctx.fillRect(x, y, s, s)
      }
    }
  } else if (frameId === 'sakura') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'
    const rand = seeded(7)
    for (let i = 0; i < 26; i++) {
      ctx.save()
      ctx.translate(rand() * g.width, rand() * g.height)
      ctx.rotate(rand() * Math.PI)
      ctx.beginPath()
      ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
  } else if (frameId === 'film') {
    // Sprocket holes down both sides
    ctx.fillStyle = '#f4e3c8'
    for (let y = 14; y < g.height - 10; y += 34) {
      for (const x of [10, g.width - 24]) {
        ctx.beginPath()
        ctx.roundRect(x, y, 14, 20, 3)
        ctx.fill()
      }
    }
  }
}

export interface RenderOptions {
  scale?: number
  date?: Date
}

export function renderStrip(
  canvas: HTMLCanvasElement,
  images: HTMLImageElement[],
  design: StripDesign,
  options: RenderOptions = {},
): { width: number; height: number } {
  const scale = options.scale ?? 1
  const g = geometry(design.layout, images.length, design.frameId)
  canvas.width = Math.round(g.width * scale)
  canvas.height = Math.round(g.height * scale)

  const ctx = canvas.getContext('2d')
  if (!ctx) return { width: g.width, height: g.height }
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.clearRect(0, 0, g.width, g.height)

  const frame = frameById(design.frameId)
  drawBackground(ctx, g, design.frameId)

  // Photos
  g.cells.forEach((cell, i) => {
    const img = images[i]
    if (!img) return
    ctx.save()
    ctx.translate(cell.x + cell.w / 2, cell.y + cell.h / 2)
    ctx.rotate(cell.rotate)
    ctx.translate(-cell.w / 2, -cell.h / 2)

    let px = 0
    let py = 0
    let pw = cell.w
    let ph = cell.h
    if (g.card) {
      ctx.shadowColor = 'rgba(40, 10, 20, 0.3)'
      ctx.shadowBlur = 14
      ctx.shadowOffsetY = 5
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, cell.w, cell.h)
      ctx.shadowColor = 'transparent'
      px = 20
      py = 20
      pw = cell.w - 40
      ph = pw
    }

    // Filter on a small temporary canvas so it also works with rotation
    const tmp = document.createElement('canvas')
    tmp.width = Math.round(pw * scale)
    tmp.height = Math.round(ph * scale)
    const tctx = tmp.getContext('2d')
    if (tctx) {
      drawCover(tctx, img, img.naturalWidth, img.naturalHeight, 0, 0, tmp.width, tmp.height)
      applyFilter(tctx, tmp.width, tmp.height, design.filter, 101 + i)
      ctx.drawImage(tmp, px, py, pw, ph)
    }
    ctx.restore()
  })

  // The artwork goes over the photos, and its windows let them show through
  if (g.overlay) {
    const art = artCache.get(g.overlay.src)
    if (art) ctx.drawImage(art, 0, 0, g.width, g.footerY)
  }

  // Footer, top to bottom: optional caption, the Keki mark as an outlined pill in the middle,
  // and the date in the bottom-right corner, lined up with the photo edge.
  const caption = design.caption.trim()
  const date = (options.date ?? new Date()).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  const cx = g.width / 2
  const top = g.footerY
  const H = g.footerH
  const at = footerPositions(H, caption !== '')
  ctx.fillStyle = frame.ink
  ctx.strokeStyle = frame.ink
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'

  if (caption) {
    ctx.font = `italic 600 34px ${fontById('fraunces').css}`
    ctx.fillText(caption, cx, top + at.captionY, g.width - M * 2)
  }

  // Brand pill: outline only, centered
  const pillY = top + at.pillY
  const PILL_H = PILL_HEIGHT
  ctx.font = `700 28px ${fontById('fredoka').css}`
  const pillW = ctx.measureText('Keki').width + 44
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.roundRect(cx - pillW / 2, pillY - PILL_H / 2, pillW, PILL_H, PILL_H / 2)
  ctx.stroke()
  ctx.fillText('Keki', cx, pillY + 1)

  if (design.showDate) {
    ctx.textAlign = 'center'
    ctx.font = `600 18px ${fontById('nunito').css}`
    ctx.globalAlpha = 0.85
    ctx.fillText(date, cx, top + at.dateY)
    ctx.globalAlpha = 1
  }

  // Doodles
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const stroke of design.strokes) {
    if (stroke.points.length === 0) continue
    ctx.strokeStyle = stroke.color
    ctx.fillStyle = stroke.color
    ctx.lineWidth = stroke.size * g.width
    const [first, ...rest] = stroke.points
    if (rest.length === 0) {
      ctx.beginPath()
      ctx.arc(first[0] * g.width, first[1] * g.height, (stroke.size * g.width) / 2, 0, Math.PI * 2)
      ctx.fill()
      continue
    }
    ctx.beginPath()
    ctx.moveTo(first[0] * g.width, first[1] * g.height)
    for (const [x, y] of rest) ctx.lineTo(x * g.width, y * g.height)
    ctx.stroke()
  }

  // Stickers and text
  for (const item of design.items) {
    const px = item.size * g.width
    ctx.save()
    ctx.translate(item.x * g.width, item.y * g.height)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (item.kind === 'sticker') {
      ctx.font = `${px}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`
      ctx.fillText(item.value, 0, 0)
    } else if (item.kind === 'image') {
      // size is the width; a sticker that has not loaded yet is skipped and drawn on the next render
      const img = stickerCache.get(item.value)
      if (img) {
        const h = (px * img.naturalHeight) / img.naturalWidth
        ctx.drawImage(img, -px / 2, -h / 2, px, h)
      }
    } else {
      ctx.font = `700 ${px}px ${fontById(item.font).css}`
      ctx.fillStyle = item.color
      ctx.lineWidth = Math.max(2, px / 9)
      ctx.strokeStyle = item.color.toLowerCase() === '#ffffff' ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.7)'
      ctx.strokeText(item.value, 0, 0)
      ctx.fillText(item.value, 0, 0)
    }
    ctx.restore()
  }

  return { width: g.width, height: g.height }
}

// Items sit around their center. This is used for tap-to-select in the editor.
export function itemHitRadius(sizeFraction: number, width: number): number {
  return Math.max(24, (sizeFraction * width) / 1.6)
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('A photo could not be loaded.'))
    img.src = src
  })
}
