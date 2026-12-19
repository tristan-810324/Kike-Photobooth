import { randomBytes } from 'node:crypto'
import express, { Router, type Response } from 'express'
import { pool } from '../db.js'
import { requireAuth, type AuthLocals } from '../auth/middleware.js'
import { InputError, isUuid, parseNewStrip } from './validate.js'

export const stripsRouter = Router()

export const MAX_STRIPS = 200

interface StripRow {
  id: string
  width: number
  height: number
  photo_count: number
  layout: string
  frame_id: string
  caption: string
  back_note: string | null
  back_song: string | null
  back_place: string | null
  unlock_at: Date | null
  deleted_at: Date | null
  created_at: Date
  has_gif: boolean
  locked: boolean
  share_token: string | null
}

// The database clock decides whether a time capsule is locked, never the device.
const SELECT_STRIP = `
  SELECT s.id, s.width, s.height, s.photo_count, s.layout, s.frame_id, s.caption,
         s.back_note, s.back_song, s.back_place, s.unlock_at, s.deleted_at, s.created_at,
         s.gif IS NOT NULL AS has_gif,
         COALESCE(s.unlock_at > now(), false) AS locked,
         sh.token AS share_token
    FROM strips s
    LEFT JOIN shares sh ON sh.strip_id = s.id AND sh.revoked_at IS NULL`

// While locked, only the opening date is sent: no caption, no note, no picture.
function toPublic(row: StripRow) {
  return {
    id: row.id,
    width: row.width,
    height: row.height,
    photoCount: row.photo_count,
    layout: row.layout,
    frameId: row.frame_id,
    caption: row.locked ? '' : row.caption,
    backNote: row.locked ? null : row.back_note,
    backSong: row.locked ? null : row.back_song,
    backPlace: row.locked ? null : row.back_place,
    unlockAt: row.unlock_at,
    deletedAt: row.deleted_at,
    createdAt: row.created_at,
    hasGif: row.has_gif && !row.locked,
    locked: row.locked,
    shareToken: row.share_token,
  }
}

const notFound = (res: Response) => res.status(404).json({ error: 'This strip was not found.' })

async function findStrip(id: string, userId: string): Promise<StripRow | null> {
  const { rows } = await pool.query<StripRow>(`${SELECT_STRIP} WHERE s.id = $1 AND s.user_id = $2`, [id, userId])
  return rows[0] ?? null
}

// Every route below is for the signed-in owner only
stripsRouter.use(requireAuth)

stripsRouter.param('id', (_req, res, next, id) => {
  if (isUuid(id)) next()
  else notFound(res)
})

// 5 MB of binary is about 6.7 MB as base64
stripsRouter.post('/', express.json({ limit: '7500kb' }), async (req, res) => {
  const { userId } = res.locals as AuthLocals
  const strip = parseNewStrip(req.body)

  const client = await pool.connect()
  let id: string
  try {
    await client.query('BEGIN')
    // Lock the user row so two saves at once can't both pass the limit
    const user = await client.query('SELECT 1 FROM users WHERE id = $1 FOR UPDATE', [userId])
    if (user.rowCount === 0) throw new InputError('Please sign in first.', 401)

    const { rows } = await client.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM strips WHERE user_id = $1',
      [userId],
    )
    if (rows[0].count >= MAX_STRIPS) {
      throw new InputError(
        `You have reached the limit of ${MAX_STRIPS} strips, including Trash. Delete some forever to save a new one.`,
        409,
      )
    }

    const inserted = await client.query<{ id: string }>(
      `INSERT INTO strips (user_id, image, thumb, gif, width, height, photo_count, layout, frame_id,
                           caption, back_note, back_song, back_place, unlock_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       RETURNING id`,
      [
        userId, strip.image, strip.thumb, strip.gif, strip.width, strip.height, strip.photoCount, strip.layout,
        strip.frameId, strip.caption, strip.backNote, strip.backSong, strip.backPlace, strip.unlockAt,
      ],
    )
    id = inserted.rows[0].id
    await client.query('COMMIT')
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }

  const saved = await findStrip(id, userId)
  if (!saved) throw new Error('The saved strip could not be read back.')
  res.status(201).json({ strip: toPublic(saved) })
})

