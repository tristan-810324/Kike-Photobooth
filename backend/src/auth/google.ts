import { OAuth2Client } from 'google-auth-library'
import { config } from '../config.js'
import { AuthError } from './errors.js'

export interface GoogleProfile {
  sub: string
  email: string
  name: string
  picture: string | null
}

const client = new OAuth2Client(config.googleClientId)

// Binebeberipika ng server ang ID token mula sa Google. Hindi tayo nagtitiwala sa token
// na galing lang sa browser: pirma ng Google, audience (ang Client ID natin), at expiry ang tinitingnan.
export async function verifyGoogleIdToken(idToken: string): Promise<GoogleProfile> {
  let payload
  try {
    const ticket = await client.verifyIdToken({
      idToken,
      audience: config.googleClientId,
    })
    payload = ticket.getPayload()
  } catch {
    throw new AuthError('Google sign-in could not be verified. Please try again.')
  }

  if (!payload?.sub || !payload.email) {
    throw new AuthError('Incomplete information from Google.')
  }
  if (!payload.email_verified) {
    throw new AuthError('Your Google account email must be verified.')
  }

  return {
    sub: payload.sub,
    email: payload.email,
    name: payload.name ?? payload.email,
    picture: payload.picture ?? null,
  }
}
