// Runs the real API against PostgreSQL, inside a temporary schema that is dropped at the end.
// Your own data is never touched. Run with: npm test
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { after, before, test } from 'node:test'
import sharp from 'sharp'
import { hashPassword } from '../src/admin/password.js'
import { adminLoginLimiter } from '../src/rateLimit.js'
import { ipKeyGenerator } from 'express-rate-limit'

const SCHEMA = `kike_test_${process.pid}`
process.env.PGOPTIONS = `-c search_path=${SCHEMA}` // must be set before the pool is created
// Read when the config module loads, so they must be set before the imports below. Test values only.
process.env.SMTP_HOST = 'smtp.example.test'
process.env.SMTP_PORT = '587'
process.env.SMTP_USER = 'mailer@example.test'
process.env.SMTP_PASS = 'test-only'

const { pool } = await import('../src/db.js')
const { app } = await import('../src/app.js')
const { createSessionToken } = await import('../src/auth/session.js')
const { createAdminToken } = await import('../src/admin/adminSession.js')
const { purgeTrash } = await import('../src/jobs/purgeTrash.js')
const { overStorageLimit, MAX_USER_BYTES } = await import('../src/strips/routes.js')
const { isAllowedAdminIp } = await import('../src/admin/routes.js')
const { setCodeSenderForTests } = await import('../src/admin/emailCode.js')

const ADMIN = { email: 'admin@example.test', password: 'correct horse battery' }

let server: Server
let base = ''
let ana = ''
let ben = ''
let anaId = ''

// Real pictures, so the server's image check accepts them
const jpeg = await sharp({ create: { width: 40, height: 60, channels: 3, background: { r: 200, g: 120, b: 90 } } })
  .jpeg()
  .toBuffer()
// The smallest valid GIF there is (1 x 1 pixel)
const gif = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64')

// The save form, as the browser sends it: pictures as files, details as text. A null value leaves that field out.
const body = (extra: Record<string, string | Buffer | null> = {}) => {
  const fields: Record<string, string | Buffer | null> = {
    image: jpeg, thumb: jpeg, gif,
    width: '600', height: '1800', photoCount: '4', layout: 'vertical', frameId: 'classic-cream',
    caption: 'Our day', backNote: 'Secret note', ...extra,
  }
  const form = new FormData()
  for (const [name, value] of Object.entries(fields)) {
    if (value === null) continue
    if (typeof value === 'string') form.append(name, value)
    else form.append(name, new Blob([value]), `${name}.bin`)
  }
  return form
}

async function readResponse(res: Response) {
  const buffer = Buffer.from(await res.arrayBuffer())
  const json = res.headers.get('content-type')?.includes('json') ? JSON.parse(buffer.toString()) : null
  return { status: res.status, json, buffer, headers: res.headers }
}

async function call(method: string, path: string, cookie = '', data?: unknown) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: `kike_session=${cookie}` }) },
    body: data === undefined ? undefined : JSON.stringify(data),
  })
  return readResponse(res)
}

// Multipart: the browser sets the Content-Type and boundary itself
async function callForm(path: string, cookie: string, form: FormData) {
  const res = await fetch(base + path, {
    method: 'POST',
    headers: cookie ? { Cookie: `kike_session=${cookie}` } : {},
    body: form,
  })
  return readResponse(res)
}

// The server re-encodes pictures, so check the result is a JPEG of the same size instead of the same bytes
async function assertJpeg(buffer: Buffer) {
  const meta = await sharp(buffer).metadata()
  assert.equal(meta.format, 'jpeg')
  assert.equal(meta.width, 40)
  assert.equal(meta.height, 60)
}

const save = async (cookie: string, extra: Record<string, string> = {}) => {
  const res = await callForm('/api/strips', cookie, body(extra))
  assert.equal(res.status, 201, JSON.stringify(res.json))
  return res.json.strip.id as string
}

