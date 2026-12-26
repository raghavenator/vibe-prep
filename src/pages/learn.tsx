import { highlightCode, classHighlighter } from '@lezer/highlight'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { play } from '../data/netplay'
import { bestKey, byId, cards, finishRun, GAMES, gaps, heard, inTopic, isDue, known, KNOWN, level, main, mark, pick, shuffle, topicName, TOPICS, type Card, type Game, type Outcome } from '../lib/learn'
import { canListen, useSpeech } from '../lib/speech'
import { getState, update, useStore } from '../lib/store'
import { canSpeak, sentences, useReader, useVoices } from '../lib/voice'
import { Icon, Rich } from '../ui/bits'
import { csharpLang } from '../ui/Editor'
import { TOYS } from '../ui/NetScenes'
import '../learn.css'

// ---------- shared pieces ----------
function Code({ code }: { code: string }) {
  const out = useMemo(() => { const parts: ReactNode[] = []; let k = 0; highlightCode(code, csharpLang.parser.parse(code), classHighlighter, (t, c) => parts.push(c ? <span key={k++} className={c}>{t}</span> : t), () => parts.push('\n')); return parts }, [code])
  return <pre className="code" tabIndex={0}>{out}</pre>
}
export function Picture({ pic }: { pic: string }) {
  if (pic.includes(' = ')) return <div className="versus">{pic.split(' | ').map((c) => { const [t, pts] = c.split(' = '); return <div key={t}><b>{t}</b>{pts.split('; ').map((x) => <span key={x}>{x}</span>)}</div> })}</div>
  return <ol className="flow">{pic.split(' -> ').map((x, i) => <li key={i}>{x}</li>)}</ol>
}
const Level = ({ lv }: { lv: number }) => <span className="level-pips" role="img" aria-label={`Known ${lv} out of 5`}>{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= lv ? 'on' : ''} />)}</span>

/** Text that can be read aloud, with the sentence being read lit up. */
function Spoken({ text, label, big }: { text: string; label: string; big?: boolean }) {
  const parts = useMemo(() => sentences(text), [text])
  const { at, speaking, read, stop } = useReader()
  return <div className={`spoken ${big ? 'big' : ''}`}>
    <p>{parts.map((p, i) => <span key={i} className={i === at ? 'now' : ''}><Rich text={p} /> </span>)}</p>
    {canSpeak && <button className="listen" aria-pressed={speaking} onClick={() => (speaking ? stop() : read(parts))}><Icon name={speaking ? 'pause' : 'sound'} /> {speaking ? 'Stop' : label}</button>}
  </div>
}
function VoiceSettings() {
  const s = useStore(), list = useVoices()
  if (!canSpeak) return <p className="soft">This browser can't read aloud.</p>
  return <div className="row voices">
    {list.length > 1 && <label>Voice <select id="voice" value={s.settings.voice ?? ''} onChange={(e) => update((x) => { x.settings.voice = e.target.value || undefined })}><option value="">Best available</option>{list.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name.replace(/^Microsoft |^Google /, '')}</option>)}</select></label>}
    <label>Speed <select id="rate" value={s.settings.rate ?? 1} onChange={(e) => update((x) => { x.settings.rate = +e.target.value })}>{[0.8, 0.9, 1, 1.15, 1.3, 1.5, 1.75].map((r) => <option key={r} value={r}>{r}x</option>)}</select></label>
  </div>
}

