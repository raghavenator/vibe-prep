import { useEffect, useMemo, useRef, useState } from 'react'
import { bySlug, problems } from '../data/problems'
import { dayKey, isEmptySet, issueCount, parseMuse, type SetProblem } from '../lib/muse'
import { backup, dueIn, getState, parseDay, restore, rotation, saveSet, showDay, streak, today, update, useStore, type Rating } from '../lib/store'
import { bestOf, clock } from '../lib/trials'
import { Village, WINDOWS } from '../ui/Village'
import { Icon, DoneElsewhere, Rich } from '../ui/bits'
import { Mailbox } from '../ui/Nook'
import { january } from '../ui/January'
import { newYear } from '../ui/NewYear'
import { RATINGS } from './daily'

export const problemLink = (p: SetProblem) => `#/p/${p.slug}${bySlug.has(p.slug) ? '' : `/${encodeURIComponent(p.title)}`}`

function Task({ href, done, title, sub, away }: { href: string; done: boolean; title: string; sub?: string; away?: string[] }) {
  const link = <a className={`task ${done ? 'done' : ''}`} href={href}><i>{done && <Icon name="check" size={16} />}</i><span><b>{title}</b>{sub && <small>{sub}</small>}</span><Icon name="next" /></a>
  return away ? <div className="taskrow">{link}<DoneElsewhere keys={away} what={title} /></div> : link
}

async function pasteFromClipboard() {
  try { const text = await navigator.clipboard.readText(); sessionStorage.setItem('incoming', text) } catch { /* no permission: the import page has a box to paste into */ }
  location.hash = '#/import'
}

