// Checks everything the browser sends before it reaches the database.

export const MAX_STRIP_BYTES = 5 * 1024 * 1024
const MAX_THUMB_BYTES = 200 * 1024
// Current layouts, plus the four old ones so strips saved before the layout picker still pass
const LAYOUTS = new Set([
  '3-photo-strip', '4-photo-strip', '6-photo-grid', 'portrait', 'double-photo', 'triple-collage', '4-photo-grid', 'landscape',
  'vertical', 'horizontal', 'grid', 'polaroid',
])
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/

export class InputError extends Error {
  status: number

  constructor(message: string, status = 400) {
    super(message)
    this.name = 'InputError'
    this.status = status
  }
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

function decode(value: unknown, label: string): Buffer {
  if (typeof value !== 'string' || !BASE64.test(value)) throw new InputError(`The ${label} is missing or invalid.`)
  return Buffer.from(value, 'base64')
}

function jpeg(value: unknown, label: string): Buffer {
  const data = decode(value, label)
  if (data[0] !== 0xff || data[1] !== 0xd8 || data[2] !== 0xff) throw new InputError(`The ${label} must be a JPEG.`)
  return data
}

function integer(value: unknown, label: string, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new InputError(`Invalid ${label}.`)
  }
  return value
}

function text(value: unknown, label: string, max: number): string {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') throw new InputError(`Invalid ${label}.`)
  const clean = value.replaceAll('\0', '').trim()
  if (clean.length > max) throw new InputError(`The ${label} is too long (maximum ${max} characters).`)
  return clean
}

export function parseNewStrip(body: unknown, now = new Date()): NewStrip {
  if (!body || typeof body !== 'object') throw new InputError('Missing strip data.')
  const b = body as Record<string, unknown>

  const image = jpeg(b.image, 'strip image')
  const thumb = jpeg(b.thumb, 'thumbnail')
  if (thumb.length > MAX_THUMB_BYTES) throw new InputError('The thumbnail is too large.', 413)

  let gif: Buffer | null = null
  if (b.gif !== undefined && b.gif !== null) {
    gif = decode(b.gif, 'GIF')
    if (gif.subarray(0, 4).toString('latin1') !== 'GIF8') throw new InputError('The GIF is invalid.')
  }
  if (image.length + (gif?.length ?? 0) > MAX_STRIP_BYTES) {
    throw new InputError('This strip is larger than the 5 MB limit.', 413)
  }

  if (typeof b.layout !== 'string' || !LAYOUTS.has(b.layout)) throw new InputError('Invalid layout.')
  if (typeof b.frameId !== 'string' || !/^[a-z0-9-]{1,40}$/.test(b.frameId)) throw new InputError('Invalid frame.')

  let unlockAt: Date | null = null
  if (b.unlockAt !== undefined && b.unlockAt !== null) {
    unlockAt = typeof b.unlockAt === 'string' ? new Date(b.unlockAt) : new Date(NaN)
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
