// Adds new houses and accessories to the live catalog from a folder of drafts and photos.
//   node scripts/add-pieces.mjs <folder>            check only: lists what would be added
//   node scripts/add-pieces.mjs <folder> --write    add them
// The folder holds drafts.json and one <slug>.jpg per draft. See docs/adding-pieces.md.
// Signs in with the Google account that `gcloud auth login` last used.
import { execSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const PROJECT = 'dept56-gallery'
const BUCKET = 'dept56-gallery.firebasestorage.app'
const DOCS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`
const [folder, flag] = process.argv.slice(2)
const file = join(folder, 'drafts.json')
const drafts = JSON.parse(readFileSync(file, 'utf8'))

const plain = (s) => s.toLowerCase().normalize('NFKD').replace(/\b(department 56|north pole|the)\b/g, '').replace(/[^a-z0-9]/g, '')
const digits = (s) => (s ?? '').replace(/^56\./, '').replace(/\D/g, '')

async function catalog() {
  const all = []
  for (const table of ['houses', 'accessories']) {
    let token = ''
    do {
      const res = await fetch(`${DOCS}/${table}?pageSize=300&pageToken=${token}`)
      if (!res.ok) throw new Error(`Could not read ${table}: ${res.status}`)
      const page = await res.json()
      for (const d of page.documents ?? []) all.push({ table, name: d.fields.name?.stringValue ?? '', sku: d.fields.sku?.stringValue })
      token = page.nextPageToken ?? ''
    } while (token)
  }
  return all
}

const existing = await catalog()
const ready = []
for (const d of drafts) {
  const same = existing.find((e) => (digits(d.sku) && digits(e.sku) === digits(d.sku)) || (plain(e.name) === plain(d.name) && e.table === `${d.kind === 'house' ? 'houses' : 'accessories'}`))
  const why = d.id ? 'already added' : d.hold ? `on hold: ${d.hold}` : same ? `already in the catalog as "${same.name}"` : !['house', 'accessory'].includes(d.kind) || !d.name || !d.description ? 'needs a kind, name and description' : !existsSync(join(folder, `${d.slug}.jpg`)) ? 'no photo' : ''
  console.log(why ? `skip  ${d.name}: ${why}` : `add   ${d.kind.padEnd(9)} ${d.name}${d.sku ? ` (${d.sku})` : ''}`)
  if (!why) ready.push(d)
}
console.log(`${ready.length} to add, ${drafts.length - ready.length} skipped`)
if (flag !== '--write') process.exit()

const auth = { Authorization: `Bearer ${execSync('gcloud auth print-access-token', { encoding: 'utf8' }).trim()}`, 'x-goog-user-project': PROJECT }
const text = (v) => (v ? { stringValue: String(v) } : { nullValue: null })
const year = (v) => (v ? { integerValue: String(v) } : { nullValue: null })
for (const d of ready) {
  const table = d.kind === 'house' ? 'houses' : 'accessories'
  const id = randomUUID()
  const path = `images/${table}/${id}-${d.slug}.jpg`
  const photo = await fetch(`https://storage.googleapis.com/upload/storage/v1/b/${BUCKET}/o?uploadType=media&name=${encodeURIComponent(path)}`, { method: 'POST', headers: { ...auth, 'Content-Type': 'image/jpeg' }, body: readFileSync(join(folder, `${d.slug}.jpg`)) })
  if (!photo.ok) throw new Error(`${d.name}: photo upload failed, ${photo.status}. Nothing after this piece was added; run again to continue.`)
  const photoUrl = `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/${encodeURIComponent(path)}?alt=media`
  if (!(await fetch(photoUrl)).ok) throw new Error(`${d.name}: the photo uploaded but visitors cannot see it. Nothing after this piece was added.`)
  const now = { timestampValue: new Date().toISOString() }
  const fields = { name: text(d.name), description: text(d.description), sku: text(d.sku), year: year(d.year), retiredYear: year(d.retiredYear), notes: text(d.catalogNote), photoUrl: text(photoUrl), purchasedYear: text(), collection: text(), series: text(), createdAt: now, updatedAt: now }
  const doc = await fetch(`${DOCS}/${table}?documentId=${id}`, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }) })
  if (!doc.ok) throw new Error(`${d.name}: not saved, ${doc.status} ${(await doc.text()).slice(0, 200)}. Run again to continue.`)
  d.id = id
  writeFileSync(file, JSON.stringify(drafts, null, 1)) // saved after each piece, so a second run never adds one twice
  console.log(`added ${d.name}`)
}
