import { Router } from 'express'
import { pool } from '../db.js'
import { publicLimiter } from '../rateLimit.js'

// Public: anyone with the link. Only the picture and its size, nothing about who made it (D21).
export const sharesRouter = Router()

sharesRouter.use(publicLimiter)

const ACTIVE = `
    FROM shares sh JOIN strips s ON s.id = sh.strip_id
   WHERE sh.token = $1 AND sh.revoked_at IS NULL AND s.deleted_at IS NULL
     AND (s.unlock_at IS NULL OR s.unlock_at <= now())`

const GONE = { error: 'This link is no longer available.' }

sharesRouter.use((_req, res, next) => {
  // Never cached, so a revoked link stops working right away
  res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' })
  next()
})

sharesRouter.get('/:token', async (req, res) => {
  const { rows } = await pool.query<{ width: number; height: number }>(
    `SELECT s.width, s.height ${ACTIVE}`,
    [req.params.token],
  )
  if (!rows[0]) return void res.status(404).json(GONE)
  res.json({ strip: rows[0] })
})

sharesRouter.get('/:token/image', async (req, res) => {
  const { rows } = await pool.query<{ image: Buffer }>(`SELECT s.image ${ACTIVE}`, [req.params.token])
  if (!rows[0]) return void res.status(404).json(GONE)
  res.type('image/jpeg').send(rows[0].image)
})
