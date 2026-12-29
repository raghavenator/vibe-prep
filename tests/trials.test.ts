import { expect, it } from 'vitest'
import { beginRace, merge, setTable, type State } from '../src/lib/store'
import { bestOf, clock, elapsed, spell, stats, ticks, TIME_STEPS, type Trial } from '../src/lib/trials'

const t = (at: number, min: number, tries = 1, hints = 0): Trial => ({ at, ms: min * 60000, lang: 'python', tries, hints })
const blank = (): State => ({ v: 1, sets: {}, done: {}, solves: {}, code: {}, reviews: {}, answers: {}, feedback: {}, learn: {}, best: {}, trials: {}, settings: { lang: 'python' } })

it('reads out times', () => {
  expect([0, 59999, 252000, 3723000].map(clock)).toEqual(['0:00', '0:59', '4:12', '1:02:03'])
  expect([9000, 60000, 72000, 3720000].map(spell)).toEqual(['9 s', '1 min', '1 min 12 s', '1 h 2 min'])
  expect(elapsed({ slug: 'x', lang: 'python', at: 0, from: 1000, spent: 500, tries: 0, hints: 0 }, 3000)).toBe(2500)
  expect(elapsed({ slug: 'x', lang: 'python', at: 0, from: null, spent: 500, tries: 0, hints: 0 }, 3000)).toBe(500)
})

it('adds up the stats', () => {
  const st = stats({ 'two-sum': [t(1, 8), t(3, 5, 2), t(5, 6)], 'coin-change': [t(2, 30, 1, 1)], gone: [t(9, 1)] })
  expect(st.all.map((e) => e.at)).toEqual([1, 2, 3, 5])
  expect([st.records, st.clean, st.underAim, st.saved]).toEqual([1, 2, 3, 180000])
  expect(st.all.map((e) => e.pct)).toEqual([80, 150, 50, 60])
  expect(st.trend).toEqual([80, 115, 280 / 3, 85])
  expect(bestOf([])).toBeNull()
})

it('picks round axis steps that cover the data', () => {
  for (const max of [1, 4000, 61000, 600000, 2.5e6, 4e7]) { const a = ticks(max, TIME_STEPS); expect(a.at(-1)).toBeGreaterThanOrEqual(max); expect(a.length).toBeLessThanOrEqual(7) }
})

it('puts written code away at the start, and never loses or returns it mid-trial', () => {
  const s = blank()
  s.settings.fresh = false
  s.code['two-sum|python'] = { text: 'new', at: 2 }; s.past = { 'two-sum|python': { text: 'old', at: 1 } }
  beginRace(s, 'two-sum', 'python', 10)
  expect(s.code['two-sum|python']).toBeUndefined()
  expect(s.past['two-sum|python'].text).toBe('new\n\n\nold')
  setTable(s, 'two-sum', 'python')
  expect(s.code['two-sum|python']).toBeUndefined()
})

it('combines trials from two devices', () => {
  const a = blank(), b = blank()
  a.trials = { 'two-sum': [t(1, 8), t(3, 5)] }; b.trials = { 'two-sum': [t(1, 8), t(2, 6)], 'coin-change': [t(4, 9)] }
  const m = merge(a, b)
  expect(m.trials['two-sum'].map((x) => x.at)).toEqual([1, 2, 3]); expect(m.trials['coin-change']).toHaveLength(1)
  expect(merge(a, { ...b, trials: undefined } as unknown as State).trials).toEqual(a.trials)
})
