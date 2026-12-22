import pg from 'pg'
import { config } from './config.js'

// Iisang connection pool para sa buong backend
// Sa Vercel, maraming maliit na instance ang tumatakbo nang sabay. Maliit na pool bawat isa
// para hindi maubos ang connection limit ng Neon. Ang idle connections ay agad na sinasara.
export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  max: 5,
  idleTimeoutMillis: 10_000,
})

// Without this, a dropped connection while idle would crash the whole server.
// The next request that needs the database gets a clear error instead.
pool.on('error', (err) => {
  console.error('Database connection problem:', err.message)
})
