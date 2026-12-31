import { describe, expect, it } from 'vitest'
import cards from '../src/data/net.json'
import { play } from '../src/data/netplay'

describe('.NET cards', () => {
  it('has every question from the list', () => {
    expect(cards.filter((c) => c.id.startsWith('q')).map((c) => c.id)).toEqual(Array.from({ length: 99 }, (_, i) => `q${i + 1}`))
    expect(cards.filter((c) => c.id.startsWith('f'))).toHaveLength(43)
    expect(cards.every((c) => c.q && c.plain && c.say)).toBe(true)
    expect(JSON.stringify(cards)).not.toMatch(/raghav/i)
  })
  it('has game material for each of the 99', () => {
    expect(Object.keys(play)).toHaveLength(99)
    for (const [id, p] of Object.entries(play)) {
      const say = cards.find((c) => c.id === id)!.say.toLowerCase()
      expect(new Set([p.right, ...p.wrong]).size, id).toBe(4)
      expect(p.keys.filter((k) => !say.includes(k.toLowerCase())), id).toEqual([])
      expect(p.pic, id).toMatch(/ = | -> /)
    }
  })
  it('does not give the answer away by length', () => {
    const longest = Object.values(play).filter((p) => p.wrong.every((w) => w.length < p.right.length)).length
    expect(longest).toBeLessThan(60)
  })
})

import { gaps, heard, nextLevel, saveRun } from '../src/lib/learn'
import { setTable, markAway, merge, reportFor, type State } from '../src/lib/store'
import { existsSync } from 'node:fs'
import { clipName, sayable, sentences } from '../src/lib/say'

const blank = (): State => ({ v: 1, sets: {}, done: {}, solves: {}, code: {}, reviews: {}, answers: {}, feedback: {}, learn: {}, best: {}, trials: {}, settings: { lang: 'python' } })
describe('learning', () => {
  const day = 864e5, t0 = new Date(2026, 11, 26, 12).getTime()
  it('lights a window after three right answers, then climbs once a day', () => {
    let x = nextLevel(undefined, true, t0); x = nextLevel(x, true, t0 + 1); x = nextLevel(x, true, t0 + 2)
    expect(x.lv).toBe(3)
    expect(nextLevel(x, true, t0 + 3).lv).toBe(3)
    expect(nextLevel(x, true, t0 + day).lv).toBe(4)
    expect(nextLevel(x, false, t0 + day).lv).toBe(1)
  })
  it('keeps the best run to race against, and remembers the others', () => {
    const s = blank()
    expect(saveRun(s, 'quiz:all', 300, [100, 300], 1)).toMatchObject({ before: null, record: true })
    expect(saveRun(s, 'quiz:all', 200, [200, 200], 2)).toMatchObject({ before: 300, record: false })
    expect(s.best['quiz:all']).toMatchObject({ score: 300, trail: [100, 300] })
    const phone = blank(); saveRun(phone, 'quiz:all', 500, [500], 3)
    expect(merge(s, phone).best['quiz:all']).toMatchObject({ score: 500, trail: [500], runs: [{ score: 300 }, { score: 200 }, { score: 500 }] })
  })
  it('hears key ideas however the microphone spells them', () => {
    expect(heard(['DbContext', 'Gen 0', 'I/O', 'own copy'], 'the db context starts in gen zero and does IO')).toEqual([true, true, true, false])
  })
  it('makes gaps that rebuild the answer exactly', () => {
    for (const c of cards.filter((x) => play[x.id])) {
      const parts = gaps(c.say, play[c.id].keys)
      expect(parts.map((p) => (typeof p === 'string' ? p : p.gap)).join('')).toBe(c.say)
      expect(parts.filter((p) => typeof p !== 'string').length, c.id).toBeGreaterThanOrEqual(3)
    }
  })
  it('reads code the way people say it', () => {
    expect(sayable('In C#, `List<int>` and .Result')).toBe('In C sharp, List of int and dot Result')
    expect(sayable('N+1 in ASP.NET Core - db.Users.ToList()')).toBe('N plus one in A S P dot net Core, db dot Users dot To List')
    for (const c of cards) expect(sentences(c.say).join(' ').replace(/\s/g, ''), c.id).toBe(c.say.replace(/\s/g, ''))
  })
})

