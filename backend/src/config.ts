import 'dotenv/config'

// Kinukuha ang mga setting mula sa backend/.env. Kapag may kulang o mali, hihinto agad ang server
// na may malinaw na mensahe, para hindi tumakbo na may maling config.
function required(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing environment variable: ${name}. See backend/.env.example.`)
  }
  return value
}

function port(): number {
  const raw = process.env.PORT ?? '3000'
  const value = Number(raw)
  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    throw new Error(`PORT must be a number from 1 to 65535, got "${raw}".`)
  }
  return value
}

// How many proxies sit in front of the server (a hosting platform or a reverse proxy).
// Needed so rate limits see the visitor's real IP address instead of the proxy's.
function trustProxy(): number | false {
  const raw = process.env.TRUST_PROXY
  // Sa Vercel, laging may isang proxy sa harap ng app. Awtomatiko na ito, kaya hindi na kailangan i-set.
  if (!raw) return process.env.VERCEL ? 1 : false
  const hops = Number(raw)
  if (!Number.isInteger(hops) || hops < 0) {
    throw new Error(`TRUST_PROXY must be a whole number, like 1 behind one proxy. Got "${raw}".`)
  }
  return hops
}

// Mail settings for the admin's sign-in code. Optional here: without them, admin sign-in stays off.
function smtp(): { host: string; port: number; user: string; pass: string } | null {
  const host = process.env.SMTP_HOST
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS
  if (!host || !user || !pass) return null
  const port = Number(process.env.SMTP_PORT ?? '587')
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('SMTP_PORT must be a number, like 587.')
  return { host, port, user, pass }
}

// Optional: IP addresses allowed to open the admin portal, separated by commas. Empty means no restriction.
function adminAllowedIps(): string[] {
  return (process.env.ADMIN_ALLOWED_IPS ?? '')
    .split(',')
    .map((ip) => ip.trim())
    .filter(Boolean)
}

const sessionSecret = required('SESSION_SECRET')
// 32 characters is about 190 bits of randomness when it is generated; shorter values are easy to guess.
if (sessionSecret.length < 32) {
  throw new Error('SESSION_SECRET must be at least 32 characters. See backend/.env.example to generate one.')
}

export const config = {
  port: port(),
  databaseUrl: required('DATABASE_URL'),
  googleClientId: required('GOOGLE_CLIENT_ID'),
  sessionSecret,
  trustProxy: trustProxy(),
  smtp: smtp(),
  adminAllowedIps: adminAllowedIps(),
  // Optional: lihim na susi para sa Vercel Cron. Kapag wala, sarado ang cron route.
  cronSecret: process.env.CRON_SECRET || null,
  isProduction: process.env.NODE_ENV === 'production',
} as const
