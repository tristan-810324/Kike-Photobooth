// Checks the strip form without a database. Run with: npm test
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { InputError, MAX_STRIP_BYTES, MAX_THUMB_BYTES, parseNewStrip, type StripFiles } from '../src/strips/validate.js'

const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(100, 1)])
const gif = Buffer.concat([Buffer.from('GIF89a'), Buffer.alloc(100, 1)])
const files: StripFiles = { image: jpeg, thumb: jpeg }
const fields = {
  width: '600', height: '1800', photoCount: '4', layout: 'vertical', frameId: 'classic-cream', caption: ' Our day ',
}

const refused = (status: number) => (err: unknown) => err instanceof InputError && err.status === status

test('a complete form is accepted, and the text is trimmed', () => {
  const strip = parseNewStrip(fields, files)
  assert.equal(strip.caption, 'Our day')
  assert.equal(strip.width, 600)
  assert.equal(strip.height, 1800)
  assert.equal(strip.photoCount, 4)
  assert.equal(strip.backNote, null)
  assert.equal(strip.gif, null)
  assert.equal(strip.unlockAt, null)
})

test('the picture bytes are kept exactly as they were sent', () => {
  const strip = parseNewStrip(fields, { image: jpeg, thumb: jpeg, gif })
  assert.deepEqual(strip.image, jpeg)
  assert.deepEqual(strip.gif, gif)
})

test('an empty unlock date means no time capsule', () => {
  assert.equal(parseNewStrip({ ...fields, unlockAt: '' }, files).unlockAt, null)
})

test('a future unlock date is kept as a date', () => {
  const later = new Date(Date.now() + 86_400_000).toISOString()
  assert.equal(parseNewStrip({ ...fields, unlockAt: later }, files).unlockAt?.toISOString(), later)
})

test('a past or unreadable unlock date is refused', () => {
  assert.throws(() => parseNewStrip({ ...fields, unlockAt: '2020-01-01' }, files), InputError)
  assert.throws(() => parseNewStrip({ ...fields, unlockAt: 'soon' }, files), InputError)
})

test('numbers must be plain digits', () => {
  for (const bad of ['', '-1', '1.5', '12px', ' 3', '0']) {
    assert.throws(() => parseNewStrip({ ...fields, width: bad }, files), InputError, `width "${bad}"`)
  }
  assert.throws(() => parseNewStrip({ ...fields, photoCount: '7' }, files), InputError)
})

test('a missing picture is refused', () => {
  assert.throws(() => parseNewStrip(fields, { thumb: jpeg }), refused(400))
  assert.throws(() => parseNewStrip(fields, { image: jpeg }), refused(400))
})

test('a file that is not a JPEG is refused, including a GIF sent as the strip', () => {
  assert.throws(() => parseNewStrip(fields, { image: gif, thumb: jpeg }), refused(400))
  assert.throws(() => parseNewStrip(fields, { image: jpeg, thumb: Buffer.from([1, 2]) }), refused(400))
})

test('a GIF that does not start with GIF8 is refused', () => {
  assert.throws(() => parseNewStrip(fields, { image: jpeg, thumb: jpeg, gif: jpeg }), refused(400))
})

test('the thumbnail is limited to 200 KB', () => {
  const big = Buffer.concat([jpeg, Buffer.alloc(MAX_THUMB_BYTES)])
  assert.throws(() => parseNewStrip(fields, { image: jpeg, thumb: big }), refused(413))
})

test('the strip and its GIF together are limited to 5 MB', () => {
  const big = Buffer.concat([jpeg, Buffer.alloc(MAX_STRIP_BYTES)])
  assert.throws(() => parseNewStrip(fields, { image: big, thumb: jpeg }), refused(413))
})

test('a missing form body is refused', () => {
  assert.throws(() => parseNewStrip(undefined, files), refused(400))
})

test('an overlong caption is refused', () => {
  assert.throws(() => parseNewStrip({ ...fields, caption: 'x'.repeat(81) }, files), refused(400))
})
