// Runs every worked solution through the real runtimes, so a bad test case can't ship.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { loadPyodide } from 'pyodide'
import { beforeAll, describe, expect, it } from 'vitest'
import { problems, solutionFor, testsFor } from '../src/data/problems'
import { matches } from '../src/lib/compare'
import runtimes from '../src/runtimes.json'

let python: any, python2: any, csharp: any
beforeAll(async () => {
  const py = await loadPyodide()
  py.runPython(readFileSync('src/workers/harness.py', 'utf8'))
  python = py.globals.get('run')
  const PyPy = createRequire(import.meta.url)('pypyjs/lib/pypyjs.js')
  PyPy.rootURL = resolve(`public/rt/${runtimes.pypyjs}`).replaceAll('\\', '/') + '/'
  const vm = new PyPy({ stdout() {}, stderr() {} })
  await vm.ready()
  await vm.exec(readFileSync('src/workers/harness2.py', 'utf8'))
  await vm.exec('import js')
  python2 = async (job: string, onCase: (r: string) => void) => {
    let summary = '{}'
    Object.assign(globalThis, { __case: onCase, __summary: (r: string) => { summary = r } })
    await vm.exec(`js.globals['__summary'](run('${Buffer.from(job).toString('base64')}', lambda r: js.globals['__case'](r)))`)
    return summary
  }
  const { dotnet } = await import(/* @vite-ignore */ new URL(`../public/rt/${runtimes.csharp}/dotnet.js`, import.meta.url).href)
  const rt = await dotnet.create()
  csharp = (await rt.getAssemblyExports(rt.getConfig().mainAssemblyName)).Runner.Run
})

describe.each(problems.map((p) => [p.title, p] as const))('%s', (_, p) => {
  it.each(['python', 'python2', 'csharp'] as const)('%s', async (lang) => {
    const cases = testsFor(p, lang)
    const results: any[] = []
    const job = { code: solutionFor(p, lang), method: p.method[lang === 'csharp' ? 'csharp' : 'python'], params: p.params.map((x) => x[1]), returns: p.returns, cases: cases.map((c) => c.args) }
    const summary = JSON.parse(await { python, python2, csharp }[lang](JSON.stringify(job), (r: string) => results.push(JSON.parse(r))))
    expect(summary).toEqual({})
    results.forEach((r, i) => {
      expect(r.error).toBeUndefined()
      expect(matches(r.value, cases[i].expected, p.order), `case ${i}: got ${JSON.stringify(r.value).slice(0, 200)}`).toBe(true)
      expect(r.ms).toBeLessThan(3000)
    })
    expect(results.length).toBe(cases.length)
  })
})

it('runs the python 2 that python 3 refuses', async () => {
  const code = `# -*- coding: utf-8 -*-
class Solution(object):
    def f(self, words, d):
        # caf\u00e9
        q = PriorityQueue()
        for w in words: q.put((-len(w), w))
        print q.get()[1], 7 / 2, sys.maxint, {'a': 1}.has_key('a'), words
        heap = [3, 1, 2]
        heapify(heap)
        return [reduce(lambda a, b: a + b, map(len, words)), heappop(heap), sorted([1, 3, 2], cmp=lambda a, b: b - a)[0], list(izip(xrange(2), 'ab'))[1][0]]`
  const results: any[] = []
  const summary = await python2(JSON.stringify({ code, method: 'f', params: ['string[]', 'int'], returns: 'int[]', cases: [[['a', 'bcd'], 1]] }), (r: string) => results.push(JSON.parse(r)))
  expect(summary).toBe('{}')
  expect(results[0]).toMatchObject({ value: [4, 1, 3, 1], log: "bcd 3 2147483647 True ['a', 'bcd']\n" })
  const run = async (code: string) => { const out: any[] = []; const s = JSON.parse(await python2(JSON.stringify({ code, method: 'f', params: ['int'], returns: 'int', cases: [[1]] }), (r: string) => out.push(JSON.parse(r)))); return { ...s, out } }
  expect((await run('class Solution:\n    def f(self, n):\n        return n +')).compileErrors[0]).toMatchObject({ line: 3 })
  expect((await run('class Solution:\n    def f(self, n):\n        x = 1\n        return x / 0')).out[0].error).toMatch(/^Line 4: ZeroDivisionError/)
})
