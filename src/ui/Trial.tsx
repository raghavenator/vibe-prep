import { useEffect, useState } from 'react'
import { bySlug } from '../data/problems'
import type { Problem } from '../data/types'
import { aimFor, bestOf, clock, elapsed, spell, type Race, type Trial } from '../lib/trials'
import { dropRace, pauseRace, resumeRace, useStore } from '../lib/store'
import { Icon } from './bits'
import { Cat, Porch } from './Nook'

/** Covers the page before a time trial starts, and while one is paused, so nobody peeks. */
export function Gate({ p, race, draft, ready, onStart, onSkip, onStop }: { p: Problem; race?: Race; draft: boolean; ready: boolean; onStart: () => void; onSkip: () => void; onStop: () => void }) {
  const s = useStore(), best = bestOf(s.trials[p.slug])
  return (
    <section className="gate">
      <Porch seed={p.slug} lit={!!s.solves[p.slug]?.length}><h1>{p.title}</h1><p>{race ? 'Paused' : 'Time trial'}</p></Porch>
      <div className="gate-body">
        <p className="gate-time">{clock(race ? elapsed(race) : best ?? aimFor(p))}</p>
        {race ? <><p>on the clock. The puzzle is covered until you carry on.</p>
          <div className="row"><button className="btn main" autoFocus onClick={() => resumeRace(p.slug)}><Icon name="play" /> Carry on</button><button className="btn" onClick={onStop}>Stop the trial</button></div></>
        : <><p>{best === null ? `is a good time to aim for on ${p.difficulty === 'Easy' ? 'an easy' : `a ${p.difficulty.toLowerCase()}`} one. Your own best takes over after your first go.` : 'is your best so far. Can you beat it?'}</p>
          <p className="soft">The puzzle appears when the clock starts, and the clock stops when you hand in code that passes every test.{draft && ' What you\'ve already written here will be put away, not deleted.'}{!ready && ' The code runner is still loading, so it\'s best to wait a moment.'}</p>
          <div className="row"><button className="btn main" autoFocus onClick={onStart}><Icon name="timer" /> Start the clock</button><button className="btn" onClick={onSkip}>Just practise</button></div></>}
      </div>
    </section>
  )
}

/** The running clock, with a cat walking home at the pace of your best time. */
export function RaceBar({ race, onStop }: { race: Race; onStop: () => void }) {
  const s = useStore(), p = bySlug.get(race.slug)!, best = bestOf(s.trials[race.slug]), target = best ?? aimFor(p)
  const [, tick] = useState(0)
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 250); return () => clearInterval(t) }, [])
  const ms = elapsed(race), part = Math.min(1, ms / target), over = ms > target
  return (
    <div className="racebar">
      <b role="timer" aria-label="Time so far">{clock(ms)}</b>
      <div className="track" aria-hidden="true"><i style={{ width: `${part * 100}%` }} /><span style={{ left: `${part * 100}%` }}><Cat mood="awake" size={46} /></span>
        <svg width="30" height="30" viewBox="0 0 26 26"><path d="M2 12 13 3l11 9v12H2z" fill="#8a5b78" /><path d="M9 13h8v8H9z" fill="#ffc47a" /></svg></div>
      <p>{over ? <>{clock(ms - target)} past {best === null ? 'the aim' : 'your best'}</> : <>{best === null ? 'Aim for' : 'Best'} {clock(target)}</>}</p>
      <button className="btn" onClick={() => pauseRace(race.slug)}><Icon name="pause" /> <span>Pause</span></button>
      <button className="ghost words" onClick={onStop}>Stop</button>
    </div>
  )
}
export const stopRace = () => { if (!confirm('Stop this time trial? This time won\'t be saved.')) return false; dropRace(); return true }

/** What the finished trial says for itself. */
export function RaceResult({ trial, before, onAgain }: { trial: Trial; before: number | null; onAgain: () => void }) {
  const gap = before === null ? 0 : trial.ms - before
  return (
    <div className="raced">
      <p className="gate-time">{clock(trial.ms)}</p>
      <p>{before === null ? 'Your first time on this one. Now there\'s something to beat.' : gap < 0 ? `A new best, ${gap > -1000 ? 'by a whisker' : `${spell(-gap)} faster`} than before.` : gap < 1000 ? 'Level with your best, to the second.' : `${spell(gap)} behind your best of ${clock(before)}.`}{trial.tries === 1 && !trial.hints ? ' First try, no hints.' : ''}</p>
      <div className="row"><button className="btn main" onClick={onAgain}><Icon name="timer" /> Race it again</button><a className="btn" href="#/times">See your times</a></div>
    </div>
  )
}
