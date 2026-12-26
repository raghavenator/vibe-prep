import { useEffect, useRef, useState, type ReactNode } from 'react'

// One toy per topic: press things, and the idea happens in front of you.
const Say = ({ children }: { children: ReactNode }) => <p className="toy-say" aria-live="polite">{children}</p>
const Pick = ({ label, value, set, options }: { label: string; value: string; set: (v: string) => void; options: [string, string][] }) => (
  <div className="picks" role="group" aria-label={label}>{options.map(([k, t]) => <button key={k} aria-pressed={value === k} onClick={() => set(k)}>{t}</button>)}</div>
)
/** Runs steps one after another; a new run or leaving the page cancels the old one. */
function useSteps() {
  const t = useRef<ReturnType<typeof setTimeout>[]>([])
  const clear = () => { t.current.forEach(clearTimeout); t.current = [] }
  useEffect(() => clear, [])
  return (gap: number, steps: (() => void)[]) => { clear(); steps.forEach((f, i) => t.current.push(setTimeout(f, i * gap))) }
}

function Copying() {
  const [kind, setKind] = useState('class')
  const [step, setStep] = useState(0)
  const a = step === 2 && kind === 'class' ? 9 : 5, b = step === 2 ? 9 : 5
  const shared = kind === 'class' || (kind === 'record' && step < 2)
  const equal = kind === 'struct' ? step === 1 : kind === 'class' ? step > 0 : step === 1
  return (<>
    <Pick label="Kind of type" value={kind} set={(k) => { setKind(k); setStep(0) }} options={[['class', 'class'], ['struct', 'struct'], ['record', 'record']]} />
    <div className="toy-copy">
      <div className="var"><b>a</b>{kind === 'struct' ? <span className="box">x = {a}</span> : <span className="ref">points to</span>}</div>
      <div className="heap">{kind !== 'struct' && <><small>The heap</small><span className="box">x = {a}</span>{!shared && <span className="box new">x = {b}</span>}</>}</div>
      {step > 0 && <div className="var"><b>b</b>{kind === 'struct' ? <span className="box new">x = {b}</span> : <span className="ref">{shared ? 'points to the same one' : 'points to the new one'}</span>}</div>}
    </div>
    <div className="row"><button className="btn main" disabled={step > 0} onClick={() => setStep(1)}>b = a</button><button className="btn" disabled={step !== 1} onClick={() => setStep(2)}>{kind === 'record' ? 'b = a with { x = 9 }' : 'b.x = 9'}</button><button className="ghost words" onClick={() => setStep(0)}>Start again</button></div>
    <Say>{step === 0 ? 'Pick a kind, copy it, then change the copy.' : step === 1 ? `${kind === 'struct' ? 'The whole value was copied. Two separate boxes.' : 'Only the reference was copied. One object, two names.'}`
      : kind === 'class' ? 'You changed b, and a changed too. It was the same object.' : kind === 'struct' ? 'Only b changed. a kept its own value.' : 'Records are changed by copying: "with" made a new object and left a alone.'}{step > 0 && <> <code>{kind === 'struct' ? 'a.Equals(b)' : 'a == b'}</code> is {String(equal)}.</>}</Say>
  </>)
}

