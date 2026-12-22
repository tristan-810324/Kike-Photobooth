import pg from 'pg'
import { config } from './config.js'

// Iisang connection pool para sa buong backend
export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
})

// Without this, a dropped connection while idle would crash the whole server.
// The next request that needs the database gets a clear error instead.
pool.on('error', (err) => {
  console.error('Database connection problem:', err.message)
})
