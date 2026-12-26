import type { Job } from '../lib/runner'
import harness from './harness2.py?raw'

// PyPy 2.7 compiled to JavaScript. It predates modules, so it is evaluated as a plain script.
let ready: Promise<(job: Job) => Promise<unknown>> | undefined
const scope = globalThis as any

async function boot(base: string) {
  const text = async (f: string) => { const r = await fetch(base + f); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.text() }
  const [helper, main] = await Promise.all([text('FunctionPromise.js'), text('pypyjs.js')])
  // Its Python side looks itself up as a global called pypyjs.
  scope.FunctionPromise = new Function(`${helper}\n;return FunctionPromise`)()
  const require = (name: string) => (name.includes('FunctionPromise') ? scope.FunctionPromise : Promise)
  scope.pypyjs = new Function('require', '__dirname', `${main}\n;return pypyjs`)(require, base)
  scope.pypyjs.rootURL = base
  // The code its JIT writes spells float('inf') and float('nan') this way.
  scope.inf = Infinity
  scope.nan = NaN
  const vm = new scope.pypyjs({ stdout() {}, stderr() {} })
  await vm.ready()
  await vm.exec(harness)
  await vm.exec('warm_up(60); import js')
  return async (job: Job) => {
    let summary = '{}'
    scope.__case = (r: string) => postMessage({ type: 'case', result: JSON.parse(r) })
    scope.__summary = (r: string) => { summary = r }
    const bytes = new TextEncoder().encode(JSON.stringify(job))
    let packed = ''
    for (let i = 0; i < bytes.length; i += 8190) packed += btoa(String.fromCharCode(...bytes.subarray(i, i + 8190))) // multiple of 3, so the pieces join cleanly
    await vm.exec(`js.globals['__summary'](run('${packed}', lambda r: js.globals['__case'](r)))`)
    return JSON.parse(summary)
  }
}

addEventListener('message', async (e: MessageEvent<{ base?: string; job?: Job }>) => {
  try {
    if (e.data.base) {
      ready = boot(e.data.base)
      await ready
      postMessage({ type: 'ready' })
      return
    }
    const run = await ready!
    postMessage({ type: 'started' })
    postMessage({ type: 'done', summary: await run(e.data.job!) })
  } catch (err) {
    postMessage({ type: 'crash', message: String((err as Error)?.message ?? err) })
  }
})
