// Runs every worked solution through the real runtimes, so a bad test case can't ship.
import { readFileSync } from 'node:fs'
import { loadPyodide } from 'pyodide'
import { beforeAll, describe, expect, it } from 'vitest'
import { problems } from '../src/data/problems'
import { matches } from '../src/lib/compare'
import runtimes from '../src/runtimes.json'

let python: any, csharp: any
beforeAll(async () => {
  const py = await loadPyodide()
  py.runPython(readFileSync('src/workers/harness.py', 'utf8'))
  python = py.globals.get('run')
  const { dotnet } = await import(/* @vite-ignore */ new URL(`../public/rt/${runtimes.csharp}/dotnet.js`, import.meta.url).href)
  const rt = await dotnet.create()
  csharp = (await rt.getAssemblyExports(rt.getConfig().mainAssemblyName)).Runner.Run
})

describe.each(problems.map((p) => [p.title, p] as const))('%s', (_, p) => {
  it.each(['python', 'csharp'] as const)('%s', (lang) => {
    const cases = p.tests()
    const results: any[] = []
    const job = { code: p.solution[lang], method: p.method[lang], params: p.params.map((x) => x[1]), returns: p.returns, cases: cases.map((c) => c.args) }
    const summary = JSON.parse((lang === 'python' ? python : csharp)(JSON.stringify(job), (r: string) => results.push(JSON.parse(r))))
    expect(summary).toEqual({})
    results.forEach((r, i) => {
      expect(r.error).toBeUndefined()
      expect(matches(r.value, cases[i].expected, p.order), `case ${i}: got ${JSON.stringify(r.value).slice(0, 200)}`).toBe(true)
      expect(r.ms).toBeLessThan(3000)
    })
    expect(results.length).toBe(cases.length)
  })
})
