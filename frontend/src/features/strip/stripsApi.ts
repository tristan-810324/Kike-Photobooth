import { apiRequest } from '../../lib/api'

export interface SavedStrip {
  id: string
  width: number
  height: number
  photoCount: number
  layout: string
  frameId: string
  caption: string
  backNote: string | null
  backSong: string | null
  backPlace: string | null
  unlockAt: string | null
  deletedAt: string | null
  galleryStatus: 'none' | 'pending' | 'approved' // pending = waiting for review
  createdAt: string
  hasGif: boolean
  locked: boolean
  shareToken: string | null
}

export interface NewStripUpload {
  image: Blob // JPEG
  thumb: Blob // JPEG
  gif?: Blob
  width: number
  height: number
  photoCount: number
  layout: string
  frameId: string
  caption: string
  backNote: string
  backSong: string
  backPlace: string
  unlockAt: string | null
}

export const stripFileUrl = (id: string, file: 'image' | 'thumb' | 'gif') => `/api/strips/${id}/${file}`
export const shareImageUrl = (token: string) => `/api/shares/${token}/image`
export const shareUrl = (token: string) => `${window.location.origin}/s/${token}`

// Sent as multipart/form-data: the pictures as files, the details as text fields. No base64, so about a quarter smaller.
export const saveStrip = (upload: NewStripUpload) => {
  const form = new FormData()
  form.append('image', upload.image, 'strip.jpg')
  form.append('thumb', upload.thumb, 'thumb.jpg')
  if (upload.gif) form.append('gif', upload.gif, 'strip.gif')
  const details: Record<string, string> = {
    width: String(upload.width),
    height: String(upload.height),
    photoCount: String(upload.photoCount),
    layout: upload.layout,
    frameId: upload.frameId,
    caption: upload.caption,
    backNote: upload.backNote,
    backSong: upload.backSong,
    backPlace: upload.backPlace,
  }
  for (const [name, value] of Object.entries(details)) form.append(name, value)
  if (upload.unlockAt) form.append('unlockAt', upload.unlockAt)
  return apiRequest<{ strip: SavedStrip }>('/api/strips', { method: 'POST', body: form }).then((r) => r.strip)
}

export const listStrips = (trash: boolean) =>
  apiRequest<{ strips: SavedStrip[] }>(`/api/strips${trash ? '?trash=1' : ''}`).then((r) => r.strips)

export const trashStrip = (id: string) => apiRequest<{ ok: true }>(`/api/strips/${id}`, { method: 'DELETE' })
export const restoreStrip = (id: string) => apiRequest<{ ok: true }>(`/api/strips/${id}/restore`, { method: 'POST' })
export const deleteStripForever = (id: string) =>
  apiRequest<{ ok: true }>(`/api/strips/${id}/permanent`, { method: 'DELETE' })

// Ask to show a saved strip in the gallery (it waits for review), or take it back. Only the picture is ever shown.
export const setInGallery = (id: string, shared: boolean) =>
  apiRequest<{ strip: SavedStrip }>(`/api/strips/${id}/gallery`, {
    method: 'PUT',
    body: JSON.stringify({ shared }),
  }).then((r) => r.strip)

export interface GalleryStrip {
  id: string
  width: number
  height: number
  layout: string
  frameId: string
}

export const listGallery = () => apiRequest<{ strips: GalleryStrip[] }>('/api/gallery').then((r) => r.strips)

export const galleryThumbUrl = (id: string) => `/api/gallery/${encodeURIComponent(id)}/thumb`

export const createShare = (id: string) =>
  apiRequest<{ token: string }>(`/api/strips/${id}/share`, { method: 'POST' }).then((r) => r.token)
export const revokeShare = (id: string) => apiRequest<{ ok: true }>(`/api/strips/${id}/share`, { method: 'DELETE' })

export const getSharedStrip = (token: string) =>
  apiRequest<{ strip: { width: number; height: number } }>(`/api/shares/${encodeURIComponent(token)}`).then((r) => r.strip)

export const TRASH_DAYS = 30
export function daysLeftInTrash(deletedAt: string, now = Date.now()): number {
  const elapsed = (now - new Date(deletedAt).getTime()) / 86_400_000
  return Math.max(0, Math.ceil(TRASH_DAYS - elapsed))
}
