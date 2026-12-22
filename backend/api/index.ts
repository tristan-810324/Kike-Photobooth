// Entry point ng Vercel. Sa Vercel, bawat request ay tinatakbo ng function na ito,
// kaya HINDI dito tinatawag ang app.listen() (nasa src/server.ts iyon, para sa local dev lang).
import { app } from '../src/app.js'

export default app
