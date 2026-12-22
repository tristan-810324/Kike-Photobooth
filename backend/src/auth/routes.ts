import { Router } from 'express'
import { pool } from '../db.js'
import { AuthError } from './errors.js'
import { verifyGoogleIdToken } from './google.js'
import { requireAuth, type AuthLocals } from './middleware.js'
import { createSessionToken, sessionCookieOptions, SESSION_COOKIE } from './session.js'
import { signInLimiter } from '../rateLimit.js'

export const authRouter = Router()

interface UserRow {
  id: string
  email: string
  name: string
  avatar_url: string | null
}

// Hugis ng user na ligtas ipadala sa frontend. Walang google_sub at walang anumang secret.
function toPublicUser(row: UserRow) {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    avatarUrl: row.avatar_url,
  }
}

// Google Sign-In: tinatanggap ang ID token mula sa frontend, beberipikahin ito, at gagawa o ia-update ang user.
// Walang password na tinatanggap o iniimbak dito.
authRouter.post('/google', signInLimiter, async (req, res) => {
  const credential: unknown = req.body?.credential
  if (typeof credential !== 'string' || credential.length === 0) {
    res.status(400).json({ error: 'Missing Google credential.' })
    return
  }

  let profile
  try {
    profile = await verifyGoogleIdToken(credential)
  } catch (err) {
    if (err instanceof AuthError) {
      res.status(401).json({ error: err.message })
      return
    }
    throw err
  }

  const { rows } = await pool.query<UserRow>(
    `INSERT INTO users (google_sub, email, name, avatar_url)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (google_sub) DO UPDATE
       SET email = EXCLUDED.email,
           name = EXCLUDED.name,
           avatar_url = EXCLUDED.avatar_url
     RETURNING id, email, name, avatar_url`,
    [profile.sub, profile.email, profile.name, profile.picture],
  )

  const token = await createSessionToken(rows[0].id)
  res.cookie(SESSION_COOKIE, token, sessionCookieOptions)
  res.json({ user: toPublicUser(rows[0]) })
})

// Binubura ang session cookie
authRouter.post('/logout', (_req, res) => {
  res.clearCookie(SESSION_COOKIE, { path: '/' })
  res.json({ ok: true })
})

// Ang kasalukuyang user, kung may valid na session
authRouter.get('/me', requireAuth, async (_req, res) => {
  const { userId } = res.locals as AuthLocals
  const { rows } = await pool.query<UserRow>(
    'SELECT id, email, name, avatar_url FROM users WHERE id = $1',
    [userId],
  )

  if (rows.length === 0) {
    // Na-delete ang user pero may natitirang cookie
    res.clearCookie(SESSION_COOKIE, { path: '/' })
    res.status(401).json({ error: 'Please sign in first.' })
    return
  }

  res.json({ user: toPublicUser(rows[0]) })
})
