import { app } from './app.js'
import { config } from './config.js'
import { pool } from './db.js'
import { startTrashJob } from './jobs/purgeTrash.js'

const server = app.listen(config.port, () => {
  console.log(`Backend running at http://localhost:${config.port}`)
})

// A busy port or a permission problem should stop the server with a clear message, not a stack trace
server.on('error', (err: NodeJS.ErrnoException) => {
  const reason = err.code === 'EADDRINUSE' ? `port ${config.port} is already in use` : err.message
  console.error(`Could not start the server: ${reason}.`)
  process.exit(1)
})

startTrashJob()

// On deploy or Ctrl+C: finish the requests in progress, close the database, then exit
let stopping = false
function shutdown(signal: string) {
  if (stopping) return
  stopping = true
  console.log(`${signal} received. Shutting down...`)
  server.close(() => {
    void pool.end().finally(() => process.exit(0))
  })
  // Do not wait forever if a request hangs
  setTimeout(() => process.exit(1), 10_000).unref()
}
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
