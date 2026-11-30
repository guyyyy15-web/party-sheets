// The DM's creatures (Guy, 2026-11-30): find any creature (the SRD, open books, the table's own), add it to the fight
// against the party or with it, and make your own villains and NPC allies: from nothing or by copying one and changing
// it, with quick changes (Elite, Tougher, Weaker, Minion). The table's own live on the server (creature-core.js).
import React, { useState, useEffect } from 'react'
import { Sheet, Stepper, signed, GameIcon } from './common.jsx'
import { MONSTERS } from '../content/monsters.js'
import { findCreatures, loadBooks, booksLoaded } from './bestiary.js'
import { cleanCreature, copyCreature, blankCreature, applyTemplate, TEMPLATES, ABIL } from '../creature-core.js'
import { ENEMY_ICONS, ENEMY_COLORS } from '../encounter-core.js'
import { rollDice } from '../dice.js'

// pictures to choose from: every creature picture the app carries
const PICS = [...new Set(MONSTERS.map((m) => m.icon))].sort()
const SRD = 'SRD 5.2'
const tagOf = (m) => m.book || SRD

/** One creature in a list: its picture, name, book and the numbers that matter. */
function CreatureLine({ m }) {
  return (
    <>
      <GameIcon id={m.icon} size={36} />
      <span className="grow"><b>{m.name}</b>{m.side === 'ally' && <span className="tag-ally">ally</span>}<small>{m.size} {m.type} · CR {m.cr} · AC {m.ac} · HP {m.hp} <span className="mon-book">{tagOf(m)}</span></small></span>
    </>
  )
}

