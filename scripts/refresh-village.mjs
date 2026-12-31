// Copies names, photos, years and descriptions from the live catalog into the 3D village: `npm run refresh:village`.
// Run it after editing pieces in Manage, then build and deploy.
import { readFileSync, writeFileSync } from 'node:fs'

const file = new URL('../src/tour/village.json', import.meta.url)
const village = JSON.parse(readFileSync(file, 'utf8'))
const catalog = new Map()
for (const table of ['houses', 'accessories']) {
  let token = ''
  do {
    const res = await fetch(`https://firestore.googleapis.com/v1/projects/dept56-gallery/databases/(default)/documents/${table}?pageSize=300&pageToken=${token}`)
    if (!res.ok) throw new Error(`Could not read ${table}: ${res.status}`)
    const page = await res.json()
    for (const d of page.documents ?? []) catalog.set(d.name.split('/').pop(), d.fields)
    token = page.nextPageToken ?? ''
  } while (token)
}

let changed = 0
for (const p of village.pieces) {
  const f = catalog.get(p.id)
  if (p.id && !f) console.log(`no longer in the catalog: ${p.name}`)
  const value = (key) => String(Object.values(f?.[key] ?? {})[0] ?? '')
  const next = f ? { name: value('name'), photo: value('photoUrl'), year: value('year'), description: value('description') } : { year: '', description: '' }
  if (Object.entries(next).some(([k, v]) => p[k] !== v)) changed++
  Object.assign(p, next)
}
writeFileSync(file, JSON.stringify(village, null, 1))
console.log(`${changed} of ${village.pieces.length} pieces updated, ${village.pieces.filter((p) => !p.description).length} without a description`)
