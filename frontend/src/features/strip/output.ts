// Turns a finished strip into files: PNG, JPEG for upload, thumbnail, animated GIF, and a print-ready PDF.
import type { StripDesign } from './design'
import {
  GIF_FRAME_DELAY_MS,
  GIF_SCALE,
  JPEG_QUALITY_STEPS,
  PDF_JPEG_QUALITY,
  PDF_PAGE,
  THUMB_QUALITY,
  THUMB_WIDTH,
} from './exportSizes'
import type { GifFrame } from './gifEncode'
import { renderStrip } from './render'

export function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The image could not be created.'))), type, quality)
  })
}

// JPEG that fits the limit: lowers quality until it is small enough
export async function compressedJpeg(canvas: HTMLCanvasElement, maxBytes: number): Promise<Blob> {
  for (const quality of JPEG_QUALITY_STEPS) {
    const blob = await canvasToBlob(canvas, 'image/jpeg', quality)
    if (blob.size <= maxBytes) return blob
  }
  throw new Error('This strip is too large to save. Try fewer stickers or a smaller layout.')
}

export async function makeThumb(canvas: HTMLCanvasElement): Promise<Blob> {
  const thumb = document.createElement('canvas')
  thumb.width = THUMB_WIDTH
  thumb.height = Math.round((canvas.height * THUMB_WIDTH) / canvas.width)
  thumb.getContext('2d')?.drawImage(canvas, 0, 0, thumb.width, thumb.height)
  return canvasToBlob(thumb, 'image/jpeg', THUMB_QUALITY)
}

// Yields to the page between frames, so a long GIF does not freeze the screen
const nextTurn = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

// Encoding runs in a worker. The frame pixels are moved to it, not copied.
function encodeInWorker(frames: GifFrame[]): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./gif.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (event: MessageEvent<{ ok: true; bytes: Uint8Array } | { ok: false; message: string }>) => {
      worker.terminate()
      if (event.data.ok) resolve(event.data.bytes)
      else reject(new Error(event.data.message))
    }
    worker.onerror = () => {
      worker.terminate()
      reject(new Error('The GIF could not be created.'))
    }
    worker.postMessage({ frames, delay: GIF_FRAME_DELAY_MS }, frames.map((frame) => frame.pixels.buffer as ArrayBuffer))
  })
}

// One frame per photo, each in the same frame and filter as the strip
export async function makeGif(images: HTMLImageElement[], design: StripDesign): Promise<Blob> {
  const canvas = document.createElement('canvas')
  const single: StripDesign = { ...design, layout: 'grid', items: [], strokes: [] }
  const frames: GifFrame[] = []
  for (const img of images) {
    renderStrip(canvas, [img], single, { scale: GIF_SCALE })
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('The GIF could not be created.')
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
    frames.push({ pixels: data, width: canvas.width, height: canvas.height })
    await nextTurn()
  }
  const bytes = await encodeInWorker(frames)
  return new Blob([bytes as BlobPart], { type: 'image/gif' })
}

export interface PdfBox {
  x: number
  y: number
  width: number
  height: number
}

// Where the two copies of the strip go on the page: one in each half, scaled to fit and centered.
// Points, with the origin at the bottom left like PDF.
export function pdfStripBoxes(imageWidth: number, imageHeight: number, page = PDF_PAGE): PdfBox[] {
  const cellW = page.width / 2
  const ratio = imageWidth / imageHeight
  let width = cellW
  let height = width / ratio
  if (height > page.height) {
    height = page.height
    width = height * ratio
  }
  const y = (page.height - height) / 2
  const inset = (cellW - width) / 2
  return [
    { x: inset, y, width, height },
    { x: cellW + inset, y, width, height },
  ]
}

// One 4 x 6 inch page with two copies of the strip, ready to print and cut in half.
// pdf-lib is loaded only when a PDF is made, so it stays out of the first page load.
export async function makePdf(canvas: HTMLCanvasElement): Promise<Blob> {
  const { PDFDocument } = await import('pdf-lib')
  const pdf = await PDFDocument.create()
  const page = pdf.addPage([PDF_PAGE.width, PDF_PAGE.height])
  const photo = await pdf.embedJpg(new Uint8Array(await (await canvasToBlob(canvas, 'image/jpeg', PDF_JPEG_QUALITY)).arrayBuffer()))
  for (const box of pdfStripBoxes(canvas.width, canvas.height)) page.drawImage(photo, box)
  return new Blob([(await pdf.save()) as BlobPart], { type: 'application/pdf' })
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
