import express, { type NextFunction, type Request, type Response } from 'express'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'
import { config } from './config.js'
import { authRouter } from './auth/routes.js'
import { sharesRouter } from './shares/routes.js'
import { stripsRouter } from './strips/routes.js'
import { galleryRouter } from './gallery/routes.js'
import { adminRouter } from './admin/routes.js'
import { cronRouter } from './jobs/routes.js'
import { InputError } from './strips/validate.js'
import { apiLimiter } from './rateLimit.js'

export const app = express()

// Behind a hosting platform or reverse proxy, this makes rate limits use the visitor's real IP
app.set('trust proxy', config.trustProxy)

// Security headers for the API responses. The frontend has its own headers (see frontend/vite.config.ts).
// The API only returns JSON and pictures, so nothing here may load scripts, styles, or frames.
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginResourcePolicy: { policy: 'same-site' },
  }),
)

// The frontend calls /api through the Vite proxy (dev) or the same domain (production), so no CORS is needed.
app.use('/api', apiLimiter)
app.use(cookieParser())

// Before the 1 MB parser below: saving a strip has its own, larger limit
app.use('/api/strips', stripsRouter)
app.use('/api/shares', sharesRouter)
app.use('/api/gallery', galleryRouter)

app.use(express.json({ limit: '1mb' }))

// After the JSON parser, so the admin login can read its email and password
app.use('/api/admin', adminRouter)

// Health check for the hosting platform. It does not touch the database, and reveals nothing.
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})

app.use('/api/auth', authRouter)

// Daily cleanup, called by Vercel Cron (see backend/vercel.json)
app.use('/api/cron', cronRouter)

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' })
})

// Last stop for errors. Users get a plain message; details are only logged on the server.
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
