import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import { pool } from './db.js'

const app = express()
const PORT = process.env.PORT || 3000

app.use(cors())
app.use(express.json())

// Health check (hindi kailangan ng database)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' })
})

// Test ng koneksyon sa PostgreSQL
app.get('/api/db-test', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW() AS now')
    res.json({ connected: true, now: result.rows[0].now })
  } catch (err) {
    res.status(500).json({ connected: false, error: err.message })
  }
})

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' })
})

app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`)
})
