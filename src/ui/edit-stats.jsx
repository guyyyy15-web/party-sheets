// Change ability scores and skill proficiencies after the hero is made (Guy, 2026-11-30).
// Only choices are stored: the base scores (ch.scores), the player's own change per ability (ch.scoreBonus) and
// skill edits (ch.skillEdits { id: 'none' | 'prof' | 'expertise' }); derive() does the rest and keeps the sources.
import React from 'react'
import { ABILITIES, ABILITY_NAMES } from '../content/basics.js'
import { Sheet, Stepper, signed } from './common.jsx'

export function ScoresEditor({ ch, setCh, d, onClose }) {
  const bonus = ch.scoreBonus || {}
  const setBase = (a, v) => setCh({ ...ch, scores: { ...ch.scores, [a]: v } })
  const setBonus = (a, v) => { const next = { ...bonus, [a]: v }; if (!v) delete next[a]; setCh({ ...ch, scoreBonus: next }) }
  return (
    <Sheet title="Change ability scores" onClose={onClose}>
      <p className="muted small">Base is the score you rolled or bought. Other is anything else: an item, a blessing, the DM's call. Background and level-up bonuses are added by themselves.</p>
      <ul className="edit-scores">
        {ABILITIES.map((a) => {
          const s = d.scores[a], other = bonus[a] || 0, auto = s.total - s.base - other
          return (
            <li key={a}>
              <div className="es-name"><b>{ABILITY_NAMES[a]}</b><span className="muted small">{auto ? `${signed(auto)} from background and levels` : ' '}</span></div>
              <label className="es-part"><span>Base</span><Stepper value={ch.scores[a] || 10} min={1} max={20} onChange={(v) => setBase(a, v)} label={`${a} base`} /></label>
              <label className="es-part"><span>Other</span><Stepper value={other} min={-10} max={10} onChange={(v) => setBonus(a, v)} label={`${a} other`} /></label>
              <div className="es-total" aria-label={`${a} total ${s.total}, modifier ${signed(d.mod[a])}`}><b className="mono">{s.total}</b><span className="mono">{signed(d.mod[a])}</span></div>
            </li>
          )
        })}
      </ul>
      <button className="btn primary wide" onClick={onClose}>Done</button>
    </Sheet>
  )
}

const LEVELS = [['none', '—', 'not proficient'], ['prof', '●', 'proficient'], ['expertise', '●●', 'expertise']]

export function SkillsEditor({ ch, setCh, d, onClose }) {
  const edits = ch.skillEdits || {}
  const set = (id, v) => setCh({ ...ch, skillEdits: { ...edits, [id]: v } })
  const changed = Object.keys(edits).length > 0
  return (
    <Sheet title="Change skills" onClose={onClose}>
      <p className="muted small">● proficient (adds your proficiency bonus, +{d.prof}), ●● expertise (twice that). Your changes win over class and background.</p>
      <ul className="edit-skills">
        {d.skills.map((s) => {
          const now = s.expertise ? 'expertise' : s.prof ? 'prof' : 'none'
          const from = s.sources.filter((x) => x !== 'Added by you')
          return (
            <li key={s.id}>
              <div className="grow"><b>{s.name}</b> <small className="muted">{s.ability}</small>
                <div className="muted small">{edits[s.id] ? 'Changed by you' : from.length ? from.join(', ') : ' '}</div></div>
              <b className="mono sk-total">{signed(s.value)}</b>
              <div className="seg tight" role="group" aria-label={s.name}>
                {LEVELS.map(([k, l, words]) => <button key={k} aria-pressed={now === k} aria-label={`${s.name}: ${words}`} onClick={() => set(s.id, k)}>{l}</button>)}
              </div>
            </li>
          )
        })}
      </ul>
      {changed && <button className="btn ghost wide" onClick={() => setCh({ ...ch, skillEdits: {} })}>Undo my changes</button>}
      <button className="btn primary wide" onClick={onClose}>Done</button>
    </Sheet>
  )
}
