import { pool } from '../db.js'

export const TRASH_DAYS = 30
const DAY_MS = 24 * 60 * 60 * 1000

// Deletes strips that have been in the trash for more than 30 days
export async function purgeTrash(): Promise<number> {
  const result = await pool.query(
    `DELETE FROM strips WHERE deleted_at < now() - make_interval(days => $1)`,
    [TRASH_DAYS],
  )
  return result.rowCount ?? 0
}

// Runs once at startup, then every day (D9)
export function startTrashJob(): void {
  const run = () =>
    purgeTrash()
      .then((count) => count > 0 && console.log(`Trash job: deleted ${count} old strip(s)`))
      .catch((err: unknown) => console.error('Trash job failed:', err))
  void run()
  setInterval(run, DAY_MS).unref()
}
