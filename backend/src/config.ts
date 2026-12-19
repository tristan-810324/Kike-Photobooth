import 'dotenv/config'

// Kinukuha ang mga setting mula sa backend/.env. Kapag may kulang, hihinto agad ang server
// na may malinaw na mensahe, para hindi tumakbo na may maling config.
function required(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing environment variable: ${name}. See backend/.env.example.`)
  }
  return value
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: required('DATABASE_URL'),
  googleClientId: required('GOOGLE_CLIENT_ID'),
  sessionSecret: required('SESSION_SECRET'),
  isProduction: process.env.NODE_ENV === 'production',
} as const
