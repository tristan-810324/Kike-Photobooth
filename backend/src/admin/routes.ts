import { randomUUID } from 'node:crypto'
import { Router, type NextFunction, type Request, type Response } from 'express'
import { pool } from '../db.js'
import { config } from '../config.js'
import { isUuid } from '../strips/validate.js'
import { adminLoginLimiter } from '../rateLimit.js'
import { hashPassword, verifyPassword } from './password.js'
import { codeMatches, CODE_MINUTES, hashCode, MAX_CODE_TRIES, newCode, sendAdminCode } from './emailCode.js'
import {
  ADMIN_COOKIE,
  adminCookieOptions,
  createAdminToken,
  createOtpChallenge,
  readAdminId,
  readOtpChallenge,
} from './adminSession.js'

// Admin portal API. Sign-in is an email and password, then a 6-digit code sent to the admin's email.
export const adminRouter = Router()

const MAX_FAILED = 5
const LOCK_MINUTES = 15

// One message for every way the password step can fail (unknown email, wrong password, locked account),
// so the form never reveals which emails exist or which accounts are locked.
const WRONG_DETAILS = `Email or password is incorrect. After ${MAX_FAILED} wrong tries, wait ${LOCK_MINUTES} minutes.`
const WRONG_CODE = 'The code is incorrect. Check your email and try again.'
const CODE_GONE = `This code has expired or was already used. Start over to get a new one.`
const START_OVER = 'Your sign-in has expired. Enter your email and password again.'
const UNAVAILABLE = 'Admin sign-in is unavailable right now.'
const SEND_FAILED = 'We could not send the code right now. Try again in a minute.'

// The IP allowlist and the no-cache headers apply to every admin route, sign-in included.
// A blocked address gets the same 404 as a page that does not exist, so the portal's presence is not shown.
export function isAllowedAdminIp(allowed: readonly string[], ip: string | undefined): boolean {
  if (allowed.length === 0) return true
  const clean = (ip ?? '').replace(/^::ffff:/, '')
  return allowed.includes(clean)
}

adminRouter.use((req: Request, res: Response, next: NextFunction) => {
  res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' })
  if (!isAllowedAdminIp(config.adminAllowedIps, req.ip)) {
    res.status(404).json({ error: 'Not found' })
    return
  }
  next()
})

interface AccountRow {
  id: string
  password_hash: string
  locked: boolean
}

async function findAccountByEmail(email: string): Promise<AccountRow | null> {
  const { rows } = await pool.query<AccountRow>(
    'SELECT id, password_hash, COALESCE(locked_until > now(), false) AS locked FROM admin_accounts WHERE email = $1',
    [email],
  )
  return rows[0] ?? null
}

// Counts a wrong try. After MAX_FAILED in a row, the account is locked for LOCK_MINUTES.
async function recordFailure(accountId: string): Promise<void> {
  await pool.query(
    `UPDATE admin_accounts
        SET failed_attempts = CASE WHEN locked_until IS NOT NULL AND locked_until <= now() THEN 1 ELSE failed_attempts + 1 END,
            locked_until = CASE
              WHEN (CASE WHEN locked_until IS NOT NULL AND locked_until <= now() THEN 1 ELSE failed_attempts + 1 END) >= $2
              THEN now() + make_interval(mins => $3)
              ELSE NULL END
      WHERE id = $1`,
    [accountId, MAX_FAILED, LOCK_MINUTES],
  )
}

// Keeps a record of what the admin did. Only ids and the action are stored, never the password or codes.
async function audit(adminId: string | null, action: string, stripId?: string): Promise<void> {
  await pool.query('INSERT INTO admin_audit (admin_id, action, strip_id) VALUES ($1, $2, $3)', [
    adminId,
    action,
    stripId ?? null,
  ])
}

