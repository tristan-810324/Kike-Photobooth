// Turns a finished strip into files: JPEG/PNG, thumbnail, animated GIF, print-ready PDF.

import { GIFEncoder, applyPalette, quantize } from 'gifenc'
import type { StripDesign } from './design'
import { renderStrip } from './render'

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
export const FULL_SCALE = 1 // 1 = 600 px wide classic strip, plenty for a 2 inch print at 300 dpi

export function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The image could not be created.'))), type, quality)
  })
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
    reader.onerror = () => reject(new Error('The file could not be read.'))
    reader.readAsDataURL(blob)
  })
}

// JPEG that fits the limit: lowers quality until it is small enough
export async function compressedJpeg(canvas: HTMLCanvasElement, maxBytes: number): Promise<Blob> {
  for (const quality of [0.9, 0.8, 0.7, 0.55, 0.4]) {
    const blob = await canvasToBlob(canvas, 'image/jpeg', quality)
    if (blob.size <= maxBytes) return blob
  }
  throw new Error('This strip is too large to save. Try fewer stickers or a smaller layout.')
}

export async function makeThumb(canvas: HTMLCanvasElement): Promise<Blob> {
  const width = 240
  const thumb = document.createElement('canvas')
  thumb.width = width
  thumb.height = Math.round((canvas.height * width) / canvas.width)
  thumb.getContext('2d')?.drawImage(canvas, 0, 0, thumb.width, thumb.height)
  return canvasToBlob(thumb, 'image/jpeg', 0.8)
}

// One frame per photo, each in the same frame and filter as the strip
export async function makeGif(images: HTMLImageElement[], design: StripDesign): Promise<Blob> {
  const encoder = GIFEncoder()
  const canvas = document.createElement('canvas')
  const single: StripDesign = { ...design, layout: 'grid', items: [], strokes: [] }
  for (const img of images) {
    renderStrip(canvas, [img], single, { scale: 0.6 })
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('The GIF could not be created.')
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const palette = quantize(data, 256)
    encoder.writeFrame(applyPalette(data, palette), canvas.width, canvas.height, { palette, delay: 700 })
  }
  encoder.finish()
  return new Blob([encoder.bytes() as BlobPart], { type: 'image/gif' })
}

// Minimal PDF: one 4x6 inch page with two copies of the strip, ready to print and cut in half
export async function makePdf(canvas: HTMLCanvasElement): Promise<Blob> {
  const jpeg = new Uint8Array(await (await canvasToBlob(canvas, 'image/jpeg', 0.92)).arrayBuffer())
  const pageW = 288 // 4 in
  const pageH = 432 // 6 in
  const cellW = pageW / 2
  const ratio = canvas.width / canvas.height
  let w = cellW
  let h = w / ratio
  if (h > pageH) {
    h = pageH
    w = h * ratio
  }
  const y = (pageH - h) / 2
  const fmt = (n: number) => n.toFixed(2)
  const content =
    `q ${fmt(w)} 0 0 ${fmt(h)} ${fmt((cellW - w) / 2)} ${fmt(y)} cm /Im0 Do Q\n` +
    `q ${fmt(w)} 0 0 ${fmt(h)} ${fmt(cellW + (cellW - w) / 2)} ${fmt(y)} cm /Im0 Do Q\n`

  const enc = new TextEncoder()
  const chunks: Uint8Array[] = []
  const offsets: number[] = []
  let length = 0
  const push = (part: string | Uint8Array) => {
    const bytes = typeof part === 'string' ? enc.encode(part) : part
    chunks.push(bytes)
    length += bytes.length
  }
  const object = (n: number, body: string | Uint8Array[], ) => {
    offsets[n] = length
    push(`${n} 0 obj\n`)
    if (typeof body === 'string') push(body)
    else body.forEach(push)
    push('\nendobj\n')
  }

  push('%PDF-1.4\n')
  object(1, '<< /Type /Catalog /Pages 2 0 R >>')
  object(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>')
  object(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`)
  object(4, [
    enc.encode(
      `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
    ),
    jpeg,
    enc.encode('\nendstream'),
  ])
  object(5, `<< /Length ${enc.encode(content).length} >>\nstream\n${content}endstream`)

  const xref = length
  push(`xref\n0 6\n0000000000 65535 f \n`)
  for (let i = 1; i <= 5; i++) push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`)
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`)
  return new Blob(chunks as BlobPart[], { type: 'application/pdf' })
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
