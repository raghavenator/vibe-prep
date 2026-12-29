import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { bySlug, solutionFor, starter, testsFor } from '../data/problems'
import type { Cue } from '../data/chatter'
import type { Problem } from '../data/types'
import { matches } from '../lib/compare'
import { engines, isPython, LANGS, type Lang, type RunResult } from '../lib/runner'
import { bumpRace, getState, pauseRace, recordSolve, setTable, startRace, today, update, useStore } from '../lib/store'
import { bestOf, elapsed, type Trial } from '../lib/trials'
import { Gate, RaceBar, RaceResult, stopRace } from '../ui/Trial'
import { Editor, type EditorHandle } from '../ui/Editor'
import { Call, InterviewButton } from '../ui/Call'
import { DoneElsewhere, Icon, Rich } from '../ui/bits'
import { Cat, Hints, Lights, Porch, Tiles } from '../ui/Nook'
import { Player } from '../viz/Player'
import { canDraw, draw } from '../viz/scenes'

const short = (v: unknown) => { const s = JSON.stringify(v) ?? 'nothing'; return s.length > 220 ? s.slice(0, 200) + ` … (${s.length.toLocaleString()} characters)` : s }
const inputText = (p: Problem, args: unknown[]) => p.params.map(([n], i) => `${n} = ${short(args[i])}`).join(', ')

function useEngine(lang: Lang) {
  const e = engines[lang]
  useEffect(() => { void e.start().catch(() => {}) }, [e])
  return useSyncExternalStore(e.subscribe, e.getStatus)
}

type Tab = 'problem' | 'picture' | 'solution' | 'code'
type Report = { kind: 'run' | 'submit'; result: RunResult; cases: { args: unknown[]; expected?: unknown }[]; order?: Problem['order'] }

const verdictsOf = ({ result, cases, order }: Report) => result.cases.map((r, i) => (r.error ? false : 'expected' in cases[i] ? matches(r.value, cases[i].expected, order) : null))

