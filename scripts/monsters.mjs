// Builds src/content/monsters.js from the SRD 5.2 creatures (CC BY 4.0) as structured by Open5e (document
// "srd-2024"): numbers only (AC, HP, initiative, attacks, save DCs, multiattack count), no text. Each creature gets a
// game-icons.net picture (CC BY 3.0) by name, else by type.
// Run: node scripts/monsters.mjs <dir with the Open5e pages p1.json…p4.json>; then npm test (tests/monsters.test.mjs
// checks a sample against the SRD PDF) and node scripts/pick-icons.mjs.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { convert } from './creature-convert.mjs'

const dir = process.argv[2]
const all = readdirSync(dir).filter((f) => /^p\d+\.json$/.test(f)).flatMap((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')).results)
const out = all.map((r) => convert(r, { stripKey: /^srd-2024_/ })).sort((a, b) => a.name.localeCompare(b.name))
// where Open5e's copy differs from the SRD 5.2.1 PDF (checked by hand, 2026-11-26)
const FIX = { 'axe-beak': { Beak: { dice: '1d8+2', type: 'slashing' } }, baboon: { Bite: { dice: '1d4-1' } }, jackal: { Bite: { dice: '1d4-1' } } }
for (const m of out) for (const at of m.attacks) Object.assign(at, FIX[m.id]?.[at.name] || {})
const header = `// The SRD 5.2 creatures (System Reference Document 5.2 by Wizards of the Coast, CC BY 4.0), numbers only, built by
// scripts/monsters.mjs from Open5e's structured copy and checked against the SRD PDF (tests/monsters.test.mjs).
// { id, name, size, type, cr, xp, ac, hp, hpDice, init, speed, icon (game-icons), attacks: [{ name, toHit, dice, type,
//   extra?, reach?, range? }], saves?: [{ name, ability, dc, dice?, type?, recharge? }], multi? (attacks per Multiattack) }
`
writeFileSync('src/content/monsters.js', `${header}export const MONSTERS = ${JSON.stringify(out)}\nexport const monsterById = (id) => MONSTERS.find((m) => m.id === id) || null\n`)
console.log(`${out.length} creatures, ${out.filter((m) => m.attacks.length).length} with attacks, src/content/monsters.js ${Math.round(readFileSync('src/content/monsters.js').length / 1024)} KB`)
