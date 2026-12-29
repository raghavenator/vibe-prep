import { useId, useState, type ReactNode } from 'react'

/** The cat who keeps you company. Asleep until asked for a hint. */
export function Cat({ mood, size = 112 }: { mood: 'asleep' | 'awake' | 'happy'; size?: number }) {
  return (
    <svg className={`cat ${mood}`} viewBox="0 0 120 92" width={size} aria-hidden="true">
      <ellipse cx="60" cy="80" rx="56" ry="10" fill="#6b4260" /><ellipse cx="60" cy="77" rx="50" ry="7" fill="#85536f" />
      {mood !== 'asleep' && <path className="tail" d="M98 70c16-2 18-20 8-28" fill="none" stroke="#c97a42" strokeWidth="9" strokeLinecap="round" />}
      <path d="M22 78c-4-28 12-44 42-44s42 18 38 44z" fill="#d98a4e" />
      <path d="M66 35l4 13M79 38l2 13M91 47l-2 12" stroke="#b5683a" strokeWidth="5" strokeLinecap="round" />
      <g className="head">
        <path d="M19 34 17 12l17 11zM55 34l3-22-17 11z" fill="#d98a4e" /><path d="M22 27l-1-9 8 6zM52 27l2-9-8 6z" fill="#f0a3a3" />
        <ellipse cx="37" cy="42" rx="22" ry="19" fill="#d98a4e" /><ellipse cx="37" cy="50" rx="11" ry="8" fill="#f6e3cd" />
        <path d="M37 24v8M30 26l1 6M44 26l-1 6" stroke="#b5683a" strokeWidth="3.5" strokeLinecap="round" />
        {mood === 'awake' ? <><ellipse cx="29" cy="41" rx="3" ry="4" fill="#2b1b2e" /><ellipse cx="46" cy="41" rx="3" ry="4" fill="#2b1b2e" /></>
          : <path d={mood === 'happy' ? 'M25 42q4-6 8 0M42 42q4-6 8 0' : 'M25 41q4 4 8 0M42 41q4 4 8 0'} fill="none" stroke="#2b1b2e" strokeWidth="2.4" strokeLinecap="round" />}
        <path d="M34.500 47h5l-2.500 3z" fill="#c2595e" /><path d="M37 50q-3 4-6 1M37 50q3 4 6 1" fill="none" stroke="#6b3a2c" strokeWidth="1.600" strokeLinecap="round" />
      </g>
      {mood === 'asleep' && <><path d="M100 72c-14 9-38 9-50 3" fill="none" stroke="#c97a42" strokeWidth="9" strokeLinecap="round" /><g className="zzz" fill="none" stroke="#cbb7ba" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round"><path d="M66 20h7l-7 8h7" /><path d="M80 7h9l-9 10h9" /></g></>}
    </svg>
  )
}

export function Hints({ list, onHint }: { list: string[]; onHint?: () => void }) {
  const [n, set] = useState(0)
  return (
    <div className="hints"><Cat mood={n ? 'awake' : 'asleep'} />
      <div>{list.slice(0, n).map((h, i) => <p key={i}>{h}</p>)}
        {n < list.length ? <button className="btn" onClick={() => { set(n + 1); onHint?.() }}>{n ? 'Ask the cat again' : 'Wake the cat for a hint'}</button> : <small>That's everything the cat knows.</small>}</div>
    </div>
  )
}

const WALLS = ['#7a4c4a', '#54506f', '#6b4260', '#4d5d64', '#75584a', '#5c3f5f']
/** Each problem has its own house. Its light stays on once you have solved it. */
export function Porch({ seed, lit, children }: { seed: string; lit: boolean; children: ReactNode }) {
  const id = useId(), n = [...seed].reduce((a, c) => a + c.charCodeAt(0), 0), wall = WALLS[n % WALLS.length], flip = n % 2 === 0
  return (
    <header className="porch">
      <svg viewBox="-1160 0 1800 200" preserveAspectRatio="xMaxYMax slice" role="img" aria-label={lit ? 'A house with its light on: you have solved this one' : 'A dark house, waiting for its light'}>
        <defs><linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a2140" /><stop offset="1" stopColor="#74465c" /></linearGradient>
          <radialGradient id={`${id}g`}><stop offset="0" stopColor="#ffc47a" stopOpacity=".5" /><stop offset="1" stopColor="#ffc47a" stopOpacity="0" /></radialGradient></defs>
        <rect x="-1160" width="1800" height="200" fill={`url(#${id}s)`} />
        {Array.from({ length: 70 }, (_, i) => <circle key={i} cx={((i * 97 + n * 13) % 1800) - 1160} cy={(i * 41) % 110} r={0.8 + (i % 3) * 0.5} fill="#ffeede" opacity=".6" />)}
        <path d="M604 22a20 20 0 1 1-24 24 18 18 0 0 0 24-24z" fill="#ffe6c4" />
        <path d="M-1160 170c140-40 260-20 400-6s240-34 380-18 220 40 380 30c120-34 240-30 340-12s200-30 300-8v44h-1800z" fill="#3d2843" />
        <g transform={flip ? 'translate(980 0) scale(-1 1)' : undefined}>
          {[[392, 172], [596, 170]].map(([x, y]) => <path key={x} d={`M${x} ${y - 62}l15 28h-8l14 26h-42l14-26h-8z`} fill="#2c1d33" />)}
          <path d="M524 58h15v36h-15z" fill="#34202f" />
          <path d="M438 104h108v76H438z" fill={wall} /><path d="M510 104h36v76h-36z" fill="#1d1220" opacity=".25" />
          <path d="M424 108l68-54 68 54z" fill="#38243a" />
          <path d="M480 180v-34a12 12 0 0 1 24 0v34z" fill="#2a1a28" /><circle cx="499" cy="164" r="1.800" fill="#ffc47a" />
        </g>
        {[450, 512].map((x) => <g key={x} className={lit ? 'lamp-on' : ''}>{lit && <circle cx={x + 9} cy="131" r="42" fill={`url(#${id}g)`} />}<rect x={x} y="120" width="19" height="23" rx="3" fill={lit ? '#ffcf8c' : '#24172a'} /><path d={`M${x + 9.5} 120v23M${x} 131h19`} stroke={lit ? '#a8653f' : '#4d3b49'} strokeWidth="1.600" /></g>)}
        <path d="M-1160 188c400-10 800 8 1160 2 200-16 420-10 640-6v16h-1800z" fill="#2d222c" />
      </svg>
      <div className="porch-text">{children}</div>
    </header>
  )
}

/** A string of lights over the code: one bulb for each test. */
export function Lights({ verdicts, total }: { verdicts: (boolean | null)[]; total: number }) {
  const right = verdicts.filter((v) => v === true).length
  return (
    <div className="lights" role="img" aria-label={verdicts.length ? `${right} of ${total} tests lit` : `${total} tests waiting to be lit`}>
      {Array.from({ length: total }, (_, i) => <i key={i} className={verdicts[i] === true ? 'on' : verdicts[i] === false ? 'out' : ''} style={{ transitionDelay: `${i * 70}ms` }} />)}
    </div>
  )
}

const plain = (v: unknown) => v === null || typeof v !== 'object'
const word = (v: unknown) => (v === null ? '' : typeof v === 'string' ? v || '""' : String(v))
/** A value drawn as tiles. Anything too big to draw stays as text. */
export function Tiles({ value, text, chain, grid }: { value: unknown; text: string; chain?: boolean; grid?: boolean }) {
  if (plain(value) && word(value).length < 32) return <span className="tiles"><i>{value === null ? 'nothing' : word(value)}</i></span>
  if (!Array.isArray(value)) return <code>{text}</code>
  if (!value.length) return <span className="tiles"><i className="none">empty</i></span>
  if (value.length <= 14 && value.every((v) => plain(v) && word(v).length < 14)) return <span className={`tiles ${chain ? 'chain' : ''}`} role="img" aria-label={text}>{value.map((v, i) => <i key={i} className={v === null ? 'none' : ''}>{word(v)}</i>)}</span>
  if (value.length <= 8 && value.every((r) => Array.isArray(r) && r.length > 0 && r.length <= 8 && r.every((v) => plain(v) && word(v).length < 8)))
    return <span className={`tiles rows ${grid ? 'grid' : ''}`} role="img" aria-label={text}>{(value as unknown[][]).map((r, i) => <span key={i}>{r.map((v, j) => <i key={j}>{word(v)}</i>)}</span>)}</span>
  return <code>{text}</code>
}

/** A letterbox at dusk with today's post sticking out. */
export function Mailbox() {
  return (
    <svg className="mailbox" viewBox="0 0 104 96" width="104" aria-hidden="true">
      <path d="M46 58h11v38H46z" fill="#4a2f2b" /><path d="M0 96c20-9 84-9 104 0z" fill="#2c1d33" />
      <g className="letter"><path d="M12 24h34v26H12z" fill="#f3dfc6" /><path d="M12 24l17 14 17-14" fill="none" stroke="#b99a80" strokeWidth="2.500" strokeLinejoin="round" /><circle cx="29" cy="39" r="4" fill="#c2595e" /></g>
      <path d="M24 62V42a17 17 0 0 1 17-17h33a17 17 0 0 1 17 17v20z" fill="#b4574f" /><path d="M24 62V42a17 17 0 0 1 34 0v20z" fill="#8a3f45" /><path d="M30 57V43a11 11 0 0 1 22 0v14z" fill="#3a1f2b" />
      <g className="flag"><path d="M74 44V16h15v11H78v17z" fill="#ffc47a" /></g><circle cx="76" cy="44" r="3.500" fill="#4a2f2b" />
    </svg>
  )
}
