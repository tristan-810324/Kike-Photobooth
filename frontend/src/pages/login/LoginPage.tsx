import { useEffect, useState } from 'react'
import GoogleSignInButton from '../../features/auth/GoogleSignInButton'
import { useAuth } from '../../features/auth/authContext'
import { peekSession } from '../../features/strip/session'
import { isAndroid, isInAppBrowser, openInChromeHref } from '../../lib/inAppBrowser'
import './Login.css'

// Saan babalik pagkatapos mag-sign in. Tinatanggap lang ang path sa sarili nating site,
// para hindi magamit ang login page para mag-redirect sa ibang website.
function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/login')) return '/'
  return raw
}

// A strip held while signing in goes back to the booth, even if the return address was lost on the way.
function returnTarget(next: string): string {
  return next === '/' && peekSession() ? '/booth' : next
}

// The four frames of the strip on this page. Each one is a pastel card color from the app.
const STRIP_FRAMES = [
  { tint: '#fbd3dc', sticker: 'keki-happy' },
  { tint: '#d9ead3', sticker: 'keki-wink' },
  { tint: '#fdf0dc', sticker: 'keki-in-love' },
  { tint: '#d6ecf3', sticker: 'keki-laughing' },
] as const

const STICKER_DIR = '/images/Keki_Signature_Expression_Stickers/stickers'
const SAVE_ICON = 'M5 12.5l4.5 4.5L19 7.5'
const DOWNLOAD_ICON = 'M12 4v11m0 0l-4-4m4 4l4-4M5 19h14'
const SHARE_ICON = 'M14 5l5 5-5 5M19 10H8a4 4 0 000 8h1'

type Props = {
  onDone: (next: string) => void
}

export default function LoginPage({ onDone }: Props) {
  const { status, signInWithGoogle } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const next = returnTarget(safeNext(new URLSearchParams(window.location.search).get('next')))
  // Blangko ang Google sign-in sa Messenger/Facebook browser, kaya ipapaliwanag at ililipat sa totoong browser
  const [inApp] = useState(isInAppBrowser)
  const [copied, setCopied] = useState(false)

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  // Kung naka-sign in na, diretso na pabalik
  useEffect(() => {
    if (status === 'signed-in') onDone(next)
  }, [status, next, onDone])

  const handleCredential = async (credential: string) => {
    setBusy(true)
    setError(null)
    try {
      await signInWithGoogle(credential)
      onDone(next)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  return (
    <div className="login">
      <header className="login-header">
        <a className="login-brand" href="/" aria-label="Kike Photobooth, back to home">
          <span className="login-brand-mark">kike.</span>
          <span className="login-brand-sub">photobooth</span>
        </a>
        <a className="login-back" href="/">
          <span aria-hidden="true">←</span> Back to home
        </a>
      </header>

      <main className="login-main">
        <section className="login-card" aria-labelledby="login-title">
          <div className="login-strip" aria-hidden="true">
            {STRIP_FRAMES.map((frame) => (
              <figure className="login-frame" key={frame.sticker} style={{ background: frame.tint }}>
                <img src={`${STICKER_DIR}/${frame.sticker}.webp`} alt="" width="96" height="96" />
              </figure>
            ))}
            <p className="login-strip-foot">Keki</p>
          </div>

          <h1 className="login-title" id="login-title">Sign in</h1>
          <p className="login-lead">to keep your strips in Kike Photobooth</p>

          <div className="login-action">
            {inApp ? (
              <div className="login-inapp" role="status">
                <p className="login-inapp-text">
                  Google sign-in does not work inside this app's browser (Messenger or Facebook). Open this page in Chrome or
                  Safari to sign in.
                </p>
                {isAndroid() && (
                  <a className="login-inapp-open" href={openInChromeHref()}>
                    Open in Chrome
                  </a>
                )}
                <button className="login-inapp-copy" type="button" onClick={copyLink}>
                  {copied ? 'Link copied. Paste it in your browser.' : 'Copy link'}
                </button>
              </div>
            ) : status === 'loading' ? (
              <p className="login-status" role="status">Checking your session...</p>
            ) : (
              <GoogleSignInButton onCredential={handleCredential} onError={setError} />
            )}
            {busy && <p className="login-status" role="status">Signing in...</p>}
            {error && (
              <p className="login-error" role="alert">
                {error}
              </p>
            )}
          </div>

          <ul className="login-cues">
            <li>
              <CueIcon d={SAVE_ICON} />
              Save
            </li>
            <li>
              <CueIcon d={DOWNLOAD_ICON} />
              Download
            </li>
            <li>
              <CueIcon d={SHARE_ICON} />
              Share
            </li>
          </ul>

          <p className="login-note">Google handles your sign-in. We never see your password.</p>
        </section>
      </main>
    </div>
  )
}

// Small line icon for a cue. It is decorative: the word next to it says what it means.
function CueIcon({ d }: { d: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  )
}
