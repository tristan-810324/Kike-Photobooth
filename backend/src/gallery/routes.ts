import { Router } from 'express'
import { pool } from '../db.js'
import { isUuid } from '../strips/validate.js'
import { publicLimiter } from '../rateLimit.js'

// Public gallery: strips their owners chose to share. Only the picture and its size are sent, never
// the owner's name, caption, notes, or anything else about who made it.
export const galleryRouter = Router()

galleryRouter.use(publicLimiter)

// Approved strips that are not in the trash and not still locked as a time capsule
const SHARED = `
    FROM strips s
   WHERE s.gallery_approved_at IS NOT NULL AND s.deleted_at IS NULL
     AND (s.unlock_at IS NULL OR s.unlock_at <= now())`

galleryRouter.get('/', async (_req, res) => {
  const { rows } = await pool.query<{ id: string; width: number; height: number; layout: string; frame_id: string }>(
    `SELECT s.id, s.width, s.height, s.layout, s.frame_id ${SHARED}
     ORDER BY s.gallery_approved_at DESC
     LIMIT 60`,
  )
  res.set('Cache-Control', 'public, max-age=60')
  res.json({
    strips: rows.map((r) => ({ id: r.id, width: r.width, height: r.height, layout: r.layout, frameId: r.frame_id })),
  })
})

for (const [name, column] of [['thumb', 'thumb'], ['image', 'image']] as const) {
  galleryRouter.get(`/:id/${name}`, async (req, res) => {
    if (!isUuid(req.params.id)) return void res.status(404).json({ error: 'This strip was not found.' })
    const { rows } = await pool.query<{ data: Buffer }>(`SELECT s.${column} AS data ${SHARED} AND s.id = $1`, [
      req.params.id,
    ])
    if (!rows[0]) return void res.status(404).json({ error: 'This strip was not found.' })
    // Short cache, so a picture the team removes from the gallery disappears within a minute
    res.set('Cache-Control', 'public, max-age=60').type('image/jpeg').send(rows[0].data)
  })
}
