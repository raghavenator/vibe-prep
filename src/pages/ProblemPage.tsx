import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { bySlug, starter } from '../data/problems'
import type { Problem } from '../data/types'
import { matches } from '../lib/compare'
import { engines, type Lang, type RunResult } from '../lib/runner'
import { finish, recordSolve, today, update, useStore } from '../lib/store'
import { Editor, type EditorHandle } from '../ui/Editor'
import { Icon, Rich } from '../ui/bits'
import { Player } from '../viz/Player'
import { canDraw, draw } from '../viz/scenes'

const short = (v: unknown) => { const s = JSON.stringify(v) ?? 'nothing'; return s.length > 220 ? s.slice(0, 200) + ` … (${s.length.toLocaleString()} characters)` : s }
const inputText = (p: Problem, args: unknown[]) => p.params.map(([n], i) => `${n} = ${short(args[i])}`).join(', ')

function useEngine(lang: Lang) {
  const e = engines[lang]
  useEffect(() => { void e.start().catch(() => {}) }, [e])
  return useSyncExternalStore(e.subscribe, e.getStatus)
}

const STAGES: [number, string, string][] = [
  [3, 'Clarify', 'Repeat the question back. Ask about empty input, repeats and limits.'],
  [6, 'Plan aloud', 'Say the slow way, then the better way, with its cost.'],
  [18, 'Write it', 'Keep talking while you type.'],
  [25, 'Test it', 'Walk one small example through your code, line by line.'],
]
function Timer({ onStart, startedAt }: { onStart: (at: number | null) => void; startedAt: number | null }) {
  const [, tick] = useState(0)
  useEffect(() => { if (startedAt) { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t) } }, [startedAt])
  if (!startedAt) return <button className="ghost words" onClick={() => onStart(Date.now())}><Icon name="timer" /> Mock interview</button>
  const s = Math.floor((Date.now() - startedAt) / 1000), stage = STAGES.find(([m]) => s < m * 60)
  return (
    <div className="timer"><button className="ghost words" onClick={() => onStart(null)} aria-label="Stop the timer"><Icon name="timer" /> {Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</button>
      <p><b>{stage?.[1] ?? 'Time is up'}</b> {stage?.[2] ?? 'Say what you would do next, then finish at your own pace.'}</p></div>
  )
}

type Tab = 'problem' | 'picture' | 'solution' | 'code'
type Report = { kind: 'run' | 'submit'; result: RunResult; cases: { args: unknown[]; expected?: unknown }[]; order?: Problem['order'] }

