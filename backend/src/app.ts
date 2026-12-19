import express, { type NextFunction, type Request, type Response } from 'express'
import cookieParser from 'cookie-parser'
import { pool } from './db.js'
import { authRouter } from './auth/routes.js'
import { sharesRouter } from './shares/routes.js'
import { stripsRouter } from './strips/routes.js'
import { InputError } from './strips/validate.js'

export const app = express()

app.disable('x-powered-by')
app.use((_req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff')
  next()
})

// The frontend calls /api through the Vite proxy, so no CORS is needed.
app.use(cookieParser())

// Before the 1 MB parser below: saving a strip has its own, larger limit
app.use('/api/strips', stripsRouter)
app.use('/api/shares', sharesRouter)

app.use(express.json({ limit: '1mb' }))

// Health check (no database needed)
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})

// Checks the PostgreSQL connection. The cause is only logged, not sent.
app.get('/api/db-test', async (_req, res) => {
  try {
    const result = await pool.query<{ now: Date }>('SELECT NOW() AS now')
    res.json({ connected: true, now: result.rows[0].now })
  } catch (err) {
    console.error(err)
    res.status(500).json({ connected: false })
  }
})

app.use('/api/auth', authRouter)

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' })
})

// Last stop for errors. Users get a plain message; details are only logged.
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof InputError) {
    res.status(err.status).json({ error: err.message })
    return
  }
  const status = err instanceof Error && 'status' in err ? err.status : undefined
  if (status === 413) {
    res.status(413).json({ error: 'This strip is larger than the 5 MB limit.' })
    return
  }
  if (status === 400) {
    res.status(400).json({ error: 'The request could not be read.' })
    return
  }
  console.error(err)
  res.status(500).json({ error: 'Something went wrong on the server. Please try again.' })
})