// ---------- hub ----------
const ROOFS = ['M4 46 60 6l56 40z', 'M10 46V22l50-14 50 14v24z', 'M4 46 34 12h52l30 34z', 'M4 46 60 14l56 32z']
const WALLS = ['#6b4260', '#54466f', '#7a4c4a', '#4d5570', '#6a5446', '#5c3f5f', '#4a5a58', '#7a4358', '#575068']
function House({ t, i }: { t: (typeof TOPICS)[number]; i: number }) {
  const s = useStore(), list = inTopic(t.id), k = known(s, list), due = list.filter((c) => isDue(s, c.id)).length
  const cols = list.length > 12 ? 5 : list.length > 8 ? 4 : 3, rows = Math.ceil(list.length / cols), size = 14, gap = 5
  const w = cols * size + (cols - 1) * gap, h = 46 + rows * 21 + 34
  return <a className="house" href={`#/net/t/${t.id}`} aria-label={`${t.name}: ${k} of ${list.length} known${due ? `, ${due} due` : ''}`}>
    <svg viewBox={`0 0 120 ${h}`} aria-hidden="true">
      <path d="M88 4h12v30H88z" fill="#3a2838" /><path d={ROOFS[i % 4]} fill="#38243a" /><path d={ROOFS[i % 4]} fill="#ffffff" opacity=".05" clipPath="inset(0 50% 0 0)" />
      <path d={`M10 46h100v${h - 46}H10z`} fill={WALLS[i]} /><path d={`M82 46h28v${h - 46}H82z`} fill="#000" opacity=".14" />
      {list.map((c, n) => { const lv = level(s, c.id); return <rect key={c.id} x={60 - w / 2 + (n % cols) * (size + gap)} y={54 + Math.floor(n / cols) * 21} width={size} height="16" rx="2" fill={lv >= KNOWN ? '#ffc47a' : lv > 0 ? '#a8704f' : '#24172a'} /> })}
      <path d={`M51 ${h}v-20a9 9 0 0 1 18 0v20z`} fill="#2a1a28" /><circle cx="65" cy={h - 10} r="1.4" fill="#ffc47a" />
    </svg>
    <b>{t.name}</b><small>{k} of {list.length}{due > 0 && `, ${due} due`}</small>
  </a>
}
function GameList({ topic }: { topic: string }) {
  const s = useStore()
  return <div className="games">{GAMES.map((g) => { const b = s.best[bestKey(g.id, topic)]; return <a key={g.id} href={`#/net/g/${g.id}/${topic}`}><Icon name={g.icon} size={24} /><b>{g.name}</b><span>{g.about}</span><em>{b ? <>Beat {b.score.toLocaleString()}</> : 'Set your first score'}</em></a> })}</div>
}
function Hub() {
  const s = useStore()
  const k = known(s, main), due = main.filter((c) => isDue(s, c.id)).length, begun = Object.keys(s.learn).length > 0, glow = main.filter((c) => { const lv = level(s, c.id); return lv > 0 && lv < KNOWN }).length
  return <>
    <div className="street"><div className="street-in">
      <div className="street-sign"><h1>{k === 99 ? 'Every window is lit' : 'Light up .NET street'}</h1><p>{begun ? `${k} of 99 windows lit${glow ? `, and ${glow} glowing` : ''}.${due ? ` ${due} could use another look today.` : ''}` : '99 interview answers, one window each. Get one right three times and its light stays on.'}</p>
        <div className="row"><a className="btn main" href="#/net/g/quiz/all"><Icon name="play" /> {begun ? 'Play today\'s ten' : 'Start with ten'}</a><a className="btn" href="#/net/listen/all"><Icon name="sound" /> Just listen</a></div></div>
      <div className="houses">{TOPICS.map((t, i) => <House key={t.id} t={t} i={i} />)}</div>
    </div></div>
    <main className="page wide">
      <section><h2>Race your best self</h2><p className="soft">Every game keeps your best run. Next time, it runs beside you.</p><GameList topic="all" /></section>
      <Finder />
      <section><h2>From Muse</h2><p>The questions from your daily messages, with the answers you gave.</p><a className="link" href="#/bank">Open your Muse questions</a></section>
      <section><h2>Reading aloud</h2><VoiceSettings /></section>
    </main></>
}
function Finder() {
  const [find, setFind] = useState('')
  const f = find.trim().toLowerCase()
  const list = f.length < 2 ? [] : cards.filter((c) => c.q.toLowerCase().includes(f) || c.say.toLowerCase().includes(f)).slice(0, 12)
  return <section><h2>Look something up</h2><input id="find-net" type="search" placeholder="N+1, deadlock, IOptions..." aria-label="Search the .NET answers" value={find} onChange={(e) => setFind(e.target.value)} />
    {f.length >= 2 && !list.length && <p className="soft">Nothing about that in the list.</p>}<CardList list={list} /></section>
}
function CardList({ list }: { list: Card[] }) {
  const s = useStore()
  return <div className="cardlist">{list.map((c) => <a key={c.id} href={`#/net/c/${c.id}`}><span><Rich text={c.q} /></span>{play[c.id] ? <Level lv={level(s, c.id)} /> : <small>Follow-up</small>}</a>)}</div>
}