/** Add creatures to the fight: search everything, or your own; against the party or with it. */
export function AddCreatures({ mine, onAdd, onClose, onEdit }) {
  const [side, setSide] = useState('enemy')
  const [g, setG] = useState({ name: '', count: 1, bonus: 0, each: false, icon: null, color: null, note: '', monster: null, hpMode: 'avg' })
  const [q, setQ] = useState('')
  const [, setLoaded] = useState(!!booksLoaded())
  const [bookErr, setBookErr] = useState(false)
  useEffect(() => { loadBooks().then(() => setLoaded(true)).catch(() => setBookErr(true)) }, [])
  const set = (patch) => setG({ ...g, ...patch })
  const m = g.monster
  const found = q.trim() ? findCreatures(q, mine).slice(0, 12) : []
  const pick = (x) => { setG({ ...g, monster: x, name: x.name, bonus: x.init }); if (x.side) setSide(x.side); setQ('') }
  const count = (booksLoaded()?.creatures.length || 0) + MONSTERS.length
  return (
    <Sheet title="Add creatures" onClose={onClose}>
      <div className="seg" role="group" aria-label="Side">
        {[['enemy', '⚔ Against us'], ['ally', '🛡 With us (ally)']].map(([k, l]) => <button key={k} aria-pressed={side === k} onClick={() => setSide(k)}>{l}</button>)}
      </div>
      <label className="field"><span>Find a creature <span className="muted small">({count.toLocaleString()} creatures{mine.length ? ` + ${mine.length} of yours` : ''})</span></span>
        <input className="input" type="search" value={q} placeholder="Goblin, dragon, lich, your villain…" onChange={(e) => setQ(e.target.value)} aria-label="Find a creature" autoComplete="off" /></label>
      {bookErr && <p className="muted small">The big library didn't load (offline?): the SRD and your own creatures are here.</p>}
      {found.length > 0 && (
        <ul className="mon-results" aria-label="Creatures">
          {found.map((x) => (
            <li key={x.id} className="mon-row">
              <button className="mon-pick" onClick={() => pick(x)}><CreatureLine m={x} /></button>
              <button className="btn small ghost mon-edit" onClick={() => onEdit(x.book === 'Yours' ? x : copyCreature(x, side), x.book !== 'Yours')} aria-label={x.book === 'Yours' ? `Change ${x.name}` : `Copy ${x.name} and change it`}>✎</button>
            </li>
          ))}
        </ul>
      )}
      {q.trim() && !found.length && <p className="muted small">No creature by that name. Make it yourself below, or type your own kind.</p>}
      {!q.trim() && !m && (
        <>
          <h3 className="sec">Your creatures <button className="btn ghost small edit-btn" onClick={() => onEdit(blankCreature(side), true)}>+ New</button></h3>
          {mine.length ? (
            <ul className="mon-results" aria-label="Your creatures">
              {mine.map((x) => <li key={x.id} className="mon-row"><button className="mon-pick" onClick={() => pick(x)}><CreatureLine m={x} /></button><button className="btn small ghost mon-edit" onClick={() => onEdit(x, false)} aria-label={`Change ${x.name}`}>✎</button></li>)}
            </ul>
          ) : <p className="muted small">Your villains and NPC allies live here, for this table. Make one from nothing (+ New), or find a creature and tap ✎ to copy it and change it.</p>}
        </>
      )}
      {m && <div className="mon-picked"><GameIcon id={m.icon} size={44} /><span className="grow"><b>{m.name}</b><small>CR {m.cr} · AC {m.ac} · HP {m.hp}{m.hpDice ? ` (${m.hpDice})` : ''} · initiative {signed(m.init)}{m.attacks[0] ? ` · ${m.attacks[0].name} ${signed(m.attacks[0].toHit)}` : ''}</small></span><button className="btn small ghost" onClick={() => set({ monster: null })} aria-label="Pick another">✕</button></div>}
      {m && m.hpDice && <div className="seg" role="group" aria-label="Hit points">{[['avg', `HP ${m.hp} each`], ['roll', `Roll ${m.hpDice} each`]].map(([k, l]) => <button key={k} aria-pressed={g.hpMode === k} onClick={() => set({ hpMode: k })}>{l}</button>)}</div>}
      <label className="field"><span>{m ? 'Name on the order' : 'Or your own kind'}</span><input className="input" value={g.name} maxLength={30} placeholder={side === 'ally' ? 'Guard captain, the hired sword…' : 'Soldier, Goblin, Officer…'} onChange={(e) => set({ name: e.target.value })} /></label>
      <div className="row"><span className="grow">How many</span><Stepper value={g.count} min={1} max={20} label="How many" onChange={(c) => set({ count: c })} /></div>
      <div className="row"><span className="grow">Initiative bonus</span><Stepper value={g.bonus} min={-5} max={15} label="Initiative bonus" onChange={(bonus) => set({ bonus })} /></div>
      {g.count > 1 && <label className="row toggle"><input type="checkbox" checked={g.each} onChange={(e) => set({ each: e.target.checked })} /><span>Roll initiative for each one (otherwise one roll for the group)</span></label>}
      <LookFields look={g} set={set} />
      <button className="btn primary wide" disabled={!g.name.trim()} onClick={() => onAdd({ ...g, monster: null, name: g.name.trim(), side, ...(m ? { monster: m.id, pic: m.icon, hp: m.hp, hpEach: g.hpMode === 'roll' && m.hpDice ? () => Math.max(1, rollDice(m.hpDice).total) : null } : {}) })}>
        Add {g.count > 1 ? `${g.count} × ` : ''}{g.name.trim() || (side === 'ally' ? 'allies' : 'enemies')}{side === 'ally' ? ' (with us)' : ''}
      </button>
      <p className="muted small">{side === 'ally' ? 'Allies fight with the party: players see their HP; you roll their attacks against enemies.' : 'They join the order at once, mid-fight too. Only you see their HP and stat block.'}</p>
      <p className="muted small credits">Creatures: SRD 5.2 (Wizards of the Coast, CC BY 4.0); Black Flag SRD (Kobold Press, CC BY 4.0); Tome of Beasts 1 (2023) and 2, Creature Codex (Kobold Press) and Monstrous Menagerie (EN Publishing) under the <a href="./ogl.html" target="_blank" rel="noopener">Open Game License 1.0a</a>. Numbers only.</p>
    </Sheet>
  )
}

/** An enemy's look: an emoji, a color, a short note everyone sees. */
export function LookFields({ look, set }) {
  return (
    <div className="look-pick">
      <span className="field-label">Icon</span>
      <div className="e-icons" role="group" aria-label="Icon">
        <button className={`e-icon-btn ${!look.icon ? 'on' : ''}`} aria-pressed={!look.icon} onClick={() => set({ icon: null })} aria-label="No icon">–</button>
        {ENEMY_ICONS.map((i) => <button key={i} className={`e-icon-btn ${look.icon === i ? 'on' : ''}`} aria-pressed={look.icon === i} aria-label={`Icon ${i}`} onClick={() => set({ icon: i })}>{i}</button>)}
      </div>
      <span className="field-label">Color</span>
      <div className="e-colors" role="group" aria-label="Color">
        <button className={`e-color none ${!look.color ? 'on' : ''}`} aria-pressed={!look.color} onClick={() => set({ color: null })} aria-label="No color">–</button>
        {ENEMY_COLORS.map((c) => <button key={c} className={`e-color ec-${c} ${look.color === c ? 'on' : ''}`} aria-pressed={look.color === c} aria-label={`Color ${c}`} onClick={() => set({ color: c })} />)}
      </div>
      <label className="field"><span>Note (everyone sees it)</span><input className="input" value={look.note || ''} maxLength={40} placeholder="red cloak, the boss, on the roof…" onChange={(e) => set({ note: e.target.value })} /></label>
    </div>
  )
}

const numIn = (v, set, label, w = 'n3') => <input className={`input ${w}`} inputMode="numeric" value={v} onChange={(e) => set(e.target.value.replace(/[^\d-]/g, '').slice(0, 4))} aria-label={label} />

/** Make or change one of your creatures: every number, its attacks and special moves, and quick changes. */
export function CreatureEditor({ creature, isNew, onSave, onDelete, onClose }) {
  const [c, setC] = useState(() => ({ ...creature, attacks: creature.attacks.map((a) => ({ ...a })), saves: (creature.saves || []).map((s) => ({ ...s })) }))
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const [pics, setPics] = useState(false)
  const set = (patch) => setC({ ...c, ...patch })
  const setAt = (i, patch) => set({ attacks: c.attacks.map((a, j) => (j === i ? { ...a, ...patch } : a)) })
  const setSv = (i, patch) => set({ saves: c.saves.map((s, j) => (j === i ? { ...s, ...patch } : s)) })
  const clean = cleanCreature(c)
  const save = async () => { setBusy(true); setErr(null); try { await onSave({ ...clean, id: c.id }) } catch (e) { setErr(e.status === 0 ? 'Offline: not saved.' : e.message) } finally { setBusy(false) } }
  const quick = (k) => { const t = applyTemplate(cleanCreature(c), k); setC({ ...c, ...t, id: c.id, name: c.name }) }
  return (
    <Sheet title={isNew ? 'New creature' : `Change ${creature.name}`} onClose={onClose}>
      {c.from && <p className="muted small">Copied from {c.from}. Change anything: it becomes yours, for this table.</p>}
      <div className="row ce-head">
        <button className="ce-pic" onClick={() => setPics(!pics)} aria-label="Change the picture" aria-expanded={pics}><GameIcon id={c.icon} size={52} /></button>
        <label className="field grow"><span>Name</span><input className="input" value={c.name} maxLength={40} onChange={(e) => set({ name: e.target.value })} aria-label="Name" /></label>
      </div>
      {pics && <div className="ce-pics" role="group" aria-label="Picture">{PICS.map((p) => <button key={p} className={c.icon === p ? 'on' : ''} aria-pressed={c.icon === p} onClick={() => { set({ icon: p }); setPics(false) }} aria-label={p.slice(2).replace(/-/g, ' ')}><GameIcon id={p} size={30} /></button>)}</div>}
      <div className="seg" role="group" aria-label="Side">
        {[['enemy', '⚔ Enemy'], ['ally', '🛡 Ally (fights with us)']].map(([k, l]) => <button key={k} aria-pressed={c.side === k} onClick={() => set({ side: k })}>{l}</button>)}
      </div>
      <div className="ce-grid">
        <label><span>AC</span>{numIn(c.ac, (v) => set({ ac: v }), 'Armor Class')}</label>
        <label><span>HP</span>{numIn(c.hp, (v) => set({ hp: v }), 'Hit points')}</label>
        <label><span>HP dice</span><input className="input n6" value={c.hpDice || ''} placeholder="4d8+4" onChange={(e) => set({ hpDice: e.target.value.slice(0, 12) })} aria-label="Hit dice" /></label>
        <label><span>Initiative</span>{numIn(c.init, (v) => set({ init: v }), 'Initiative bonus')}</label>
        <label><span>CR</span><input className="input n3" value={c.cr} onChange={(e) => set({ cr: e.target.value.slice(0, 4) })} aria-label="Challenge rating" /></label>
        <label><span>Attacks a turn</span>{numIn(c.multi || 1, (v) => set({ multi: v }), 'Attacks a turn')}</label>
      </div>
      <label className="field"><span>Speed</span><input className="input" value={c.speed} maxLength={60} onChange={(e) => set({ speed: e.target.value })} aria-label="Speed" /></label>
      <div className="ce-grid two">
        <label><span>Size</span><input className="input" value={c.size} maxLength={12} onChange={(e) => set({ size: e.target.value })} aria-label="Size" /></label>
        <label><span>Type</span><input className="input" value={c.type} maxLength={20} onChange={(e) => set({ type: e.target.value })} aria-label="Type" /></label>
      </div>

      <h3 className="sec">Attacks</h3>
      {c.attacks.map((a, i) => (
        <div key={i} className="ce-attack">
          <input className="input grow" value={a.name} maxLength={30} placeholder="Name" onChange={(e) => setAt(i, { name: e.target.value })} aria-label={`Attack ${i + 1} name`} />
          <label><span>to hit</span>{numIn(a.toHit, (v) => setAt(i, { toHit: v }), `Attack ${i + 1} to hit`)}</label>
          <label><span>damage</span><input className="input n6" value={a.dice} placeholder="1d8+2" onChange={(e) => setAt(i, { dice: e.target.value.slice(0, 10) })} aria-label={`Attack ${i + 1} damage dice`} /></label>
          <label><span>type</span><input className="input n6" value={a.type} placeholder="slashing" onChange={(e) => setAt(i, { type: e.target.value.slice(0, 20) })} aria-label={`Attack ${i + 1} damage type`} /></label>
          <button className="icon-btn" onClick={() => set({ attacks: c.attacks.filter((_, j) => j !== i) })} aria-label={`Remove attack ${a.name || i + 1}`}>✕</button>
        </div>
      ))}
      {c.attacks.length < 8 && <button className="btn ghost small" onClick={() => set({ attacks: [...c.attacks, { name: '', toHit: 3, dice: '1d6+1', type: 'slashing' }] })}>+ Attack</button>}

      <h3 className="sec">Special moves <span className="muted small">a save against a DC: breath, spells, roars</span></h3>
      {c.saves.map((s, i) => (
        <div key={i} className="ce-attack">
          <input className="input grow" value={s.name} maxLength={40} placeholder="Name" onChange={(e) => setSv(i, { name: e.target.value })} aria-label={`Special ${i + 1} name`} />
          <label><span>save</span><select className="input" value={s.ability} onChange={(e) => setSv(i, { ability: e.target.value })} aria-label={`Special ${i + 1} save`}>{ABIL.map((a) => <option key={a}>{a}</option>)}</select></label>
          <label><span>DC</span>{numIn(s.dc, (v) => setSv(i, { dc: v }), `Special ${i + 1} DC`)}</label>
          <label><span>damage</span><input className="input n6" value={s.dice || ''} placeholder="8d6" onChange={(e) => setSv(i, { dice: e.target.value.slice(0, 10) })} aria-label={`Special ${i + 1} damage dice`} /></label>
          <label><span>type</span><input className="input n6" value={s.type || ''} placeholder="fire" onChange={(e) => setSv(i, { type: e.target.value.slice(0, 20) })} aria-label={`Special ${i + 1} damage type`} /></label>
          <button className="icon-btn" onClick={() => set({ saves: c.saves.filter((_, j) => j !== i) })} aria-label={`Remove ${s.name || `special ${i + 1}`}`}>✕</button>
        </div>
      ))}
      {c.saves.length < 6 && <button className="btn ghost small" onClick={() => set({ saves: [...c.saves, { name: '', ability: 'DEX', dc: 13, dice: '', type: '' }] })}>+ Special move</button>}

      <label className="field"><span>Resists, immune, weak to</span><input className="input" value={c.resist || ''} maxLength={80} placeholder="fire, poison; weak to radiant" onChange={(e) => set({ resist: e.target.value })} /></label>
      <label className="field"><span>Notes (only you see them)</span><textarea className="input" rows={3} value={c.notes || ''} maxLength={400} placeholder="Tactics, a weak spot, what it says…" onChange={(e) => set({ notes: e.target.value })} /></label>

      <h3 className="sec">Quick changes</h3>
      <div className="ce-quick">{Object.entries(TEMPLATES).map(([k, t]) => <button key={k} className="btn ghost small" onClick={() => quick(k)}><b>{t.label}</b><small>{t.what}</small></button>)}</div>

      {err && <p className="warn-line" role="status">{err}</p>}
      {!clean && <p className="muted small">Give it a name to save it.</p>}
      <button className="btn primary wide" disabled={!clean || busy} onClick={save}>{busy ? 'Saving…' : isNew ? 'Save to your creatures' : 'Save changes'}</button>
      {!isNew && onDelete && <button className="btn ghost wide danger-text" onClick={() => { if (confirm(`Delete ${creature.name} from your creatures? Ones already in a fight stay.`)) onDelete(creature.id) }}>Delete {creature.name}</button>}
      <p className="muted small">Saved for this table: the DM and the Initiative link see it.</p>
    </Sheet>
  )
}
