import { expect, it } from 'vitest'
import { problems } from '../src/data/problems'
import { draw } from '../src/viz/scenes'

it.each(problems.map((p) => [p.slug, p] as const))('%s draws its examples', (slug, p) => {
  p.tests().slice(0, 5).filter((c) => JSON.stringify(c.args).length < 200).forEach((c, n) => {
    const s = draw(slug, c.args)
    expect(s.question).toHaveLength(2)
    if (n < p.shown) expect(s.approach.length).toBeGreaterThan(0)
    const answer = s.question[1].vars?.answer
    if (answer !== undefined && !p.order) expect(answer).toEqual(c.expected)
    for (const f of [...s.question, ...s.approach]) expect(f.note).not.toMatch(/undefined|NaN|Infinity/)
  })
})