// ---------- topic and card ----------
function Topic({ id }: { id: string }) {
  const s = useStore()
  const t = TOPICS.find((x) => x.id === id)
  if (!t) return <Missing />
  const list = inTopic(id), more = cards.filter((c) => c.topic === id && !play[c.id]), [title, Toy] = TOYS[id]
  const first = list.find((c) => isDue(s, c.id)) ?? list.find((c) => !s.learn[c.id]) ?? list[0]
  return <main className="page wide">
    <header><a className="link" href="#/net"><Icon name="prev" size={18} /> The street</a><h1>{t.name}</h1><p>{known(s, list)} of {list.length} known. {t.about}.</p></header>
    <section className="toy"><h2>{title}</h2><Toy /></section>
    <div className="row"><a className="btn main" href={`#/net/c/${first.id}`}><Icon name="chat" /> Go through the cards</a><a className="btn" href={`#/net/listen/${id}`}><Icon name="sound" /> Listen to this topic</a></div>
    <section><h2>Games on this topic</h2><GameList topic={id} /></section>
    <section><h2>All {list.length} questions</h2><CardList list={list} /></section>
    {more.length > 0 && <section><h2>Follow-ups you asked</h2><CardList list={more} /></section>}
  </main>
}
function CardPage({ id }: { id: string }) {
  const c = byId.get(id)
  const s = useStore()
  const [open, setOpen] = useState(false)
  const list = c ? cards.filter((x) => x.topic === c.topic) : [], i = list.findIndex((x) => x.id === id)
  const next = list[(i + 1) % list.length]
  const go = (right?: boolean) => { if (right !== undefined && c && play[c.id]) mark(c.id, right); location.hash = `#/net/c/${next.id}` }
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (/INPUT|TEXTAREA|SELECT|BUTTON|A/.test((e.target as HTMLElement).tagName) && e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setOpen(true) } if (e.key === 'ArrowRight') location.hash = `#/net/c/${next.id}`; if (e.key === 'ArrowLeft') location.hash = `#/net/c/${list.at((i - 1) % list.length)!.id}` }
    addEventListener('keydown', on); return () => removeEventListener('keydown', on)
  })
  if (!c) return <Missing />
  const p = play[id]
  return <main className="page cardpage">
    <div className="cardnav"><a className="link" href={`#/net/t/${c.topic}`}><Icon name="prev" size={18} /> {topicName(c.topic)}</a><span className="soft">{i + 1} of {list.length}</span>{p && <Level lv={level(s, id)} />}</div>
    <h1><Rich text={c.q} /></h1>
    {!open ? <div className="think"><p>Say your answer first, out loud if you can.</p><button className="btn main" autoFocus onClick={() => setOpen(true)}>Show the answer</button></div> : <>
      <p className="plain"><Rich text={c.plain} /></p>
      {p && <Picture pic={p.pic} />}
      <section className="sayit"><h2>Say it like this</h2><Spoken text={c.say} label="Hear it" /></section>
      {c.body.length > 0 && <details><summary>The full answer</summary><div className="full-answer">{canSpeak && <Whole card={c} />}{c.body.map((b, n) => (typeof b === 'string' ? <p key={n}><Rich text={b} /></p> : <Code key={n} code={b.c} />))}</div></details>}
      <div className="row sticky">{p ? <><button className="btn main" onClick={() => go(true)}><Icon name="check" /> I had it</button><button className="btn" onClick={() => go(false)}>Not yet</button></> : <button className="btn main" onClick={() => go()}>Next card</button>}</div>
    </>}
  </main>
}
function Whole({ card }: { card: Card }) {
  const { speaking, read, stop } = useReader()
  return <button className="listen" aria-pressed={speaking} onClick={() => (speaking ? stop() : read([card.plain, ...card.body.filter((b): b is string => typeof b === 'string')].flatMap(sentences)))}><Icon name={speaking ? 'pause' : 'sound'} /> {speaking ? 'Stop' : 'Read the whole answer'}</button>
}
const Missing = () => <main className="page"><h1>That page isn't here</h1><a className="link" href="#/net">Back to .NET street</a></main>

