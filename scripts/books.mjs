// Builds bestiary.json (loaded by the DM's creature search only when needed) from open-licensed creature books, as
// structured by Open5e: numbers only (AC, HP, initiative, attacks, save DCs), no text. Each entry keeps its book.
// Run: node scripts/books.mjs <dir with one folder per book key of Open5e pages p1.json…>; then node scripts/pick-icons.mjs.
// Licenses: Black Flag SRD (Kobold Press, CC BY 4.0); Tome of Beasts 1 (2023) and 2, Creature Codex (Kobold Press)
// and Monstrous Menagerie (EN Publishing, Level Up) under the Open Game License 1.0a (credited, see ogl.html).
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { convert } from './creature-convert.mjs'

export const BOOKS = {
  bfrd: { short: 'BF', name: 'Black Flag SRD', by: 'Kobold Press', license: 'CC BY 4.0' },
  'tob-2023': { short: 'ToB', name: 'Tome of Beasts 1 (2023 Edition)', by: 'Kobold Press', license: 'OGL 1.0a' },
  tob2: { short: 'ToB2', name: 'Tome of Beasts 2', by: 'Kobold Press', license: 'OGL 1.0a' },
  ccdx: { short: 'CC', name: 'Creature Codex', by: 'Kobold Press', license: 'OGL 1.0a' },
  'a5e-mm': { short: 'MMen', name: 'Monstrous Menagerie', by: 'EN Publishing', license: 'OGL 1.0a' },
}
const dir = process.argv[2]
const out = []
for (const [key, b] of Object.entries(BOOKS)) {
  const d = join(dir, key)
  if (!existsSync(d)) { console.warn(`missing ${key}`); continue }
  const rows = readdirSync(d).filter((f) => /^p\d+\.json$/.test(f)).flatMap((f) => JSON.parse(readFileSync(join(d, f), 'utf8')).results)
  for (const r of rows) {
    if (!r.hit_points || !r.armor_class) continue
    const m = convert(r, { idPrefix: `${b.short.toLowerCase()}.`, text: true })
    // a few attacks have their dice only in the text (Open5e left the die type empty): read it from there
    for (const at of m.attacks) if (!/d\d/.test(at.dice || '')) {
      const t = /\((\d+d\d+(?:\s*[+−-]\s*\d+)?)\)\s*([a-z]+) damage/i.exec((r.actions || []).find((a) => a.name === at.name)?.desc || '')
      if (t) { at.dice = t[1].replace(/\s/g, '').replace('−', '-'); at.type = t[2].toLowerCase() }
    }
    m.attacks = m.attacks.filter((at) => /^\d+d\d+([+-]\d+)?$|^\d+$/.test(at.dice || ''))
    m.id = m.id.toLowerCase().replace(/[^a-z0-9.-]/g, '-').slice(0, 80)
    out.push({ ...m, book: b.short })
  }
}
out.sort((a, b) => a.name.localeCompare(b.name) || a.book.localeCompare(b.book))
const books = Object.fromEntries(Object.values(BOOKS).map((b) => [b.short, b]))
writeFileSync('bestiary.json', JSON.stringify({ books, creatures: out }))
console.log(`${out.length} creatures, ${out.filter((m) => m.attacks.length).length} with attacks, bestiary.json ${Math.round(readFileSync('bestiary.json').length / 1024)} KB`)
