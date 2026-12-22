import { useCallback, useEffect, useState } from 'react'
import AccountMenu from '../../features/auth/AccountMenu'
import { ApiError } from '../../lib/api'
import { downloadBlob } from '../../features/strip/output'
import {
  createShare,
  daysLeftInTrash,
  deleteStripForever,
  listStrips,
  restoreStrip,
  revokeShare,
  setInGallery,
  shareUrl,
  stripFileUrl,
  trashStrip,
  type SavedStrip,
} from '../../features/strip/stripsApi'
import './MyStrips.css'

type Tab = 'strips' | 'trash'

const dateFormat = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

function daysUntil(iso: string): number {
  return Math.max(1, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000))
}

const messageOf = (err: unknown) => (err instanceof ApiError || err instanceof Error ? err.message : 'Something went wrong.')

export default function MyStripsPage() {
  const [tab, setTab] = useState<Tab>('strips')
  const [strips, setStrips] = useState<SavedStrip[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)

  const load = useCallback(async (which: Tab) => {
    setError(null)
    try {
      setStrips(await listStrips(which === 'trash'))
    } catch (err) {
      setStrips([])
      setError(messageOf(err))
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    listStrips(tab === 'trash')
      .then((list) => {
        if (!cancelled) {
          setStrips(list)
          setError(null)
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setStrips([])
          setError(messageOf(err))
        }
      })
    return () => {
      cancelled = true
    }
  }, [tab])

  const switchTab = (next: Tab) => {
    if (next === tab) return
    setStrips(null)
    setOpenId(null)
    setTab(next)
  }

  const open = strips?.find((s) => s.id === openId) ?? null

  return (
    <div className="mystrips">
      <header className="mystrips-header">
        <a className="booth-brand" href="/" aria-label="Kike Photobooth, back to home">
          <span className="booth-brand-mark">kike.</span>
          <span className="booth-brand-sub">photobooth</span>
        </a>
        <a className="booth-back" href="/booth">+ New strip</a>
        <AccountMenu />
      </header>

      <main className="mystrips-main">
        <h1 className="booth-title">
          My strips.
          <em>All your memories.</em>
        </h1>

        <div className="editor-tabs" role="tablist" aria-label="My strips">
          <button type="button" role="tab" aria-selected={tab === 'strips'} className={`editor-tab${tab === 'strips' ? ' is-on' : ''}`} onClick={() => switchTab('strips')}>
            Strips
          </button>
          <button type="button" role="tab" aria-selected={tab === 'trash'} className={`editor-tab${tab === 'trash' ? ' is-on' : ''}`} onClick={() => switchTab('trash')}>
            Trash
          </button>
        </div>

        {tab === 'trash' && <p className="editor-hint">Strips in the Trash are deleted for good after 30 days.</p>}

        {error && (
          <p className="booth-error" role="alert">
            {error}{' '}
            <button type="button" className="mystrips-link" onClick={() => void load(tab)}>
              Try again
            </button>
          </p>
        )}

        {strips === null && <p className="booth-notice">Loading your strips...</p>}

        {strips?.length === 0 && !error && (
          <div className="mystrips-empty">
            <p>{tab === 'strips' ? 'No strips yet. Your saved strips will show up here.' : 'The Trash is empty.'}</p>
            {tab === 'strips' && (
              <a className="btn btn-primary" href="/booth">
                Start the photobooth
              </a>
            )}
          </div>
        )}

        {strips && strips.length > 0 && (
          <ul className="mystrips-grid">
            {strips.map((strip) => (
              <li key={strip.id}>
                {tab === 'strips' ? (
                  <button type="button" className="mystrips-card" onClick={() => setOpenId(strip.id)}>
                    <StripThumb strip={strip} />
                    <span className="mystrips-meta">
                      <strong>{strip.locked ? 'Time capsule' : strip.caption || 'Untitled strip'}</strong>
                      <span>
                        {strip.locked && strip.unlockAt
                          ? `Opens in ${daysUntil(strip.unlockAt)} day${daysUntil(strip.unlockAt) === 1 ? '' : 's'}`
                          : dateFormat(strip.createdAt)}
                      </span>
                    </span>
                  </button>
                ) : (
                  <TrashCard
                    strip={strip}
                    onChanged={() => setStrips((list) => list?.filter((s) => s.id !== strip.id) ?? null)}
                    onError={setError}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </main>

      {open && (
        <StripDialog
          strip={open}
          onClose={() => setOpenId(null)}
          onGalleryChanged={(updated) => setStrips((list) => list?.map((s) => (s.id === updated.id ? updated : s)) ?? null)}
          onShareChanged={(token) =>
            setStrips((list) => list?.map((s) => (s.id === open.id ? { ...s, shareToken: token } : s)) ?? null)
          }
          onTrashed={() => {
            setStrips((list) => list?.filter((s) => s.id !== open.id) ?? null)
            setOpenId(null)
          }}
        />
      )}
    </div>
  )
}

function StripThumb({ strip }: { strip: SavedStrip }) {
  if (strip.locked) {
    return (
      <span className="mystrips-thumb is-locked" aria-hidden="true">
        <span className="mystrips-lock">🔒</span>
      </span>
    )
  }
  return (
    <span className="mystrips-thumb">
      <img src={stripFileUrl(strip.id, 'thumb')} alt="" loading="lazy" width={strip.width} height={strip.height} />
    </span>
  )
}

function TrashCard({ strip, onChanged, onError }: { strip: SavedStrip; onChanged: () => void; onError: (m: string) => void }) {
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const run = async (task: () => Promise<unknown>) => {
    setBusy(true)
    try {
      await task()
      onChanged()
    } catch (err) {
      onError(messageOf(err))
      setBusy(false)
    }
  }

  const days = strip.deletedAt ? daysLeftInTrash(strip.deletedAt) : 0

  return (
    <div className="mystrips-card is-trash">
      <StripThumb strip={strip} />
      <span className="mystrips-meta">
        <strong>{strip.locked ? 'Time capsule' : strip.caption || 'Untitled strip'}</strong>
        <span>{days === 0 ? 'Deleted soon' : `${days} day${days === 1 ? '' : 's'} left`}</span>
      </span>
      {confirming ? (
        <span className="mystrips-row">
          <button type="button" className="mystrips-danger" disabled={busy} onClick={() => void run(() => deleteStripForever(strip.id))}>
            {busy ? 'Deleting...' : 'Delete forever'}
          </button>
          <button type="button" className="booth-secondary" disabled={busy} onClick={() => setConfirming(false)}>
            Keep
          </button>
        </span>
      ) : (
        <span className="mystrips-row">
          <button type="button" className="booth-secondary" disabled={busy} onClick={() => void run(() => restoreStrip(strip.id))}>
            Restore
          </button>
          <button type="button" className="mystrips-link" disabled={busy} onClick={() => setConfirming(true)}>
            Delete forever
          </button>
        </span>
      )}
    </div>
  )
}

interface DialogProps {
  strip: SavedStrip
  onClose: () => void
  onShareChanged: (token: string | null) => void
  onGalleryChanged: (strip: SavedStrip) => void
  onTrashed: () => void
}

function StripDialog({ strip, onClose, onShareChanged, onGalleryChanged, onTrashed }: DialogProps) {
  const [flipped, setFlipped] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const run = async (task: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await task()
    } catch (err) {
      setError(messageOf(err))
    } finally {
      setBusy(false)
    }
  }

  const download = (file: 'image' | 'gif') =>
    run(async () => {
      const res = await fetch(stripFileUrl(strip.id, file), { credentials: 'same-origin' })
      if (!res.ok) throw new Error('The file could not be downloaded.')
      downloadBlob(await res.blob(), file === 'gif' ? 'kike-strip.gif' : 'kike-strip.jpg')
    })

  const link = strip.shareToken ? shareUrl(strip.shareToken) : null
  const hasBack = Boolean(strip.backNote || strip.backSong || strip.backPlace)

  return (
    <div className="mystrips-overlay" role="dialog" aria-modal="true" aria-label="Strip details" onClick={onClose}>
      <div className="mystrips-dialog" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="mystrips-close" aria-label="Close" onClick={onClose}>
          ×
        </button>

        {strip.locked && strip.unlockAt && (
          <div className="mystrips-sealed">
            <span className="mystrips-lock" aria-hidden="true">🔒</span>
            <h2>Time capsule</h2>
            <p>
              Sealed until {new Date(strip.unlockAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}.
              No peeking, not even for you.
            </p>
          </div>
        )}

        {!strip.locked && (
        <div className="mystrips-flip">
          <div className={`mystrips-flip-inner${flipped ? ' is-flipped' : ''}`}>
            <img
              className="mystrips-face"
              src={stripFileUrl(strip.id, 'image')}
              alt="Your strip"
              style={{ aspectRatio: `${strip.width} / ${strip.height}` }}
              aria-hidden={flipped}
            />
            <div className="mystrips-face mystrips-back" aria-hidden={!flipped}>
              <p className="mystrips-back-title">On the back</p>
              {strip.backNote && <p className="mystrips-note">{strip.backNote}</p>}
              {strip.backSong && <p>🎵 {strip.backSong}</p>}
              {strip.backPlace && <p>📍 {strip.backPlace}</p>}
              <p className="mystrips-back-date">{dateFormat(strip.createdAt)}</p>
            </div>
          </div>
        </div>
        )}

        <div className="mystrips-actions">
          {!strip.locked && hasBack && (
            <button type="button" className="booth-secondary" onClick={() => setFlipped((f) => !f)}>
              {flipped ? 'Show the front' : 'Flip it over'}
            </button>
          )}
          {!strip.locked && (
            <button type="button" className="booth-secondary" disabled={busy} onClick={() => void download('image')}>
              Download image
            </button>
          )}
          {!strip.locked && strip.hasGif && (
            <button type="button" className="booth-secondary" disabled={busy} onClick={() => void download('gif')}>
              Download GIF
            </button>
          )}
          {!strip.locked && (
            <button
              type="button"
              className="booth-secondary"
              disabled={busy}
              onClick={() => void run(async () => onGalleryChanged(await setInGallery(strip.id, strip.galleryStatus === 'none')))}
            >
              {strip.galleryStatus === 'approved'
                ? 'Take out of gallery'
                : strip.galleryStatus === 'pending'
                  ? 'Cancel gallery request'
                  : 'Send to gallery for review'}
            </button>
          )}

          {strip.locked ? null : !link ? (
            <button
              type="button"
              className="booth-secondary"
              disabled={busy}
              onClick={() => void run(async () => onShareChanged(await createShare(strip.id)))}
            >
              Get share link
            </button>
          ) : (
            <>
              <input className="editor-input" readOnly value={link} aria-label="Share link" onFocus={(e) => e.currentTarget.select()} />
              <button
                type="button"
                className="booth-secondary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link)
                    setCopied(true)
                    window.setTimeout(() => setCopied(false), 2000)
                  } catch {
                    setError('Could not copy the link. Select it and copy it by hand.')
                  }
                }}
              >
                {copied ? 'Copied' : 'Copy link'}
              </button>
              <button
                type="button"
                className="booth-secondary"
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await revokeShare(strip.id)
                    onShareChanged(null)
                  })
                }
              >
                Stop sharing
              </button>
            </>
          )}

          {confirming ? (
            <span className="mystrips-row">
              <button
                type="button"
                className="mystrips-danger"
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await trashStrip(strip.id)
                    onTrashed()
                  })
                }
              >
                Move to Trash
              </button>
              <button type="button" className="booth-secondary" onClick={() => setConfirming(false)}>
                Keep it
              </button>
            </span>
          ) : (
            <button type="button" className="mystrips-link" onClick={() => setConfirming(true)}>
              Delete
            </button>
          )}
        </div>

        {confirming && <p className="editor-hint">It stays in the Trash for 30 days, and you can restore it any time before then.</p>}
        {error && (
          <p className="booth-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
