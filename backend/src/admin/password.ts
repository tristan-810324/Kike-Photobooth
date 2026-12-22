import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

// scrypt from Node itself, so there is nothing extra to install. Each password gets its own random salt.
const COST = { N: 16384, r: 8, p: 1 }
const KEY_LENGTH = 64

function derive(password: string, salt: Buffer, keyLength: number): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, keyLength, COST, (err, key) => (err ? reject(err) : resolve(key))),
  )
}

// Stored as: scrypt:N:r:p:salt:hash
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const hash = await derive(password, salt, KEY_LENGTH)
  return ['scrypt', COST.N, COST.r, COST.p, salt.toString('base64'), hash.toString('base64')].join(':')
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [name, , , , saltB64, hashB64] = stored.split(':')
  if (name !== 'scrypt' || !saltB64 || !hashB64) return false
  const expected = Buffer.from(hashB64, 'base64')
  const actual = await derive(password, Buffer.from(saltB64, 'base64'), expected.length)
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}