// ---------- hands-free ----------
function Listen({ topic }: { topic: string }) {
  const list = useMemo(() => (topic === 'all' ? pick(getState(), 'all', 99) : inTopic(topic)), [topic])
  const [i, setI] = useState(0)
  const [on, setOn] = useState(false)
  const [think, setThink] = useState(4)
  const [full, setFull] = useState(false)
  const c = list[i % list.length]
  const parts = useMemo(() => [c.q, think, ...(full ? [c.plain, ...c.body.filter((b): b is string => typeof b === 'string')].flatMap(sentences) : []), ...sentences(c.say), 1.5], [c, think, full])
  const { at, read, stop } = useReader(() => setI((n) => (n + 1) % list.length))
  useEffect(() => { if (on) read(parts); else stop() }, [on, parts, read, stop])
  const skip = (n: number) => setI((i + n + list.length) % list.length)
  if (!canSpeak) return <main className="page"><h1>Listening isn't available</h1><p>This browser can't read text aloud. Try Chrome, Edge or Safari.</p><a className="link" href="#/net">Back to .NET street</a></main>
  const answering = at > 1
  return <main className="page listenpage">
    <a className="link" href={topic === 'all' ? '#/net' : `#/net/t/${topic}`}><Icon name="prev" size={18} /> {topicName(topic)}</a>
    <div className="radio">
      <p className="soft">{i + 1} of {list.length}</p>
      <h1><Rich text={c.q} /></h1>
      <p className="radio-say">{!on ? 'Press play. You\'ll hear a question, get a moment to answer it, then hear a good answer.' : at === 1 ? 'Your turn. Say your answer.' : answering && typeof parts[at] === 'string' ? <Rich text={parts[at] as string} /> : ''}</p>
      {on && at === 1 && <i className="fuse" key={c.id} style={{ animationDuration: `${think}s` }} />}
      <div className="transport"><button className="ghost" aria-label="Previous question" onClick={() => skip(-1)}><Icon name="prev" size={26} /></button><button className="round" aria-label={on ? 'Pause' : 'Play'} onClick={() => setOn(!on)}><Icon name={on ? 'pause' : 'play'} size={26} /></button><button className="ghost" aria-label="Next question" onClick={() => skip(1)}><Icon name="next" size={26} /></button></div>
    </div>
    <div className="row voices"><label>Time to think <select id="think" value={think} onChange={(e) => setThink(+e.target.value)}>{[2, 4, 8, 15, 30].map((n) => <option key={n} value={n}>{n} seconds</option>)}</select></label>
      <label>Answer <select id="full" value={full ? 'full' : 'short'} onChange={(e) => setFull(e.target.value === 'full')}><option value="short">Short</option><option value="full">Full</option></select></label></div>
    <VoiceSettings />
  </main>
}

// ---------- games ----------
interface Miss { id: string }
/** You and your best run, side by side. `ghost` is what your best run had at this point. */
function Race({ score, ghost, best }: { score: number; ghost: number | null; best: number | null }) {
  const top = Math.max(score, best ?? 1000)
  return <div className="race"><div><span>You</span><i><s style={{ width: `${(score / top) * 100}%` }} /></i><b>{score.toLocaleString()}</b></div>
    {best !== null && <div className="ghosted-run"><span>Your best</span><i><s style={{ width: `${((ghost ?? 0) / top) * 100}%` }} /></i><b>{(ghost ?? 0).toLocaleString()}</b></div>}</div>
}
function Curve({ runs }: { runs: { score: number }[] }) {
  if (runs.length < 2) return null
  const top = Math.max(...runs.map((r) => r.score), 1)
  return <figure className="curve"><figcaption>Your last {runs.length} runs</figcaption><div>{runs.map((r, i) => <i key={i} title={r.score.toLocaleString()} className={i === runs.length - 1 ? 'last' : ''} style={{ height: `${Math.max(4, (r.score / top) * 100)}%` }} />)}</div></figure>
}
function Result({ game, topic, out, right, total, missed, again }: { game: Game; topic: string; out: Outcome; right: number; total: number; missed: Miss[]; again: () => void }) {
  const gapTo = out.before === null ? 0 : out.before - out.score
  const ids = [...new Set(missed.map((m) => m.id))]
  return <main className="page result">
    <div className={`finish ${out.record ? 'record' : ''}`}><p>{GAMES.find((g) => g.id === game)!.name}, {topicName(topic).toLowerCase().replace('.net', '.NET').replace('linq', 'LINQ').replace('ef core', 'EF Core').replace('asp.net core', 'ASP.NET Core').replace('gc', 'GC').replace('c#', 'C#')}</p>
      <h1>{out.score.toLocaleString()}</h1>
      <p className="verdict">{out.score === 0 ? 'No points this time. The misses below are the ones to look at.' : out.before === null ? 'That\'s your first score. Now you have someone to beat.' : out.record ? `New best. You beat yourself by ${(out.score - out.before).toLocaleString()}.` : gapTo === 0 ? 'Exactly level with your best.' : `${gapTo.toLocaleString()} short of your best.`}</p>
      <p>{right} of {total} right</p></div>
    <Curve runs={out.runs} />
    <div className="row"><button className="btn main" autoFocus onClick={again}><Icon name="undo" /> Go again</button><a className="btn" href={topic === 'all' ? '#/net' : `#/net/t/${topic}`}>Done</a></div>
    {ids.length > 0 && <section><h2>Worth another look</h2><CardList list={ids.map((id) => byId.get(id)!)} /></section>}
  </main>
}
/** Score keeping shared by every game. */
function useRun(game: Game, topic: string) {
  const [best] = useState(() => getState().best[bestKey(game, topic)] ?? null)
  const [score, setScore] = useState(0)
  const [right, setRight] = useState(0)
  const [missed, setMissed] = useState<Miss[]>([])
  const [out, setOut] = useState<Outcome | null>(null)
  const trail = useRef<number[]>([]), now = useRef(0), over = useRef(false)
  const add = (n: number) => { now.current = Math.max(0, now.current + n); setScore(now.current) }
  return { best, score, right, missed, out, trail, now, add, setRight, miss: (id: string) => setMissed((m) => [...m, { id }]), end: () => { if (over.current) return; over.current = true; setOut(finishRun(game, topic, now.current, trail.current)) } }
}
const Top = ({ topic, children }: { topic: string; children: ReactNode }) => <div className="gametop"><a className="ghost" aria-label="Leave the game" href={topic === 'all' ? '#/net' : `#/net/t/${topic}`}><Icon name="close" /></a>{children}</div>