// Step 1: email and password. A right password emails a code; nothing is signed in yet.
adminRouter.post('/login', adminLoginLimiter, async (req, res) => {
  const body = (req.body ?? {}) as { email?: unknown; password?: unknown }
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  if (!email || !password) return void res.status(400).json({ error: 'Enter your email and password.' })

  const account = await findAccountByEmail(email)
  // Always do the same password work, so the response time does not reveal whether the email exists
  const passwordOk = account
    ? await verifyPassword(password, account.password_hash)
    : (await hashPassword(password), false)

  if (!account || account.locked || !passwordOk) {
    if (account && !account.locked) {
      await recordFailure(account.id)
      await audit(account.id, 'login_failed')
    }
    return void res.status(401).json({ error: WRONG_DETAILS })
  }

  if (!config.smtp) {
    console.error('SMTP settings are missing in backend/.env. Admin sign-in is disabled until they are set.')
    return void res.status(503).json({ error: UNAVAILABLE })
  }

  // Only the newest code works: any older code is used up now
  const loginId = randomUUID()
  const code = newCode()
  await pool.query('UPDATE admin_login_codes SET used_at = now() WHERE admin_id = $1 AND used_at IS NULL', [account.id])
  await pool.query(
    `INSERT INTO admin_login_codes (id, admin_id, code_hash, expires_at)
     VALUES ($1, $2, $3, now() + make_interval(mins => $4))`,
    [loginId, account.id, hashCode(loginId, code), CODE_MINUTES],
  )

  try {
    await sendAdminCode(email, code)
  } catch (err) {
    console.error('Could not send the admin sign-in code:', err instanceof Error ? err.message : err)
    await pool.query('UPDATE admin_login_codes SET used_at = now() WHERE id = $1', [loginId])
    return void res.status(503).json({ error: SEND_FAILED })
  }

  res.json({ step: 'code', challenge: await createOtpChallenge(loginId) })
})

// Step 2: the 6-digit code from the email. Only then is the admin cookie set.
adminRouter.post('/login/verify', adminLoginLimiter, async (req, res) => {
  const body = (req.body ?? {}) as { challenge?: unknown; code?: unknown }
  const challenge = typeof body.challenge === 'string' ? body.challenge : ''
  const code = typeof body.code === 'string' ? body.code.replace(/\s/g, '') : ''

  if (!config.smtp) return void res.status(503).json({ error: UNAVAILABLE })

  const loginId = challenge ? await readOtpChallenge(challenge) : null
  if (!loginId) return void res.status(401).json({ error: START_OVER })

  const { rows } = await pool.query<{
    admin_id: string
    code_hash: string
    usable: boolean
    locked: boolean
  }>(
    `SELECT c.admin_id, c.code_hash,
            (c.used_at IS NULL AND c.expires_at > now() AND c.attempts < $2) AS usable,
            COALESCE(a.locked_until > now(), false) AS locked
       FROM admin_login_codes c JOIN admin_accounts a ON a.id = c.admin_id
      WHERE c.id = $1`,
    [loginId, MAX_CODE_TRIES],
  )
  const row = rows[0]
  if (!row || !row.usable) return void res.status(401).json({ error: CODE_GONE })
  if (row.locked) return void res.status(401).json({ error: WRONG_DETAILS })

  if (!/^\d{6}$/.test(code) || !codeMatches(loginId, code, row.code_hash)) {
    await pool.query('UPDATE admin_login_codes SET attempts = attempts + 1 WHERE id = $1', [loginId])
    await recordFailure(row.admin_id)
    await audit(row.admin_id, 'login_failed')
    return void res.status(401).json({ error: WRONG_CODE })
  }

  // Use the code up. If two requests raced with the same code, only the first one gets through.
  const used = await pool.query(
    'UPDATE admin_login_codes SET used_at = now() WHERE id = $1 AND used_at IS NULL AND expires_at > now() RETURNING admin_id',
    [loginId],
  )
  if (used.rowCount === 0) return void res.status(401).json({ error: CODE_GONE })

  await pool.query('UPDATE admin_accounts SET failed_attempts = 0, locked_until = NULL WHERE id = $1', [row.admin_id])
  await audit(row.admin_id, 'login')
  res.cookie(ADMIN_COOKIE, await createAdminToken(row.admin_id), adminCookieOptions)
  res.json({ ok: true })
})

adminRouter.post('/logout', (_req, res) => {
  res.clearCookie(ADMIN_COOKIE, { path: adminCookieOptions.path })
  res.json({ ok: true })
})

