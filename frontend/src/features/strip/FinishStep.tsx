import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../../lib/api'
import { frameById, unlockDateToIso, type StripDesign } from './design'
import { FULL_SCALE, MAX_UPLOAD_BYTES, PREVIEW_SCALE, UPLOAD_HEADROOM_BYTES, GIF_MAX_BYTES } from './exportSizes'
import { canvasToBlob, compressedJpeg, downloadBlob, makeGif, makePdf, makeThumb } from './output'
import { loadFrameArt, loadKekiStickers, renderStrip } from './render'
import { createShare, revokeShare, saveStrip, setInGallery, shareUrl, type SavedStrip } from './stripsApi'

type Busy = 'save' | 'image' | 'pdf' | 'gif' | 'share' | null

// The full-size strip, kept so save, download, and PDF share one render instead of drawing it again each time
interface FullRender {
  images: HTMLImageElement[]
  design: StripDesign
  artVersion: number
  canvas: HTMLCanvasElement
}

interface Props {
  images: HTMLImageElement[]
  design: StripDesign
  signedIn: boolean
  // Tinatanong ulit ang server kung naka-sign in. Ibinabalik kung totoo.
  checkSignedIn: () => Promise<boolean>
  onRequireLogin: () => void
  onBack: () => void
  onNew: () => void
}

function formatDate(value: string): string {
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
}

