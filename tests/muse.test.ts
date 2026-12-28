import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { matchProblem, issueCount, parseMuse } from '../src/lib/muse'

const sample = readFileSync('tests/muse.sample.txt', 'utf8')
const today = new Date(2026, 11, 26, 9)

function check(text: string) {
  const s = parseMuse(text, today)
  expect(s.date).toBe('2026-12-26')
  expect(s.problems.map((p) => p.slug)).toEqual(['reverse-linked-list', 'invert-binary-tree', 'maximum-depth-of-binary-tree', 'redundant-connection'])
  expect(s.problems.map((p) => !!p.fresh)).toEqual([false, false, false, true])
  expect(s.review).toMatchObject({ title: 'Add points redemption at checkout', brief: 'a customer spends loyalty points for a discount on their order.', expected: 7 })
  expect(s.review!.code.startsWith('using System;')).toBe(true)
  expect(s.review!.code.endsWith('}')).toBe(true)
  expect(s.review!.code).toContain('a comment that looks like a heading')
  expect(s.review!.outro).toMatch(/^Review it like/)
  expect(s.questions).toHaveLength(3)
  expect(s.questions[2]).toMatch(/^What happens if you register.*other one\?$/)
}
it('reads the real message', () => check(sample))
it('reads it with markdown headings and CRLF', () =>
  check(sample.replace('LeetCode rotation', '## LeetCode rotation').replace('Code review\n', '**Code review**\n').replace(/\n/g, '\r\n')))
it('reads it with the code fences lost in copying', () => check(sample.replace(/```\n/g, '').replace(/^\s*\/\/ code review.*$/m, '        // a comment that looks like a heading')))
it('reads it with the list numbers lost in copying', () => check(sample.replace(/^(\d\.|\*) /gm, '')))
it('picks the nearest year around new year', () => {
  expect(parseMuse('Jan 2 set', new Date(2026, 11, 31)).date).toBe('2027-01-02')
  expect(parseMuse('Dec 31 set', new Date(2027, 0, 1)).date).toBe('2026-12-31')
})
it.each([
  ['Two Sum', 'two-sum'], ['Two Sum II - Input Array Is Sorted', 'two-sum-ii'], ['1. Two Sum (easy)', 'two-sum'], ['Koko Eating Bananas — binary search', 'koko-eating-bananas'],
  ['Top-K Frequent Elements', 'top-k-frequent-elements'], ['3Sum', 'pad-3sum'], ['Word Ladder (hard)', 'pad-word-ladder'],
])('matches %s', (raw, slug) => expect(matchProblem(raw).slug).toBe(slug))
it('ignores ordinary text', () => expect(parseMuse('hey, how are you?', today)).toMatchObject({ problems: [], questions: [], review: undefined }))

it('finds the number of issues however Muse words it', () => {
  expect(issueCount('Book a room and cancel a booking. 7 issues in one list. Review it like an interview.')).toBe(7)
  expect(issueCount('There are seven planted bugs')).toBe(7)
  expect(issueCount('Call out the issues, 3 rooms, 20 things')).toBe(20)
  expect(issueCount('Review it. What things would you ask?')).toBeUndefined()
})
