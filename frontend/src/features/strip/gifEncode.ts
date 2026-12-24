// Turns the pixels of each photo frame into an animated GIF. No DOM here, so it runs in a worker and in tests.
import { GIFEncoder, applyPalette, quantize } from 'gifenc'
import { GIF_FRAME_DELAY_MS } from './exportSizes'

export interface GifFrame {
  pixels: Uint8ClampedArray // RGBA, as returned by getImageData
  width: number
  height: number
}

export function encodeGif(frames: GifFrame[], delay = GIF_FRAME_DELAY_MS): Uint8Array {
  const encoder = GIFEncoder()
  for (const frame of frames) {
    const palette = quantize(frame.pixels, 256)
    encoder.writeFrame(applyPalette(frame.pixels, palette), frame.width, frame.height, { palette, delay })
  }
  encoder.finish()
  return encoder.bytes()
}
