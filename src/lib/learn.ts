import all from '../data/net.json'
import { play } from '../data/netplay'
import { dayKey } from './muse'
import { today, update, type State } from './store'

export interface Card { id: string; topic: string; q: string; plain: string; say: string; body: (string | { c: string })[] }
export const cards = all as Card[]
export const byId = new Map(cards.map((c) => [c.id, c]))
/** The 99 main questions. The rest are follow-ups, shown in their topic. */
export const main = cards.filter((c) => play[c.id])

export const TOPICS: { id: string; name: string; about: string }[] = [
  { id: 'csharp', name: 'C# language', about: 'Structs, records, delegates, generics' },
  { id: 'async', name: 'Async and threads', about: 'await, locks, tasks, deadlocks' },
  { id: 'aspnet', name: 'ASP.NET Core', about: 'Middleware, routing, status codes' },
  { id: 'ef', name: 'EF Core', about: 'Tracking, N+1, migrations' },
  { id: 'linq', name: 'LINQ and collections', about: 'Deferred queries, lists, sets' },
  { id: 'memory', name: 'Memory and GC', about: 'Heap, generations, Dispose' },
  { id: 'di', name: 'Dependency injection', about: 'Lifetimes and registration' },
  { id: 'errors', name: 'Exceptions', about: 'Catching, rethrowing, filters' },
  { id: 'dotnet', name: 'The .NET platform', about: 'CLR, JIT, assemblies' },
]
export const topicName = (id: string) => (id === 'all' ? 'All topics' : TOPICS.find((t) => t.id === id)?.name ?? id)
export const inTopic = (id: string) => (id === 'all' ? main : main.filter((c) => c.topic === id))

export const KNOWN = 3
const REST = [0, 1, 2, 4, 9, 21]
const DAY = 864e5
export const level = (s: State, id: string) => s.learn[id]?.lv ?? 0
export const known = (s: State, list: Card[]) => list.filter((c) => level(s, c.id) >= KNOWN).length
/** Seen before, and worth another look by now. */
export const isDue = (s: State, id: string, now = Date.now()) => { const x = s.learn[id]; return !!x && now - x.at >= REST[x.lv] * DAY * 0.8 }

/** Right answers climb one step, at most one a day once a card is known; a miss drops two. */
export function nextLevel(old: { lv: number; at: number } | undefined, right: boolean, now = Date.now()) {
  const lv = old?.lv ?? 0
  if (!right) return { lv: Math.max(0, lv - 2), at: now }
  if (old && lv >= KNOWN && dayKey(new Date(old.at)) === dayKey(new Date(now))) return old
  return { lv: Math.min(5, lv + 1), at: now }
}
export const mark = (id: string, right: boolean) => update((s) => { s.learn[id] = nextLevel(s.learn[id], right) })

export function shuffle<T>(list: T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
/** What to practise: due first, then shaky, then new, then the well known. */
export function pick(s: State, topic: string, n: number): Card[] {
  const rank = (c: Card) => { const x = s.learn[c.id]; return !x ? 2 : isDue(s, c.id) ? 0 : x.lv < KNOWN ? 1 : 3 }
  const list = shuffle(inTopic(topic)).sort((a, b) => rank(a) - rank(b))
  // Keep room for something new, so the same few cards don't come round for ever.
  const fresh = list.filter((c) => rank(c) === 2), rest = list.filter((c) => rank(c) !== 2)
  const chosen = [...rest.filter((c) => rank(c) < 2).slice(0, Math.ceil(n * 0.6)), ...fresh]
  return shuffle([...chosen, ...rest.filter((c) => !chosen.includes(c))].slice(0, n))
}

export type Game = 'quiz' | 'trap' | 'gaps' | 'match' | 'aloud'
export const GAMES: { id: Game; name: string; about: string; icon: string }[] = [
  { id: 'quiz', name: 'Quick quiz', about: 'Ten questions, four answers each. Faster answers score more.', icon: 'list' },
  { id: 'trap', name: 'True or trap', about: 'One minute. Is it true, or a classic interview trap?', icon: 'timer' },
  { id: 'gaps', name: 'Fill the gaps', about: 'Put the missing words back into the answer.', icon: 'chat' },
  { id: 'match', name: 'Match-up', about: 'Pair six questions with their answers against the clock.', icon: 'copy' },
  { id: 'aloud', name: 'Say it out loud', about: 'Answer like it\'s the interview. Key ideas light up as you hit them.', icon: 'mic' },
]
export const bestKey = (g: string, topic: string) => `${g}:${topic}`

export interface Outcome { score: number; before: number | null; record: boolean; runs: { at: number; score: number }[] }
export function saveRun(s: State, key: string, score: number, trail: number[], now = Date.now()): Outcome {
  const old = s.best[key], runs = [...(old?.runs ?? []), { at: now, score }].slice(-20)
  const record = !old || score > old.score
  s.best[key] = record ? { score, at: now, trail, runs } : { ...old, runs }
  return { score, before: old?.score ?? null, record, runs }
}
export function finishRun(game: Game, topic: string, score: number, trail: number[]): Outcome {
  let out!: Outcome
  update((s) => { out = saveRun(s, bestKey(game, topic), score, trail); if (score > 0) s.done[`${today()}|net|${game}-${topic}`] ??= Date.now() })
  return out
}

const NUMBERS: Record<string, string> = { zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5' }
export const squash = (t: string) => t.toLowerCase().replace(/&/g, ' and ').replace(/[a-z]+/g, (w) => NUMBERS[w] ?? w).replace(/i\/o/g, 'io').replace(/[^a-z0-9+]/g, '').replace(/ise(d|s)?/g, 'ize$1')
/** Which key ideas were said. Spacing, casing and number words don't matter: "db context" is DbContext. */
export const heard = (keys: string[], said: string) => { const t = squash(said); return keys.map((k) => t.includes(squash(k))) }

/** The answer line cut into text and gaps, in reading order. */
export function gaps(say: string, keys: string[]): (string | { gap: string })[] {
  let rest = say
  const out: (string | { gap: string })[] = []
  const spots = keys.map((k) => ({ k, i: say.toLowerCase().indexOf(k.toLowerCase()) })).filter((x) => x.i >= 0).sort((a, b) => a.i - b.i)
  let at = 0
  for (const { k, i } of spots) {
    if (i < at) continue
    out.push(rest.slice(0, i - at), { gap: say.slice(i, i + k.length) })
    rest = say.slice(i + k.length); at = i + k.length
  }
  return [...out, rest].filter((x) => x !== '')
}
