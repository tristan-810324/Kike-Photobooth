// Pure checks for the strip math: sizes, footer spacing, PDF placement, and the GIF encoder.
// Run with: npm test
import { describe, expect, it } from 'vitest'
import { PHOTO_LAYOUTS } from './layouts'
import { PDF_PAGE, FULL_SCALE, GIF_FRAME_DELAY_MS, MAX_UPLOAD_BYTES, PREVIEW_SCALE, UPLOAD_HEADROOM_BYTES } from './exportSizes'
import { encodeGif, type GifFrame } from './gifEncode'
import { footerPositions, PILL_HEIGHT, stripSize } from './render'
import { pdfStripBoxes } from './output'

const LEGACY_LAYOUTS = ['vertical', 'horizontal', 'grid', 'polaroid'] as const

// Rough half-heights of the text drawn in the footer, in pixels
const CAPTION_HALF = 17 // 34 px font
const DATE_HALF = 9 // 18 px font

describe('strip sizes', () => {
  const layouts = [...PHOTO_LAYOUTS.map((l) => l.id), ...LEGACY_LAYOUTS]

  it('every layout gives a real size for 1 to 4 photos', () => {
    for (const layout of layouts) {
      for (let n = 1; n <= 4; n++) {
        const { width, height } = stripSize(layout, n)
        expect(width, `${layout} ${n} photos width`).toBeGreaterThan(0)
        expect(height, `${layout} ${n} photos height`).toBeGreaterThan(0)
      }
    }
  })

  it('a taller classic strip has more height for more photos', () => {
    expect(stripSize('vertical', 4).height).toBeGreaterThan(stripSize('vertical', 2).height)
  })
})

describe('footer spacing', () => {
  it('the brand pill does not touch the caption above it or the date below it', () => {
    for (const footerH of [100, 104, 110]) {
      for (const hasCaption of [true, false]) {
        const at = footerPositions(footerH, hasCaption)
        const pillTop = at.pillY - PILL_HEIGHT / 2
        const pillBottom = at.pillY + PILL_HEIGHT / 2
        const label = `footer ${footerH}, caption ${hasCaption}`
        if (hasCaption) expect(at.captionY + CAPTION_HALF, label).toBeLessThanOrEqual(pillTop)
        expect(pillBottom, label).toBeLessThanOrEqual(at.dateY - DATE_HALF)
      }
    }
  })

  it('every footer line sits inside the footer', () => {
    for (const hasCaption of [true, false]) {
      const at = footerPositions(100, hasCaption)
      for (const y of [at.captionY, at.pillY, at.dateY]) {
        expect(y).toBeGreaterThanOrEqual(0)
        expect(y).toBeLessThanOrEqual(100)
      }
    }
  })
})

describe('PDF placement', () => {
  it('a square picture is centered in each half of the 4 x 6 page', () => {
    const [left, right] = pdfStripBoxes(100, 100)
    expect(left.width).toBeCloseTo(144)
    expect(left.height).toBeCloseTo(144)
    expect(left.x).toBeCloseTo(0)
    expect(right.x).toBeCloseTo(144)
    expect(left.y).toBeCloseTo((PDF_PAGE.height - 144) / 2)
  })

  it('a very tall picture is limited by the page height and stays centered', () => {
    const [left, right] = pdfStripBoxes(100, 400)
    expect(left.height).toBeCloseTo(PDF_PAGE.height)
    expect(left.width).toBeCloseTo(108)
    expect(left.x).toBeCloseTo(18)
    expect(right.x).toBeCloseTo(162)
  })

  it('both copies keep the picture shape and stay on the page', () => {
    for (const [w, h] of [[1200, 3600], [1200, 900], [640, 640]] as const) {
      for (const box of pdfStripBoxes(w, h)) {
        expect(box.width / box.height).toBeCloseTo(w / h)
        expect(box.x).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width).toBeLessThanOrEqual(PDF_PAGE.width)
        expect(box.y).toBeGreaterThanOrEqual(0)
        expect(box.y + box.height).toBeLessThanOrEqual(PDF_PAGE.height)
      }
    }
  })
})

describe('export sizes', () => {
  it('the saved picture is at least as big as the preview, and the PDF page is 4 x 6 inches', () => {
    expect(FULL_SCALE).toBeGreaterThanOrEqual(PREVIEW_SCALE)
    expect(PDF_PAGE.width).toBe(4 * 72)
    expect(PDF_PAGE.height).toBe(6 * 72)
  })

  it('the upload limit leaves room for the GIF and the thumbnail', () => {
    expect(UPLOAD_HEADROOM_BYTES).toBeLessThan(MAX_UPLOAD_BYTES)
  })
})

describe('GIF encoder', () => {
  const frame = (shade: number): GifFrame => ({
    pixels: new Uint8ClampedArray(Array.from({ length: 2 * 2 * 4 }, (_, i) => (i % 4 === 3 ? 255 : shade))),
    width: 2,
    height: 2,
  })

  it('writes a GIF89a file that ends with the trailer byte', () => {
    const bytes = encodeGif([frame(10), frame(200)])
    expect(new TextDecoder().decode(bytes.subarray(0, 6))).toBe('GIF89a')
    expect(bytes[bytes.length - 1]).toBe(0x3b)
  })

  it('uses the default frame delay when none is given', () => {
    // Delay is stored in hundredths of a second, in the graphic control extension (after the header)
    const bytes = encodeGif([frame(10)])
    const hundredths = Math.round(GIF_FRAME_DELAY_MS / 10)
    const index = bytes.findIndex((b, i) => b === 0x21 && bytes[i + 1] === 0xf9)
    expect(index).toBeGreaterThan(-1)
    expect(bytes[index + 4] | (bytes[index + 5] << 8)).toBe(hundredths)
  })
})