// Everything below needs the admin cookie. The account is checked again each time, so removing an admin ends access.
async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token: unknown = req.cookies?.[ADMIN_COOKIE]
  const adminId = typeof token === 'string' ? await readAdminId(token) : null
  if (!adminId) {
    res.status(401).json({ error: 'Please sign in as admin.' })
    return
  }
  const { rowCount } = await pool.query('SELECT 1 FROM admin_accounts WHERE id = $1', [adminId])
  if (rowCount === 0) {
    res.clearCookie(ADMIN_COOKIE, { path: adminCookieOptions.path })
    res.status(401).json({ error: 'Please sign in as admin.' })
    return
  }
  res.locals.adminId = adminId
  next()
}

adminRouter.use(requireAdmin)

const notFound = (res: Response) => res.status(404).json({ error: 'This strip was not found.' })

adminRouter.get('/me', (_req, res) => {
  res.json({ admin: true })
})

adminRouter.get('/stats', async (_req, res) => {
  const { rows } = await pool.query<{ users: number; strips: number; pending: number; approved: number }>(`
    SELECT (SELECT count(*)::int FROM users) AS users,
           (SELECT count(*)::int FROM strips WHERE deleted_at IS NULL) AS strips,
           (SELECT count(*)::int FROM strips WHERE gallery_at IS NOT NULL AND gallery_approved_at IS NULL AND deleted_at IS NULL) AS pending,
           (SELECT count(*)::int FROM strips WHERE gallery_approved_at IS NOT NULL AND deleted_at IS NULL) AS approved`)
  res.json(rows[0])
})

// Strips waiting for review (status=pending) or already in the gallery (status=approved).
// Admins see the owner's name here, so they know who to contact. The gallery itself never shows it.
adminRouter.get('/gallery', async (req, res) => {
  const approved = req.query.status === 'approved'
  const { rows } = await pool.query<{
    id: string
    width: number
    height: number
    layout: string
    created_at: Date
    owner_name: string
    owner_email: string
  }>(
    `SELECT s.id, s.width, s.height, s.layout, s.created_at, u.name AS owner_name, u.email AS owner_email
       FROM strips s JOIN users u ON u.id = s.user_id
      WHERE s.deleted_at IS NULL
        AND ${approved ? 's.gallery_approved_at IS NOT NULL' : 's.gallery_at IS NOT NULL AND s.gallery_approved_at IS NULL'}
      ORDER BY ${approved ? 's.gallery_approved_at' : 's.gallery_at'} DESC
      LIMIT 200`,
  )
  res.json({ strips: rows })
})

// The full picture, for the admin to look at before approving
adminRouter.get('/gallery/:id/image', async (req, res) => {
  if (!isUuid(req.params.id)) return void notFound(res)
  const { rows } = await pool.query<{ image: Buffer }>(
    'SELECT image FROM strips WHERE id = $1 AND deleted_at IS NULL AND gallery_at IS NOT NULL',
    [req.params.id],
  )
  if (!rows[0]) return void notFound(res)
  res.set('Cache-Control', 'private, no-cache').type('image/jpeg').send(rows[0].image)
})

adminRouter.post('/gallery/:id/approve', async (req, res) => {
  if (!isUuid(req.params.id)) return void notFound(res)
  const result = await pool.query(
    `UPDATE strips SET gallery_approved_at = COALESCE(gallery_approved_at, now())
      WHERE id = $1 AND gallery_at IS NOT NULL AND deleted_at IS NULL`,
    [req.params.id],
  )
  if (result.rowCount === 0) return void notFound(res)
  await audit(res.locals.adminId as string, 'approve', req.params.id)
  res.json({ ok: true })
})

// Reject a pending strip, or take an approved one out of the gallery
adminRouter.post('/gallery/:id/remove', async (req, res) => {
  if (!isUuid(req.params.id)) return void notFound(res)
  const result = await pool.query(
    'UPDATE strips SET gallery_at = NULL, gallery_approved_at = NULL WHERE id = $1 AND deleted_at IS NULL AND gallery_at IS NOT NULL',
    [req.params.id],
  )
  if (result.rowCount === 0) return void notFound(res)
  await audit(res.locals.adminId as string, 'remove', req.params.id)
  res.json({ ok: true })
})