function Quiz({ topic, again }: { topic: string; again: () => void }) {
  const run = useRun('quiz', topic)
  const list = useMemo(() => pick(getState(), topic, 10), [topic])
  const [i, setI] = useState(0)
  const [chosen, setChosen] = useState<string | null>(null)
  const [streak, setStreak] = useState(0)
  const [gain, setGain] = useState(0)
  const start = useRef(performance.now())
  const c = list[i], p = play[c.id]
  const options = useMemo(() => shuffle([p.right, ...p.wrong]), [p])
  const choose = (o: string) => {
    if (chosen) return
    const right = o === p.right, secs = (performance.now() - start.current) / 1000, s = right ? streak + 1 : 0
    const pts = right ? 100 + Math.round(Math.max(0, 1 - secs / 20) * 60) + Math.min(5, s - 1) * 10 : 0
    setChosen(o); setStreak(s); setGain(pts); run.add(pts); run.trail.current.push(run.now.current); mark(c.id, right)
    if (right) run.setRight((n) => n + 1); else run.miss(c.id)
  }
  const next = () => { if (i + 1 === list.length) { run.end(); return } setI(i + 1); setChosen(null); start.current = performance.now() }
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (run.out) return; const n = +e.key; if (n >= 1 && n <= 4) choose(options[n - 1]); else if (chosen && e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'BUTTON') next() }
    addEventListener('keydown', on); return () => removeEventListener('keydown', on)
  })
  if (run.out) return <Result game="quiz" topic={topic} out={run.out} right={run.right} total={list.length} missed={run.missed} again={again} />
  const done = i + (chosen ? 1 : 0)
  return <main className="page game">
    <Top topic={topic}><Race score={run.score} ghost={done ? run.best?.trail[done - 1] ?? run.best?.score ?? 0 : 0} best={run.best?.score ?? null} /></Top>
    <div className="qhead"><span>{i + 1} of {list.length}</span><span>{topicName(c.topic)}</span>{streak > 1 && <span className="hot">{streak} in a row</span>}</div>
    {!chosen && <i className="fuse" key={c.id} style={{ animationDuration: '20s' }} />}
    <h1 className="ask">{p.ask}</h1>
    <div className="options">{options.map((o, n) => <button key={o} disabled={!!chosen} className={chosen ? (o === p.right ? 'correct' : o === chosen ? 'wrong' : 'off') : ''} onClick={() => choose(o)}><i>{n + 1}</i><span>{o}</span></button>)}</div>
    {chosen && <div className="after" aria-live="polite"><h2>{chosen === p.right ? `Right, +${gain}` : 'Not that one'}</h2><p>{p.yes}</p><Picture pic={p.pic} /><Spoken key={c.id} text={c.say} label="Hear it" /><div className="row sticky"><button className="btn main" autoFocus onClick={next}>{i + 1 === list.length ? 'See how you did' : 'Next'}</button></div></div>}
  </main>
}

