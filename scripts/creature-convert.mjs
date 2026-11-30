// Open5e creature JSON → our compact stat block (numbers only, no text). Shared by monsters.mjs (SRD) and books.mjs.
// a picture by name (first match wins), else by type
const BY_NAME = [
  [/goblin/i, 'goblin-head'], [/hobgoblin|bugbear/i, 'orc-head'], [/\borc\b/i, 'orc-head'], [/kobold|lizardfolk/i, 'lizardman'], [/troglodyte/i, 'troglodyte'],
  [/dragon|wyrmling|dracolich/i, 'dragon-head'], [/wyvern/i, 'wyvern'], [/hydra/i, 'hydra'], [/skeleton|lich|bone/i, 'skeleton'], [/zombie|ghoul|ghast/i, 'shambling-zombie'],
  [/ghost|wraith|specter|banshee|shadow|will-o/i, 'floating-ghost'], [/vampire/i, 'vampire-dracula'], [/mummy/i, 'mummy-head'], [/werewolf|wererat|weretiger|wereboar|werebear/i, 'werewolf'],
  [/wolf|worg|jackal|hyena|dog|mastiff/i, 'wolf-head'], [/bear|owlbear/i, 'bear-head'], [/boar|pig/i, 'boar'], [/spider|ettercap/i, 'spider-alt'], [/scorpion/i, 'scorpion'],
  [/snake|serpent|naga|python|constrictor/i, 'snake'], [/bat\b|bats/i, 'bat'], [/rat\b|rats/i, 'rat'], [/frog|toad/i, 'frog'], [/octopus|squid/i, 'octopus'], [/kraken/i, 'kraken-tentacle'],
  [/crab/i, 'crab'], [/shark/i, 'shark-jaws'], [/whale|killer whale/i, 'sperm-whale'], [/eagle|hawk|blood hawk|roc\b/i, 'eagle-head'], [/raven|crow/i, 'raven'], [/vulture/i, 'vulture'], [/owl\b/i, 'barn-owl'],
  [/elephant/i, 'elephant-head'], [/mammoth/i, 'mammoth'], [/horse|pony|mule|warhorse/i, 'horse-head'], [/camel/i, 'camel-head'], [/goat|ram\b/i, 'goat'], [/lion\b/i, 'lion'], [/tiger|panther|cat\b|leopard|saber/i, 'tiger-head'],
  [/ape\b|baboon|monkey/i, 'monkey'], [/badger/i, 'badger'], [/deer|elk|stag/i, 'deer-head'], [/bee\b|wasp/i, 'bee'], [/fly\b|flies/i, 'fly'], [/centipede/i, 'centipede'], [/beetle/i, 'beetle-shell'],
  [/dinosaur|tyrannosaurus|triceratops|allosaurus|plesiosaurus|pteranodon|ankylosaurus/i, 'dinosaur-rex'], [/djinni|efreeti|genie|marid|dao/i, 'djinn'], [/unicorn/i, 'unicorn'], [/pegasus/i, 'pegasus'],
  [/griffon|hippogriff/i, 'griffin-symbol'], [/sphinx/i, 'greek-sphinx'], [/centaur/i, 'centaur'], [/salamander/i, 'salamander'], [/troll/i, 'troll'], [/ogre/i, 'ogre'], [/minotaur/i, 'minotaur'],
  [/harpy/i, 'harpy'], [/gargoyle/i, 'gargoyle'], [/medusa|gorgon/i, 'medusa-head'], [/mimic/i, 'mimic-chest'], [/golem|animated/i, 'golem-head'], [/giant/i, 'giant'], [/imp\b|quasit/i, 'imp'],
  [/demon|devil|balor|pit fiend|hezrou|vrock|glabrezu|marilith|barbed|bearded|chain|bone devil|horned|ice devil|erinyes|lemure|dretch|nalfeshnee|succubus|incubus|rakshasa|hell hound|nightmare/i, 'horned-skull'],
  [/angel|deva|planetar|solar\b|couatl/i, 'angel-wings'], [/fairy|sprite|pixie|dryad|satyr|nymph|hag|blink dog/i, 'fairy'], [/shrieker|myconid|fungus|violet fungus/i, 'mushroom'], [/shrub|tree|blight|treant|vine/i, 'carnivorous-plant'],
  [/ooze|jelly|pudding|cube|slime/i, 'transparent-slime'], [/aboleth|chuul|otyugh|gibbering|cloaker|mind flayer|beholder|tentacle/i, 'brain-tentacle'], [/bandit|thug|tough/i, 'bandit'], [/pirate|captain/i, 'pirate-captain'],
  [/knight|gladiator|veteran|warrior|soldier|guard\b|champion/i, 'black-knight-helm'], [/mage|archmage|apprentice|wizard|warlock/i, 'wizard-face'], [/priest|acolyte|cleric/i, 'sun-priest'], [/cultist|fanatic|assassin|spy|scout|noble|commoner/i, 'cultist'],
]
const BY_TYPE = { aberration: 'brain-tentacle', beast: 'wolf-head', celestial: 'angel-wings', construct: 'golem-head', dragon: 'dragon-head', elemental: 'rock-golem', fey: 'fairy', fiend: 'horned-skull', giant: 'giant', humanoid: 'cultist', monstrosity: 'hydra', ooze: 'transparent-slime', plant: 'carnivorous-plant', undead: 'skeleton' }
const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 }
const ABIL = { strength: 'STR', dexterity: 'DEX', constitution: 'CON', intelligence: 'INT', wisdom: 'WIS', charisma: 'CHA' }
const crText = (cr) => (cr === 0.125 ? '1/8' : cr === 0.25 ? '1/4' : cr === 0.5 ? '1/2' : String(cr))
const dice = (n, d, b) => (n && d ? `${n}${d.toLowerCase()}${b ? (b > 0 ? `+${b}` : `${b}`) : ''}` : b ? String(b) : null)
const ATTACK_TXT = /(Melee|Ranged|Melee or Ranged) (?:Weapon |Spell )?Attack(?: Roll)?:\s*\+(\d+)(?: to hit)?[^]*?(?:Hit:\s*)?\d+\s*\((\d+d\d+(?:\s*[+−-]\s*\d+)?)\)\s*([a-z]+) damage(?:[^.]*?plus \d+\s*\((\d+d\d+(?:\s*[+−-]\s*\d+)?)\)\s*([a-z]+) damage)?/i
const SAVE_OLD = /DC (\d+) (Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throw/i
const clean = (s) => s.replace(/\s/g, '').replace('−', '-')
/** text: true reads attacks and saves from the description when Open5e has no structured ones (older books). */
export function convert(r, { idPrefix = '', stripKey = /^[^_]+_/, text = false } = {}) {

  const attacks = []
  const saves = []
  let multi = null
  for (const a of r.actions || []) {
    if (a.action_type && a.action_type !== 'ACTION') continue
    if (/^Multiattack/i.test(a.name)) { const m = /makes (one|two|three|four|five|six)\b/i.exec(a.desc || ''); multi = m ? WORDS[m[1].toLowerCase()] : null; if (!multi && text) { const m2 = /\b(one|two|three|four|five|six)\b[^.]*?attacks/i.exec(a.desc || ''); multi = m2 ? WORDS[m2[1].toLowerCase()] : null } continue }
    for (const t of a.attacks || []) {
      const main = dice(t.damage_die_count, t.damage_die_type, t.damage_bonus)
      const extra = dice(t.extra_damage_die_count, t.extra_damage_die_type, t.extra_damage_bonus)
      const mainType = t.damage_type?.key || (main && t.extra_damage_type?.key && !extra ? t.extra_damage_type.key : null) || t.extra_damage_type?.key || ''
      attacks.push({ name: a.name, toHit: t.to_hit_mod, dice: main || extra, type: mainType, ...(main && extra && t.damage_type ? { extra: `${extra} ${t.extra_damage_type?.key || ''}`.trim() } : {}),
        ...(t.reach ? { reach: t.reach } : {}), ...(t.range ? { range: `${t.range}${t.long_range ? `/${t.long_range}` : ''}` } : {}) })
    }
    const s = /^(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) Saving Throw: DC (\d+)/.exec(a.desc || '')
    if (text && !(a.attacks || []).length) { const t = ATTACK_TXT.exec(a.desc || ''); if (t) { attacks.push({ name: a.name, toHit: +t[2], dice: clean(t[3]), type: t[4].toLowerCase(), ...(t[5] ? { extra: `${clean(t[5])} ${t[6].toLowerCase()}` } : {}) }); continue } }
    const so = text && !s && !(a.attacks || []).length ? SAVE_OLD.exec(a.desc || '') : null
    if (so) { const dm = /\d+ \((\d+d\d+(?: [+−-] \d+)?)\) ([a-z]+) damage/i.exec(a.desc); saves.push({ name: a.name, ability: ABIL[so[2].toLowerCase()], dc: +so[1], ...(dm ? { dice: clean(dm[1]), type: dm[2].toLowerCase() } : {}), ...(a.usage_limits?.type === 'RECHARGE_ON_ROLL' ? { recharge: a.usage_limits.param } : {}) }) }
    if (s && !(a.attacks || []).length) { const dm = /(\d+) \((\d+d\d+(?: [+−-] \d+)?)\) ([A-Z][a-z]+) damage/.exec(a.desc); saves.push({ name: a.name, ability: ABIL[s[1].toLowerCase()], dc: +s[2], ...(dm ? { dice: dm[2].replace(/ /g, '').replace('−', '-'), type: dm[3].toLowerCase() } : {}), ...(a.usage_limits?.type === 'RECHARGE_ON_ROLL' ? { recharge: a.usage_limits.param } : {}) }) }
  }
  const speed = Object.entries(r.speed || {}).filter(([k, v]) => k !== 'unit' && v).map(([k, v]) => (k === 'walk' ? `${v} ft.` : `${k} ${v} ft.`)).join(', ')
  return {
    id: idPrefix + r.key.replace(stripKey, ''), name: r.name, size: r.size?.name, type: r.type?.key, cr: crText(r.challenge_rating), xp: r.experience_points,
    ac: r.armor_class, hp: r.hit_points, hpDice: String(r.hit_dice || '').replace(/ /g, ''), init: r.initiative_bonus ?? r.modifiers?.dexterity ?? 0, speed,
    icon: `g.${(BY_NAME.find(([re]) => re.test(r.name)) || [null, BY_TYPE[r.type?.key] || 'cultist'])[1]}`,
    attacks: attacks.slice(0, 6), ...(saves.length ? { saves: saves.slice(0, 4) } : {}), ...(multi ? { multi } : {}),
  }
}
