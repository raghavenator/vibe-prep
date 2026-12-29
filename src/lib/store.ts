import { useSyncExternalStore } from 'react'
import { problems } from '../data/problems'
import { dayKey, type MuseSet, type SetProblem } from './muse'
import { LANGS, type Lang } from './runner'
import { elapsed, type Race, type Trials } from './trials'

export type Kind = 'block' | 'nit' | 'ask'
export interface Comment { id: string; line: number; kind: Kind; text: string }
export type Rating = 'solid' | 'shaky' | 'missed'
export interface Answer { text: string; done?: boolean; rating?: Rating; at: number }
export interface State {
  v: 1
  sets: Record<string, MuseSet & { at: number; raw?: string }>
  /** Every finished piece of work; each lights one window. Key: "2026-12-26|p|two-sum", "…|review", "…|q|0" */
  done: Record<string, number>
  /** Which of those were done somewhere else: a problem on LeetCode, the rest in the chat with Muse. */
  away?: Record<string, number>
  solves: Record<string, { at: number; lang: Lang; minutes?: number; away?: boolean }[]>
  code: Record<string, { text: string; at: number }>
  /** Code from the last solve, put aside so the problem starts fresh. Same keys as `code`. */
  past?: Record<string, { text: string; at: number }>
  reviews: Record<string, { comments: Comment[]; at: number }>
  answers: Record<string, Answer>
  feedback: Record<string, { text: string; at: number }>
  /** .NET cards: how well each one is known (0 to 5), and when it last moved. */
  learn: Record<string, { lv: number; at: number }>
  /** Best run of each game, with its score as it went along, so you can race it. */
  best: Record<string, Best>
  settings: { lang: Lang; voice?: string; device?: boolean; rate?: number; /** Off: keep showing old code on solved problems. */ fresh?: boolean; /** Problems start with a clock. */ trial?: boolean }
  /** Finished time trials for each problem. */
  trials: Trials
  race?: Race
}
export interface Best { score: number; at: number; trail: number[]; runs: { at: number; score: number }[] }
const KEY = 'vibe-prep'
const empty = (): State => ({ v: 1, sets: {}, done: {}, solves: {}, code: {}, reviews: {}, answers: {}, feedback: {}, learn: {}, best: {}, trials: {}, settings: { lang: 'python' } })

function read(): State {
  try { return { ...empty(), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { return empty() }
}
let state = read()
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((f) => f())
export let storageFailed = false

export function update(fn: (s: State) => void) {
  const next = structuredClone(state)
  fn(next)
  state = next
  try { localStorage.setItem(KEY, JSON.stringify(state)); storageFailed = false } catch { storageFailed = true }
  tell()
}
export const getState = () => state
export const useStore = () => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f) } }, getState)
// Two tabs open: keep them the same, so neither overwrites the other's work.
if (typeof window !== 'undefined') addEventListener('storage', (e) => { if (e.key === KEY) { state = read(); tell() } })

export const today = () => dayKey(new Date())
export const parseDay = (d: string) => { const [y, m, n] = d.split('-').map(Number); return new Date(y, m - 1, n, 12) }
export const showDay = (d: string, opts: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }) => parseDay(d).toLocaleDateString(undefined, opts)
const shift = (d: string, n: number) => { const x = parseDay(d); x.setDate(x.getDate() + n); return dayKey(x) }

export const REST_DAYS = [2, 5, 12, 30]
/** Days until a solved problem is worth another go; 0 or less = now. null = never solved. */
export function dueIn(s: State, slug: string): number | null {
  const list = s.solves[slug]
  if (!list?.length) return null
  const days = new Set(list.map((x) => dayKey(new Date(x.at)))).size
  const next = shift(dayKey(new Date(list.at(-1)!.at)), REST_DAYS[Math.min(days, REST_DAYS.length) - 1])
  return Math.round((+parseDay(next) - +parseDay(today())) / 864e5)
}

/** Three picks for a day with no message from Muse: problems due another look first, then new ones in list order. */
export function rotation(s: State): SetProblem[] {
  const solvedToday = (slug: string) => s.solves[slug]?.some((x) => dayKey(new Date(x.at)) === today())
  const rank = (slug: string) => { const d = dueIn(s, slug); return solvedToday(slug) ? -1000 : d === null ? 0.5 : d <= 0 ? d : 100 + d }
  return problems.map((p, i) => ({ p, r: rank(p.slug), i })).sort((a, b) => a.r - b.r || a.i - b.i).slice(0, 3).map(({ p }) => ({ slug: p.slug, title: p.title }))
}

