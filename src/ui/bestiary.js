// Every creature the DM can put in a fight: the SRD (in the app), the open books (bestiary.json, loaded the first
// time the DM searches, then kept by the service worker) and the table's own creatures (the server's library).
import { MONSTERS, monsterById } from '../content/monsters.js'

let books = null, loading = null
/** The open books' creatures (≈2100), loaded once. */
export function loadBooks() {
  if (books) return Promise.resolve(books)
  loading ||= fetch('./bestiary.json').then((r) => (r.ok ? r.json() : Promise.reject(new Error('no bestiary')))).then((j) => { books = j; return j }).catch((e) => { loading = null; throw e })
  return loading
}
export const booksLoaded = () => books
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/** Creatures by name across the table's own, the SRD and the books: starts-with first, then contains. */
export function findCreatures(q, mine = [], { srd = true, book = true } = {}) {
  const t = norm(q.trim())
  if (!t) return []
  const pool = [...mine.map((m) => ({ ...m, book: 'Yours' })), ...(srd ? MONSTERS : []), ...(book && books ? books.creatures : [])]
  const starts = [], has = []
  for (const m of pool) { const n = norm(m.name); if (n.startsWith(t)) starts.push(m); else if (n.includes(t)) has.push(m) }
  return [...starts, ...has]
}

/** A creature by its id: SRD, the table's own (`my.…`) or a book's (when loaded). */
export function creatureById(id, mine = []) {
  if (!id) return null
  if (id.startsWith('my.')) return mine.find((m) => m.id === id) || null
  return monsterById(id) || books?.creatures.find((m) => m.id === id) || null
}
export const bookName = (short) => books?.books?.[short]?.name || short
