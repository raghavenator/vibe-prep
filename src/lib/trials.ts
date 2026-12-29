import { problems } from '../data/problems'
import type { Problem } from '../data/types'
import type { Lang } from './runner'

/** One finished time trial. `ms` stops when the winning hand-in is pressed, so slow test runs don't count. */
export interface Trial { at: number; ms: number; lang: Lang; tries: number; hints: number }
/** The trial being run now. `from` is null while it's paused; `spent` is what was on the clock before that. */
export interface Race { slug: string; lang: Lang; at: number; from: number | null; spent: number; tries: number; hints: number }
export type Trials = Record<string, Trial[]>

const MIN = 60000
/** What to aim for before there's a time of your own to beat. */
export const aimFor = (p: Problem) => (p.difficulty === 'Easy' ? 10 : p.difficulty === 'Medium' ? 20 : 35) * MIN
export const elapsed = (r: Race, now = Date.now()) => r.spent + (r.from === null ? 0 : Math.max(0, now - r.from))
export const bestOf = (list: Trial[] = []) => (list.length ? Math.min(...list.map((t) => t.ms)) : null)
export function clock(ms: number): string {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), two = (n: number) => String(n).padStart(2, '0')
  return h ? `${h}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`
}
/** "1 min 12 s" */
export function spell(ms: number): string {
  const s = Math.floor(ms / 1000), m = Math.floor(s / 60)
  return s < 60 ? `${s} s` : m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : s % 60 ? `${m} min ${s % 60} s` : `${m} min`
}

export type Entry = Trial & { p: Problem; /** Share of the aim time, in percent. */ pct: number; /** Beat every earlier time on this problem. */ record: boolean }
export function stats(trials: Trials) {
  const all: Entry[] = []
  const raced = problems.flatMap((p) => {
    const list = [...(trials[p.slug] ?? [])].sort((a, b) => a.at - b.at)
    if (!list.length) return []
    let top = Infinity
    for (const t of list) { all.push({ ...t, p, pct: (t.ms / aimFor(p)) * 100, record: top < Infinity && t.ms < top }); top = Math.min(top, t.ms) }
    return [{ p, list, first: list[0].ms, best: top, last: list.at(-1)!.at }]
  })
  all.sort((a, b) => a.at - b.at)
  const mean = (n: number[]) => n.reduce((x, y) => x + y, 0) / n.length
  const topics = [...new Set(all.map((e) => e.p.topic))].map((topic) => { const of = all.filter((e) => e.p.topic === topic); return { topic, pct: mean(of.map((e) => e.pct)), n: of.length } }).sort((a, b) => b.pct - a.pct)
  return {
    all, raced, topics,
    /** Average of each trial and up to four before it. */
    trend: all.map((_, i) => mean(all.slice(Math.max(0, i - 4), i + 1).map((e) => e.pct))),
    records: all.filter((e) => e.record).length,
    clean: all.filter((e) => e.tries === 1 && !e.hints).length,
    underAim: all.filter((e) => e.pct <= 100).length,
    saved: raced.reduce((n, r) => n + r.first - r.best, 0),
  }
}

/** Round numbers for an axis that starts at 0, at most five steps. */
export function ticks(max: number, steps: number[]): number[] {
  const step = steps.find((s) => max / s <= 5) ?? Math.ceil(max / 5 / steps.at(-1)!) * steps.at(-1)!
  return Array.from({ length: Math.max(1, Math.ceil(max / step)) + 1 }, (_, i) => i * step)
}
export const TIME_STEPS = [5, 15, 30, 60, 120, 300, 600, 900, 1800, 3600].map((s) => s * 1000)
export const PCT_STEPS = [10, 25, 50, 100, 200, 500]
