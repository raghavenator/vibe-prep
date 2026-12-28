import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { CUES, HELLO, TALK, type Bit, type Cue, type Kind, type Who } from '../data/chatter'
import { assign, fits, nextCast } from '../lib/cast'
import { shuffle } from '../lib/shuffle'
import { Icon } from './bits'
import { Interviewer, PEOPLE } from './Interviewers'

export const InterviewButton = ({ onClick }: { onClick: () => void }) => <button className="btn interview" onClick={onClick}><Icon name="video" /> Interview mode</button>

type Stage = [minutes: number, name: string, tip: string]
const STAGES: Record<Kind, Stage[]> = {
  problem: [[3, 'Clarify', 'Repeat the question back. Ask about empty input, repeats and limits.'], [6, 'Plan aloud', 'Say the slow way, then the better way, with its cost.'], [18, 'Write it', 'Keep talking while you type.'], [25, 'Test it', 'Walk one small example through your code, line by line.']],
  review: [[3, 'Read it through', 'Say what the change does before what\'s wrong with it.'], [14, 'Find the big ones', 'Start with what you\'d block on, and why.'], [20, 'Tidy up', 'Then the nits, and what you\'d ask the author.']],
  questions: [[1, 'Settle in', 'Pick any question. Start with the one-line answer.'], [15, 'Answer aloud', 'One line first, then an example, then a trade-off.']],
}
const nameOf = (w: Who) => PEOPLE.find((p) => p.id === w)!.name
const readTime = (text: string) => 2200 + text.length * 55

/** Turns the page into a video call: the page is the shared screen. The page stays in place, so no work is lost going in or out. */
export function Call({ on, kind, title, cue, onLeave, children }: { on: boolean; kind: Kind; title: string; cue?: { type: Cue; n: number }; onLeave: () => void; children: ReactNode }) {
  const [line, setLine] = useState<{ who: Who; text: string } | null>(null)
  const [cast, setCast] = useState<Who[]>([]), here = useRef(cast)
  const [hush, setHush] = useState(false)
  const [glad, setGlad] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined), deck = useRef<Bit[]>([]), quiet = useRef(hush), lastCue = useRef(cue?.n)
  quiet.current = hush
  const some = (bits: Bit[]) => shuffle(bits.filter((b) => fits(b, here.current)))
  const say = (part: Bit) => {
    clearTimeout(timer.current)
    const bit = assign(part, here.current, nameOf)
    const go = (i: number) => {
      if (i >= bit.length) { setLine(null); setGlad(false); rest(); return }
      setLine(bit[i])
      timer.current = setTimeout(() => { setLine(null); timer.current = setTimeout(() => go(i + 1), 450) }, readTime(bit[i].text))
    }
    go(0)
  }
  /** A comfortable silence, then someone speaks. */
  const rest = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      if (quiet.current || document.hidden) { rest(); return }
      if (!deck.current.length) deck.current = some(TALK[kind])
      say(deck.current.pop()!)
    }, 24000 + Math.random() * 22000)
  }
  // a different four each time, seated before the call is first drawn
  useLayoutEffect(() => { if (on) { here.current = nextCast(); deck.current = []; setCast(here.current) } }, [on])
  useEffect(() => {
    if (!on) return
    timer.current = setTimeout(() => { if (quiet.current) rest(); else say(some(HELLO)[0]) }, 1200)
    return () => { clearTimeout(timer.current); setLine(null); setGlad(false) }
  }, [on])
  useEffect(() => {
    if (!cue || cue.n === lastCue.current) return
    lastCue.current = cue.n
    if (!on) return
    if (cue.type === 'pass' || cue.type === 'finished') setGlad(true)
    if (!quiet.current) say(some(CUES[cue.type])[0])
    else if (cue.type === 'pass' || cue.type === 'finished') { clearTimeout(timer.current); timer.current = setTimeout(() => { setGlad(false); rest() }, 5000) }
  }, [cue, on])
  return (
    <div className={on ? 'call' : 'nocall'}>
      <div className={on ? 'share' : 'nocall'}>
        {on && <div className="sharebar"><p className={line ? 'covered' : ''}><i /> You're sharing <b>{title}</b></p>
          <p className="caption" aria-live="polite">{line && <><b>{nameOf(line.who)}</b> {line.text}</>}</p></div>}
        <div className={on ? 'screen' : 'nocall'}>{children}</div>
      </div>
      {on && <>
        <div className="gallery">{cast.map((id) => { const p = PEOPLE.find((x) => x.id === id)!, talking = line?.who === p.id; return (
          <figure key={p.id} className={talking ? 'speaking' : ''}>
            <Interviewer id={p.id} talking={talking && line!.text !== '...'} happy={glad} />
            <figcaption><b>{p.name}</b> <span>{p.job}</span></figcaption>
            {talking && <p className="bubble" aria-hidden="true">{line!.text}</p>}
          </figure>) })}</div>
        <div className="callbar"><CallClock kind={kind} />
          <button className="btn" aria-pressed={hush} onClick={() => { setHush(!hush); if (!hush) { setLine(null); rest() } }}><Icon name="chat" /> <span>{hush ? 'Let them talk' : 'Ask for quiet'}</span></button>
          <button className="btn leave" onClick={onLeave}><Icon name="close" /> <span>Leave call</span></button></div>
      </>}
    </div>
  )
}
function CallClock({ kind }: { kind: Kind }) {
  const [from] = useState(Date.now), [, tick] = useState(0)
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t) }, [])
  const s = Math.floor((Date.now() - from) / 1000), stage = STAGES[kind].find(([m]) => s < m * 60)
  return <div className="callclock"><b>{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</b><p><b>{stage?.[1] ?? 'Wrapping up'}</b> <span>{stage?.[2] ?? 'Say what you\'d do next, then finish at your own pace.'}</span></p></div>
}