function Kitchen() {
  const [mode, setMode] = useState('await')
  const [t, setT] = useState(-1)
  const run = useSteps()
  const total = mode === 'await' ? 6 : 12
  const go = () => run(450, Array.from({ length: total + 1 }, (_, i) => () => setT(i)))
  const pots = [0, 1, 2].map((i) => {
    const start = mode === 'await' ? i : i * 4, done = Math.min(4, Math.max(0, t - start))
    return { done, on: t >= start && done < 4, begun: t >= start }
  })
  const over = t >= total
  const cook = t < 0 ? 0 : mode === 'await' ? Math.min(t, 2) : Math.min(2, Math.floor(t / 4))
  const free = mode === 'await' && t >= 3 && !over
  return (<>
    <Pick label="How to wait" value={mode} set={(m) => { run(0, []); setMode(m); setT(-1) }} options={[['await', 'await'], ['block', '.Result']]} />
    <div className="toy-kitchen">
      {['Database', 'Web API', 'File'].map((n, i) => <div key={n} className={`pot ${pots[i].on ? 'on' : ''} ${pots[i].done === 4 ? 'done' : ''}`}><svg viewBox="0 0 80 62" aria-hidden="true">{pots[i].on && <path className="steam" d="M30 14q-5-6 0-12M42 14q-5-6 0-12M54 14q-5-6 0-12" />}<path d="M12 22h56v24a10 10 0 0 1-10 10H22a10 10 0 0 1-10-10z" /><path className="lid" d="M8 18h64v6H8zM2 28h10v6H2zM68 28h10v6H68z" /></svg><b>{n}</b><i><s style={{ width: `${pots[i].done * 25}%` }} /></i></div>)}
      <div className="cook" style={{ left: free || over ? '100%' : `${cook * 33.33 + 16.6}%` }}><svg viewBox="0 0 40 52" width="40" aria-hidden="true"><path d="M9 14q-6-8 3-11 8-5 16 0 9 3 3 11z" fill="#f6ebe1" /><circle cx="20" cy="22" r="10" fill="#e8b48e" /><path d="M6 52q0-19 14-19t14 19z" fill="#f0a3a3" /></svg><small>{free ? 'free' : 'thread'}</small></div>
    </div>
    <div className="row"><button className="btn main" onClick={go}>Start cooking</button><span className="soft">{t < 0 ? '' : `${Math.min(t, total)} seconds`}</span></div>
    <Say>{t < 0 ? 'One thread, three slow jobs. See how long each way takes.' : over ? (mode === 'await' ? 'Done in 6 seconds. The thread started each pot, then went off to do other work.' : 'Done in 12 seconds. The thread stood and stared at every pot.') : free ? 'All three are cooking. Nobody is standing there waiting.' : mode === 'await' ? 'Start one, move to the next. No standing around.' : 'Blocked. This thread can\'t do anything else until the pot is ready.'}</Say>
  </>)
}

function Pipeline() {
  const steps = ['Exception handler', 'Authentication', 'Authorization', 'Endpoint']
  const [who, setWho] = useState('ok')
  const [at, setAt] = useState(-1)
  const [back, setBack] = useState(false)
  const run = useSteps()
  const stop = who === 'none' ? 2 : who === 'denied' ? 2 : 3
  const code = who === 'ok' ? 200 : who === 'none' ? 401 : who === 'denied' ? 403 : 500
  const send = () => { setBack(false); run(620, [...Array.from({ length: stop + 1 }, (_, i) => () => setAt(i)), () => setBack(true), ...Array.from({ length: stop }, (_, i) => () => setAt(stop - 1 - i)), () => setAt(-2)]) }
  return (<>
    <Pick label="Request" value={who} set={(w) => { run(0, []); setWho(w); setAt(-1); setBack(false) }} options={[['ok', 'Good token'], ['none', 'No token'], ['denied', 'Not allowed'], ['throws', 'Endpoint throws']]} />
    <ol className="toy-pipe">{steps.map((n, i) => <li key={n} className={`${at === i ? 'on' : ''} ${i > stop ? 'never' : ''}`}><b>{n}</b>{at === i && <em className={back ? `c${String(code)[0]}` : ''}>{back ? code : 'GET /orders'}</em>}</li>)}</ol>
    <div className="row"><button className="btn main" onClick={send}>Send the request</button></div>
    <Say>{at === -1 ? 'A request goes down the line, and the response comes back up it.' : at === -2 ? { ok: 'It passed every step, and the response came back in reverse. 200.', none: 'Nobody could say who this was, so authorization turned it away. 401, and the endpoint never ran.', denied: 'We know who you are, but you\'re not allowed. 403, and the endpoint never ran.', throws: 'The endpoint threw. It bubbled up to the handler at the top, which sent a clean 500.' }[who] : back ? 'On the way back up.' : `${steps[at]}: ${['wraps everything below it.', 'who are you?', 'are you allowed?', 'does the real work.'][at]}`}</Say>
  </>)
}

