import { classHighlighter, highlightCode } from '@lezer/highlight'
import { useMemo, useState } from 'react'
import { finish, reportFor, showDay, update, useStore, type Comment, type Kind, type Rating } from '../lib/store'
import { csharpLang } from '../ui/Editor'
import type { Cue } from '../data/chatter'
import { issueCount } from '../lib/muse'
import { Call, InterviewButton } from '../ui/Call'
import { CopyButton, Icon, MicText, DoneElsewhere, Rich } from '../ui/bits'

const KINDS: [Kind, string][] = [['block', 'Block on it'], ['nit', 'Nit'], ['ask', 'Ask the author']]

/** Lets the interviewers know something happened. */
function useCue() {
  const [cue, set] = useState<{ type: Cue; n: number }>()
  return [cue, (type: Cue) => set((c) => ({ type, n: (c?.n ?? 0) + 1 }))] as const
}

function Feedback({ day }: { day: string }) {
  const s = useStore()
  return (
    <section className="feedback">
      <h2>Send it to Muse</h2>
      <p>This copies today's results, your review and your .NET answers as one message. Paste it to Muse to get marked.</p>
      <CopyButton text={() => reportFor(s, day)}>Copy my answers for Muse</CopyButton>
      <label htmlFor="feedback">What Muse said back</label>
      <MicText label="What Muse said back" value={s.feedback[day]?.text ?? ''} rows={3} placeholder="Paste the reveal here to keep it with this day" onChange={(text) => update((x) => { x.feedback[day] = { text, at: Date.now() } })} />
    </section>
  )
}

/** One entry per line, each a list of [text, css class] pieces. */
function colour(code: string): [string, string][][] {
  const lines: [string, string][][] = [[]]
  highlightCode(code, csharpLang.parser.parse(code), classHighlighter, (text, cls) => { lines.at(-1)!.push([text, cls]) }, () => { lines.push([]) })
  return lines
}

export function ReviewPage({ day }: { day: string }) {
  const s = useStore()
  const saved = s.sets[day]?.review, r = saved && { ...saved, expected: saved.expected ?? issueCount(`${saved.brief} ${saved.outro}`) }
  const comments = s.reviews[day]?.comments ?? []
  const [open, setOpen] = useState<number | null>(null)
  const [kind, setKind] = useState<Kind>('block')
  const [text, setText] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [call, setCall] = useState(false)
  const [cue, tell] = useCue()
  const lines = useMemo(() => colour(r?.code ?? ''), [r?.code])
  if (!r) return <main className="page"><h1>No code review for {showDay(day)}</h1><a className="btn" href="#/import">Add a message from Muse</a></main>
  const key = `${day}|review`, inMuse = !!s.away?.[key], done = !!s.done[key] && !inMuse
  const put = (fn: (c: Comment[]) => Comment[]) => update((x) => { x.reviews[day] = { comments: fn(x.reviews[day]?.comments ?? []), at: Date.now() } })
  const close = () => { setOpen(null); setText(''); setEditing(null) }
  const save = () => {
    if (!text.trim()) return
    if (editing) put((c) => c.map((x) => (x.id === editing ? { ...x, text: text.trim(), kind } : x)))
    else put((c) => [...c, { id: crypto.randomUUID(), line: open!, kind, text: text.trim() }])
    if (!editing) tell('noted')
    close()
  }
  const composer = (
    <div className="composer">
      <div className="seg" role="radiogroup" aria-label="How serious">{KINDS.map(([k, label]) => <button key={k} role="radio" aria-checked={kind === k} className={k} onClick={() => setKind(k)}>{label}</button>)}</div>
      <MicText autoFocus label="Your comment" rows={2} value={text} onChange={setText} placeholder="What's wrong, what could happen, and what you'd do instead" />
      <div className="row"><button className="btn main" disabled={!text.trim()} onClick={save}>Save comment</button><button className="btn" onClick={close}>Cancel</button></div>
    </div>
  )
  const note = (c: Comment) => (
    <div key={c.id} className={`comment ${c.kind}`}><b>{KINDS.find(([k]) => k === c.kind)![1]}</b><p>{c.text}</p>
      <div className="row"><button className="link" onClick={() => { setOpen(c.line); setEditing(c.id); setKind(c.kind); setText(c.text) }}>Edit</button><button className="link" onClick={() => put((l) => l.filter((x) => x.id !== c.id))}>Delete</button></div></div>
  )
  // "Add points at checkout — a customer spends…" is one sentence in Muse's message, so show it as one.
  const [lead = '', ...rest] = r.brief.split('\n'), joined = /^[a-z]/.test(lead)
  return (
    <Call on={call} kind="review" title={r.title} cue={cue} onLeave={() => setCall(false)}><main className="page wide">
      <header><p className="soft">Code review, {showDay(day)}</p><h1 className={joined ? 'sentence' : ''}>{joined ? `${r.title}: ${lead}` : r.title}</h1>{(joined ? rest.length > 0 : r.brief) && <p>{joined ? rest.join('\n') : r.brief}</p>}{r.outro && <p className="soft">{r.outro}</p>}{!call && <InterviewButton onClick={() => setCall(true)} />}</header>
      <div className="tally">
        <p>{comments.length}{r.expected ? ` of ${r.expected}` : ''} {r.expected ? 'issues noted' : comments.length === 1 ? 'comment' : 'comments'}</p>
        {r.expected && <div className="pips">{Array.from({ length: Math.max(r.expected, comments.length) }, (_, i) => <i key={i} className={i < comments.length ? comments[i].kind : ''} />)}</div>}
        <p className="soft">Tap a line to comment on it.</p>
      </div>
      <div className="review">
        {lines.map((l, i) => {
          const n = i + 1, here = comments.filter((c) => c.line === n)
          return <div key={n}>
            <button className={`ln ${here.length ? 'has' : ''} ${open === n ? 'open' : ''}`} aria-label={`Comment on line ${n}: ${l.map((x) => x[0]).join('')}`} onClick={() => { if (open === n) close(); else { setOpen(n); setEditing(null); setText(''); } }}><i>{n}</i><code>{l.length ? l.map(([t, cls], k) => <span key={k} className={cls}>{t}</span>) : ' '}</code></button>
            {here.filter((c) => c.id !== editing).map(note)}{open === n && composer}
          </div>
        })}
      </div>
      <section>
        <h2>About the change as a whole</h2>
        {comments.filter((c) => !c.line && c.id !== editing).map(note)}
        {open === 0 ? composer : <button className="btn" onClick={() => { setOpen(0); setText(''); setEditing(null) }}>Add an overall comment</button>}
      </section>
      <div className="row">{inMuse ? <p>You did this one in Muse.</p> : <button className={`btn ${done ? '' : 'main'}`} disabled={!comments.length && !done} onClick={() => { finish(key, !done); if (!done) tell('finished') }}><Icon name="check" /> {done ? 'Review done. Reopen?' : 'Finish my review'}</button>}<DoneElsewhere keys={[key]} what="Code review" /></div>
      <Feedback day={day} />
    </main></Call>
  )
}

