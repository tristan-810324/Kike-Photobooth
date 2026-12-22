// Creates an admin account, or resets the password of an existing one.
// Gamit: npm run admin:create -- <email>
// The password is typed in here, hidden on screen, and only its hash is saved.
import readline from 'node:readline'
import { pool } from '../db.js'
import { hashPassword } from '../admin/password.js'

const MIN_LENGTH = 12

function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true })
    let muted = false
    // Only the question is printed; what you type is not echoed
    const rlAny = rl as unknown as { _writeToOutput: (text: string) => void }
    const original = rlAny._writeToOutput.bind(rl)
    rlAny._writeToOutput = (text: string) => {
      if (!muted) original(text)
    }
    rl.question(question, (answer) => {
      rl.close()
      process.stdout.write('\n')
      resolve(answer)
    })
    muted = true
  })
}

async function main(): Promise<void> {
  const email = (process.argv[2] ?? '').trim().toLowerCase()
  if (!email.includes('@')) throw new Error('Usage: npm run admin:create -- <email>')

  const first = await askHidden('New password: ')
  const second = await askHidden('Type it again: ')
  if (first !== second) throw new Error('The two passwords do not match. Nothing was changed.')
  if (first.length < MIN_LENGTH) throw new Error(`Use at least ${MIN_LENGTH} characters. Nothing was changed.`)

  await pool.query(
    `INSERT INTO admin_accounts (email, password_hash)
     VALUES ($1, $2)
     ON CONFLICT (email) DO UPDATE
       SET password_hash = EXCLUDED.password_hash, failed_attempts = 0, locked_until = NULL`,
    [email, await hashPassword(first)],
  )
  console.log(`Admin account ready for ${email}. Sign in at /admin.`)
}

main()
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err)
    process.exitCode = 1
  })
  .finally(() => pool.end())
