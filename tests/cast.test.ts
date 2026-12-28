import { expect, it } from 'vitest'
import { CUES, HELLO, TALK } from '../src/data/chatter'
import { assign, draw, EVERYONE, fits, type Rota } from '../src/lib/cast'

it('brings a different four each time, and everyone within two calls', () => {
  let rota: Rota = { seen: [] }
  const calls: string[] = []
  for (let i = 0; i < 70; i++) {
    const [four, after] = draw(rota)
    expect(new Set(four).size).toBe(4)
    calls.push([...four].sort().join()); rota = after
    if (i % 2) expect(new Set([...calls[i - 1].split(','), ...four]).size).toBe(8)
  }
  expect(new Set(calls).size).toBe(70)
  const last = calls.at(-1)
  for (let i = 0; i < 20; i++) expect([...draw(rota)[0]].sort().join()).not.toBe(last)
})

it('always has something to say, said by people on the call', () => {
  let rota: Rota = { seen: [] }
  for (let i = 0; i < 70; i++) {
    const [four, after] = draw(rota); rota = after
    for (const bits of [HELLO, ...Object.values(TALK), ...Object.values(CUES)]) {
      const can = bits.filter((b) => fits(b, four))
      expect(can.length).toBeGreaterThan(0)
      for (const b of can) for (const { who, text } of assign(b, four, (w) => w)) { expect(four).toContain(who); expect(text).not.toMatch(/[{}]|undefined/) }
    }
  }
  for (const w of EVERYONE) expect(TALK.problem.some((b) => b.some(([x]) => x === w)), w).toBe(true)
})