before(async () => {
  await pool.query(`CREATE SCHEMA ${SCHEMA}`)
  const { rows: [where] } = await pool.query('SELECT current_schema() AS name')
  assert.equal(where.name, SCHEMA) // refuse to run anywhere else
  const dir = new URL('../migrations/', import.meta.url)
  for (const file of (await readdir(dir)).sort()) await pool.query(await readFile(new URL(file, dir), 'utf8'))
  const { rows } = await pool.query(
    `INSERT INTO users (google_sub, email, name) VALUES ('a','a@example.com','Ana'), ('b','b@example.com','Ben') RETURNING id`,
  )
  anaId = rows[0].id
  ana = await createSessionToken(anaId)
  ben = await createSessionToken(rows[1].id)
  await pool.query('INSERT INTO admin_accounts (email, password_hash) VALUES ($1, $2)',
    [ADMIN.email, await hashPassword(ADMIN.password)])
  server = app.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  base = `http://localhost:${(server.address() as AddressInfo).port}`
})

after(async () => {
  server?.close()
  await pool.query(`DROP SCHEMA IF EXISTS ${SCHEMA} CASCADE`)
  await pool.end()
})

test('every strip route needs a session', async () => {
  const id = '00000000-0000-4000-8000-000000000000'
  for (const [method, path] of [
    ['GET', ''], ['POST', ''], ['GET', `/${id}`], ['GET', `/${id}/image`], ['GET', `/${id}/gif`],
    ['DELETE', `/${id}`], ['DELETE', `/${id}/permanent`], ['POST', `/${id}/restore`], ['POST', `/${id}/share`],
  ]) {
    assert.equal((await call(method, `/api/strips${path}`)).status, 401, `${method} ${path}`)
  }
})

test('save, list, and read back the pictures', async () => {
  const id = await save(ana)
  const list = await call('GET', '/api/strips', ana)
  assert.ok(list.json.strips.some((s: { id: string }) => s.id === id))
  assert.ok(!list.buffer.includes(jpeg.toString('base64').slice(0, 60)))
  await assertJpeg((await call('GET', `/api/strips/${id}/image`, ana)).buffer)
  assert.deepEqual((await call('GET', `/api/strips/${id}/gif`, ana)).buffer, gif)
  assert.equal((await call('GET', `/api/strips/${id}`, ana)).json.strip.backNote, 'Secret note')
})

test('another user cannot see or change a strip', async () => {
  const id = await save(ana)
  assert.equal((await call('GET', '/api/strips', ben)).json.strips.length, 0)
  for (const [method, path] of [
    ['GET', ''], ['GET', '/image'], ['GET', '/thumb'], ['GET', '/gif'], ['DELETE', ''],
    ['POST', '/share'], ['DELETE', '/share'], ['POST', '/restore'], ['DELETE', '/permanent'],
  ]) {
    assert.equal((await call(method, `/api/strips/${id}${path}`, ben)).status, 404, `${method} ${path}`)
  }
  assert.equal((await call('GET', `/api/strips/${id}`, ana)).json.strip.deletedAt, null)
})

test('bad input is refused with a clear message', async () => {
  const notAPicture = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(600, 7)])
  const fakeGif = Buffer.concat([Buffer.from('GIF89a'), Buffer.alloc(200, 1)])
  const cases: [Record<string, string | Buffer | null>, number][] = [
    [{ image: null }, 400], [{ thumb: null }, 400],
    [{ image: gif }, 400], [{ gif: jpeg }, 400],
    [{ image: notAPicture }, 400], [{ gif: fakeGif }, 400],
    [{ photoCount: '7' }, 400], [{ width: '1.5' }, 400], [{ layout: 'circle' }, 400], [{ frameId: '../x' }, 400],
    [{ caption: 'x'.repeat(81) }, 400], [{ unlockAt: '2020-01-01' }, 400], [{ unlockAt: 'soon' }, 400],
    [{ image: Buffer.concat([jpeg, Buffer.alloc(5 * 1024 * 1024)]) }, 413],
    [{ thumb: Buffer.concat([jpeg, Buffer.alloc(250 * 1024)]) }, 413],
  ]
  for (const [extra, status] of cases) {
    const res = await callForm('/api/strips', ana, body(extra))
    assert.equal(res.status, status, Object.keys(extra)[0])
    assert.ok(res.json.error)
  }
  assert.equal((await call('GET', '/api/strips/not-an-id', ana)).status, 404)
})