function Tracker() {
  const [mode, setMode] = useState('tracked')
  const [price, setPrice] = useState(10)
  const [db, setDb] = useState(10)
  const [log, setLog] = useState<string[]>([])
  const [snap, setSnap] = useState<number | null>(null)
  const loaded = log.length > 0, tracked = mode === 'tracked'
  const load = () => { setPrice(db); setSnap(tracked ? db : null); setLog(['SELECT * FROM Products WHERE Id = 1']) }
  const save = () => { if (snap === null) setLog([...log, '(nothing sent)']); else if (snap === price) setLog([...log, '(no changes, nothing sent)']); else { setLog([...log, `UPDATE Products SET Price = ${price} WHERE Id = 1`]); setDb(price); setSnap(price) } }
  return (<>
    <Pick label="Query" value={mode} set={(m) => { setMode(m); setLog([]); setSnap(null) }} options={[['tracked', 'Normal query'], ['no', 'AsNoTracking()']]} />
    <div className="toy-track">
      <div><small>Your object</small><b>{loaded ? `Price ${price}` : '...'}</b></div>
      <div className={snap === null ? 'empty' : snap !== price ? 'diff' : ''}><small>EF's snapshot</small><b>{snap === null ? 'none' : `Price ${snap}`}</b></div>
      <div className="db"><small>Database</small><b>Price {db}</b></div>
    </div>
    <pre className="toy-log">{log.join('\n') || 'No SQL yet'}</pre>
    <div className="row"><button className="btn main" onClick={load}>Load it</button><button className="btn" disabled={!loaded} onClick={() => setPrice(price + 5)}>Price + 5</button><button className="btn" disabled={!loaded} onClick={save}>SaveChanges()</button></div>
    <Say>{!loaded ? 'Load a product, change its price, then save.' : log.at(-1)!.startsWith('UPDATE') ? 'EF compared your object with its snapshot, saw the price differ, and wrote just that.' : log.at(-1)!.startsWith('(nothing') ? 'EF kept no snapshot, so it has no idea you changed anything. No error, no update.' : snap !== null && snap !== price ? 'The object and the snapshot differ. Nothing has been sent yet.' : tracked ? 'EF took a snapshot as it loaded.' : 'No snapshot this time. Lighter and faster, but read-only.'}</Say>
  </>)
}

function Lazy() {
  const data = [1, 2, 3, 4, 5, 6, 7, 8]
  const [end, setEnd] = useState('ToList()')
  const [seen, setSeen] = useState(-1)
  const [made, setMade] = useState<number[] | null>(null)
  const run = useSteps()
  const last = end === 'ToList()' || end === 'Count()' ? 7 : 3
  const go = () => { setMade([]); run(380, data.slice(0, last + 1).map((n, i) => () => { setSeen(i); if (n > 3) setMade((m) => [...(m ?? []), n * 10]) })) }
  const over = seen === last
  return (<>
    <Pick label="Ending" value={end} set={(e) => { run(0, []); setEnd(e); setSeen(-1); setMade(null) }} options={[['ToList()', 'ToList()'], ['First()', 'First()'], ['Any()', 'Any()'], ['Count()', 'Count()']]} />
    <pre className="toy-log">{`numbers.Where(n => n > 3)\n       .Select(n => n * 10)`}{made ? `\n       .${end}` : ''}</pre>
    <div className="cells">{data.map((n, i) => <span key={n} className={`cell ${i === seen && !over ? 'on' : i <= seen ? (n > 3 ? 'ok' : 'dim') : ''}`}><b>{n}</b></span>)}</div>
    <div className="cells out"><small>Result</small>{made === null ? <span className="none">nothing, not even an empty list</span> : !over ? made.map((n) => <span key={n} className="cell ok"><b>{n}</b></span>) : end === 'Any()' ? <span className="cell ok"><b>true</b></span> : end === 'Count()' ? <span className="cell ok"><b>5</b></span> : made.map((n) => <span key={n} className="cell ok"><b>{n}</b></span>)}</div>
    <div className="row"><button className="btn main" onClick={go}>Call .{end}</button></div>
    <Say>{made === null ? 'The query is written, and nothing has run. It\'s only a recipe.' : !over ? 'Items are pulled through one at a time.' : last === 3 ? `${end} stopped at the fourth item. The rest were never looked at.` : `${end} had to go through all eight.`}</Say>
  </>)
}