const BLITZ = 60
function Trap({ topic, again }: { topic: string; again: () => void }) {
  const run = useRun('trap', topic)
  const deck = useMemo(() => shuffle(inTopic(topic).flatMap((c) => [{ c, t: play[c.id].yes, ok: true }, { c, t: play[c.id].no, ok: false }])), [topic])
  const [on, setOn] = useState(false)
  const [i, setI] = useState(0)
  const [left, setLeft] = useState(BLITZ)
  const [flash, setFlash] = useState<null | { ok: boolean; text: string }>(null)
  const [combo, setCombo] = useState(0)
  const from = useRef(0)
  const card = deck[i % deck.length]
  useEffect(() => {
    if (!on || run.out) return
    const t = setInterval(() => {
      const gone = (performance.now() - from.current) / 1000
      while (run.trail.current.length < Math.min(BLITZ, Math.floor(gone))) run.trail.current.push(run.now.current)
      setLeft(Math.max(0, Math.ceil(BLITZ - gone)))
      if (gone >= BLITZ) run.end()
    }, 200)
    return () => clearInterval(t)
  })
  const answer = (says: boolean) => {
    if (!on || run.out) return
    const ok = says === card.ok
    if (ok) { run.add(50 + Math.min(5, combo) * 10); run.setRight((n) => n + 1); setCombo(combo + 1) } else { run.add(-40); run.miss(card.c.id); setCombo(0); mark(card.c.id, false) }
    setFlash({ ok, text: ok ? (combo > 1 ? `${combo + 1} in a row` : 'Yes') : card.ok ? `That one was true: ${card.t}` : `That was a trap. ${play[card.c.id].yes}` })
    setI(i + 1)
  }
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft') answer(false); if (e.key === 'ArrowRight') answer(true) }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) })
  if (run.out) return <Result game="trap" topic={topic} out={run.out} right={run.right} total={i} missed={run.missed} again={again} />
  const sec = BLITZ - left
  return <main className="page game trapgame">
    <Top topic={topic}><Race score={run.score} ghost={run.best && sec ? run.best.trail[sec - 1] ?? 0 : 0} best={run.best?.score ?? null} /><b className={`clock ${left <= 10 ? 'low' : ''}`}>{left}</b></Top>
    {!on ? <div className="think"><h1>True, or a trap?</h1><p>You have one minute. Right answers build a streak worth more each time. A wrong one costs 40.</p><button className="btn main" autoFocus onClick={() => { from.current = performance.now(); setOn(true) }}>Start the clock</button></div> : <>
      <div className="claim" key={i}><small>{topicName(card.c.topic)}</small><h1>{card.t}</h1></div>
      <div className="verdicts"><button className="no" onClick={() => answer(false)}>Trap</button><button className="yes" onClick={() => answer(true)}>True</button></div>
      <p className={`flash ${flash ? (flash.ok ? 'good' : 'warn') : 'soft'}`} aria-live="polite">{flash?.text ?? 'Arrow keys work too: left for trap, right for true.'}</p></>}
  </main>
}

