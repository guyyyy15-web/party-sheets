import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cleanCreature, copyCreature, blankCreature, applyTemplate, withMods, cleanMods } from '../src/creature-core.js'
import { newEncounter, addGroup, targetsFor, forPlayers, recap, hurt, logHitPc, setMods, setSide, endFight } from '../src/encounter-core.js'
import { monsterById } from '../src/content/monsters.js'
import { ICONS } from '../src/content/icons-data.js'

const DICE = /^(\d+d\d+([+-]\d+)?|\d+)$/

test('bestiary.json: open books, numbers only, every id unique, every picture carried, every dice valid', () => {
  const b = JSON.parse(readFileSync(new URL('../bestiary.json', import.meta.url), 'utf8'))
  assert.ok(b.creatures.length > 2000, `${b.creatures.length} creatures`)
  assert.deepEqual(Object.keys(b.books).sort(), ['BF', 'CC', 'MMen', 'ToB', 'ToB2'])
  const ids = new Set()
  for (const m of b.creatures) {
    assert.ok(!ids.has(m.id), m.id); ids.add(m.id)
    assert.match(m.id, /^[a-z0-9]+\.[a-z0-9.-]+$/)
    assert.ok(b.books[m.book], m.id)
    assert.ok(ICONS[m.icon], `${m.id}: ${m.icon}`)
    assert.ok(m.ac > 0 && m.hp > 0, m.id)
    for (const a of m.attacks) { assert.match(a.dice, DICE, `${m.id} ${a.name}`); assert.equal(typeof a.toHit, 'number') }
    assert.ok(!('desc' in m) && !('text' in m), 'no text')
  }
  // a sample read against the book's own stat line (Open5e): Tome of Beasts 2, Adult Boreal Dragon
  const d = b.creatures.find((m) => m.id === 'tob2.adult-boreal-dragon')
  assert.equal(d.ac, 19); assert.equal(d.hp, 212); assert.equal(d.hpDice, '17d12+102')
  assert.deepEqual(d.attacks.find((a) => a.name === 'Bite'), { name: 'Bite', toHit: 13, dice: '2d10+8', type: 'piercing', reach: 10 })
  assert.deepEqual(d.saves.find((s) => s.name === 'Cinder Breath'), { name: 'Cinder Breath', ability: 'DEX', dc: 20, dice: '8d10', type: 'fire', recharge: 5 })
})

test('your creatures: cleaned, copied, quick changes, per-fight changes', () => {
  assert.equal(cleanCreature({ name: '' }), null)
  const c = cleanCreature({ name: '<b>Vex</b> the Cruel', ac: '17', hp: 9999, attacks: [{ name: 'Whip', toHit: '6', dice: '2d6 + 3', type: 'Slashing!' }, { name: 'Bad', dice: 'lots' }], saves: [{ name: 'Roar', ability: 'WIS', dc: 15 }, { name: 'x', ability: 'LUCK', dc: 1 }], side: 'sideways' })
  assert.equal(c.name, 'bVex/b the Cruel'); assert.equal(c.ac, 17); assert.equal(c.hp, 999); assert.equal(c.side, 'enemy')
  assert.deepEqual(c.attacks, [{ name: 'Whip', toHit: 6, dice: '2d6+3', type: 'slashing' }])
  assert.equal(c.saves.length, 1)
  const ogre = copyCreature(monsterById('ogre'), 'ally')
  assert.match(ogre.id, /^my\.[a-z0-9]{8}$/); assert.equal(ogre.side, 'ally'); assert.equal(ogre.from, 'Ogre'); assert.equal(ogre.ac, monsterById('ogre').ac)
  const elite = applyTemplate(ogre, 'elite')
  assert.equal(elite.ac, ogre.ac + 2); assert.equal(elite.hp, Math.round(ogre.hp * 1.5))
  assert.equal(elite.attacks[0].toHit, ogre.attacks[0].toHit + 2)
  assert.equal(applyTemplate(ogre, 'minion').hp, 1)
  assert.equal(applyTemplate({ ...blankCreature(), attacks: [{ name: 'Bite', toHit: 2, dice: '1d4', type: 'piercing' }] }, 'weak').attacks[0].dice, '1d4-1')
  const m = withMods(monsterById('goblin-warrior'), { ac: 1, hit: 2, dmg: -1 })
  assert.equal(m.ac, 16); assert.equal(m.attacks[0].toHit, 6); assert.equal(m.attacks[0].dice, '1d6+1')
  assert.equal(cleanMods({ ac: 0, hit: 0, dmg: 0 }), null)
})

test('the fight: allies fight with the party, players see their HP, enemies first in a player\'s targets, recap counts allies', () => {
  const enc = newEncounter([{ charId: 'aria', name: 'Aria' }])
  addGroup(enc, { name: 'Goblin', count: 2, monster: 'goblin-warrior', pic: 'g.goblin-head', hp: 10, roll: () => 10 })
  addGroup(enc, { name: 'Sir Bram', side: 'ally', monster: 'my.abcd1234', pic: 'g.black-knight-helm', hp: 30, roll: () => 15 })
  const bram = enc.combatants.find((c) => c.name === 'Sir Bram')
  assert.equal(bram.side, 'ally')
  const t = targetsFor(enc, 'pc-aria').map((c) => c.name)
  assert.deepEqual(t.slice(0, 2).sort(), ['Goblin 1', 'Goblin 2']); assert.equal(t[2], 'Sir Bram')
  const seen = forPlayers(enc).combatants
  assert.equal(seen.find((c) => c.name === 'Sir Bram').hp, 30)
  assert.equal(seen.find((c) => c.name === 'Goblin 1').hp, undefined)
  assert.equal(seen.find((c) => c.name === 'Goblin 1').pic, 'g.goblin-head')
  hurt(enc, enc.combatants.find((c) => c.name === 'Goblin 1').id, 7, bram.id) // the ally hits a goblin
  hurt(enc, bram.id, 4, enc.combatants.find((c) => c.name === 'Goblin 2').id) // a goblin hits the ally
  logHitPc(enc, enc.combatants.find((c) => c.name === 'Goblin 2').id, 'pc-aria', 3)
  const r = recap(endFight(enc))
  assert.equal(r.enemies, 2)
  const b = r.heroes.find((h) => h.name === 'Sir Bram')
  assert.ok(b.ally); assert.equal(b.dealt, 7); assert.equal(b.taken, 4); assert.equal(b.pic, 'g.black-knight-helm')
  assert.equal(r.heroes.find((h) => h.name === 'Aria').taken, 3)
  setMods(enc, bram.id, { ac: 2, hit: 1, dmg: 0, hp: 40 }); setSide(enc, bram.id, 'enemy')
  assert.deepEqual(bram.mods, { ac: 2, hit: 1, dmg: 0 }); assert.equal(bram.hp, 40); assert.equal(bram.side, undefined)
})