test('a save sent as JSON is refused, since the form is now multipart', async () => {
  const res = await call('POST', '/api/strips', ana, { image: jpeg.toString('base64') })
  assert.equal(res.status, 400)
})

test('a locked time capsule leaks nothing, then opens', async () => {
  const id = await save(ana, { unlockAt: new Date(Date.now() + 86_400_000).toISOString(), caption: 'Hidden words' })
  const detail = await call('GET', `/api/strips/${id}`, ana)
  assert.equal(detail.json.strip.locked, true)
  for (const res of [detail, await call('GET', '/api/strips', ana)]) assert.ok(!res.buffer.includes('Hidden words'))
  assert.equal(detail.json.strip.backNote, null)
  for (const file of ['image', 'thumb', 'gif']) {
    const res = await call('GET', `/api/strips/${id}/${file}`, ana)
    assert.equal(res.status, 403)
    assert.ok(!res.buffer.includes(jpeg.subarray(4, 40)))
  }
  assert.equal((await call('POST', `/api/strips/${id}/share`, ana)).status, 403)

  await pool.query("UPDATE strips SET unlock_at = now() - interval '1 second' WHERE id = $1", [id])
  await assertJpeg((await call('GET', `/api/strips/${id}/image`, ana)).buffer)
  assert.equal((await call('GET', `/api/strips/${id}`, ana)).json.strip.caption, 'Hidden words')
})

test('share link: public, anonymous, revocable', async () => {
  const id = await save(ana)
  const { token } = (await call('POST', `/api/strips/${id}/share`, ana)).json
  assert.ok(token.length >= 32 && !token.includes(id))
  assert.equal((await call('POST', `/api/strips/${id}/share`, ana)).json.token, token)

  const open = await call('GET', `/api/shares/${token}`)
  assert.deepEqual(open.json, { strip: { width: 600, height: 1800 } })
  const picture = await call('GET', `/api/shares/${token}/image`)
  await assertJpeg(picture.buffer)
  assert.equal(picture.headers.get('cache-control'), 'no-store')

  await call('DELETE', `/api/strips/${id}`, ana) // in trash: link pauses
  assert.equal((await call('GET', `/api/shares/${token}/image`)).status, 404)
  await call('POST', `/api/strips/${id}/restore`, ana)
  assert.equal((await call('GET', `/api/shares/${token}/image`)).status, 200)

  await call('DELETE', `/api/strips/${id}/share`, ana)
  assert.equal((await call('GET', `/api/shares/${token}`)).status, 404)
  assert.equal((await call('GET', `/api/shares/${token}/image`)).status, 404)
  assert.notEqual((await call('POST', `/api/strips/${id}/share`, ana)).json.token, token)
  assert.equal((await call('GET', '/api/shares/wrong')).status, 404)
})

test('trash: delete, restore, delete forever, and the 30-day job', async () => {
  const id = await save(ana)
  assert.equal((await call('DELETE', `/api/strips/${id}/permanent`, ana)).status, 404) // not in trash yet
  assert.equal((await call('DELETE', `/api/strips/${id}`, ana)).status, 200)
  const inTrash = async () =>
    (await call('GET', '/api/strips?trash=1', ana)).json.strips.some((s: { id: string }) => s.id === id)
  assert.equal(await inTrash(), true)

  await pool.query("UPDATE strips SET deleted_at = now() - interval '29 days' WHERE id = $1", [id])
  await purgeTrash()
  assert.equal(await inTrash(), true)
  await pool.query("UPDATE strips SET deleted_at = now() - interval '31 days' WHERE id = $1", [id])
  assert.equal(await purgeTrash(), 1)
  assert.equal(await inTrash(), false)

  const other = await save(ana)
  await call('DELETE', `/api/strips/${other}`, ana)
  assert.equal((await call('DELETE', `/api/strips/${other}/permanent`, ana)).status, 200)
  assert.equal((await call('GET', `/api/strips/${other}`, ana)).status, 404)
})