function Gaps({ topic, again }: { topic: string; again: () => void }) {
  const run = useRun('gaps', topic)
  const list = useMemo(() => pick(getState(), topic, 5), [topic])
  const [i, setI] = useState(0)
  const [filled, setFilled] = useState(0)
  const [slips, setSlips] = useState(0)
  const [bad, setBad] = useState<string | null>(null)
  const start = useRef(performance.now())
  const c = list[i], parts = useMemo(() => gaps(c.say, play[c.id].keys), [c])
  const words = useMemo(() => parts.flatMap((p) => (typeof p === 'string' ? [] : [p.gap])), [parts])
  const bank = useMemo(() => {
    const extra = shuffle(inTopic(c.topic).filter((x) => x.id !== c.id).flatMap((x) => play[x.id].keys)).filter((k) => !words.some((w) => w.toLowerCase() === k.toLowerCase()) && !c.say.toLowerCase().includes(k.toLowerCase())).slice(0, 2)
    return shuffle([...words, ...extra].map((w, n) => ({ w, n })))
  }, [c, words])
  const [used, setUsed] = useState<number[]>([])
  const done = filled === words.length
  const tap = (b: { w: string; n: number }) => {
    if (done) return
    if (b.w.toLowerCase() !== words[filled].toLowerCase()) { setSlips(slips + 1); setBad(b.w); run.add(-10); return }
    setBad(null); setUsed([...used, b.n]); setFilled(filled + 1)
    const last = filled + 1 === words.length
    run.add(30 + (last ? Math.round(Math.max(0, 1 - (performance.now() - start.current) / 40000) * 60) : 0))
    if (last) { run.trail.current.push(run.now.current); const right = slips < 2; mark(c.id, right); if (right) run.setRight((n) => n + 1); else run.miss(c.id) }
  }
  const next = () => { if (i + 1 === list.length) { run.end(); return } setI(i + 1); setFilled(0); setSlips(0); setUsed([]); setBad(null); start.current = performance.now() }
  if (run.out) return <Result game="gaps" topic={topic} out={run.out} right={run.right} total={list.length} missed={run.missed} again={again} />
  let g = -1
  const n = i + (done ? 1 : 0)
  return <main className="page game">
    <Top topic={topic}><Race score={run.score} ghost={n ? run.best?.trail[n - 1] ?? 0 : 0} best={run.best?.score ?? null} /></Top>
    <div className="qhead"><span>{i + 1} of {list.length}</span><span>{topicName(c.topic)}</span></div>
    <h1 className="ask"><Rich text={c.q} /></h1>
    {!done && <p className="gapped">{parts.map((p, k) => { if (typeof p === 'string') return p; g++; return <span key={k} className={g < filled ? 'in' : g === filled ? 'here' : 'gap'}>{g < filled ? p.gap : '\u00a0'.repeat(9)}</span> })}</p>}
    {!done ? <><div className="bank">{bank.map((b) => <button key={b.n} disabled={used.includes(b.n)} className={bad === b.w ? 'wrong' : ''} onClick={() => tap(b)}>{b.w}</button>)}</div><p className="soft" aria-live="polite">{bad ? `"${bad}" doesn't go there.` : 'Tap the word for the lit gap.'}</p></>
      : <div className="after"><h2>{slips ? `Done, with ${slips} slip${slips > 1 ? 's' : ''}` : 'Clean'}</h2><Spoken text={c.say} label="Hear it" /><div className="row sticky"><button className="btn main" autoFocus onClick={next}>{i + 1 === list.length ? 'See how you did' : 'Next'}</button></div></div>}
  </main>
}

function Match({ topic, again }: { topic: string; again: () => void }) {
  const run = useRun('match', topic)
  const list = useMemo(() => pick(getState(), topic, 6), [topic])
  const answers = useMemo(() => shuffle(list), [list])
  const [sel, setSel] = useState<string | null>(null)
  const [done, setDone] = useState<string[]>([])
  const [bad, setBad] = useState<string | null>(null)
  const slipped = useRef(new Set<string>()), last = useRef(performance.now())
  const [secs, setSecs] = useState(0)
  const start = useRef(performance.now())
  useEffect(() => { const t = setInterval(() => setSecs(Math.floor((performance.now() - start.current) / 1000)), 500); return () => clearInterval(t) }, [])
  const tap = (id: string) => {
    if (!sel) return
    if (id !== sel) { slipped.current.add(sel); setBad(id); run.add(-30); return }
    const t = (performance.now() - last.current) / 1000
    last.current = performance.now()
    run.add(100 + Math.round(Math.max(0, 1 - t / 15) * 60)); run.trail.current.push(run.now.current)
    const ok = !slipped.current.has(id); mark(id, ok); if (ok) run.setRight((n) => n + 1); else run.miss(id)
    setDone([...done, id]); setSel(null); setBad(null)
    if (done.length + 1 === list.length) setTimeout(run.end, 700)
  }
  if (run.out) return <Result game="match" topic={topic} out={run.out} right={run.right} total={list.length} missed={run.missed} again={again} />
  return <main className="page wide game">
    <Top topic={topic}><Race score={run.score} ghost={done.length ? run.best?.trail[done.length - 1] ?? 0 : 0} best={run.best?.score ?? null} /><b className="clock">{secs}</b></Top>
    <p className="soft" aria-live="polite">{bad ? 'Not that one. Try another answer.' : sel ? 'Now tap its answer.' : 'Tap a question, then its answer.'}</p>
    <div className="match"><div>{list.map((c) => <button key={c.id} disabled={done.includes(c.id)} aria-pressed={sel === c.id} onClick={() => { setSel(c.id); setBad(null) }}>{play[c.id].ask}</button>)}</div>
      <div>{answers.map((c) => <button key={c.id} disabled={done.includes(c.id)} className={bad === c.id ? 'wrong' : ''} onClick={() => tap(c.id)}>{play[c.id].right}</button>)}</div></div>
  </main>
}