export function ProblemPage({ slug, title }: { slug: string; title?: string }) {
  const p = bySlug.get(slug)
  const s = useStore()
  const lang = s.settings.lang
  const key = `${slug}|${lang}`
  const blank = p ? starter(p, lang) : isPython(lang) ? '# Scratch pad: print shows up below\n' : '// Scratch pad: Console.WriteLine() shows up below\n'
  const code = s.code[key]?.text ?? blank
  const engine = useEngine(lang)
  // The editor waits for this, so old code never flashes up and undo can't bring it back.
  const [ready, setReady] = useState('')
  useLayoutEffect(() => { update((x) => setTable(x, slug, lang)); setReady(key) }, [key])
  // Time trials: a gate before the clock starts, and again while it's paused.
  const race = s.race?.slug === slug ? s.race : undefined
  const [practise, setPractise] = useState(false), [round, setRound] = useState(0)
  const [raced, setRaced] = useState<{ trial: Trial; before: number | null } | null>(null)
  const gated = !!p && (race ? race.from === null : !!s.settings.trial && !practise)
  useEffect(() => { const off = () => pauseRace(slug); addEventListener('pagehide', off); return () => { removeEventListener('pagehide', off); off() } }, [slug])
  const past = race || s.settings.fresh === false ? undefined : s.past?.[key]
  const [tab, setTab] = useState<Tab>('problem')
  const [busy, setBusy] = useState(false)
  const [report, setReport] = useState<Report | null>(null)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [call, setCall] = useState(false)
  const [cue, setCue] = useState<{ type: Cue; n: number }>()
  const [own, setOwn] = useState<string[] | null>(null)
  const [won, setWon] = useState(false)
  const editor = useRef<EditorHandle>(null)
  const running = useRef(false)
  const tests = useMemo(() => p ? testsFor(p, lang) : [], [p, lang])
  const doneKey = `${today()}|p|${slug}`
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
    if (running.current || gated) return
    if (kind === 'submit') bumpRace(slug, 'tries')
    const racing = getState().race?.slug === slug ? getState().race : undefined, ms = racing && elapsed(racing)
    running.current = true
    setBusy(true); setWon(false); setRaced(null); setTab('code')
    try {
      const cases: Report['cases'] = !p ? [{ args: [] }] : kind === 'submit' ? tests : [...tests.slice(0, p.shown), ...(ownArgs && ownArgs !== 'bad' ? [{ args: ownArgs }] : [])]
      const result = await engines[lang].run({ code: s.code[key]?.text ?? blank, method: p ? p.method[isPython(lang) ? 'python' : 'csharp'] : null, params: p?.params.map((x) => x[1]) ?? [], returns: p?.returns ?? '', cases: cases.map((c) => c.args) })
        .catch((e): RunResult => ({ cases: [], error: `${LANGS[lang]} couldn't start. Check your connection and run again. (${e.message})` }))
      setReport({ kind, result, cases, order: p?.order })
      editor.current?.showErrors(result.compileErrors ?? [])
      const passed = p && kind === 'submit' && !result.error && !result.compileErrors && result.cases.length === cases.length && result.cases.every((r, i) => !r.error && matches(r.value, cases[i].expected, p.order))
      if (passed) {
        if (racing && getState().race?.at === racing.at) {
          const trial: Trial = { at: Date.now(), ms: ms!, lang, tries: racing.tries, hints: racing.hints }
          setRaced({ trial, before: bestOf(getState().trials[slug]) }); setPractise(true)
          update((x) => { (x.trials[slug] ??= []).push(trial); delete x.race })
        }
        recordSolve(slug, lang, ms !== undefined ? Math.max(1, Math.round(ms / 60000)) : startedAt ? Math.max(1, Math.round((Date.now() - startedAt) / 60000)) : undefined)
        setStartedAt(null); setWon(true)
      }
      const fine = !result.error && !result.compileErrors && result.cases.every((r, i) => !r.error && (!('expected' in cases[i]) || matches(r.value, cases[i].expected, p?.order)))
      setCue((c) => ({ type: passed ? 'pass' : fine ? 'ran' : 'fail', n: (c?.n ?? 0) + 1 }))
    } finally { running.current = false; setBusy(false) }
  }
  const start = () => { startRace(slug, lang); setRound(round + 1); setReport(null); setWon(false); setRaced(null); setTab('problem') }
  const stop = () => { if (stopRace()) { setPractise(true); setReport(null) } }
  const latest = useRef(go)
  latest.current = go

  const name = p?.title ?? title ?? 'Scratch pad'
  const tabs: [Tab, string][] = p ? [['problem', 'Puzzle'], ['picture', 'Watch it'], ['solution', 'Answer'], ['code', 'My code']].filter(([id]) => !race || id !== 'solution') as [Tab, string][] : [['problem', 'Puzzle'], ['code', 'My code']]
  return (
    <Call on={call} kind="problem" title={name} cue={cue} onLeave={() => { setCall(false); setStartedAt(null) }}><div className={`work ${gated ? 'gated' : race ? 'racing' : ''}`} data-tab={tab}>
      {gated ? <Gate p={p!} race={race} draft={code.trim() !== blank.trim()} ready={engine.state === 'ready'} onStart={start} onSkip={() => setPractise(true)} onStop={stop} /> : <>
      {race && <RaceBar race={race} onStop={stop} />}
      <section className="left">
        <Porch seed={slug} lit={!!s.solves[slug]?.length || !!s.done[doneKey]}><h1>{name}</h1>{p && <p>{p.difficulty}, {p.topic.replace(/^[A-Z](?=[a-z])/, (x) => x.toLowerCase())}</p>}</Porch>
        <div className="tabs" role="tablist">{tabs.map(([id, label]) => <button key={id} role="tab" aria-selected={tab === id} className={id === 'code' ? 'phone' : ''} onClick={() => setTab(id)}>{label}</button>)}</div>
        <div className="scroll">
          {(tab === 'problem' || tab === 'code') && <>
            <div className="row">{!call && <InterviewButton onClick={() => { setCall(true); setStartedAt(Date.now()) }} />}{s.away?.[doneKey] && <span>Done in LeetCode.</span>}<DoneElsewhere keys={[doneKey]} what={name} /></div>
            {p ? <>
              {p.ask.split('\n\n').map((x, i) => <p key={i}><Rich text={x} /></p>)}
              {tests.slice(0, p.shown).map((c, i) => <div className="example" key={i}>
                <div>{p.params.map(([n, type], j) => <p key={n}><b>{n}</b><Tiles value={c.args[j]} text={short(c.args[j])} chain={type === 'ListNode'} grid={type === 'char[][]'} /></p>)}</div>
                <p className="out"><b>gives back</b><Tiles value={c.expected} text={short(c.expected)} chain={p.returns === 'ListNode'} /></p></div>)}
              <div className="limits"><h2>Good to know</h2><ul>{p.constraints.map((c) => <li key={c}>{c}</li>)}</ul></div>
              <Hints key={`${slug}|${round}`} list={p.hints} onHint={() => bumpRace(slug, 'hints')} />
              <a className="link" href={`https://leetcode.com/problems/${LEETCODE[slug] ?? slug}/`} target="_blank" rel="noreferrer">Open on LeetCode <Icon name="out" size={16} /></a>
            </> : <>
              <p>This one isn't in the app yet, so there are no tests or pictures for it. Read it on LeetCode, then work it out in the scratch pad here. Whatever you print shows up under the code.</p>
              <a className="link" href={`https://leetcode.com/problemset/?search=${encodeURIComponent(name)}`} target="_blank" rel="noreferrer">Find it on LeetCode <Icon name="out" size={16} /></a>
            </>}
          </>}
          {tab === 'picture' && p && <Picture key={slug} racing={!!race} p={p} own={own} setOwn={setOwn} ownArgs={ownArgs} />}
          {tab === 'solution' && p && <Solution key={slug} p={p} lang={lang} />}
        </div>
      </section>

      <section className="right">
        {p && <Lights total={tests.length} verdicts={report ? verdictsOf(report) : []} />}
        {engine.state === 'loading' && <p className="status">Getting {LANGS[lang]} ready{engine.pct ? `: ${engine.pct}%` : ''}. The first time takes longest; you can start writing.</p>}
        {engine.state === 'failed' && <p className="status warn">{LANGS[lang]} couldn't load. <button className="link" onClick={() => void engines[lang].start().catch(() => {})}>Try again</button></p>}
        {past && !won && <OldCode key={`old|${key}`} text={past.text} onUse={() => { if (code === blank || confirm('Replace what you have written with your old code?')) update((x) => { x.code[key] = past; delete x.past![key] }) }} />}
        {ready === key && <Editor key={`${key}|${round}`} ref={editor} value={code} lang={lang} onChange={(v) => { if (v !== code) update((x) => { x.code[key] = { text: v, at: Date.now() } }) }} onRun={() => latest.current('run')} onSubmit={() => latest.current('submit')} />}
        {(busy || report) && <Results busy={busy} report={report} p={p} won={won} raced={raced && <RaceResult {...raced} onAgain={start} />} onClose={() => setReport(null)} />}
        <div className="bar desk">
          <select id="language" aria-label="Language" disabled={!!race} title={race ? 'You can change language after this trial' : undefined} value={lang} onChange={(e) => { const l = e.target.value as Lang; update((x) => { x.settings.lang = l }) }}>{(Object.keys(LANGS) as Lang[]).map((l) => <option key={l} value={l}>{LANGS[l]}</option>)}</select>
          <button className="ghost words" onClick={() => { if (code === blank || confirm('Clear your code and start again?')) update((x) => { delete x.code[key] }) }}>Clear</button>
          <span className="grow" />
          <button className="btn" disabled={busy} title="Ctrl + Enter" onClick={() => go('run')}><Icon name="play" /> Try it</button>
          {p && <button className="btn main" disabled={busy} title="Ctrl + Shift + Enter" onClick={() => go('submit')}>Hand it in</button>}
        </div>
      </section></>}
    </div></Call>
  )
}
const LEETCODE: Record<string, string> = { 'two-sum-ii': 'two-sum-ii-input-array-is-sorted' }

