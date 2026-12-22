import { hkdfSync } from 'node:crypto'
import { config } from '../config.js'

// One SESSION_SECRET gives a separate signing key for each kind of token. A user session can then never
// be accepted as an admin session, and the other way around, even though both come from the same secret.
export type SigningPurpose = 'user-session' | 'admin-session' | 'admin-otp'

const cache = new Map<SigningPurpose, Uint8Array>()

export function signingKey(purpose: SigningPurpose): Uint8Array {
  let key = cache.get(purpose)
  if (!key) {
    key = new Uint8Array(hkdfSync('sha256', config.sessionSecret, 'kike-photobooth', purpose, 32))
    cache.set(purpose, key)
  }
  return key
}