export function ProblemPage({ slug, title }: { slug: string; title?: string }) {
  const p = bySlug.get(slug)
  const s = useStore()
  const lang = s.settings.lang
  const key = `${slug}|${lang}`
  const blank = p ? starter(p, lang) : lang === 'python' ? '# Scratch pad: print() shows up below\n' : '// Scratch pad: Console.WriteLine() shows up below\n'
  const code = s.code[key]?.text ?? blank
  const engine = useEngine(lang)
  const [tab, setTab] = useState<Tab>('problem')
  const [busy, setBusy] = useState(false)
  const [report, setReport] = useState<Report | null>(null)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [own, setOwn] = useState<string[] | null>(null)
  const [won, setWon] = useState(false)
  const editor = useRef<EditorHandle>(null)
  const running = useRef(false)
  const tests = useMemo(() => p?.tests() ?? [], [p])
  const done = !!s.done[`${today()}|p|${slug}`]
  useEffect(() => { setReport(null); setWon(false); editor.current?.showErrors([]) }, [lang, slug])

  const ownArgs = useMemo(() => {
    if (!p || !own) return null
    try {
      return own.map((raw, i) => {
        const type = p.params[i][1]
        if (type === 'string') return /^".*"$/s.test(raw.trim()) ? JSON.parse(raw) : raw
        const v = JSON.parse(raw)
        if (type === 'int' ? !Number.isInteger(v) : !Array.isArray(v)) throw 0
        return v
      })
    } catch { return 'bad' as const }
  }, [own, p])

  const go = async (kind: 'run' | 'submit') => {
    if (running.current) return
    running.current = true
    setBusy(true); setWon(false); setTab('code')
    try {
      const cases: Report['cases'] = !p ? [{ args: [] }] : kind === 'submit' ? tests : [...tests.slice(0, p.shown), ...(ownArgs && ownArgs !== 'bad' ? [{ args: ownArgs }] : [])]
      const result = await engines[lang].run({ code: s.code[key]?.text ?? blank, method: p ? p.method[lang] : null, params: p?.params.map((x) => x[1]) ?? [], returns: p?.returns ?? '', cases: cases.map((c) => c.args) })
        .catch((e): RunResult => ({ cases: [], error: `${lang === 'python' ? 'Python' : 'C#'} couldn't start. Check your connection and run again. (${e.message})` }))
      setReport({ kind, result, cases, order: p?.order })
      editor.current?.showErrors(result.compileErrors ?? [])
      const passed = p && kind === 'submit' && !result.error && !result.compileErrors && result.cases.length === cases.length && result.cases.every((r, i) => !r.error && matches(r.value, cases[i].expected, p.order))
      if (passed) {
        recordSolve(slug, lang, startedAt ? Math.max(1, Math.round((Date.now() - startedAt) / 60000)) : undefined)
        setStartedAt(null); setWon(true)
      }
    } finally { running.current = false; setBusy(false) }
  }
  const latest = useRef(go)
  latest.current = go

  const name = p?.title ?? title ?? 'Scratch pad'
  const tabs: [Tab, string][] = p ? [['problem', 'Problem'], ['picture', 'Visualise'], ['solution', 'Solution'], ['code', 'Code']] : [['problem', 'Problem'], ['code', 'Code']]
  return (
    <div className="work" data-tab={tab}>
      <section className="left">
        <div className="tabs" role="tablist">{tabs.map(([id, label]) => <button key={id} role="tab" aria-selected={tab === id} className={id === 'code' ? 'phone' : ''} onClick={() => setTab(id)}>{label}</button>)}</div>
        <div className="scroll">
          {(tab === 'problem' || tab === 'code') && <>
            <header className="ptitle"><h1>{name}</h1>{p && <p><span className={`level ${p.difficulty}`}>{p.difficulty}</span> {p.topic}</p>}</header>
            <Timer startedAt={startedAt} onStart={setStartedAt} />
            {p ? <>
              {p.ask.split('\n\n').map((x, i) => <p key={i}><Rich text={x} /></p>)}
              {tests.slice(0, p.shown).map((c, i) => <div className="example" key={i}><b>Example {i + 1}</b><p>In: <code>{inputText(p, c.args)}</code></p><p>Out: <code>{short(c.expected)}</code></p></div>)}
              <ul className="limits">{p.constraints.map((c) => <li key={c}>{c}</li>)}</ul>
              <Hints key={slug} list={p.hints} />
              <a className="link" href={`https://leetcode.com/problems/${LEETCODE[slug] ?? slug}/`} target="_blank" rel="noreferrer">Open on LeetCode <Icon name="out" size={16} /></a>
            </> : <>
              <p>This one isn't in the app yet, so there are no tests or pictures for it. Read it on LeetCode, then work it out in the scratch pad here. Whatever you print shows up under the code.</p>
              <a className="link" href={`https://leetcode.com/problemset/?search=${encodeURIComponent(name)}`} target="_blank" rel="noreferrer">Find it on LeetCode <Icon name="out" size={16} /></a>
              <p><button className="btn" onClick={() => finish(`${today()}|p|${slug}`, !done)}><Icon name="check" /> {done ? 'Done today. Undo?' : 'Mark as done'}</button></p>
            </>}
          </>}
          {tab === 'picture' && p && <Picture key={slug} p={p} own={own} setOwn={setOwn} ownArgs={ownArgs} />}
          {tab === 'solution' && p && <Solution key={slug} p={p} lang={lang} />}
        </div>
      </section>

      <section className="right">
        <div className="bar">
          <div className="seg" role="radiogroup" aria-label="Language">{(['python', 'csharp'] as Lang[]).map((l) => <button key={l} role="radio" aria-checked={lang === l} onClick={() => update((x) => { x.settings.lang = l })}>{l === 'python' ? 'Python' : 'C#'}</button>)}</div>
          <button className="ghost words" onClick={() => { if (code === blank || confirm('Clear your code and start again?')) update((x) => { delete x.code[key] }) }}>Reset</button>
          <span className="grow" />
          <button className="btn" disabled={busy} title="Ctrl + Enter" onClick={() => go('run')}><Icon name="play" /> Run</button>
          {p && <button className="btn main" disabled={busy} title="Ctrl + Shift + Enter" onClick={() => go('submit')}>Submit</button>}
        </div>
        {engine.state === 'loading' && <p className="status">Getting {lang === 'python' ? 'Python' : 'C#'} ready{engine.pct ? `: ${engine.pct}%` : ''}. The first time takes longest; you can start writing.</p>}
        {engine.state === 'failed' && <p className="status warn">{lang === 'python' ? 'Python' : 'C#'} couldn't load. <button className="link" onClick={() => void engines[lang].start().catch(() => {})}>Try again</button></p>}
        <Editor ref={editor} value={code} lang={lang} onChange={(v) => { if (v !== code) update((x) => { x.code[key] = { text: v, at: Date.now() } }) }} onRun={() => latest.current('run')} onSubmit={() => latest.current('submit')} />
        {(busy || report) && <Results busy={busy} report={report} p={p} won={won} onClose={() => setReport(null)} />}
      </section>
    </div>
  )
}
const LEETCODE: Record<string, string> = { 'two-sum-ii': 'two-sum-ii-input-array-is-sorted' }

function Hints({ list }: { list: string[] }) {
  const [n, set] = useState(0)
  return <div className="hints">{list.slice(0, n).map((h, i) => <p key={i}><b>Hint {i + 1}</b> {h}</p>)}{n < list.length && <button className="btn" onClick={() => set(n + 1)}>{n ? 'Another hint' : 'Give me a hint'}</button>}</div>
}

function Picture({ p, own, setOwn, ownArgs }: { p: Problem; own: string[] | null; setOwn: (v: string[] | null) => void; ownArgs: unknown[] | 'bad' | null }) {
  const examples = useMemo(() => p.tests().slice(0, p.shown), [p])
  const [pick, setPick] = useState(own ? -1 : 0)
  const [how, setHow] = useState(false)
  const args = pick < 0 ? ownArgs : examples[pick].args
  const scene = useMemo(() => {
    if (!canDraw(p.slug) || !args || args === 'bad' || JSON.stringify(args).length > 400) return null
    if (p.slug === 'climbing-stairs' && ((args[0] as number) < 1 || (args[0] as number) > 30)) return null
    if (p.slug === 'coin-change' && (args[1] as number) > 60) return null
    if (p.slug === 'subsets' && (args[0] as unknown[]).length > 5) return null
    try { const s = draw(p.slug, args); return s.question.length ? s : null } catch { return null }
  }, [p, args])
  return (
    <>
      <div className="picks">
        {examples.map((_, i) => <button key={i} aria-pressed={pick === i} onClick={() => setPick(i)}>Example {i + 1}</button>)}
        <button aria-pressed={pick < 0} onClick={() => { setPick(-1); if (!own) setOwn(examples[0].args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a)))) }}>Your own</button>
      </div>
      {pick < 0 && own && <div className="own">{p.params.map(([n], i) => <label key={n}>{n}<input id={`own-${n}`} value={own[i]} autoCapitalize="off" onChange={(e) => setOwn(own.map((x, j) => (j === i ? e.target.value : x)))} /></label>)}<p className="soft">Run also tries your code on this.</p></div>}
      {!scene ? <p className="warn">{ownArgs === 'bad' ? 'That input doesn\'t read as the right type yet. Lists look like [1, 2, 3].' : 'That input is too big, or not valid for this problem. Try something smaller.'}</p> : <>
        <h2>What it's asking</h2>
        <Player frames={scene.question} />
        <h2>One way to solve it</h2>
        {how ? <><p>{p.idea}</p><Player frames={scene.approach} /></> : <div className="veil"><p>This plays the solution step by step. Have a go first if you can.</p><button className="btn" onClick={() => setHow(true)}>Show me how it works</button></div>}
      </>}
    </>
  )
}