function Picture({ p, racing, own, setOwn, ownArgs }: { p: Problem; racing: boolean; own: string[] | null; setOwn: (v: string[] | null) => void; ownArgs: unknown[] | 'bad' | null }) {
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
      {pick < 0 && own && <div className="own">{p.params.map(([n], i) => <label key={n}>{n}<input id={`own-${n}`} value={own[i]} autoCapitalize="off" onChange={(e) => setOwn(own.map((x, j) => (j === i ? e.target.value : x)))} /></label>)}<p className="soft">Try it also runs your code on this.</p></div>}
      {!scene ? <p className="warn">{ownArgs === 'bad' ? 'That input doesn\'t read as the right type yet. Lists look like [1, 2, 3].' : 'That input is too big, or not valid for this problem. Try something smaller.'}</p> : <>
        <h2>What it's asking</h2>
        <Player frames={scene.question} />
        {!racing && <><h2>One way to solve it</h2>
        {how ? <><p>{p.idea}</p><Player frames={scene.approach} /></> : <div className="veil"><p>This plays the solution step by step. Have a go first if you can.</p><button className="btn" onClick={() => setHow(true)}>Show me how it works</button></div>}</>}
      </>}
    </>
  )
}

function OldCode({ text, onUse }: { text: string; onUse: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="oldcode">
      <div className="row"><span>Your earlier code is put away.</span><button className="link" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide it' : 'Show it'}</button></div>
      {open && <><pre className="code" tabIndex={0}>{text}</pre><button className="btn" onClick={() => { onUse(); setOpen(false) }}>Put it back in the editor</button></>}
    </div>
  )
}

