import { Router } from 'express'
import { timingSafeEqual } from 'node:crypto'
import { config } from '../config.js'
import { purgeTrash } from './purgeTrash.js'

// Routes na tinatawag ng Vercel Cron (naka-set sa backend/vercel.json).
// Sa Vercel, walang tumatakbong background timer, kaya dito natin ginagawa ang daily cleanup.
export const cronRouter = Router()

cronRouter.get('/purge-trash', async (req, res, next) => {
  // Kapag walang CRON_SECRET, sarado ang route. Parang hindi ito umiiral.
  if (!config.cronSecret) {
    res.status(404).json({ error: 'Not found' })
    return
  }

  // Vercel Cron ay nagpapadala ng "Authorization: Bearer <CRON_SECRET>"
  const received = Buffer.from(req.get('authorization') ?? '')
  const expected = Buffer.from(`Bearer ${config.cronSecret}`)
  const allowed = received.length === expected.length && timingSafeEqual(received, expected)
  if (!allowed) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  try {
    const deleted = await purgeTrash()
    res.json({ deleted })
  } catch (err) {
    next(err)
  }
})
