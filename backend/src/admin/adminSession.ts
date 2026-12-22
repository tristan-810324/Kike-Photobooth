import { SignJWT, jwtVerify } from 'jose'
import type { CookieOptions } from 'express'
import { config } from '../config.js'
import { signingKey } from '../auth/keys.js'

// Separate from the user session cookie: its own key and its own audience, so the two cannot be swapped.
export const ADMIN_COOKIE = 'kike_admin'
const AUDIENCE = 'kike-admin'
const OTP_AUDIENCE = 'kike-admin-otp'
// Shorter than before: an unattended admin screen should not stay signed in all day
const ADMIN_SECONDS = 2 * 60 * 60
// The time allowed to type the emailed code after the password is right
const OTP_SECONDS = 10 * 60 // same as the code: it expires in 10 minutes

export const adminCookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: config.isProduction,
  path: '/api/admin',
  maxAge: ADMIN_SECONDS * 1000,
}

export async function createAdminToken(adminId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(adminId)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${ADMIN_SECONDS}s`)
    .sign(signingKey('admin-session'))
}

export async function readAdminId(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, signingKey('admin-session'), {
      algorithms: ['HS256'],
      audience: AUDIENCE,
    })
    return typeof payload.sub === 'string' ? payload.sub : null
  } catch {
    return null
  }
}

// Given to the browser after a correct password. It proves only that step; it is not a session.
export async function createOtpChallenge(adminId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(adminId)
    .setAudience(OTP_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${OTP_SECONDS}s`)
    .sign(signingKey('admin-otp'))
}

export async function readOtpChallenge(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, signingKey('admin-otp'), {
      algorithms: ['HS256'],
      audience: OTP_AUDIENCE,
    })
    return typeof payload.sub === 'string' ? payload.sub : null
  } catch {
    return null
  }
}