export const RATINGS: [Rating, string][] = [['solid', 'Got it'], ['shaky', 'Shaky'], ['missed', 'Missed it']]

export function QuestionsPage({ day }: { day: string }) {
  const s = useStore()
  const set = s.sets[day]
  const [call, setCall] = useState(false)
  const [cue, tell] = useCue()
  if (!set?.questions.length) return <main className="page"><h1>No .NET questions for {showDay(day)}</h1><a className="btn" href="#/import">Add a message from Muse</a></main>
  return (
    <Call on={call} kind="questions" title=".NET questions" cue={cue} onLeave={() => setCall(false)}><main className="page">
      <header><p className="soft">.NET questions, {showDay(day)}</p><h1>Answer like someone's across the table</h1>{set.questionsNote && <p className="soft">{set.questionsNote}</p>}{!call && <InterviewButton onClick={() => setCall(true)} />}</header>
      {set.questions.map((q, i) => {
        const key = `${day}|${i}`, a = s.answers[key], k = `${day}|q|${i}`, inMuse = !!s.away?.[k]
        const put = (part: object) => update((x) => { x.answers[key] = { ...(x.answers[key] ?? { text: '' }), ...part, at: Date.now() } })
        return (
          <section className="qa" key={key}>
            <h2><Rich text={q} /></h2>
            <MicText label={`Answer to question ${i + 1}`} value={a?.text ?? ''} rows={4} placeholder="Say it out loud with the mic, or type" onChange={(text) => put({ text })} />
            <div className="row">
              {inMuse ? <p>Done in Muse.</p> : <button className={`btn ${a?.done ? '' : 'main'}`} disabled={!a?.text.trim() && !a?.done} onClick={() => { put({ done: !a?.done }); finish(k, !a?.done); if (!a?.done) tell(set.questions.every((_, j) => j === i || s.done[`${day}|q|${j}`]) ? 'finished' : 'answered') }}><Icon name="check" /> {a?.done ? 'Answered. Reopen?' : 'That\'s my answer'}</button>}<DoneElsewhere keys={[k]} what={`Question ${i + 1}`} />
              {(a?.done || inMuse) && <div className="seg" role="radiogroup" aria-label="After the reveal, how did you do?">{RATINGS.map(([r, label]) => <button key={r} role="radio" aria-checked={a?.rating === r} onClick={() => put({ rating: r })}>{label}</button>)}</div>}
            </div>
            {a?.done && !a.rating && <p className="soft">Once Muse reveals the answer, mark how you did. You can filter by it later.</p>}
          </section>)
      })}
      <Feedback day={day} />
    </main></Call>
  )
}
