import sharp from 'sharp'
import { InputError } from './validate.js'

// The largest picture we will decode, about 40 megapixels. This stops "decompression bombs":
// tiny files that expand into huge images and use up the server's memory.
const MAX_PIXELS = 40_000_000

// Decodes the picture and writes a fresh JPEG from it. Anything that is not a real image is refused.
// Re-encoding also removes hidden data such as location (EXIF/GPS) and any extra payload.
export async function cleanJpeg(data: Buffer, label: string): Promise<Buffer> {
  try {
    return await sharp(data, { limitInputPixels: MAX_PIXELS }).rotate().jpeg({ quality: 90 }).toBuffer()
  } catch {
    throw new InputError(`The ${label} is not a valid picture.`)
  }
}

// The GIF is kept as it was sent, but only after checking that it really is a GIF
export async function checkGif(data: Buffer): Promise<void> {
  try {
    const { format } = await sharp(data, { animated: true, limitInputPixels: MAX_PIXELS }).metadata()
    if (format !== 'gif') throw new Error('not a gif')
  } catch {
    throw new InputError('The GIF is not valid.')
  }
}