function Aloud({ topic, again }: { topic: string; again: () => void }) {
  const run = useRun('aloud', topic)
  const list = useMemo(() => pick(getState(), topic, 5), [topic])
  const [i, setI] = useState(0)
  const [said, setSaid] = useState('')
  const [shown, setShown] = useState(false)
  const c = list[i], keys = play[c.id].keys
  const { listening, interim, error, start, stop } = useSpeech((t) => setSaid((x) => `${x} ${t}`.trim()))
  const hit = heard(keys, shown ? said : `${said} ${interim}`), hits = hit.filter(Boolean).length
  const reveal = () => {
    const final = `${said} ${interim}`.trim(), h = heard(keys, final).filter(Boolean).length, right = h >= keys.length / 2
    stop(); setSaid(final); setShown(true); run.add(h * 50 + (h === keys.length ? 50 : 0)); run.trail.current.push(run.now.current); mark(c.id, right)
    if (right) run.setRight((n) => n + 1); else run.miss(c.id)
  }
  const next = () => { if (i + 1 === list.length) { run.end(); return } setI(i + 1); setSaid(''); setShown(false) }
  if (run.out) return <Result game="aloud" topic={topic} out={run.out} right={run.right} total={list.length} missed={run.missed} again={again} />
  const n = i + (shown ? 1 : 0)
  return <main className="page game">
    <Top topic={topic}><Race score={run.score} ghost={n ? run.best?.trail[n - 1] ?? 0 : 0} best={run.best?.score ?? null} /></Top>
    <div className="qhead"><span>{i + 1} of {list.length}</span><span>{topicName(c.topic)}</span></div>
    <Spoken key={c.id} text={c.q} label="Ask me" big />
    <div className="keysof" aria-label={`${hits} of ${keys.length} key ideas`}>{keys.map((k, n) => <span key={k} className={hit[n] ? 'hit' : ''}>{hit[n] || shown ? k : '\u2022 \u2022 \u2022'}</span>)}</div>
    {!shown ? <>{canListen && <button className={`mic ${listening ? 'live' : ''}`} onClick={listening ? stop : start}><Icon name="mic" /> {listening ? 'Listening. Tap to pause' : said ? 'Carry on' : 'Answer out loud'}</button>}
      {error && <p className="warn">{error}</p>}
      <textarea id="aloud-text" aria-label="Your answer" rows={4} placeholder={canListen ? 'What you say appears here. You can type too.' : 'This browser can\'t listen, so type your answer.'} value={listening && interim ? `${said} ${interim}`.trim() : said} readOnly={listening} onChange={(e) => setSaid(e.target.value)} />
      <button className="btn main" disabled={!said && !interim} onClick={reveal}>I'm finished</button><button className="link" onClick={reveal}>Skip and show me</button></>
      : <div className="after"><h2>{hits === keys.length ? 'You hit every key idea' : `${hits} of ${keys.length} key ideas`}</h2>{said && <p className="said">You said: {said}</p>}<Spoken text={c.say} label="Hear a good answer" /><div className="row sticky"><button className="btn main" autoFocus onClick={next}>{i + 1 === list.length ? 'See how you did' : 'Next'}</button></div></div>}
  </main>
}

const PLAY = { quiz: Quiz, trap: Trap, gaps: Gaps, match: Match, aloud: Aloud }
export default function Net({ path }: { path: string[] }) {
  const [kind, a = 'all', b = 'all'] = path
  const [round, setRound] = useState(0)
  if (kind === 't') return <Topic key={a} id={a} />
  if (kind === 'c') return <CardPage key={a} id={a} />
  if (kind === 'listen' && inTopic(a).length) return <Listen key={a} topic={a} />
  if (kind === 'g' && a in PLAY && inTopic(b).length) { const G = PLAY[a as Game]; return <G key={`${a}|${b}|${round}`} topic={b} again={() => { setRound(round + 1); scrollTo(0, 0) }} /> }
  return kind ? <Missing /> : <Hub />
}
