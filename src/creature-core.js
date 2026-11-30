// The DM's own creatures (pure, no DOM; used by the app and the Worker). A creature is a stat block with numbers only:
//   { id: 'my.<id>', name, side: 'enemy' | 'ally', size, type, cr, ac, hp, hpDice, init, speed, icon ('g.<game-icon>'),
//     attacks: [{ name, toHit, dice, type, extra?, reach?, range? }], saves: [{ name, ability, dc, dice?, type?, recharge? }],
//     multi?, scores?: { STR…CHA }, resist?, notes?, from? (the creature it was copied from) }
// Kept per table on the server (`/rooms/:id/creatures`), made or changed by the DM or the Initiative link.
export const ABIL = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA']
export const SIDES = ['enemy', 'ally']
export const MAX_CREATURES = 200
export const CREATURE_BYTES = 6 * 1024
const DICE = /^(\d{1,2}d\d{1,3}([+-]\d{1,3})?|\d{1,3})$/
const str = (s, n) => String(s ?? '').replace(/[<>]/g, '').trim().slice(0, n)
const int = (v, lo, hi, d = 0) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d }
const dice = (s) => { const t = String(s ?? '').replace(/\s/g, '').replace('−', '-').toLowerCase(); return DICE.test(t) ? t : null }
const word = (s, n = 20) => str(s, n).toLowerCase().replace(/[^a-z -]/g, '')

/** Only known fields, in range. Returns null when it isn't a creature (no name). */
export function cleanCreature(c) {
  if (!c || typeof c !== 'object') return null
  const name = str(c.name, 40)
  if (!name) return null
  const id = /^my\.[a-z0-9]{4,24}$/.test(c.id || '') ? c.id : null
  const attacks = (Array.isArray(c.attacks) ? c.attacks : []).slice(0, 8).map((a) => {
    const d = dice(a?.dice)
    if (!a || !str(a.name, 30) || !d) return null
    const ex = String(a.extra || '').trim().split(/\s+/)
    return { name: str(a.name, 30), toHit: int(a.toHit, -5, 30), dice: d, type: word(a.type), ...(dice(ex[0]) ? { extra: `${dice(ex[0])} ${word(ex[1] || '')}`.trim() } : {}),
      ...(a.reach ? { reach: int(a.reach, 5, 120, 5) } : {}), ...(a.range ? { range: str(a.range, 12) } : {}) }
  }).filter(Boolean)
  const saves = (Array.isArray(c.saves) ? c.saves : []).slice(0, 6).map((s) => (s && str(s.name, 40) && ABIL.includes(s.ability) ? {
    name: str(s.name, 40), ability: s.ability, dc: int(s.dc, 1, 30, 10), ...(dice(s.dice) ? { dice: dice(s.dice), type: word(s.type) } : {}), ...(s.recharge ? { recharge: int(s.recharge, 2, 6, 5) } : {}),
  } : null)).filter(Boolean)
  const scores = c.scores && typeof c.scores === 'object' ? Object.fromEntries(ABIL.map((a) => [a, int(c.scores[a], 1, 30, 10)])) : null
  return {
    ...(id ? { id } : {}), name, side: SIDES.includes(c.side) ? c.side : 'enemy', size: str(c.size, 12) || 'Medium', type: word(c.type) || 'humanoid',
    cr: /^(0|1\/8|1\/4|1\/2|[1-9]|[12]\d|30)$/.test(String(c.cr)) ? String(c.cr) : '1', ac: int(c.ac, 1, 30, 10), hp: int(c.hp, 1, 999, 10),
    hpDice: dice(c.hpDice) || '', init: int(c.init, -5, 15), speed: str(c.speed, 60) || '30 ft.', icon: /^g\.[a-z0-9-]{1,40}$/.test(c.icon || '') ? c.icon : 'g.cultist',
    attacks, saves, ...(c.multi ? { multi: int(c.multi, 1, 8, 1) } : {}), ...(scores ? { scores } : {}),
    ...(str(c.resist, 80) ? { resist: str(c.resist, 80) } : {}), ...(str(c.notes, 400) ? { notes: str(c.notes, 400) } : {}), ...(str(c.from, 60) ? { from: str(c.from, 60) } : {}),
  }
}

export const newCreatureId = () => `my.${Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => (b % 36).toString(36)).join('')}`

/** A copy of any creature (SRD, a book or the DM's own) to change: it becomes the DM's own. */
export function copyCreature(m, side = 'enemy') {
  const c = cleanCreature({ ...m, id: null, side, from: m.from || `${m.name}${m.book ? ` (${m.book})` : ''}` })
  return { ...c, id: newCreatureId() }
}

/** A blank creature to fill in. */
export const blankCreature = (side = 'enemy') => ({ ...cleanCreature({ name: side === 'ally' ? 'Ally' : 'Villain', side, ac: 12, hp: 11, hpDice: '2d8+2', init: 1, cr: '1/2', icon: side === 'ally' ? 'g.black-knight-helm' : 'g.cultist',
  attacks: [{ name: 'Sword', toHit: 3, dice: '1d8+1', type: 'slashing' }] }), id: newCreatureId() })

/** Quick changes: stronger or weaker in one tap. Each returns a new creature; the numbers stay in range. */
const shiftDice = (d, n) => { const m = /^(\d+d\d+)([+-]\d+)?$/.exec(d || ''); if (!m) return d; const b = Number(m[2] || 0) + n; return `${m[1]}${b ? (b > 0 ? `+${b}` : `${b}`) : ''}` }
export const TEMPLATES = {
  elite: { label: 'Elite', what: '+2 AC, +2 to hit and damage, +50% HP', ac: 2, hit: 2, dmg: 2, hp: 1.5, dc: 1 },
  tough: { label: 'Tougher', what: '+1 AC, +1 to hit, +25% HP', ac: 1, hit: 1, dmg: 0, hp: 1.25, dc: 0 },
  weak: { label: 'Weaker', what: '−1 AC, −1 to hit and damage, −25% HP', ac: -1, hit: -1, dmg: -1, hp: 0.75, dc: -1 },
  minion: { label: 'Minion', what: '1 HP, falls to any hit', ac: 0, hit: 0, dmg: 0, hp: 0, dc: 0 },
}
export function applyTemplate(c, key) {
  const t = TEMPLATES[key]
  if (!t) return c
  const hp = key === 'minion' ? 1 : Math.max(1, Math.round(c.hp * t.hp))
  return cleanCreature({ ...c, ac: c.ac + t.ac, hp, hpDice: key === 'minion' || t.hp !== 1 ? '' : c.hpDice,
    attacks: c.attacks.map((a) => ({ ...a, toHit: a.toHit + t.hit, dice: shiftDice(a.dice, t.dmg) })), saves: c.saves.map((s) => ({ ...s, dc: s.dc + t.dc })) })
}

/** Per-creature changes in a fight (this one only): { ac, hit, dmg } added to its numbers. */
export function withMods(m, mods) {
  if (!m || !mods) return m
  const ac = Number(mods.ac) || 0, hit = Number(mods.hit) || 0, dmg = Number(mods.dmg) || 0
  if (!ac && !hit && !dmg) return m
  return { ...m, ac: m.ac + ac, attacks: m.attacks.map((a) => ({ ...a, toHit: a.toHit + hit, dice: shiftDice(a.dice, dmg) })) }
}
export function cleanMods(x) {
  if (!x || typeof x !== 'object') return null
  const m = { ac: int(x.ac, -10, 10), hit: int(x.hit, -10, 10), dmg: int(x.dmg, -20, 20) }
  return m.ac || m.hit || m.dmg ? m : null
}
