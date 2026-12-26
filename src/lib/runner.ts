import runtimes from '../runtimes.json'

export type Lang = 'python' | 'python2' | 'csharp'
export const LANGS: Record<Lang, string> = { python: 'Python 3', python2: 'Python 2', csharp: 'C#' }
export const isPython = (lang: Lang) => lang !== 'csharp'
export interface Job { code: string; method: string | null; params: string[]; returns: string; cases: unknown[][] }
export interface CaseResult { value?: unknown; error?: string; log?: string; ms?: number }
export interface CompileError { line: number; column: number; message: string }
export interface RunResult { cases: CaseResult[]; compileErrors?: CompileError[]; error?: string }
export type EngineStatus = { state: 'off' | 'loading' | 'ready' | 'failed'; pct?: number; message?: string }

/** Quiet time allowed between two finished cases before the code is treated as stuck. */
const STUCK_MS = 10_000

class Engine {
  status: EngineStatus = { state: 'off' }
  private worker?: Worker
  private ready?: Promise<void>
  private onMessage?: (m: any) => void
  private listeners = new Set<() => void>()

  constructor(private lang: Lang) {}

  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => { this.listeners.delete(fn) } }
  getStatus = () => this.status
  private set(s: EngineStatus) { this.status = s; this.listeners.forEach((f) => f()) }

  /** Safe to call often. Starts the download if it hasn't started. */
  start(): Promise<void> {
    if (this.ready) return this.ready
    this.set({ state: 'loading' })
    const w = this.lang === 'python'
      ? new Worker(new URL('../workers/python.worker.ts', import.meta.url), { type: 'module' })
      : this.lang === 'python2'
      ? new Worker(new URL('../workers/python2.worker.ts', import.meta.url), { type: 'module' })
      : new Worker(new URL('../workers/csharp.worker.ts', import.meta.url), { type: 'module' })
    this.worker = w
    this.ready = new Promise<void>((resolve, reject) => {
      const fail = (message: string) => {
        if (this.worker !== w) return
        this.stop()
        this.set({ state: 'failed', message })
        reject(new Error(message))
      }
      w.onerror = (e) => { fail(e.message || 'The language runtime could not load.'); this.onMessage?.({ type: 'crash', message: e.message }) }
      w.onmessage = (e) => {
        const m = e.data
        if (m.type === 'progress') this.set({ state: 'loading', pct: Math.round((m.done / m.total) * 100) })
        else if (m.type === 'ready') { this.set({ state: 'ready' }); resolve() }
        else if (m.type === 'crash' && this.status.state === 'loading') fail(m.message)
        else this.onMessage?.(m)
      }
    })
    this.ready.catch(() => {})
    w.postMessage({ base: new URL(`rt/${{ python: runtimes.pyodide, python2: runtimes.pypyjs, csharp: runtimes.csharp }[this.lang]}/`, document.baseURI).href })
    return this.ready
  }

  stop() {
    this.worker?.terminate()
    this.worker = undefined
    this.ready = undefined
    this.set({ state: 'off' })
  }

  async run(job: Job): Promise<RunResult> {
    await this.start()
    return new Promise((resolve) => {
      const cases: CaseResult[] = []
      let timer: ReturnType<typeof setTimeout>
      const finish = (r: RunResult) => { clearTimeout(timer); this.onMessage = undefined; resolve(r) }
      const restart = () => { this.stop(); void this.start().catch(() => {}) }
      const watch = () => {
        clearTimeout(timer)
        timer = setTimeout(() => {
          restart()
          cases.push({ error: `Stopped after ${STUCK_MS / 1000} seconds. Look for a loop that never ends, or a slower approach than this input allows.` })
          finish({ cases })
        }, STUCK_MS)
      }
      this.onMessage = (m) => {
        if (m.type === 'started') watch()
        else if (m.type === 'case') { cases.push(m.result); watch() }
        else if (m.type === 'done') finish({ cases, ...m.summary })
        else if (m.type === 'crash') { restart(); finish({ cases, error: this.lang === 'python2' && /call stack|recursion/i.test(m.message) ? 'Too much recursion. If a base case is missing, add it. If not, the Python 2 engine is at its limit (it can stop a few hundred calls deep): the same code may pass in Python 3, or use a loop with your own stack.' : `Your code crashed the runtime (often very deep recursion). ${m.message}` }) }
      }
      this.worker!.postMessage({ job })
    })
  }
}

export const engines: Record<Lang, Engine> = { python: new Engine('python'), python2: new Engine('python2'), csharp: new Engine('csharp') }