export default function FinishStep({ images, design, signedIn, checkSignedIn, onRequireLogin, onBack, onNew }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fullRef = useRef<FullRender | null>(null)
  const [busy, setBusy] = useState<Busy>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<SavedStrip | null>(null)
  const [link, setLink] = useState<string | null>(null)
  const [qr, setQr] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [galleryBusy, setGalleryBusy] = useState(false)
  const [galleryError, setGalleryError] = useState<string | null>(null)
  const [galleryOpen, setGalleryOpen] = useState(false)

  const isCapsule = design.unlockDate !== ''

  // Artwork frames and Keki stickers must be loaded before the strip is drawn, or they are left out of the saved image
  const [artVersion, setArtVersion] = useState(0)
  useEffect(() => {
    let live = true
    void Promise.all([loadFrameArt(frameById(design.frameId)), loadKekiStickers()]).then(() => {
      if (live) setArtVersion((v) => v + 1)
    })
    return () => {
      live = false
    }
  }, [design.frameId])

  // The on-screen preview is small. The full size is only drawn when it is saved or downloaded.
  useEffect(() => {
    if (canvasRef.current) renderStrip(canvasRef.current, images, design, { scale: PREVIEW_SCALE })
  }, [images, design, artVersion])

  // Saving, downloading, and sharing all need an account (D17).
  // Bago idiretso sa sign-in, tinatanong muna ulit ang server. Ang lumang "signed-out" na status
  // (halimbawa, mahinang signal pagbukas) ay hindi dapat magpa-sign in ulit sa taong naka-sign in na.
  const gate = (task: () => Promise<void>, kind: Exclude<Busy, null>) => {
    setError(null)
    setBusy(kind)
    void (async () => {
      try {
        const ok = signedIn || (await checkSignedIn())
        if (!ok) {
          onRequireLogin()
          return
        }
        await task()
      } catch (err: unknown) {
        // 401 lang kapag talagang nag-expire ang session habang nasa page
        if (err instanceof ApiError && err.status === 401) {
          if (await checkSignedIn()) {
            setError('Something went wrong. Please try again.')
          } else {
            onRequireLogin()
          }
          return
        }
        setError(err instanceof ApiError || err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      } finally {
        setBusy(null)
      }
    })()
  }

  // Reused while the photos, design, and loaded artwork stay the same. Save, download, and PDF all read from it.
  const fullCanvas = (): HTMLCanvasElement => {
    const cached = fullRef.current
    if (cached && cached.images === images && cached.design === design && cached.artVersion === artVersion) {
      return cached.canvas
    }
    const canvas = document.createElement('canvas')
    renderStrip(canvas, images, design, { scale: FULL_SCALE })
    fullRef.current = { images, design, artVersion, canvas }
    return canvas
  }

  const ensureSaved = async (): Promise<SavedStrip> => {
    if (saved) return saved
    const canvas = fullCanvas()
    const image = await compressedJpeg(canvas, MAX_UPLOAD_BYTES - UPLOAD_HEADROOM_BYTES)
    const thumb = await makeThumb(canvas)

    // The animated GIF is a bonus. If it fails or is too big, the strip is saved without it.
    let gif: Blob | null = null
    try {
      gif = await makeGif(images, design)
      if (gif.size > GIF_MAX_BYTES || gif.size + image.size > MAX_UPLOAD_BYTES) gif = null
    } catch {
      gif = null
    }

    const strip = await saveStrip({
      image,
      thumb,
      gif: gif ?? undefined,
      width: canvas.width,
      height: canvas.height,
      photoCount: images.length,
      layout: design.layout,
      frameId: design.frameId,
      caption: design.caption,
      backNote: design.backNote,
      backSong: design.backSong,
      backPlace: design.backPlace,
      unlockAt: unlockDateToIso(design.unlockDate),
    })
    setSaved(strip)
    return strip
  }

  const onSave = () =>
    gate(async () => {
      const strip = await ensureSaved()
      if (strip.galleryStatus === 'none' && !strip.locked && !isCapsule) setGalleryOpen(true)
    }, 'save')

  const onDownloadImage = () =>
    gate(async () => downloadBlob(await canvasToBlob(fullCanvas(), 'image/png'), 'kike-strip.png'), 'image')

  const onDownloadPdf = () => gate(async () => downloadBlob(await makePdf(fullCanvas()), 'kike-strip-4x6.pdf'), 'pdf')

  const onShare = () =>
    gate(async () => {
      const strip = await ensureSaved()
      const token = await createShare(strip.id)
      const url = shareUrl(token)
      const QRCode = (await import('qrcode')).default
      setQr(await QRCode.toDataURL(url, { margin: 1, width: 240, color: { dark: '#8a1028', light: '#ffffff' } }))
      setLink(url)
      setSaved({ ...strip, shareToken: token })
    }, 'share')

  const onStopSharing = () =>
    gate(async () => {
      if (saved) await revokeShare(saved.id)
      setLink(null)
      setQr(null)
      setSaved((s) => (s ? { ...s, shareToken: null } : s))
    }, 'share')

  const onCopy = async () => {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Could not copy the link. Select it and copy it by hand.')
    }
  }

  useEffect(() => {
    if (!galleryOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setGalleryOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [galleryOpen])

  // Only the picture goes to the gallery, and only when the user says yes
  const toggleGallery = async (shared: boolean) => {
    if (!saved) return
    setGalleryError(null)
    setGalleryBusy(true)
    try {
      setSaved(await setInGallery(saved.id, shared))
    } catch (err) {
      setGalleryError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setGalleryBusy(false)
    }
  }

  const label = (kind: Exclude<Busy, null>, idle: string, working: string) => (busy === kind ? working : idle)
  const disabled = busy !== null

  return (
    <section className="finish" aria-label="Your finished strip">
      <div className="finish-preview">
        <canvas ref={canvasRef} className="finish-canvas" aria-label="Your finished strip" />
      </div>

      <div className="finish-panel">
        <h1 className="booth-title">
          It's a keeper.
          <em>Make it yours.</em>
        </h1>

        {!signedIn && (
          <p className="booth-notice" role="status">
            Sign in with Google to save, download, or share. Your strip will be waiting for you when you come back.
          </p>
        )}

        {saved && (
          <p className="booth-notice finish-saved" role="status">
            {isCapsule && saved.unlockAt
              ? `Saved and sealed. Your time capsule opens on ${formatDate(design.unlockDate)}.`
              : 'Saved to your account.'}{' '}
            <a href="/my-strips">See My strips</a>
          </p>
        )}

        <div className="finish-actions">
          <button className="btn btn-primary" type="button" onClick={onSave} disabled={disabled || saved !== null}>
            {saved ? 'Saved' : label('save', signedIn ? 'Save to my strips' : 'Sign in to save', 'Saving...')}
          </button>
          <button className="booth-secondary" type="button" onClick={onDownloadImage} disabled={disabled}>
            {label('image', 'Download strip (PNG)', 'Preparing...')}
          </button>
          <button className="booth-secondary" type="button" onClick={onDownloadPdf} disabled={disabled}>
            {label('pdf', 'Print-ready PDF (4x6 in)', 'Preparing...')}
          </button>
          <button className="booth-secondary" type="button" onClick={onShare} disabled={disabled || isCapsule}>
            {label('share', 'Get share link', 'Creating link...')}
          </button>
          {saved && !isCapsule && (
            <button className="booth-secondary" type="button" onClick={() => setGalleryOpen(true)} disabled={galleryBusy}>
              {saved.galleryStatus === 'approved'
                ? 'In the gallery'
                : saved.galleryStatus === 'pending'
                  ? 'Gallery review pending'
                  : 'Send to gallery'}
            </button>
          )}
        </div>

        {isCapsule && (
          <p className="editor-hint">A time capsule cannot be shared until it opens.</p>
        )}

        {link && (
          <div className="finish-share">
            <label className="finish-link-label">
              Anyone with this link can see the strip
              <input className="editor-input" readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
            </label>
            <div className="finish-share-row">
              {qr && <img className="finish-qr" src={qr} alt="QR code for the share link" width={120} height={120} />}
              <div className="finish-share-buttons">
                <button className="booth-secondary" type="button" onClick={onCopy}>
                  {copied ? 'Copied' : 'Copy link'}
                </button>
                <button className="booth-secondary" type="button" onClick={onStopSharing} disabled={disabled}>
                  Stop sharing
                </button>
              </div>
            </div>
          </div>
        )}

        {error && (
          <p className="booth-error" role="alert">
            {error}
          </p>
        )}

        <div className="booth-actions finish-nav">
          <button className="booth-secondary" type="button" onClick={onBack}>
            Back to editor
          </button>
          <button className="booth-secondary" type="button" onClick={onNew}>
            Take new photos
          </button>
        </div>
      </div>

      {galleryOpen && saved && (
        <div className="finish-modal-overlay" onClick={() => setGalleryOpen(false)}>
          <div
            className="finish-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="gallery-dialog-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" className="finish-modal-close" aria-label="Close" onClick={() => setGalleryOpen(false)}>
              ×
            </button>

            {saved.galleryStatus === 'none' && (
              <>
                <h2 className="finish-modal-title" id="gallery-dialog-title">Send this strip for feedback?</h2>
                <p className="finish-modal-text">
                  Our team reviews it first. If it is approved, it may show in the gallery. Your name and account are never
                  shown.
                </p>
                <div className="finish-modal-actions">
                  <button className="btn btn-primary" type="button" onClick={() => toggleGallery(true)} disabled={galleryBusy}>
                    {galleryBusy ? 'Sending...' : 'Yes, send it'}
                  </button>
                  <button className="booth-secondary" type="button" onClick={() => setGalleryOpen(false)} disabled={galleryBusy}>
                    No thanks
                  </button>
                </div>
              </>
            )}

            {saved.galleryStatus === 'pending' && (
              <>
                <h2 className="finish-modal-title" id="gallery-dialog-title">Waiting for review</h2>
                <p className="finish-modal-text">Our team checks each picture before it can show in the gallery.</p>
                <div className="finish-modal-actions">
                  <button className="booth-secondary" type="button" onClick={() => toggleGallery(false)} disabled={galleryBusy}>
                    {galleryBusy ? 'Updating...' : 'Cancel the request'}
                  </button>
                </div>
              </>
            )}

            {saved.galleryStatus === 'approved' && (
              <>
                <h2 className="finish-modal-title" id="gallery-dialog-title">It is in the gallery</h2>
                <p className="finish-modal-text">Only the picture is shown, not your name.</p>
                <div className="finish-modal-actions">
                  <button className="booth-secondary" type="button" onClick={() => toggleGallery(false)} disabled={galleryBusy}>
                    {galleryBusy ? 'Updating...' : 'Take it out of the gallery'}
                  </button>
                </div>
              </>
            )}

            {galleryError && (
              <p className="booth-notice" role="alert">
                {galleryError}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