// The list has no image data, only details. ?trash=1 lists the trash.
stripsRouter.get('/', async (req, res) => {
  const { userId } = res.locals as AuthLocals
  const inTrash = req.query.trash === '1'
  const { rows } = await pool.query<StripRow>(
    `${SELECT_STRIP}
      WHERE s.user_id = $1 AND s.deleted_at IS ${inTrash ? 'NOT NULL' : 'NULL'}
      ORDER BY ${inTrash ? 's.deleted_at' : 's.created_at'} DESC`,
    [userId],
  )
  res.json({ strips: rows.map(toPublic) })
})

stripsRouter.get('/:id', async (req, res) => {
  const { userId } = res.locals as AuthLocals
  const row = await findStrip(req.params.id, userId)
  if (!row) return void notFound(res)
  res.json({ strip: toPublic(row) })
})

// Picture files: /image (full strip), /thumb (small), /gif
const FILES = {
  image: { column: 'image', type: 'image/jpeg' },
  thumb: { column: 'thumb', type: 'image/jpeg' },
  gif: { column: 'gif', type: 'image/gif' },
} as const

for (const [name, file] of Object.entries(FILES)) {
  stripsRouter.get(`/:id/${name}`, async (req, res) => {
    const { userId } = res.locals as AuthLocals
    // The bytes are not even read from the database while the strip is locked
    const { rows } = await pool.query<{ data: Buffer | null; locked: boolean }>(
      `SELECT COALESCE(unlock_at > now(), false) AS locked,
              CASE WHEN unlock_at > now() THEN NULL ELSE ${file.column} END AS data
         FROM strips WHERE id = $1 AND user_id = $2`,
      [(req.params as { id: string }).id, userId],
    )
    if (rows[0]?.locked) return void res.status(403).json({ error: 'This time capsule is still locked.' })
    if (!rows[0]?.data) return void notFound(res)
    // no-cache: the browser must ask again each time, so signing out also closes access to the pictures
    res.set('Cache-Control', 'private, no-cache').type(file.type).send(rows[0].data)
  })
}

// Move to trash. The daily job deletes it for good after 30 days.
stripsRouter.delete('/:id', async (req, res) => {
  const { userId } = res.locals as AuthLocals
  const result = await pool.query(
    'UPDATE strips SET deleted_at = now() WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL',
    [req.params.id, userId],
  )
  if (result.rowCount === 0) return void notFound(res)
  res.json({ ok: true })
})

stripsRouter.post('/:id/restore', async (req, res) => {
  const { userId } = res.locals as AuthLocals
  const result = await pool.query(
    'UPDATE strips SET deleted_at = NULL WHERE id = $1 AND user_id = $2 AND deleted_at IS NOT NULL',
    [req.params.id, userId],
  )
  if (result.rowCount === 0) return void notFound(res)
  res.json({ ok: true })
})

// Delete forever: only works on strips that are already in the trash
stripsRouter.delete('/:id/permanent', async (req, res) => {
  const { userId } = res.locals as AuthLocals
  const result = await pool.query(
    'DELETE FROM strips WHERE id = $1 AND user_id = $2 AND deleted_at IS NOT NULL',
    [req.params.id, userId],
  )
  if (result.rowCount === 0) return void notFound(res)
  res.json({ ok: true })
})

// Create a share link, or return the one that already works
stripsRouter.post('/:id/share', async (req, res) => {
  const { userId } = res.locals as AuthLocals
  const row = await findStrip(req.params.id, userId)
  if (!row || row.deleted_at) return void notFound(res)
  if (row.locked) return void res.status(403).json({ error: 'A locked time capsule cannot be shared yet.' })

  await pool.query(
    `INSERT INTO shares (strip_id, token) VALUES ($1, $2)
     ON CONFLICT (strip_id) WHERE revoked_at IS NULL DO NOTHING`,
    [row.id, randomBytes(24).toString('base64url')],
  )
  const { rows } = await pool.query<{ token: string }>(
    'SELECT token FROM shares WHERE strip_id = $1 AND revoked_at IS NULL',
    [row.id],
  )
  res.json({ token: rows[0].token })
})

stripsRouter.delete('/:id/share', async (req, res) => {
  const { userId } = res.locals as AuthLocals
  const row = await findStrip(req.params.id, userId)
  if (!row) return void notFound(res)
  await pool.query('UPDATE shares SET revoked_at = now() WHERE strip_id = $1 AND revoked_at IS NULL', [row.id])
  res.json({ ok: true })
})