export function Today() {
  const s = useStore()
  const day = today(), set = s.sets[day]
  const picks = useMemo(() => set?.problems ?? rotation(getState()), [set, day])
  const lit = Object.keys(s.done).length, run = streak(s)
  const items = [
    ...picks.map((p) => !!s.done[`${day}|p|${p.slug}`]),
    ...(set?.review ? [!!s.done[`${day}|review`]] : []),
    ...(set?.questions ?? []).map((_, i) => !!s.done[`${day}|q|${i}`]),
  ]
  const left = items.filter((x) => !x).length
  const answered = set?.questions.filter((_, i) => s.done[`${day}|q|${i}`]).length ?? 0
  const party = newYear(), games = january(), issues = set?.review && (set.review.expected ?? issueCount(`${set.review.brief} ${set.review.outro}`))
  const village = Math.floor(Math.max(0, lit - 1) / WINDOWS) + 1
  return (
    <>
      <div className="hero"><Village lit={lit} smoke={run > 0} left={[items.length - left, left]} />
        <div className="sign"><h1>{left ? showDay(day) : 'All done for today'}</h1>
          <p>{lit === 0 ? 'Every problem, review and answer you finish lights a window. The village is waiting.' : left ? `${left} window${left === 1 ? '' : 's'} left to light today.` : 'Every window for today is lit. Go and rest.'}{run > 1 ? ` ${run} days in a row.` : ''}</p>
          {lit > 0 && <small>{((lit - 1) % WINDOWS) + 1} of {WINDOWS} lit{village > 1 ? ` in village ${village}` : ''}</small>}
          {party && <p className="newyear">{party.days ? `${party.days} day${party.days === 1 ? '' : 's'} until ${party.year}` : `Happy New Year ${party.year}!`}</p>}
          {games && !party && <p className="newyear">Tournament day {games.day} of 31</p>}</div>
      </div>
      <main className="page today">
        {!set && <section className="invite"><div><h2>Got today's message from Muse?</h2><p>Copy the whole thing and paste it in. The problems, code review and .NET questions sort themselves out.</p></div><button className="btn main" onClick={pasteFromClipboard}><Icon name="paste" /> Paste from Muse</button></section>}
        <section><h2>{set ? 'LeetCode' : 'LeetCode, while you wait'}</h2>
          {picks.map((p) => { const known = bySlug.get(p.slug); const k = `${day}|p|${p.slug}`; return <Task key={p.slug} away={[k]} href={problemLink(p)} done={!!s.done[`${day}|p|${p.slug}`]} title={p.title} sub={s.away?.[k] ? 'Done in LeetCode' : [p.fresh && 'New today', known ? `${known.difficulty}, ${known.topic.toLowerCase()}` : p.note ?? 'Scratch pad'].filter(Boolean).join(' · ')} /> })}</section>
        {set?.review && <section><h2>Code review</h2><Task away={[`${day}|review`]} href={`#/review/${day}`} done={!!s.done[`${day}|review`]} title={set.review.title} sub={s.away?.[`${day}|review`] ? 'Done in Muse' : `${s.reviews[day]?.comments.length ?? 0}${issues ? ` of ${issues}` : ''} issues noted`} /></section>}
        {!!set?.questions.length && <section><h2>.NET questions</h2><Task away={set.questions.map((_, i) => `${day}|q|${i}`)} href={`#/questions/${day}`} done={answered === set.questions.length} title={`${set.questions.length} questions`} sub={set.questions.every((_, i) => s.away?.[`${day}|q|${i}`]) ? 'Done in Muse' : answered ? `${answered} answered` : 'Say your answers out loud'} /></section>}
        <section><h2>Race yourself</h2><Task href="#/net/g/quiz/all" done={Object.keys(s.done).some((k) => k.startsWith(`${day}|net|`))} title="Ten .NET questions" sub={s.best['quiz:all'] ? `Beat ${s.best['quiz:all'].score.toLocaleString()}` : 'From your list of 99'} /></section>
        {set && <button className="post" onClick={pasteFromClipboard}><Mailbox /><span><b>Another message from Muse?</b><small>Swap today's set, or add one for another day.</small></span><span className="btn"><Icon name="paste" /> Paste it in</span></button>}
      </main>
    </>
  )
}

export function ImportPage({ given }: { given: string }) {
  const [text, setText] = useState(() => given || sessionStorage.getItem('incoming') || '')
  useEffect(() => { sessionStorage.removeItem('incoming') }, [])
  const set = useMemo(() => parseMuse(text), [text])
  const [day, setDay] = useState('')
  const s = useStore()
  const date = day || set.date, none = isEmptySet(set)
  return (
    <main className="page">
      <header><h1>Bring in Muse's message</h1><p>Paste the whole message, extra chat and all.</p></header>
      <textarea id="muse" className="paste" aria-label="Message from Muse" value={text} onChange={(e) => setText(e.target.value)} rows={text ? 6 : 10} placeholder={'Morning — Dec 26 set…\nLeetCode rotation\n1. Two Sum\n…'} autoFocus />
      {text.trim() && (none ? <p className="warn">No problems, review or questions found in that. Check that the whole message was copied.</p> : (
        <section className="found">
          <h2>Here's what I found</h2>
          <label>For <input id="set-day" type="date" value={date} onChange={(e) => setDay(e.target.value)} /></label>
          <h3>LeetCode</h3>{set.problems.length ? <ul>{set.problems.map((p) => <li key={p.slug}>{p.title}{p.fresh && ' (new)'}{!bySlug.has(p.slug) && <small> opens as a scratch pad, as it isn't in the app yet</small>}</li>)}</ul> : <p className="soft">None found</p>}
          <h3>Code review</h3><p className={set.review ? '' : 'soft'}>{set.review ? <>{set.review.title} <small>{set.review.code ? `${set.review.code.split('\n').length} lines of code` : 'no code found'}{set.review.expected ? `, ${set.review.expected} issues to find` : ''}</small></> : 'None found'}</p>
          <h3>.NET questions</h3>{set.questions.length ? <ol>{set.questions.map((q) => <li key={q}><Rich text={q} /></li>)}</ol> : <p className="soft">None found</p>}
          {s.sets[date] && <p className="warn">You already have a set for {showDay(date)}. This replaces its tasks. Your code, comments and answers stay.</p>}
          <button className="btn main" onClick={() => { saveSet({ ...set, date }, text); location.hash = '#/' }}><Icon name="check" /> {date === today() ? 'Start today\'s set' : `Save for ${showDay(date)}`}</button>
        </section>))}
      <details><summary>Quicker ways to get here</summary>
        <ul>
          <li><b>Computer:</b> copy the message, open Today, and press Ctrl+V anywhere.</li>
          <li><b>Android:</b> in Chrome, choose Add to Home screen. Then select Muse's message, tap Share, and pick Vibe Prep.</li>
          <li><b>iPhone:</b> copy the message, then tap Paste from Muse. Or make a Shortcut that takes text from the share sheet, URL-encodes it, and opens <code>{location.origin + location.pathname}#/import/</code> followed by that text.</li>
        </ul></details>
    </main>
  )
}

export function Library() {
  const s = useStore()
  const [find, setFind] = useState('')
  const topics = [...new Set(problems.map((p) => p.topic))]
  const hit = (t: string) => t.toLowerCase().includes(find.trim().toLowerCase())
  const solved = problems.filter((p) => s.solves[p.slug]).length
  const lucky = () => { const r = rotation(s); location.hash = problemLink(r[Math.floor(Math.random() * r.length)]) }
  return (
    <main className="page">
      <header><h1>Problems</h1><p>{solved} of {problems.length} solved. Solved ones come back after 2, 5, 12 and 30 days.</p></header>
      <div className="row"><input id="find" type="search" placeholder="Search by name or topic" aria-label="Search problems" value={find} onChange={(e) => setFind(e.target.value)} /><button className="btn" onClick={lucky}>Pick one for me</button></div>
      <label className="switch"><input id="fresh" type="checkbox" role="switch" checked={s.settings.fresh !== false} onChange={(e) => update((x) => { x.settings.fresh = e.target.checked })} /> Hide my old code on problems I've solved</label>
      <div className="trialrow"><label className="switch"><input id="trial" type="checkbox" role="switch" checked={!!s.settings.trial} onChange={(e) => update((x) => { x.settings.trial = e.target.checked })} /> Time trials: race the clock on every problem</label><a className="link" href="#/times"><Icon name="chart" size={18} /> See your times</a></div>
      {topics.map((topic) => { const list = problems.filter((p) => p.topic === topic && (hit(p.title) || hit(topic))); return list.length > 0 && (
        <section key={topic}><h2>{topic}</h2>{list.map((p) => { const d = dueIn(s, p.slug); return <Task key={p.slug} href={`#/p/${p.slug}`} done={d !== null && d > 0} title={p.title} sub={[p.difficulty, d === null ? '' : d <= 0 ? 'due for another go' : `back in ${d} day${d === 1 ? '' : 's'}`, s.trials[p.slug]?.length ? `best time ${clock(bestOf(s.trials[p.slug])!)}` : ''].filter(Boolean).join(' · ')} /> })}</section>) })}
    </main>
  )
}

export function Bank() {
  const s = useStore()
  const [only, setOnly] = useState<Rating | 'all'>('all')
  const [open, setOpen] = useState<string | null>(null)
  const all = Object.values(s.sets).sort((a, b) => (a.date < b.date ? 1 : -1)).flatMap((set) => set.questions.map((q, i) => ({ q, day: set.date, key: `${set.date}|${i}`, a: s.answers[`${set.date}|${i}`] })))
  const list = all.filter((x) => only === 'all' || x.a?.rating === only)
  return (
    <main className="page">
      <header><a className="link" href="#/net"><Icon name="prev" size={18} /> .NET street</a><h1>Questions from Muse</h1><p>Everything Muse has asked you. Try to answer before you open one.</p></header>
      {all.length > 0 && <div className="seg" role="radiogroup" aria-label="Show">{([['all', 'All'], ...RATINGS] as [Rating | 'all', string][]).map(([k, label]) => <button key={k} role="radio" aria-checked={only === k} onClick={() => setOnly(k)}>{label}</button>)}</div>}
      {!list.length && <p className="soft">{all.length ? 'None marked that way yet.' : 'Questions collect here once you bring in a message from Muse.'}</p>}
      {list.map((x) => <section className="flip" key={x.key}><button aria-expanded={open === x.key} onClick={() => setOpen(open === x.key ? null : x.key)}><Rich text={x.q} /></button>
        {open === x.key && <div><p className="said">{x.a?.text.trim() || 'You haven\'t answered this one.'}</p>{s.feedback[x.day]?.text && <details><summary>What Muse said that day</summary><p className="said">{s.feedback[x.day].text}</p></details>}<a className="link" href={`#/questions/${x.day}`}>Open {showDay(x.day, { day: 'numeric', month: 'short' })}</a></div>}</section>)}
    </main>
  )
}

export function Progress() {
  const s = useStore()
  const [msg, setMsg] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const counts = new Map<string, number>()
  Object.keys(s.done).forEach((k) => counts.set(k.slice(0, 10), (counts.get(k.slice(0, 10)) ?? 0) + 1))
  // Starts on the first active day, with a few weeks ahead to fill. After 16 weeks it moves along.
  const first = [...counts.keys()].filter((d) => d <= today()).sort()[0] ?? today()
  const sofar = Math.floor(Math.round((+parseDay(today()) - +parseDay(first)) / 864e5) / 7) + 1, weeks = Math.min(16, Math.max(4, sofar + 1)), start = parseDay(first)
  start.setDate(start.getDate() + Math.max(0, sofar - 16) * 7)
  const days = Array.from({ length: weeks * 7 }, (_, i) => { const d = new Date(start); d.setDate(d.getDate() + i); return dayKey(d) })
  const solves = Object.values(s.solves).flat()
  const past = Object.values(s.sets).sort((a, b) => (a.date < b.date ? 1 : -1))
  const load = async (f?: File) => { if (!f) return; try { restore(await f.text()); setMsg('Combined with what was already here.') } catch { setMsg('That file isn\'t a Vibe Prep backup.') } }
  const save = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([backup()], { type: 'application/json' })); a.download = `vibe-prep-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000) }
  return (
    <main className="page">
      <header><h1>Progress</h1></header>
      <dl className="figures"><div><dt>{streak(s) === 1 ? 'day' : 'days'} in a row</dt><dd>{streak(s)}</dd></div><div><dt>problems solved</dt><dd>{Object.keys(s.solves).length}</dd></div><div><dt>solves, repeats included</dt><dd>{solves.length}</dd></div><div><dt>reviews done</dt><dd>{Object.keys(s.done).filter((k) => k.endsWith('|review')).length}</dd></div><div><dt>.NET answers</dt><dd>{Object.keys(s.done).filter((k) => k.includes('|q|')).length}</dd></div></dl>
      <section><h2>{sofar > 16 ? 'Last 16 weeks' : !counts.size ? 'Starting today' : first === today() ? 'Started today' : `Since ${showDay(first, { day: 'numeric', month: 'long' })}`}</h2><div className="heat">{days.map((d) => { const n = counts.get(d) ?? 0; return <i key={d} title={`${showDay(d, { day: 'numeric', month: 'short' })}: ${n} finished`} className={d > today() ? 'later' : n > 5 ? 'l3' : n > 2 ? 'l2' : n ? 'l1' : ''} /> })}</div></section>
      {Object.keys(s.trials).length > 0 && <section><h2>Time trials</h2><a className="btn" href="#/times"><Icon name="timer" /> See your times and graphs</a></section>}
      {past.length > 0 && <section><h2>Past sets</h2>{past.map((x) => <div className="past" key={x.date}><b>{showDay(x.date, { weekday: 'short', day: 'numeric', month: 'short' })}</b><span>{x.problems.map((p) => <a key={p.slug} href={problemLink(p)}>{p.title}</a>)}{x.review && <a href={`#/review/${x.date}`}>Code review</a>}{x.questions.length > 0 && <a href={`#/questions/${x.date}`}>.NET questions</a>}</span></div>)}</section>}
      <section><h2>Move between phone and computer</h2><p>Your work is saved in this browser only. To carry it over, save a backup here and open it on the other device. Both sides are combined, so nothing is lost.</p>
        <div className="row"><button className="btn" onClick={save}>Save a backup</button><button className="btn" onClick={() => file.current!.click()}>Open a backup</button><input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { void load(e.target.files?.[0]); e.target.value = '' }} /></div>{msg && <p role="status">{msg}</p>}</section>
    </main>
  )
}

/** Ctrl+V anywhere on Today starts an import. */
export function usePasteToImport(active: boolean) {
  useEffect(() => {
    if (!active) return
    const on = (e: ClipboardEvent) => {
      const text = e.clipboardData?.getData('text') ?? ''
      if (isEmptySet(parseMuse(text))) return
      sessionStorage.setItem('incoming', text)
      location.hash = '#/import'
    }
    addEventListener('paste', on)
    return () => removeEventListener('paste', on)
  }, [active])
}