test('the 200 strip limit holds, even for saves at the same time', async () => {
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM strips WHERE user_id = $1', [anaId])
  await pool.query(
    `INSERT INTO strips (user_id, image, thumb, width, height, photo_count, layout, frame_id)
     SELECT $1, '\\x00', '\\x00', 1, 1, 1, 'grid', 'film' FROM generate_series(1, $2::int)`,
    [anaId, 199 - rows[0].n],
  )
  const results = await Promise.all([1, 2, 3].map(() => callForm('/api/strips', ana, body())))
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409])
})

test('the storage limit counts the pictures already saved', () => {
  assert.equal(overStorageLimit(MAX_USER_BYTES - 10, 10), false)
  assert.equal(overStorageLimit(MAX_USER_BYTES - 10, 11), true)
})

test('responses carry security headers, and debug endpoints are gone', async () => {
  const health = await call('GET', '/api/health')
  assert.equal(health.status, 200)
  assert.equal(health.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(health.headers.get('x-frame-options'), 'SAMEORIGIN')
  assert.ok(health.headers.get('content-security-policy')?.includes("default-src 'none'"))
  assert.equal(health.headers.get('x-powered-by'), null)
  assert.equal((await call('GET', '/api/db-test')).status, 404)
})

test('a user session cannot be used as an admin session, or the other way around', async () => {
  const adminToken = await createAdminToken(anaId)
  assert.equal((await call('GET', '/api/strips', adminToken)).status, 401)
  const res = await fetch(`${base}/api/admin/me`, { headers: { Cookie: `kike_admin=${ana}` } })
  assert.equal(res.status, 401)
})

// The sign-in code is captured here instead of being emailed. Production never uses this.
const sent: { to: string; code: string }[] = []
let lastCode = ''
const capture = async (to: string, code: string) => {
  sent.push({ to, code })
  lastCode = code
}
setCodeSenderForTests(capture)

// A 6-digit code that is not the given one
function wrongCodeFor(real: string): string {
  let code = real
  while (code === real) code = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0')
  return code
}

// Clears the admin login counter for the test client, so each test starts with a full allowance
async function resetLoginLimit() {
  for (const ip of ['::1', '127.0.0.1', '::ffff:127.0.0.1']) await adminLoginLimiter.resetKey(ipKeyGenerator(ip))
}

async function resetAdmin() {
  await resetLoginLimit()
  await pool.query('UPDATE admin_accounts SET failed_attempts = 0, locked_until = NULL WHERE email = $1', [ADMIN.email])
  sent.length = 0
}

const login = (body: object) => call('POST', '/api/admin/login', '', body)
const verify = (challenge: string, code: string) => call('POST', '/api/admin/login/verify', '', { challenge, code })
const cookieFrom = (res: { headers: Headers }) => /kike_admin=([^;]+)/.exec(res.headers.get('set-cookie') ?? '')?.[1]

test('admin sign-in: password, then the emailed code, and the code works once', async () => {
  await resetAdmin()
  const step1 = await login(ADMIN)
  assert.equal(step1.status, 200)
  assert.equal(step1.json.step, 'code')
  assert.equal(cookieFrom(step1), undefined, 'nothing is signed in after the password alone')
  assert.equal(step1.headers.get('cache-control'), 'no-store')
  assert.equal(step1.headers.get('x-robots-tag'), 'noindex, nofollow')
  assert.equal(sent.length, 1)
  assert.equal(sent[0].to, ADMIN.email)
  assert.match(sent[0].code, /^\d{6}$/)

  const right = await verify(step1.json.challenge, lastCode)
  assert.equal(right.status, 200, JSON.stringify(right.json))
  const cookie = cookieFrom(right)
  assert.ok(cookie)
  assert.equal((await fetch(`${base}/api/admin/me`, { headers: { Cookie: `kike_admin=${cookie}` } })).status, 200)
  assert.equal((await verify(step1.json.challenge, lastCode)).status, 401, 'the same code cannot be used twice')
})

test('a wrong code is refused, and the right code still works before the 5th wrong try', async () => {
  await resetAdmin()
  const step1 = await login(ADMIN)
  assert.equal((await verify(step1.json.challenge, wrongCodeFor(lastCode))).status, 401)
  assert.equal((await verify(step1.json.challenge, wrongCodeFor(lastCode))).status, 401)
  assert.equal((await verify(step1.json.challenge, lastCode)).status, 200)
})

test('after 5 wrong codes, that code is dead and the admin must start over', async () => {
  await resetAdmin()
  const step1 = await login(ADMIN)
  for (let i = 0; i < 5; i++) assert.equal((await verify(step1.json.challenge, wrongCodeFor(lastCode))).status, 401)
  const dead = await verify(step1.json.challenge, lastCode)
  assert.equal(dead.status, 401)
  assert.match(dead.json.error, /expired or was already used/)
})

test('a newer code makes the older one useless', async () => {
  await resetAdmin()
  const first = await login(ADMIN)
  const firstCode = lastCode
  const second = await login(ADMIN)
  assert.equal((await verify(first.json.challenge, firstCode)).status, 401)
  assert.equal((await verify(second.json.challenge, lastCode)).status, 200)
})

test('a code expires after 10 minutes', async () => {
  await resetAdmin()
  const step1 = await login(ADMIN)
  await pool.query(
    "UPDATE admin_login_codes SET expires_at = now() - interval '1 minute' WHERE admin_id = (SELECT id FROM admin_accounts WHERE email = $1)",
    [ADMIN.email],
  )
  assert.equal((await verify(step1.json.challenge, lastCode)).status, 401)
})

test('wrong email, wrong password, and a locked account all get the same answer, and no code is sent', async () => {
  await resetAdmin()
  const unknown = await login({ email: 'nobody@example.test', password: ADMIN.password })
  const wrongPassword = await login({ ...ADMIN, password: 'not the password' })
  assert.equal(unknown.status, 401)
  assert.equal(wrongPassword.status, 401)
  assert.deepEqual(wrongPassword.json, unknown.json)
  assert.equal(sent.length, 0)

  for (let i = 0; i < 4; i++) await login({ ...ADMIN, password: 'not the password' }) // 5 wrong tries: locked
  const lockedWrong = await login({ ...ADMIN, password: 'not the password' })
  const lockedRight = await login(ADMIN)
  assert.equal(lockedWrong.status, 401)
  assert.equal(lockedRight.status, 401)
  assert.deepEqual(lockedWrong.json, unknown.json)
  assert.deepEqual(lockedRight.json, unknown.json)
  assert.equal(sent.length, 0, 'a locked account gets no code')
})

test('a failed email does not leave a usable code behind', async () => {
  await resetAdmin()
  setCodeSenderForTests(async () => {
    throw new Error('mail server is down')
  })
  const failed = await login(ADMIN)
  setCodeSenderForTests(capture)
  assert.equal(failed.status, 503)
  assert.match(failed.json.error, /could not send the code/i)
  assert.equal((await verify(failed.json.challenge ?? '', '000000')).status, 401)
})

test('the code step cannot be reached without a valid challenge', async () => {
  await resetAdmin()
  assert.equal((await verify('', '123456')).status, 401)
  assert.equal((await verify(ana, '123456')).status, 401, 'a user session is not a challenge')
})

test('admin portal helper: an empty allowlist allows everyone, a list allows only its addresses', () => {
  assert.equal(isAllowedAdminIp([], '198.51.100.1'), true)
  assert.equal(isAllowedAdminIp(['203.0.113.7'], '::ffff:203.0.113.7'), true)
  assert.equal(isAllowedAdminIp(['203.0.113.7'], '198.51.100.1'), false)
  assert.equal(isAllowedAdminIp(['203.0.113.7'], undefined), false)
})

test('admin login is rate limited per IP', async () => {
  await resetAdmin()
  for (let i = 0; i < 10; i++) assert.equal((await login({ ...ADMIN, password: 'not the password' })).status, 401)
  assert.equal((await login({ ...ADMIN, password: 'not the password' })).status, 429)
  await resetAdmin()
})