function Solution({ p, lang }: { p: Problem; lang: Lang }) {
  const [open, setOpen] = useState(false)
  if (!open) return <div className="veil"><p>The worked solution is here when you want it. The cat's hints and Watch it give away less.</p><button className="btn" onClick={() => setOpen(true)}>Show the solution</button></div>
  return <><h2>The idea</h2><p>{p.idea}</p><p><b>Cost:</b> {p.complexity}</p><pre className="code">{solutionFor(p, lang)}</pre></>
}

function Results({ busy, report, p, won, raced, onClose }: { busy: boolean; report: Report | null; p?: Problem; won: boolean; raced: ReactNode; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { box.current?.scrollIntoView({ block: 'nearest' }) }, [busy])
  if (busy || !report) return <div className="results" ref={box}><p className="status">Trying it...</p></div>
  const { result, cases, kind } = report
  const verdicts = verdictsOf(report)
  const bad = verdicts.indexOf(false)
  const checked = cases.filter((c) => 'expected' in c).length, passed = verdicts.filter((v) => v === true).length
  const show = !p ? result.cases.map((_, i) => i) : kind === 'submit' ? (bad >= 0 ? [bad] : []) : result.cases.map((_, i) => i)
  return (
    <div className="results" ref={box} aria-live="polite">
      <button className="ghost shut" aria-label="Close results" onClick={onClose}><Icon name="close" /></button>
      {won && <div className="won"><Cat mood="happy" size={96} /><div><h3>Solved. All {checked} tests pass.</h3>{raced || <><p>A window just lit up in your village. This problem comes back in a few days, so it sticks.</p><a className="btn" href="#/">See the village</a></>}</div></div>}
      {result.compileErrors && <><h3 className="warn">It doesn't {report.cases.length && p ? 'compile' : 'run'} yet</h3><ul className="errors">{result.compileErrors.map((e, i) => <li key={i}>{e.line ? <b>Line {e.line}</b> : null} {e.message}</li>)}</ul></>}
      {result.error && <p className="warn">{result.error}</p>}
      {p && !won && !result.compileErrors && !result.error && <h3 className={bad >= 0 ? 'warn' : 'good'}>{bad >= 0 ? kind === 'submit' ? `Test ${bad + 1} of ${checked} didn't pass` : `${passed} of ${checked} examples pass` : kind === 'run' ? 'The examples pass. Hand it in to face the harder ones.' : 'All tests pass'}</h3>}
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
