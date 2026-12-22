// Reviews the strips users asked to show in the gallery. Nothing is shown publicly until it is approved.
// Gamit:
//   npm run gallery:review -- list            pending strips; their pictures are saved to backend/gallery-review/
//   npm run gallery:review -- approve <id>    show it in the gallery
//   npm run gallery:review -- reject <id>     take it out of the gallery request
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { pool } from '../db.js'
import { isUuid } from '../strips/validate.js'

const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../gallery-review')

async function list(): Promise<void> {
  const { rows } = await pool.query<{ id: string; image: Buffer; created_at: Date }>(
    `SELECT id, image, created_at FROM strips
      WHERE gallery_at IS NOT NULL AND gallery_approved_at IS NULL AND deleted_at IS NULL
      ORDER BY gallery_at`,
  )
  if (rows.length === 0) return console.log('No strips are waiting for review.')

  await mkdir(outDir, { recursive: true })
  for (const row of rows) {
    await writeFile(path.join(outDir, `${row.id}.jpg`), row.image)
    console.log(`${row.id}  created ${row.created_at.toISOString()}`)
  }
  console.log(`\nPictures saved to ${outDir}`)
}

async function review(id: string, approve: boolean): Promise<void> {
  if (!isUuid(id)) throw new Error('Give the strip id, which is a UUID.')
  const result = approve
    ? await pool.query(
        `UPDATE strips SET gallery_approved_at = COALESCE(gallery_approved_at, now())
          WHERE id = $1 AND gallery_at IS NOT NULL AND deleted_at IS NULL`,
        [id],
      )
    : await pool.query(
        'UPDATE strips SET gallery_at = NULL, gallery_approved_at = NULL WHERE id = $1 AND deleted_at IS NULL',
        [id],
      )
  if (result.rowCount === 0) throw new Error('No strip with that id is waiting for review.')
  console.log(approve ? 'Approved. It now shows in the gallery.' : 'Rejected. It is no longer in the gallery.')
}

const [command, id] = process.argv.slice(2)

async function main(): Promise<void> {
  if (command === 'list') await list()
  else if (command === 'approve' && id) await review(id, true)
  else if (command === 'reject' && id) await review(id, false)
  else console.log('Usage: npm run gallery:review -- list | approve <id> | reject <id>')
}

main()
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err)
    process.exitCode = 1
  })
  .finally(() => pool.end())