interface Obj { id: number; gen: number; live: boolean }
function Heap() {
  const next = useRef(1)
  const make = (n: number): Obj[] => Array.from({ length: n }, () => { const id = next.current++; return { id, gen: 0, live: id % 4 === 0 } })
  const [objs, setObjs] = useState<Obj[]>(() => make(6))
  const [said, setSaid] = useState('Bright objects are still in use. Dim ones are garbage.')
  const collect = (upTo: number) => {
    const dead = objs.filter((o) => o.gen <= upTo && !o.live).length
    setObjs(objs.filter((o) => o.live || o.gen > upTo).map((o) => (o.gen <= upTo ? { ...o, gen: Math.min(2, o.gen + 1) } : o)))
    setSaid(upTo === 0 ? `Quick and cheap: ${dead} gone, and the survivors moved up to Gen 1.` : `Everything was checked, right up to Gen 2, with the app paused: ${dead} gone. That's the expensive one.`)
  }
  const drop = () => { const old = objs.filter((o) => o.live); if (!old.length) return; const o = old[0]; setObjs(objs.map((x) => (x === o ? { ...x, live: false } : x))); setSaid(`You let go of an object in Gen ${o.gen}. It stays there until that generation is collected.`) }
  return (<>
    <div className="toy-heap">{[0, 1, 2].map((g) => <div key={g}><small>Gen {g}</small><p>{objs.filter((o) => o.gen === g).map((o) => <i key={o.id} className={o.live ? 'live' : ''} />)}</p></div>)}</div>
    <div className="row"><button className="btn main" disabled={objs.length > 34} onClick={() => { setObjs([...objs, ...make(6)]); setSaid('New objects always start in Gen 0. Most won\'t be needed for long.') }}>new x 6</button><button className="btn" onClick={() => collect(0)}>Collect Gen 0</button><button className="btn" onClick={() => collect(2)}>GC.Collect()</button><button className="btn" onClick={drop}>Drop a reference</button></div>
    <Say>{said}</Say>
  </>)
}