it('has a recording for every question and short answer', () => {
  for (const c of cards) for (const t of [c.q, ...sentences(c.q), ...sentences(c.say)]) expect(existsSync(`public/voice/${clipName(t)}.mp3`), `${c.id}: run scripts/voice.mjs`).toBe(true)
})

describe('done elsewhere', () => {
  const at = new Date(2026, 11, 26, 9).getTime(), d = '2026-12-26'
  const set = { date: d, problems: [{ slug: 'two-sum', title: 'Two Sum' }], review: { title: 'Add X', brief: '', code: 'a', outro: '' }, questions: ['Why?', 'How?'], at }
  it('lights windows, schedules the problem again, and can be undone', () => {
    const s = blank(), keys = [`${d}|p|two-sum`, `${d}|review`, `${d}|q|0`]
    s.done[`${d}|q|0`] = 5 // answered in the app
    markAway(s, keys, true, at)
    expect(Object.keys(s.done)).toHaveLength(3)
    expect(s.solves['two-sum']).toEqual([{ at, lang: 'python', away: true }])
    s.sets[d] = set
    const r = reportFor(s, d)
    expect(r).toContain('Two Sum: done on LeetCode'); expect(r).toContain('Done with you already.')
    s.solves['two-sum'].unshift({ at: at - 1, lang: 'python' }) // a real solve the same day
    markAway(s, keys, false, at)
    expect(s.done).toEqual({ [`${d}|q|0`]: 5 }); expect(s.away).toEqual({})
    expect(s.solves['two-sum']).toEqual([{ at: at - 1, lang: 'python' }])
  })
})

describe('starting a solved problem fresh', () => {
  const k = 'two-sum|python', old = { text: 'solved it', at: 1000 }
  const s0 = () => { const s = blank(); s.code[k] = { ...old }; s.solves['two-sum'] = [{ at: 2000, lang: 'python' }]; return s }
  it('puts solved code aside and brings it back when switched off', () => {
    const s = s0(); setTable(s, 'two-sum', 'python')
    expect(s.code[k]).toBeUndefined(); expect(s.past![k]).toEqual(old)
    setTable(s, 'two-sum', 'python'); expect(s.past![k]).toEqual(old)
    s.settings.fresh = false; setTable(s, 'two-sum', 'python')
    expect(s.code[k]).toEqual(old); expect(s.past![k]).toBeUndefined()
  })
  it('leaves unsolved and newer work alone', () => {
    const s = s0(); s.code[k].at = 2000 + 7e5; setTable(s, 'two-sum', 'python'); expect(s.code[k].text).toBe('solved it')
    const t = s0(); t.solves = {}; setTable(t, 'two-sum', 'python'); expect(t.code[k]).toEqual(old)
    const u = s0(); u.solves['two-sum'][0].away = true; setTable(u, 'two-sum', 'python'); expect(u.code[k]).toEqual(old)
  })
})

import { newYear } from '../src/ui/NewYear'
it('dresses up for New Year week only, and counts down', () => {
  expect(newYear(new Date(2026, 11, 25))).toBeNull()
  expect(newYear(new Date(2026, 11, 26))).toEqual({ year: 2027, days: 6 })
  expect(newYear(new Date(2026, 11, 31, 23))).toEqual({ year: 2027, days: 1 })
  expect(newYear(new Date(2027, 0, 1))).toEqual({ year: 2027, days: 0 })
  expect(newYear(new Date(2027, 0, 6))).toBeNull()
})

import { january } from '../src/ui/January'
it('holds the January games from the 1st to the 31st, and not a minute before', () => {
  expect(january(new Date(2026, 11, 31, 23, 59, 59))).toBeNull()
  expect(january(new Date(2027, 0, 1))).toEqual({ day: 1 })
  expect(january(new Date(2027, 0, 31, 23, 59))).toEqual({ day: 31 })
  expect(january(new Date(2027, 1, 1))).toBeNull()
})
