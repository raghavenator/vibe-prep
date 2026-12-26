import type { Job } from '../lib/runner'
import harness from './harness.py?raw'

let ready: Promise<(req: string, cb: (r: string) => void) => string> | undefined

async function boot(base: string) {
  const { loadPyodide } = await import(/* @vite-ignore */ `${base}pyodide.mjs`)
  const py = await loadPyodide({ indexURL: base })
  py.runPython(harness)
  return py.globals.get('run')
}

onmessage = async (e: MessageEvent<{ base?: string; job?: Job }>) => {
  try {
    if (e.data.base) {
      ready = boot(e.data.base)
      await ready
      postMessage({ type: 'ready' })
      return
    }
    const run = await ready!
    postMessage({ type: 'started' })
    const summary = run(JSON.stringify(e.data.job), (r) => postMessage({ type: 'case', result: JSON.parse(r) }))
    postMessage({ type: 'done', summary: JSON.parse(summary) })
  } catch (err) {
    postMessage({ type: 'crash', message: String((err as Error)?.message ?? err) })
  }
}
