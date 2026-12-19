import { SignJWT, jwtVerify } from 'jose'
import type { CookieOptions } from 'express'
import { config } from '../config.js'

// Pangalan ng cookie na may session. Naka-httpOnly, kaya hindi ito mababasa ng JavaScript.
export const SESSION_COOKIE = 'kike_session'

const SESSION_DAYS = 7
const SESSION_SECONDS = SESSION_DAYS * 24 * 60 * 60

const key = new TextEncoder().encode(config.sessionSecret)

export const sessionCookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: config.isProduction,
  path: '/',
  maxAge: SESSION_SECONDS * 1000,
}

// Ang session token ay JWT na may user ID lang sa loob. Pinipirmahan ng server gamit ang SESSION_SECRET.
export async function createSessionToken(userId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(key)
}

// Ibinabalik ang user ID kung valid ang token, o null kung hindi (expired, binago, o wala).
export async function readSessionUserId(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ['HS256'] })
    return typeof payload.sub === 'string' ? payload.sub : null
  } catch {
    return null
  }
}
