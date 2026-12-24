// Checks everything the browser sends before it reaches the database.
// The pictures arrive as files and the details as text fields (multipart/form-data).

export const MAX_STRIP_BYTES = 5 * 1024 * 1024
export const MAX_THUMB_BYTES = 200 * 1024
// Current layouts, plus the four old ones so strips saved before the layout picker still pass
const LAYOUTS = new Set([
  '3-photo-strip', '4-photo-strip', '6-photo-grid', 'portrait', 'double-photo', 'triple-collage', '4-photo-grid', 'landscape',
  'vertical', 'horizontal', 'grid', 'polaroid',
])
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export class InputError extends Error {
  status: number

  constructor(message: string, status = 400) {
    super(message)
    this.name = 'InputError'
    this.status = status
  }
}

// The picture files as multer reads them. Missing files are undefined.
export interface StripFiles {
  image?: Buffer
  thumb?: Buffer
  gif?: Buffer
}

export interface NewStrip {
  image: Buffer
  thumb: Buffer
  gif: Buffer | null
  width: number
  height: number
  photoCount: number
  layout: string
  frameId: string
  caption: string
  backNote: string | null
  backSong: string | null
  backPlace: string | null
  unlockAt: Date | null
}

export const isUuid = (value: unknown): value is string => typeof value === 'string' && UUID.test(value)

function requireJpeg(data: Buffer | undefined, label: string): Buffer {
  if (!data) throw new InputError(`The ${label} is missing.`)
  if (data.length < 3 || data[0] !== 0xff || data[1] !== 0xd8 || data[2] !== 0xff) {
    throw new InputError(`The ${label} must be a JPEG.`)
  }
  return data
}

// Form fields arrive as text, so a number is read only when it is all digits
function integer(value: unknown, label: string, min: number, max: number): number {
  const n = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : Number.NaN
  if (!Number.isInteger(n) || n < min || n > max) throw new InputError(`Invalid ${label}.`)
  return n
}

function text(value: unknown, label: string, max: number): string {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') throw new InputError(`Invalid ${label}.`)
  const clean = value.replaceAll('\0', '').trim()
  if (clean.length > max) throw new InputError(`The ${label} is too long (maximum ${max} characters).`)
  return clean
}

export function parseNewStrip(fields: unknown, files: StripFiles, now = new Date()): NewStrip {
  if (!fields || typeof fields !== 'object') throw new InputError('Missing strip data.')
  const b = fields as Record<string, unknown>

  const image = requireJpeg(files.image, 'strip image')
  const thumb = requireJpeg(files.thumb, 'thumbnail')
  if (thumb.length > MAX_THUMB_BYTES) throw new InputError('The thumbnail is too large.', 413)

  let gif: Buffer | null = null
  if (files.gif) {
    if (files.gif.subarray(0, 4).toString('latin1') !== 'GIF8') throw new InputError('The GIF is invalid.')
    gif = files.gif
  }
  if (image.length + (gif?.length ?? 0) > MAX_STRIP_BYTES) {
    throw new InputError('This strip is larger than the 5 MB limit.', 413)
  }

  if (typeof b.layout !== 'string' || !LAYOUTS.has(b.layout)) throw new InputError('Invalid layout.')
  if (typeof b.frameId !== 'string' || !/^[a-z0-9-]{1,40}$/.test(b.frameId)) throw new InputError('Invalid frame.')

  let unlockAt: Date | null = null
  if (typeof b.unlockAt === 'string' && b.unlockAt !== '') {
    unlockAt = new Date(b.unlockAt)
    const limit = new Date(now)
    limit.setFullYear(limit.getFullYear() + 50)
    if (Number.isNaN(unlockAt.getTime())) throw new InputError('Invalid time capsule date.')
    if (unlockAt <= now) throw new InputError('The time capsule date must be in the future.')
    if (unlockAt > limit) throw new InputError('The time capsule date is too far away (maximum 50 years).')
  }

  return {
    image,
    thumb,
    gif,
    width: integer(b.width, 'width', 1, 5000),
    height: integer(b.height, 'height', 1, 5000),
    photoCount: integer(b.photoCount, 'photo count', 1, 6),
    layout: b.layout,
    frameId: b.frameId,
    caption: text(b.caption, 'caption', 80),
    backNote: text(b.backNote, 'note', 500) || null,
    backSong: text(b.backSong, 'song', 120) || null,
    backPlace: text(b.backPlace, 'place', 120) || null,
    unlockAt,
  }
}