export function streak(s: State): number {
  const days = new Set(Object.keys(s.done).map((k) => k.slice(0, 10)))
  let d = today(), n = 0
  if (!days.has(d)) d = shift(d, -1)
  while (days.has(d)) { n++; d = shift(d, -1) }
  return n
}

export const finish = (key: string, on = true) => update((s) => { if (on) s.done[key] ??= Date.now(); else delete s.done[key]; delete s.away?.[key] })
/** Marks work as done on LeetCode or in the chat with Muse, or takes that back. Work finished here is left alone. */
export const doneElsewhere = (keys: string[], on = true) => update((s) => markAway(s, keys, on))
export function markAway(s: State, keys: string[], on: boolean, at = Date.now()) {
  const away = (s.away ??= {})
  for (const key of keys) {
    if (on ? s.done[key] : !away[key]) continue
    const [day, kind, slug] = key.split('|')
    if (on) {
      s.done[key] = away[key] = at
      // A problem solved on LeetCode comes back for another go like any other.
      if (kind === 'p') (s.solves[slug] ??= []).push({ at: day === dayKey(new Date(at)) ? at : +parseDay(day), lang: s.settings.lang, away: true })
    } else {
      delete s.done[key]; delete away[key]
      if (kind !== 'p') continue
      s.solves[slug] = (s.solves[slug] ?? []).filter((x) => !(x.away && dayKey(new Date(x.at)) === day))
      if (!s.solves[slug].length) delete s.solves[slug]
    }
  }
}
export function recordSolve(slug: string, lang: Lang, minutes?: number) {
  update((s) => {
    ;(s.solves[slug] ??= []).push({ at: Date.now(), lang, minutes })
    s.done[`${today()}|p|${slug}`] ??= Date.now()
  })
}
/** Opening a problem: puts solved code aside, or brings it back if that is switched off. Newer unsolved work is never moved. */
export function setTable(s: State, slug: string, lang: Lang) {
  if (s.race?.slug === slug) return // mid-trial: the code on the table is the one being raced
  const key = `${slug}|${lang}`, code = s.code[key], past = (s.past ??= {})
  if (s.settings.fresh === false) {
    if (!code && past[key]) { s.code[key] = past[key]; delete past[key] }
    return
  }
  // A few minutes' grace: tidying up right after solving is still the solved code.
  const solved = Math.max(0, ...(s.solves[slug] ?? []).filter((x) => x.lang === lang && !x.away).map((x) => x.at))
  if (code && solved && code.at <= solved + 6e5) { past[key] = code; delete s.code[key] }
}
// ---- time trials ----
/** Clears the table and starts the clock. Whatever was written is put aside with any older code. */
export function beginRace(s: State, slug: string, lang: Lang, now = Date.now()) {
  const key = `${slug}|${lang}`, code = s.code[key], past = (s.past ??= {})
  if (code?.text.trim()) past[key] = { text: past[key] && past[key].text !== code.text ? `${code.text.trimEnd()}\n\n\n${past[key].text}` : code.text, at: now }
  delete s.code[key]
  s.race = { slug, lang, at: now, from: now, spent: 0, tries: 0, hints: 0 }
}
export const startRace = (slug: string, lang: Lang) => update((s) => beginRace(s, slug, lang))
export function pauseRace(slug: string) {
  if (state.race?.slug !== slug || state.race.from === null) return
  update((s) => { s.race!.spent = elapsed(s.race!); s.race!.from = null })
}
export const resumeRace = (slug: string) => update((s) => { if (s.race?.slug === slug && s.race.from === null) { s.race.from = Date.now(); s.settings.lang = s.race.lang } })
export const dropRace = () => update((s) => { const r = s.race; delete s.race; if (r) setTable(s, r.slug, r.lang) })
export const bumpRace = (slug: string, what: 'tries' | 'hints') => { if (state.race?.slug === slug) update((s) => { s.race![what]++ }) }
export const removeTrial = (slug: string, at: number) => update((s) => { s.trials[slug] = (s.trials[slug] ?? []).filter((t) => t.at !== at); if (!s.trials[slug].length) delete s.trials[slug] })

