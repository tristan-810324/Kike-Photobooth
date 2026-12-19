import { useEffect, useState } from 'react'
import GoogleSignInButton from '../../features/auth/GoogleSignInButton'
import { useAuth } from '../../features/auth/authContext'
import './Login.css'

const YEAR = new Date().getFullYear()

// Saan babalik pagkatapos mag-sign in. Tinatanggap lang ang path sa sarili nating site,
// para hindi magamit ang login page para mag-redirect sa ibang website.
function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/login')) return '/'
  return raw
}

type Props = {
  onDone: (next: string) => void
}

export default function LoginPage({ onDone }: Props) {
  const { status, signInWithGoogle } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const next = safeNext(new URLSearchParams(window.location.search).get('next'))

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
        <a className="login-back" href="/">← Back to home</a>
      </header>

      <main className="login-main">
        <section className="login-card" aria-labelledby="login-title">
          <p className="login-eyebrow">Welcome</p>
          <h1 className="login-title" id="login-title">
            Sign in.
            <em>Keep your moments.</em>
          </h1>
          <p className="login-lead">
            The booth and editor are free to use. Sign in only to save, download, and share your strip.
          </p>

          {status === 'loading' ? (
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

          <p className="login-note">
            We never create or store a password. Google verifies your sign-in.
          </p>
        </section>
      </main>

      <footer className="login-footer">
        <p>© {YEAR} Kike Photobooth. All rights reserved.</p>
      </footer>
    </div>
  )
}
