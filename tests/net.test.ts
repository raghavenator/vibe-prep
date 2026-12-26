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
import { merge, type State } from '../src/lib/store'
import { sayable, sentences } from '../src/lib/voice'

const blank = (): State => ({ v: 1, sets: {}, done: {}, solves: {}, code: {}, reviews: {}, answers: {}, feedback: {}, learn: {}, best: {}, settings: { lang: 'python' } })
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
