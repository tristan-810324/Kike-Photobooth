// The 6-digit sign-in code that is emailed to the admin. It is stored only as a keyed hash,
// it expires, and it works once.
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto'
import nodemailer, { type Transporter } from 'nodemailer'
import { config } from '../config.js'
import { signingKey } from '../auth/keys.js'

export const CODE_MINUTES = 10
// After this many wrong codes, that code is dead and the admin has to start over
export const MAX_CODE_TRIES = 5

export function newCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, '0')
}

// Tied to one login, so a copied hash is useless on its own and cannot be used for another login
export function hashCode(loginId: string, code: string): string {
  return createHmac('sha256', signingKey('admin-otp')).update(`${loginId}:${code}`).digest('base64url')
}

export function codeMatches(loginId: string, typed: string, storedHash: string): boolean {
  const expected = Buffer.from(hashCode(loginId, typed))
  const stored = Buffer.from(storedHash)
  return expected.length === stored.length && timingSafeEqual(expected, stored)
}

type Sender = (to: string, code: string) => Promise<void>

let transport: Transporter | null = null

async function sendWithGmail(to: string, code: string): Promise<void> {
  const smtp = config.smtp
  if (!smtp) throw new Error('SMTP is not configured')
  transport ??= nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: false, // port 587 starts plain and upgrades to TLS
    requireTLS: true,
    auth: { user: smtp.user, pass: smtp.pass },
  })
  await transport.sendMail({
    from: `"Kike Photobooth" <${smtp.user}>`,
    to,
    subject: 'Your Kike admin sign-in code',
    text:
      `Your sign-in code is ${code}.\n\n` +
      `It expires in ${CODE_MINUTES} minutes and works once. ` +
      'If you did not try to sign in, change the admin password right away.',
  })
}

let sender: Sender = sendWithGmail

// Tests replace the sender so no real email is sent. Production never calls this.
export function setCodeSenderForTests(fn: Sender | null): void {
  sender = fn ?? sendWithGmail
}

export function sendAdminCode(to: string, code: string): Promise<void> {
  return sender(to, code)
}