function Solution({ p, lang }: { p: Problem; lang: Lang }) {
  const [open, setOpen] = useState(false)
  if (!open) return <div className="veil"><p>The worked solution is here when you want it. The hints and Visualise give away less.</p><button className="btn" onClick={() => setOpen(true)}>Show the solution</button></div>
  return <><h2>The idea</h2><p>{p.idea}</p><p><b>Cost:</b> {p.complexity}</p><pre className="code">{p.solution[lang]}</pre></>
}

function Results({ busy, report, p, won, onClose }: { busy: boolean; report: Report | null; p?: Problem; won: boolean; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { box.current?.scrollIntoView({ block: 'nearest' }) }, [busy])
  if (busy || !report) return <div className="results" ref={box}><p className="status">Running…</p></div>
  const { result, cases, kind, order } = report
  const verdicts = result.cases.map((r, i) => (r.error ? false : 'expected' in cases[i] ? matches(r.value, cases[i].expected, order) : null))
  const bad = verdicts.indexOf(false)
  const checked = cases.filter((c) => 'expected' in c).length, passed = verdicts.filter((v) => v === true).length
  const show = !p ? result.cases.map((_, i) => i) : kind === 'submit' ? (bad >= 0 ? [bad] : []) : result.cases.map((_, i) => i)
  return (
    <div className="results" ref={box} aria-live="polite">
      <button className="ghost shut" aria-label="Close results" onClick={onClose}><Icon name="close" /></button>
      {won && <div className="won"><h3>Solved. All {checked} tests pass.</h3><p>A window just lit up in your village. This problem comes back in a few days, so it sticks.</p><a className="btn" href="#/">See the village</a></div>}
      {result.compileErrors && <><h3 className="warn">It doesn't {report.cases.length && p ? 'compile' : 'run'} yet</h3><ul className="errors">{result.compileErrors.map((e, i) => <li key={i}>{e.line ? <b>Line {e.line}</b> : null} {e.message}</li>)}</ul></>}
      {result.error && <p className="warn">{result.error}</p>}
      {p && !won && !result.compileErrors && !result.error && <h3 className={bad >= 0 ? 'warn' : 'good'}>{bad >= 0 ? kind === 'submit' ? `Test ${bad + 1} of ${checked} didn't pass` : `${passed} of ${checked} examples pass` : kind === 'run' ? 'The examples pass. Submit to try the harder tests.' : 'All tests pass'}</h3>}
      {show.map((i) => {
        const r = result.cases[i], c = cases[i]
        return (
          <div key={i} className={`case ${verdicts[i] === false ? 'no' : verdicts[i] ? 'yes' : ''}`}>
            {p && <p><span>In</span><code>{inputText(p, c.args)}</code></p>}
            {r.error ? <p><span>Error</span><code className="warn">{r.error}</code></p> : p && <p><span>Yours</span><code>{short(r.value)}</code></p>}
            {'expected' in c && verdicts[i] === false && <p><span>Expected</span><code>{short(c.expected)}</code></p>}
            {r.log ? <pre>{r.log}</pre> : !p && !r.error && <p className="soft">It ran, but printed nothing.</p>}
          </div>)
      })}
    </div>
  )
}
