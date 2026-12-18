import 'dotenv/config'
import pg from 'pg'

// Connection string galing sa .env (DATABASE_URL)
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
})
