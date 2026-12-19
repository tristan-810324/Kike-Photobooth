// Runs the real API against PostgreSQL, inside a temporary schema that is dropped at the end.
// Your own data is never touched. Run with: npm test
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { after, before, test } from 'node:test'

const SCHEMA = `kike_test_${process.pid}`
process.env.PGOPTIONS = `-c search_path=${SCHEMA}` // must be set before the pool is created

const { pool } = await import('../src/db.js')
const { app } = await import('../src/app.js')
const { createSessionToken } = await import('../src/auth/session.js')
const { purgeTrash } = await import('../src/jobs/purgeTrash.js')

let server: Server
let base = ''
let ana = ''
let ben = ''
let anaId = ''

const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(600, 7)])
const gif = Buffer.concat([Buffer.from('GIF89a'), Buffer.alloc(200, 1)])
const body = (extra: object = {}) => ({
  image: jpeg.toString('base64'), thumb: jpeg.toString('base64'), gif: gif.toString('base64'),
  width: 600, height: 1800, photoCount: 4, layout: 'vertical', frameId: 'classic-cream',
  caption: 'Our day', backNote: 'Secret note', ...extra,
})

async function call(method: string, path: string, cookie = '', data?: unknown) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: `kike_session=${cookie}` }) },
    body: data === undefined ? undefined : JSON.stringify(data),
  })
  const buffer = Buffer.from(await res.arrayBuffer())
  const json = res.headers.get('content-type')?.includes('json') ? JSON.parse(buffer.toString()) : null
  return { status: res.status, json, buffer, headers: res.headers }
}

const save = async (cookie: string, extra: object = {}) => {
  const res = await call('POST', '/api/strips', cookie, body(extra))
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

test('save, list, and read back the same bytes', async () => {
  const id = await save(ana)
  const list = await call('GET', '/api/strips', ana)
  assert.ok(list.json.strips.some((s: { id: string }) => s.id === id))
  assert.ok(!list.buffer.includes(jpeg.toString('base64').slice(0, 60)))
  assert.deepEqual((await call('GET', `/api/strips/${id}/image`, ana)).buffer, jpeg)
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
  const cases: [object, number][] = [
    [{ image: 'not base64!' }, 400], [{ image: gif.toString('base64') }, 400], [{ gif: jpeg.toString('base64') }, 400],
    [{ photoCount: 5 }, 400], [{ layout: 'circle' }, 400], [{ frameId: '../x' }, 400], [{ caption: 'x'.repeat(81) }, 400],
    [{ unlockAt: '2020-01-01' }, 400], [{ unlockAt: 'soon' }, 400],
    [{ image: Buffer.concat([jpeg, Buffer.alloc(5 * 1024 * 1024)]).toString('base64') }, 413],
    [{ image: 'A'.repeat(9_000_000) }, 413],
  ]
  for (const [extra, status] of cases) {
    const res = await call('POST', '/api/strips', ana, body(extra))
    assert.equal(res.status, status, Object.keys(extra)[0])
    assert.ok(res.json.error)
  }
  assert.equal((await call('GET', '/api/strips/not-an-id', ana)).status, 404)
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
  assert.deepEqual((await call('GET', `/api/strips/${id}/image`, ana)).buffer, jpeg)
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
  assert.deepEqual(picture.buffer, jpeg)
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
  const results = await Promise.all([1, 2, 3].map(() => call('POST', '/api/strips', ana, body())))
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409])
})
