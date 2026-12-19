import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../../lib/api'
import { unlockDateToIso, type StripDesign } from './design'
import {
  FULL_SCALE,
  MAX_UPLOAD_BYTES,
  blobToBase64,
  canvasToBlob,
  compressedJpeg,
  downloadBlob,
  makeGif,
  makePdf,
  makeThumb,
} from './output'
import { renderStrip } from './render'
import { createShare, revokeShare, saveStrip, shareUrl, type SavedStrip } from './stripsApi'

type Busy = 'save' | 'image' | 'pdf' | 'gif' | 'share' | null

interface Props {
  images: HTMLImageElement[]
  design: StripDesign
  signedIn: boolean
  onRequireLogin: () => void
  onBack: () => void
  onNew: () => void
}

const GIF_MAX_BYTES = 1.5 * 1024 * 1024

function formatDate(value: string): string {
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
}

export default function FinishStep({ images, design, signedIn, onRequireLogin, onBack, onNew }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [busy, setBusy] = useState<Busy>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<SavedStrip | null>(null)
  const [link, setLink] = useState<string | null>(null)
  const [qr, setQr] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const isCapsule = design.unlockDate !== ''

  useEffect(() => {
    if (canvasRef.current) renderStrip(canvasRef.current, images, design, { scale: FULL_SCALE })
  }, [images, design])

  // Saving, downloading, and sharing all need an account (D17)
  const gate = (task: () => Promise<void>, kind: Exclude<Busy, null>) => {
    if (!signedIn) {
      onRequireLogin()
      return
    }
    setError(null)
    setBusy(kind)
    task()
      .catch((err: unknown) => {
        setError(err instanceof ApiError || err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      })
      .finally(() => setBusy(null))
  }

  const fullCanvas = (): HTMLCanvasElement => {
    const canvas = document.createElement('canvas')
    renderStrip(canvas, images, design, { scale: FULL_SCALE })
    return canvas
  }

  const ensureSaved = async (): Promise<SavedStrip> => {
    if (saved) return saved
    const canvas = fullCanvas()
    const image = await compressedJpeg(canvas, MAX_UPLOAD_BYTES - 600 * 1024)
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
      image: await blobToBase64(image),
      thumb: await blobToBase64(thumb),
      gif: gif ? await blobToBase64(gif) : undefined,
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

  const onSave = () => gate(async () => void (await ensureSaved()), 'save')

  const onDownloadImage = () =>
    gate(async () => downloadBlob(await canvasToBlob(fullCanvas(), 'image/png'), 'kike-strip.png'), 'image')

  const onDownloadPdf = () => gate(async () => downloadBlob(await makePdf(fullCanvas()), 'kike-strip-4x6.pdf'), 'pdf')

  const onDownloadGif = () => gate(async () => downloadBlob(await makeGif(images, design), 'kike-strip.gif'), 'gif')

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
            {label('image', 'Download image', 'Preparing...')}
          </button>
          <button className="booth-secondary" type="button" onClick={onDownloadPdf} disabled={disabled}>
            {label('pdf', 'Print-ready PDF (4x6 in)', 'Preparing...')}
          </button>
          <button className="booth-secondary" type="button" onClick={onDownloadGif} disabled={disabled}>
            {label('gif', 'Animated GIF', 'Making GIF...')}
          </button>
          <button className="booth-secondary" type="button" onClick={onShare} disabled={disabled || isCapsule}>
            {label('share', 'Get share link', 'Creating link...')}
          </button>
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
    </section>
  )
}
