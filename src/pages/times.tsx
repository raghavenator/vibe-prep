import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { LANGS } from '../lib/runner'
import { removeTrial, update, useStore } from '../lib/store'
import { aimFor, clock, PCT_STEPS, spell, stats, ticks, TIME_STEPS } from '../lib/trials'
import { Cat } from '../ui/Nook'
import { Icon } from '../ui/bits'

const day = (at: number) => new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const SHOWN = 40

interface Point { y: number; tip: ReactNode; label: string; ring?: boolean }
/** Values in order, left to right: dots, an optional line, and an optional dashed goal. */
function Plot({ points, line, join, goal, steps, format, name }: { points: Point[]; line?: number[]; /** Connect the dots themselves. */ join?: boolean; goal?: { y: number; text: string }; steps: number[]; format: (n: number) => string; name: string }) {
  const box = useRef<HTMLDivElement>(null), [w, setW] = useState(0), [at, setAt] = useState<number | null>(null)
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(e.contentRect.width)); o.observe(box.current!); return () => o.disconnect() }, [])
  const H = 230, L = 52, R = 18, T = 26, B = 28, n = points.length
  const scale = ticks(Math.max(...points.map((p) => p.y), goal?.y ?? 0) * 1.04, steps), top = scale.at(-1)!
  const x = (i: number) => (n === 1 ? (L + w - R) / 2 : L + 12 + (i / (n - 1)) * (w - L - R - 24)), y = (v: number) => T + (1 - v / top) * (H - T - B)
  const path = (v: number[]) => v.map((q, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(q).toFixed(1)}`).join('')
  const near = (px: number) => setAt(Math.max(0, Math.min(n - 1, n === 1 ? 0 : Math.round(((px - L - 12) / (w - L - R - 24)) * (n - 1)))))
  const keys = (e: KeyboardEvent) => {
    const to = { ArrowLeft: Math.max(0, (at ?? n) - 1), ArrowRight: Math.min(n - 1, (at ?? -1) + 1), Home: 0, End: n - 1 }[e.key]
    if (to !== undefined) { e.preventDefault(); setAt(to) } else if (e.key === 'Escape') setAt(null)
  }
  const i = at !== null && at < n ? at : null
  return (
    <div className="tplot" ref={box} tabIndex={0} role="group" aria-label={`${name}. Use the arrow keys to read each point.`} onKeyDown={keys} onBlur={() => setAt(null)}
      onPointerMove={(e) => near(e.clientX - box.current!.getBoundingClientRect().left)} onPointerDown={(e) => near(e.clientX - box.current!.getBoundingClientRect().left)} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setAt(null) }}>
      {w > 0 && <svg width={w} height={H} aria-hidden="true">
        {scale.map((v) => <g key={v}><path className="grid" d={`M${L} ${y(v)}H${w - R}`} /><text x={L - 8} y={y(v) + 5} className="end">{format(v)}</text></g>)}
        {goal && <><path className="goal" d={`M${L} ${y(goal.y)}H${w - R}`} /><text x={w - R} y={y(goal.y) - 7} className="end">{goal.text}</text></>}
        {i !== null && <path className="hair" d={`M${x(i)} ${T}V${H - B}`} />}
        {join && n > 1 && <path className="dotline" d={path(points.map((p) => p.y))} />}
        {line && n > 1 && <path className="trend" d={path(line)} />}
        {points.map((p, j) => <circle key={j} className={`${j === i ? 'at' : ''} ${p.ring ? 'best' : ''}`} cx={x(j)} cy={y(p.y)} r={j === i || p.ring ? 6.5 : 5} />)}
        <text x={n === 1 ? x(0) : L} y={H - 6} className={n === 1 ? 'mid' : ''}>{points[0].label}</text>{n > 1 && points[0].label !== points[n - 1].label && <text x={w - R} y={H - 6} className="end">{points[n - 1].label}</text>}
      </svg>}
      {i !== null && <div className="tip" role="status" style={x(i) > w / 2 ? { right: w - x(i) + 14 } : { left: x(i) + 14 }}>{points[i].tip}</div>}
    </div>
  )
}

export function Times() {
  const s = useStore(), st = stats(s.trials)
  const latest = st.all.at(-1)?.p.slug, [picked, setPicked] = useState<string>()
  const one = st.raced.find((r) => r.p.slug === picked) ?? st.raced.find((r) => r.p.slug === latest)
  const start = Math.max(0, st.all.length - SHOWN), recent = st.all.slice(start)
  const head = <header><a className="link" href="#/problems"><Icon name="prev" size={18} /> Problems</a><h1>Time trials</h1></header>
  if (!one) return (
    <main className="page">{head}
      <div className="veil"><Cat mood="awake" /><p>No times yet. Start the clock on a problem, solve it as fast as you can, and your times and graphs collect here.</p>
        <a className="btn main" href="#/problems" onClick={() => update((x) => { x.settings.trial = true })}>Turn on time trials and pick a problem</a></div></main>)
  const most = Math.max(...st.raced.map((r) => Math.max(r.first, r.best))), slowest = st.topics[0].pct
  const oneBest = one.list.findIndex((t) => t.ms === one.best)
  return (
    <main className="page wide times">
      {head}
      <dl className="figures">
        <div><dt>{st.all.length === 1 ? 'trial' : 'trials'} finished</dt><dd>{st.all.length}</dd></div>
        <div><dt>{st.records === 1 ? 'time' : 'times'} you beat your best</dt><dd>{st.records}</dd></div>
        <div><dt>inside the aim time</dt><dd>{Math.round((st.underAim / st.all.length) * 100)}%</dd></div>
        <div><dt>first try, no hints</dt><dd>{st.clean}</dd></div>
        <div><dt>cut from your first times</dt><dd>{clock(st.saved)}</dd></div>
      </dl>

      <section><div className="plothead"><h2>{one.p.title}</h2><select aria-label="Problem" value={one.p.slug} onChange={(e) => setPicked(e.target.value)}>{st.raced.map((r) => <option key={r.p.slug} value={r.p.slug}>{r.p.title}</option>)}</select></div>
        <p className="soft">{one.list.length === 1 ? `One go so far, in ${spell(one.best)}.` : one.best < one.first ? `Down from ${spell(one.first)} to ${spell(one.best)} over ${one.list.length} goes.` : `${one.list.length} goes, and your first is still the fastest at ${spell(one.best)}.`} The big dot is your best.</p>
        <Plot name={`Your times on ${one.p.title}`} join steps={TIME_STEPS} format={clock} goal={{ y: aimFor(one.p), text: `Aim ${clock(aimFor(one.p))}` }}
          points={one.list.map((t, i) => ({ y: t.ms, ring: i === oneBest, label: day(t.at), tip: <><b>{clock(t.ms)}</b><span>Go {i + 1}, {day(t.at)}</span><span>{LANGS[t.lang]}, {t.tries === 1 ? 'first try' : `${t.tries} hand-ins`}{t.hints ? `, ${plural(t.hints, 'hint')}` : ''}</span></> }))} />
        <a className="btn" href={`#/p/${one.p.slug}`} onClick={() => update((x) => { x.settings.trial = true })}><Icon name="timer" /> Race this one again</a></section>

      {st.all.length > 1 && <section><h2>Are you getting faster?</h2><p className="soft">{start ? `Your last ${SHOWN} trials` : 'Every trial'}, as a share of its aim time: 10 minutes for easy problems, 20 for medium. Lower is faster.</p>
        <p className="key"><span><i className="dot" /> One trial</span><span><i className="line" /> Average of the last five</span></p>
        <Plot name="Every trial as a share of its aim time" steps={PCT_STEPS} format={(n) => `${n}%`} goal={{ y: 100, text: 'Aim time, 100%' }} line={st.trend.slice(start)}
          points={recent.map((e, i) => ({ y: e.pct, label: day(e.at), tip: <><b>{Math.round(e.pct)}% of the aim</b><span>{e.p.title} in {clock(e.ms)}</span><span>{day(e.at)}, average {Math.round(st.trend[start + i])}%</span></> }))} /></section>}

      <section><h2>First time and best time</h2><p className="key"><span><i className="dot first" /> First go</span><span><i className="dot" /> Best</span></p>
        <div className="bells">{[...st.raced].sort((a, b) => b.first - b.best - (a.first - a.best) || a.best - b.best).map((r) => { const a = (r.best / most) * 100, b = (r.first / most) * 100; return (
          <button key={r.p.slug} onClick={() => { setPicked(r.p.slug); document.querySelector('.times .plothead')?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }} aria-label={`${r.p.title}: first ${clock(r.first)}, best ${clock(r.best)}. Show its graph`}>
            <span>{r.p.title}</span><span className="bell"><i className="rod" style={{ left: `${a}%`, width: `${b - a}%` }} />{r.first > r.best && <i className="dot first" style={{ left: `${b}%` }} />}<i className="dot" style={{ left: `${a}%` }} /></span>
            <b>{clock(r.best)}</b><small>{r.first > r.best ? `was ${clock(r.first)}` : r.list.length > 1 ? 'no change yet' : 'one go'}</small></button>) })}</div></section>

      {st.topics.length > 1 && <section><h2>Slowest topics</h2><p className="soft">Average time as a share of the aim, so easy and medium problems compare fairly. The ones at the top are worth more practice.</p>
        <div className="bells">{st.topics.map((t) => <div key={t.topic}><span>{t.topic}</span><span className="bell"><i className="beam" style={{ width: `${(t.pct / slowest) * 100}%` }} /></span><b>{Math.round(t.pct)}%</b><small>{plural(t.n, 'trial')}</small></div>)}</div></section>}

      <section><details className="alltimes"><summary>All {plural(st.all.length, 'trial')}</summary><div className="tablewrap"><table><thead><tr><th>Problem</th><th>Time</th><th>Date</th><th>Language</th><th>Hand-ins</th><th>Hints</th><th><span className="sr">Delete</span></th></tr></thead>
        <tbody>{[...st.all].reverse().map((e) => <tr key={`${e.p.slug}${e.at}`}><td>{e.p.title}</td><td><b>{clock(e.ms)}</b>{e.record && ' new best'}</td><td>{day(e.at)}</td><td>{LANGS[e.lang]}</td><td>{e.tries}</td><td>{e.hints}</td>
          <td><button className="ghost" aria-label={`Delete ${clock(e.ms)} on ${e.p.title}`} onClick={() => { if (confirm(`Delete your ${clock(e.ms)} on ${e.p.title}? This can't be undone.`)) removeTrial(e.p.slug, e.at) }}><Icon name="close" size={16} /></button></td></tr>)}</tbody></table></div></details></section>
    </main>
  )
}
