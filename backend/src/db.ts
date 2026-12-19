import pg from 'pg'
import { config } from './config.js'

// Iisang connection pool para sa buong backend
export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
})
