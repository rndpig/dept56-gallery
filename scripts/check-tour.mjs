// Checks the open house tour: `npm run check:tour`. Reads the live catalog, changes nothing.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { finished, found, skip, start } from '../src/tour/progress.ts'
import { tally } from '../src/tour/tally.ts'

const pieces = JSON.parse(readFileSync(new URL('../src/tour/pieces.json', import.meta.url), 'utf8'))

assert.equal(new Set(pieces.map((p) => p.id)).size, pieces.length, 'duplicate piece')
const village = JSON.parse(readFileSync(new URL('../src/tour/village.json', import.meta.url), 'utf8')).pieces
for (const p of pieces) {
  assert.ok(village.some((v) => v.id === p.id), `${p.name}: not on display`)
  assert.ok(p.where, `${p.name}: no location hint`)
  assert.ok(p.story && p.riddle && p.question, `${p.name}: missing text`)
  assert.ok(p.options.length === 3 && p.options.includes(p.answer), `${p.name}: answer not in options`)
}

let hunt = start('expert', pieces)
const first = hunt.queue[0]
hunt = skip(hunt)
assert.notEqual(hunt.queue[0], first)
assert.equal(hunt.queue.length, pieces.length)
for (let i = 0; i < 3; i++) {
  assert.equal(finished(hunt), false)
  hunt = found(hunt)
}
assert.equal(finished(hunt), true)

let tour = start('tour', pieces)
const stops = tour.goal
for (let i = 0; i < stops; i++) tour = i % 2 ? skip(tour) : found(tour)
assert.equal(finished(tour), true)

assert.deepEqual(tally(['a', 'b', 'b']), [['b', 2], ['a', 1]])
assert.deepEqual(tally([]), [])

// Photos are copied into pieces.json, so catch any that were replaced or removed in the gallery.
for (const p of pieces) {
  const doc = await fetch(
    `https://firestore.googleapis.com/v1/projects/dept56-gallery/databases/(default)/documents/houses/${p.id}`,
  ).then((r) => r.json())
  assert.equal(doc.fields?.photoUrl?.stringValue, p.photo, `${p.name}: photo differs from the catalog`)
  assert.ok((await fetch(p.photo, { method: 'HEAD' })).ok, `${p.name}: photo does not load`)
}
console.log(`Tour OK: ${pieces.length} pieces, ${stops} tour stops, all on display with a location hint`)
