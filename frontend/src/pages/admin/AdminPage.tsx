import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { apiRequest } from '../../lib/api'
import './Admin.css'

// Admin portal. Sign-in is an email and password, then the 6-digit code emailed to the admin.
// The server checks access on every request.
type Tab = 'pending' | 'approved'
type Access = 'checking' | 'signed-out' | 'admin'
type SignIn = { step: 'credentials' } | { step: 'code'; challenge: string }

interface Review {
  id: string
  width: number
  height: number
  layout: string
  created_at: string
  owner_name: string
  owner_email: string
}

interface Stats {
  users: number
  strips: number
  pending: number
  approved: number
}

const messageOf = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback)

export default function AdminPage() {
  const [access, setAccess] = useState<Access>('checking')
  const [tab, setTab] = useState<Tab>('pending')
  const [items, setItems] = useState<Review[] | null>(null)
  const [stats, setStats] = useState<Stats | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [signIn, setSignIn] = useState<SignIn>({ step: 'credentials' })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    document.title = 'Admin | Kike Photobooth'
    apiRequest('/api/admin/me')
      .then(() => setAccess('admin'))
      .catch(() => setAccess('signed-out'))
  }, [])

  const restartSignIn = () => {
    setSignIn({ step: 'credentials' })
    setCode('')
    setError(null)
  }

  // Step 1: the password. The server answers with a short-lived challenge, not a session.
  const submitCredentials = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const res = await apiRequest<{ step: 'code'; challenge: string }>('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      setSignIn({ step: 'code', challenge: res.challenge })
    } catch (err) {
      setError(messageOf(err, 'Could not sign in. Please try again.'))
    } finally {
      setPassword('')
      setBusy(false)
    }
  }

  // Step 2: the code from the authenticator app. Only a correct code opens the portal.
  const submitCode = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (signIn.step !== 'code') return
    setBusy(true)
    setError(null)
    try {
      await apiRequest('/api/admin/login/verify', {
        method: 'POST',
        body: JSON.stringify({ challenge: signIn.challenge, code }),
      })
      setCode('')
      setSignIn({ step: 'credentials' })
      setAccess('admin')
    } catch (err) {
      setCode('')
      setError(messageOf(err, 'Could not check the code. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  const signOut = async () => {
    await apiRequest('/api/admin/logout', { method: 'POST' }).catch(() => undefined)
    setItems(null)
    setStats(null)
    setSignIn({ step: 'credentials' })
    setAccess('signed-out')
  }

  const loadItems = useCallback(async (which: Tab) => {
    try {
      const { strips } = await apiRequest<{ strips: Review[] }>(`/api/admin/gallery?status=${which}`)
      setItems(strips)
    } catch (err) {
      setError(messageOf(err, 'Could not load the list.'))
    }
  }, [])

  const loadStats = useCallback(async () => {
    try {
      setStats(await apiRequest<Stats>('/api/admin/stats'))
    } catch {
      // the stats are extra; the list still works without them
    }
  }, [])

  // Load the list for the open tab, and the stats. A late answer for a tab the admin already left is ignored.
  useEffect(() => {
    if (access !== 'admin') return
    let current = true
    apiRequest<{ strips: Review[] }>(`/api/admin/gallery?status=${tab}`)
      .then(({ strips }) => {
        if (current) setItems(strips)
      })
      .catch((err: unknown) => {
        if (current) setError(messageOf(err, 'Could not load the list.'))
      })
    apiRequest<Stats>('/api/admin/stats')
      .then((next) => {
        if (current) setStats(next)
      })
      .catch(() => undefined) // the stats are extra; the list still works without them
    return () => {
      current = false
    }
  }, [access, tab])

  const act = async (id: string, action: 'approve' | 'remove') => {
    setBusyId(id)
    setError(null)
    try {
      await apiRequest(`/api/admin/gallery/${id}/${action}`, { method: 'POST' })
      await Promise.all([loadItems(tab), loadStats()])
    } catch (err) {
      setError(messageOf(err, 'Something went wrong. Please try again.'))
    } finally {
      setBusyId(null)
    }
  }

  if (access === 'checking') {
    return (
      <main className="admin-page">
        <p className="admin-note" role="status">Checking access...</p>
      </main>
    )
  }

  if (access === 'signed-out') {
    return (
      <main className="admin-page">
        <section className="admin-card">
          <h1 className="admin-title">Admin sign in</h1>

          {signIn.step === 'credentials' ? (
            <form className="admin-form" onSubmit={submitCredentials}>
              <label className="admin-label">
                Email
                <input
                  className="admin-input"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label className="admin-label">
                Password
                <input
                  className="admin-input"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              {error && <p className="admin-error" role="alert">{error}</p>}
              <button className="admin-button" type="submit" disabled={busy}>
                {busy ? 'Checking...' : 'Continue'}
              </button>
            </form>
          ) : (
            <form className="admin-form" onSubmit={submitCode}>
              <p className="admin-note">We emailed you a 6-digit code. It expires in 10 minutes.</p>
              <label className="admin-label">
                Code
                <input
                  className="admin-input admin-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9 ]{6,7}"
                  maxLength={7}
                  required
                  autoFocus
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </label>
              {error && <p className="admin-error" role="alert">{error}</p>}
              <button className="admin-button" type="submit" disabled={busy}>
                {busy ? 'Checking...' : 'Sign in'}
              </button>
              <button className="admin-ghost" type="button" onClick={restartSignIn} disabled={busy}>
                Start over
              </button>
            </form>
          )}
        </section>
      </main>
    )
  }

  return (
    <main className="admin-page">
      <header className="admin-head">
        <div>
          <h1 className="admin-title">Gallery review</h1>
          {stats && (
            <p className="admin-note">
              {stats.pending} waiting · {stats.approved} in the gallery · {stats.users} users · {stats.strips} strips
            </p>
          )}
        </div>
        <button className="admin-ghost" type="button" onClick={signOut}>
          Sign out
        </button>
      </header>

      <div className="admin-tabs" role="tablist">
        {(['pending', 'approved'] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            className={`admin-tab${tab === t ? ' is-on' : ''}`}
            onClick={() => setTab(t)}
          >
            {t === 'pending' ? 'Waiting for review' : 'In the gallery'}
          </button>
        ))}
      </div>

      {error && <p className="admin-error" role="alert">{error}</p>}

      {items === null && <p className="admin-note">Loading...</p>}
      {items?.length === 0 && <p className="admin-note">Nothing here right now.</p>}

      <ul className="admin-grid">
        {items?.map((r) => (
          <li className="admin-item" key={r.id}>
            <img
              className="admin-thumb"
              src={`/api/admin/gallery/${r.id}/image`}
              alt={`Strip by ${r.owner_name}, ${r.width} by ${r.height}`}
              loading="lazy"
              style={{ aspectRatio: `${r.width} / ${r.height}` }}
            />
            <div className="admin-meta">
              <strong>{r.owner_name}</strong>
              <span>{r.owner_email}</span>
              <span>{new Date(r.created_at).toLocaleString()}</span>
            </div>
            <div className="admin-actions">
              {tab === 'pending' ? (
                <>
                  <button className="admin-button" type="button" disabled={busyId === r.id} onClick={() => act(r.id, 'approve')}>
                    Approve
                  </button>
                  <button className="admin-ghost" type="button" disabled={busyId === r.id} onClick={() => act(r.id, 'remove')}>
                    Reject
                  </button>
                </>
              ) : (
                <button className="admin-ghost" type="button" disabled={busyId === r.id} onClick={() => act(r.id, 'remove')}>
                  Remove from gallery
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </main>
  )
}