export function saveSet(set: MuseSet, raw: string) {
  update((s) => { s.sets[set.date] = { ...set, raw, at: Date.now() } })
}

// ---- backup ----
export const backup = () => JSON.stringify(state)
function mergeBest(a: State['best'], b: State['best'] = {}) {
  const out = { ...a }
  for (const [k, v] of Object.entries(b)) {
    const mine = out[k]
    const runs = [...new Map([...(mine?.runs ?? []), ...v.runs].map((x) => [x.at, x])).values()].sort((x, y) => x.at - y.at).slice(-20)
    out[k] = { ...(mine && mine.score >= v.score ? mine : v), runs }
  }
  return out
}
/** Combines two devices. Nothing is lost: finished work is added up, and for text the newer edit wins. */
export function merge(a: State, b: State): State {
  const newer = <T extends { at: number }>(x: Record<string, T>, y: Record<string, T> = {}) => {
    const out = { ...x }
    for (const [k, v] of Object.entries(y)) if (!out[k] || v.at > out[k].at) out[k] = v
    return out
  }
  const together = <T extends { at: number }>(x: Record<string, T[]>, y: Record<string, T[]> = {}) => {
    const out = { ...x }
    for (const [k, list] of Object.entries(y)) out[k] = [...new Map([...(out[k] ?? []), ...list].map((v) => [v.at, v])).values()].sort((p, q) => p.at - q.at)
    return out
  }
  return { ...a, done: { ...b.done, ...a.done }, away: { ...b.away, ...a.away }, solves: together(a.solves, b.solves), trials: together(a.trials, b.trials), sets: newer(a.sets, b.sets), code: newer(a.code, b.code), past: newer(a.past ?? {}, b.past), reviews: newer(a.reviews, b.reviews), answers: newer(a.answers, b.answers), feedback: newer(a.feedback, b.feedback), learn: newer(a.learn, b.learn), best: mergeBest(a.best, b.best) }
}
export function restore(text: string) {
  const other = JSON.parse(text)
  if (other?.v !== 1 || typeof other.done !== 'object') throw new Error('not a backup')
  const next = merge(state, { ...empty(), ...other })
  update((s) => { Object.assign(s, next) })
}

const KIND: Record<Kind, string> = { block: 'Blocking', nit: 'Nits', ask: 'Questions for the author' }
/** A tidy message to send back, so Muse can mark the work and reveal its answers. */
export function reportFor(s: State, day: string): string {
  const set = s.sets[day]
  const out = [`My answers for the ${showDay(day, { day: 'numeric', month: 'short' })} set.`]
  if (set?.problems.length) {
    out.push('\nLeetCode')
    set.problems.forEach((p, i) => {
      const solve = s.solves[p.slug]?.filter((x) => dayKey(new Date(x.at)) === day).at(-1)
      out.push(`${i + 1}. ${p.title}: ${solve?.away ? 'done on LeetCode' : solve ? `solved in ${LANGS[solve.lang]}${solve.minutes ? `, ${solve.minutes} min` : ''}` : s.done[`${day}|p|${p.slug}`] ? 'done' : 'not done yet'}`)
    })
  }
  const comments = s.reviews[day]?.comments ?? []
  if (set?.review) {
    out.push(`\nCode review: ${set.review.title}`)
    if (!comments.length) out.push(s.away?.[`${day}|review`] ? 'Done with you already.' : 'Not done yet.')
    for (const kind of ['block', 'nit', 'ask'] as Kind[]) {
      const list = comments.filter((c) => c.kind === kind)
      if (!list.length) continue
      out.push(`${KIND[kind]}:`)
      list.forEach((c) => out.push(`- ${c.line ? `Line ${c.line} (\`${(set.review!.code.split('\n')[c.line - 1] ?? '').trim()}\`): ` : ''}${c.text}`))
    }
  }
  if (set?.questions.length) {
    out.push('\n.NET questions')
    set.questions.forEach((q, i) => out.push(`${i + 1}. ${q}\nMy answer: ${s.answers[`${day}|${i}`]?.text.trim() || (s.away?.[`${day}|q|${i}`] ? 'done with you already' : 'not answered yet')}`))
  }
  out.push('\nPlease mark these: tell me what I got right, what I missed, and then reveal your answers.')
  return out.join('\n')
}