function Lifetimes() {
  const [req, setReq] = useState(1)
  const [asks, setAsks] = useState<{ r: number; n: number }[]>([])
  const count = useRef(0)
  const ask = () => { count.current++; setAsks([...asks.slice(-3), { r: req, n: count.current }]) }
  const same = asks.length > 1 && asks.at(-1)!.r === asks.at(-2)!.r
  return (<>
    <div className="toy-di"><div className="head"><span>Request</span><span>Singleton</span><span>Scoped</span><span>Transient</span></div>
      {asks.map((a) => <div key={a.n}><span>#{a.r}</span><b className="s0">A</b><b className={`s${(a.r % 5) + 1}`}>{String.fromCharCode(65 + a.r)}</b><b className={`s${(a.n % 5) + 1}`}>T{a.n}</b></div>)}
      {!asks.length && <div><span className="none">Nothing asked for yet</span></div>}</div>
    <div className="row"><button className="btn main" onClick={ask}>Ask for the services</button><button className="btn" onClick={() => setReq(req + 1)}>Start a new request</button><span className="soft">In request #{req}</span></div>
    <Say>{!asks.length ? 'Ask twice in one request, then start a new one and ask again.' : same ? 'Same request: the scoped one is the same object. The transient one is new again.' : asks.length > 1 ? 'New request: a fresh scoped object. The singleton hasn\'t changed, and never will.' : 'Each got an instance. Ask again and see which ones change.'}</Say>
  </>)
}

function Unwind() {
  const frames = ['Main()', 'PlaceOrder()', 'ChargeCard()']
  const [how, setHow] = useState('throw;')
  const [at, setAt] = useState(3)
  const run = useSteps()
  const go = () => { setAt(3); run(750, [() => setAt(2), () => setAt(1), () => setAt(0), () => setAt(-1)]) }
  return (<>
    <Pick label="Rethrow" value={how} set={(h) => { run(0, []); setHow(h); setAt(3) }} options={[['throw;', 'throw;'], ['throw ex;', 'throw ex;'], ['new', 'finally throws too']]} />
    <div className="toy-stack">{[...frames].reverse().map((f, r) => { const i = 2 - r; return <div key={f} className={`${at === i ? 'on' : ''} ${i > 0 && i > at && at < 3 ? 'gone' : ''}`}><b>{f}</b><small>{i === 2 ? 'the card is declined here' : i === 1 ? (how === 'new' ? 'has a finally that throws' : 'no catch here') : how === 'new' ? 'catches it' : `catches it, then ${how}`}</small></div> })}</div>
    <div className="row"><button className="btn main" onClick={go}>Throw it</button></div>
    {at === -1 && <pre className="toy-log">{how === 'throw;' ? 'CardDeclinedException\n  at ChargeCard()\n  at PlaceOrder()\n  at Main()' : how === 'throw ex;' ? 'CardDeclinedException\n  at Main()' : 'ArgumentException: from finally\n  at PlaceOrder()\n  at Main()'}</pre>}
    <Say>{at === 3 ? 'Main called PlaceOrder, which called ChargeCard. Now it goes wrong.' : at === 2 ? 'Any catch in ChargeCard? No. Its locals are thrown away.' : at === 1 ? (how === 'new' ? 'The finally runs on the way out, and throws its own exception.' : 'Nothing in PlaceOrder either. Keep going up.') : at === 0 ? 'Main has a catch. The walk stops here.' : how === 'throw;' ? 'The whole path is still there. You can see it broke in ChargeCard.' : how === 'throw ex;' ? 'The trace starts over in Main. Where it really broke is lost.' : 'The new exception replaced the first. Nobody will ever hear about the card.'}</Say>
  </>)
}

function Jit() {
  const names = ['Hello()', 'Add()', 'Print()']
  const [native, setNative] = useState<string[]>([])
  const [last, setLast] = useState<{ n: string; first: boolean } | null>(null)
  const [built, setBuilt] = useState(false)
  return (<>
    <div className="toy-jit">
      <div><small>C#</small>{names.map((n) => <span key={n} className="cs">{n}</span>)}</div>
      <div><small>IL, in the assembly</small>{names.map((n) => <span key={n} className={built ? 'il' : 'wait'}>{built ? n : ''}</span>)}</div>
      <div><small>Native code</small>{names.map((n) => <span key={n} className={native.includes(n) ? 'nat' : 'wait'}>{native.includes(n) ? n : ''}</span>)}</div>
    </div>
    <div className="row"><button className="btn main" disabled={built} onClick={() => setBuilt(true)}>Build</button>{names.map((n) => <button key={n} className="btn" disabled={!built} onClick={() => { setLast({ n, first: !native.includes(n) }); if (!native.includes(n)) setNative([...native, n]) }}>Call {n}</button>)}</div>
    <Say>{!built ? 'Building turns C# into IL. No machine code yet.' : !last ? 'The assembly holds IL, which runs on any machine. Now call something, twice.' : last.first ? `First call to ${last.n}: the JIT compiled it for this machine. A touch slower.` : `${last.n} is already native code. Straight in.`}</Say>
  </>)
}

export const TOYS: Record<string, [title: string, toy: () => ReactNode]> = {
  csharp: ['What does b = a really copy?', Copying], async: ['One cook, three pots', Kitchen], aspnet: ['Follow a request', Pipeline], ef: ['How EF knows what changed', Tracker],
  linq: ['When does a query run?', Lazy], memory: ['Fill the heap, then clean it', Heap], di: ['Who gets a new one?', Lifetimes], errors: ['Watch the stack unwind', Unwind], dotnet: ['From C# to machine code', Jit],
}
