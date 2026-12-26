import { useEffect, useState } from 'react'
import { Icon } from '../ui/bits'
import type { Frame, Item, Tones } from './types'

const text = (v: unknown) => (v === '' ? '""' : Array.isArray(v) ? `[${v.map((x) => (Array.isArray(x) ? `[${x}]` : x)).join(', ')}]` : String(v))
const Label = ({ children }: { children?: string }) => (children ? <h4>{children}</h4> : null)
const namesAt = (ptr: Record<string, number> | undefined, i: number) => Object.entries(ptr ?? {}).filter(([, v]) => v === i).map(([k]) => k).join(' ')

function Arr({ it }: { it: Extract<Item, { k: 'arr' }> }) {
  return (
    <div><Label>{it.label}</Label>
      <div className="cells">
        {!it.v.length && <span className="none">empty</span>}
        {it.v.map((v, i) => (
          <span key={i} className={`cell ${it.tone?.[i] ?? ''} ${it.box && i >= it.box[0] && i <= it.box[1] ? 'boxed' : ''}`}>
            {it.ptr && <i>{namesAt(it.ptr, i)}</i>}<b>{it.index && v === '' ? '' : text(v)}</b>{it.index && <small>{i}</small>}
          </span>))}
      </div>
    </div>
  )
}

function Bars({ it }: { it: Extract<Item, { k: 'bars' }> }) {
  const max = Math.max(...it.v, 1), W = 600, H = 170, w = W / it.v.length, base = it.base ?? 0, y = (v: number) => H - ((v - base) / (max - base || 1)) * (H - 24)
  return (
    <div><Label>{it.label}</Label>
      <svg className="plot" viewBox={`0 -22 ${W} ${H + 46}`}>
        {it.v.map((v, i) => (
          <g key={i} className={`bar ${it.tone?.[i] ?? ''}`}>
            <rect x={i * w + w * 0.12} width={w * 0.76} y={y(v)} height={Math.max(2, H - y(v))} rx="5" />
            <text x={i * w + w / 2} y={y(v) - 6}>{v}</text>
            <text className="under" x={i * w + w / 2} y={H + 18}>{namesAt(it.ptr, i)}</text>
          </g>))}
        {it.line !== undefined && it.line <= max && <line className="level" x1="0" x2={W} y1={y(it.line)} y2={y(it.line)} />}
        {it.link && <path className="link" d={`M${it.link[0] * w + w / 2} ${H + 6}H${it.link[1] * w + w / 2}`} />}
      </svg>
    </div>
  )
}

function Tree({ it }: { it: Extract<Item, { k: 'tree' }> }) {
  const nodes = it.v.flatMap((v, i) => (v === null || v === undefined ? [] : [{ v, i, d: Math.floor(Math.log2(i + 1)) }]))
  if (!nodes.length) return <div><Label>{it.label}</Label><span className="none">empty tree</span></div>
  const depth = Math.max(...nodes.map((n) => n.d)), W = Math.max(280, 2 ** depth * 56), H = depth * 72 + 60
  const at = (i: number) => { const d = Math.floor(Math.log2(i + 1)), n = 2 ** d; return [((i - n + 1 + 0.5) * W) / n, d * 72 + 28] }
  return (
    <div><Label>{it.label}</Label>
      <svg className="plot tree" style={{ maxWidth: W * 1.35 }} viewBox={`0 0 ${W} ${H}`}>
        {nodes.filter((n) => n.i).map(({ i }) => { const [x, y] = at(i), [px, py] = at((i - 1) >> 1); return <line key={i} x1={px} y1={py} x2={x} y2={y} /> })}
        {nodes.map(({ v, i }) => { const [x, y] = at(i); return <g key={i} className={`node ${it.tone?.[i] ?? ''}`}><circle cx={x} cy={y} r="20" /><text x={x} y={y + 5}>{v}</text>{it.badge?.[i] && <text className="badge" x={x + 24} y={y - 14}>{it.badge[i]}</text>}</g> })}
      </svg>
    </div>
  )
}

function List({ it }: { it: Extract<Item, { k: 'list' }> }) {
  if (!it.v.length) return <span className="none">empty list</span>
  return (
    <div className="cells chain">
      {Object.entries(it.ptr ?? {}).some(([, p]) => p === -1) && <span className="cell ghosted"><i>{namesAt(it.ptr, -1)}</i><b>none</b></span>}
      {it.v.map((v, i) => (
        <span key={i} className="hop">
          <span className={`cell ${namesAt(it.ptr, i).includes('node') || namesAt(it.ptr, i).includes('head') ? 'on' : ''} ${i < it.back ? 'ok' : ''}`}><i>{namesAt(it.ptr, i)}</i><b>{v}</b></span>
          {i < it.v.length - 1 && <em className={i + 1 < it.back ? 'back' : i < it.back ? 'cut' : ''} aria-label={i + 1 < it.back ? 'points back' : i < it.back ? 'not connected' : 'points on'}>{i + 1 < it.back ? '←' : i < it.back ? '·' : '→'}</em>}
        </span>))}
      {Object.entries(it.ptr ?? {}).some(([, p]) => p === it.v.length) && <span className="cell ghosted"><i>{namesAt(it.ptr, it.v.length)}</i><b>none</b></span>}
    </div>
  )
}

function Graph({ it }: { it: Extract<Item, { k: 'graph' }> }) {
  const n = it.nodes.length, W = 420, H = 270
  const pos = new Map(it.nodes.map((v, i) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2; return [v, n === 1 ? [W / 2, H / 2] : [W / 2 + 155 * Math.cos(a), H / 2 + 100 * Math.sin(a)]] }))
  const both = (a: number, b: number) => it.directed && it.edges.some(([x, y]) => x === b && y === a)
  return (
    <svg className="plot graph" viewBox={`0 0 ${W} ${H}`}>
      <defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#c9b5b8" /></marker></defs>
      {it.edges.map(([a, b], i) => {
        const [x1, y1] = pos.get(a)!, [x2, y2] = pos.get(b)!, d = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / d, uy = (y2 - y1) / d, o = both(a, b) ? 8 : 0
        return <line key={i} className={it.edgeTone?.[i] ?? ''} x1={x1 + ux * 22 - uy * o} y1={y1 + uy * 22 + ux * o} x2={x2 - ux * 24 - uy * o} y2={y2 - uy * 24 + ux * o} markerEnd={it.directed ? 'url(#arrow)' : undefined} />
      })}
      {it.nodes.map((v) => { const [x, y] = pos.get(v)!; return <g key={v} className={`node ${it.tone?.[v] ?? ''}`}><circle cx={x} cy={y} r="21" /><text x={x} y={y + 5}>{v}</text>{it.badge?.[v] && <text className="badge" x={x + 25} y={y - 15}>{it.badge[v]}</text>}</g> })}
    </svg>
  )
}

function Chips({ v, tone }: { v: unknown[]; tone?: Tones }) {
  return <div className="cells">{!v.length && <span className="none">empty</span>}{v.map((x, i) => <span key={i} className={`cell ${tone?.[String(x)] ?? ''}`}><b>{text(x)}</b></span>)}</div>
}

function View({ it }: { it: Item }) {
  switch (it.k) {
    case 'arr': return <Arr it={it} />
    case 'bars': return <Bars it={it} />
    case 'tree': return <Tree it={it} />
    case 'list': return <List it={it} />
    case 'graph': return <Graph it={it} />
    case 'set': return <div><Label>{it.label}</Label><Chips v={it.v} tone={it.tone} /></div>
    case 'map': return <div><Label>{it.label}</Label><div className="cells">{!it.v.length && <span className="none">empty</span>}{it.v.map(([k, v], i) => <span key={i} className={`cell pair ${it.tone?.[String(k)] ?? ''}`}><b>{text(k)}</b><small>{text(v)}</small></span>)}</div></div>
    case 'groups': return <div><Label>{it.label}</Label><div className="buckets">{it.v.map((g) => <div key={g.name} className={it.tone?.[g.name] ?? ''}><small>{g.name}</small><Chips v={g.items} /></div>)}</div></div>
    case 'grid': return <div className="gridmap" style={{ gridTemplateColumns: `repeat(${it.v[0].length}, minmax(0, 44px))` }}>{it.v.flatMap((row, r) => row.map((v, c) => <span key={`${r},${c}`} className={`${v === '1' ? 'land' : 'water'} ${it.tone?.[`${r},${c}`] ?? ''}`}>{v}</span>))}</div>
    case 'spans': return <div><Label>{it.label}</Label><div className="spans">{it.v.map(([a, b], i) => <div key={i}><span className={it.tone?.[i] ?? ''} style={{ marginLeft: `${(a / (it.max || 1)) * 84}%`, width: `max(${((b - a) / (it.max || 1)) * 84}%, 58px)` }}>{a} – {b}</span></div>)}</div></div>
  }
}

export function Player({ frames }: { frames: Frame[] }) {
  const [at, setAt] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  useEffect(() => { setAt(0); setPlaying(false) }, [frames])
  const last = frames.length - 1, i = Math.min(at, last), f = frames[i]
  useEffect(() => {
    if (!playing) return
    if (i >= last) { setPlaying(false); return }
    const t = setTimeout(() => setAt(i + 1), (1100 + f.note.length * 22) / speed)
    return () => clearTimeout(t)
  }, [playing, i, last, speed, f])
  if (!f) return null
  const go = (n: number) => { setPlaying(false); setAt(Math.max(0, Math.min(last, n))) }
  return (
    <div className="player" tabIndex={0} aria-label="Step through with the arrow keys" onKeyDown={(e) => { if (e.target !== e.currentTarget) return; if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1) }}>
      <p className="note" aria-live="polite">{f.note}</p>
      <div className="stage">{f.items.map((it, n) => <View key={n} it={it} />)}</div>
      {f.vars && <dl className="vars">{Object.entries(f.vars).map(([k, v]) => <div key={k} className={k === 'answer' ? 'ok' : ''}><dt>{k}</dt><dd>{text(v)}</dd></div>)}</dl>}
      <div className="transport">
        <button className="ghost" aria-label="Previous step" disabled={!i} onClick={() => go(i - 1)}><Icon name="prev" /></button>
        <button className="round" aria-label={playing ? 'Pause' : 'Play'} onClick={() => { if (i === last) setAt(0); setPlaying(!playing) }}><Icon name={playing ? 'pause' : 'play'} /></button>
        <button className="ghost" aria-label="Next step" disabled={i === last} onClick={() => go(i + 1)}><Icon name="next" /></button>
        <input type="range" aria-label="Step" min={0} max={last} value={i} onChange={(e) => go(Number(e.target.value))} />
        <span>{i + 1} / {frames.length}</span>
        <button className="ghost speed" aria-label={`Speed ${speed} times`} onClick={() => setSpeed(speed === 1 ? 2 : speed === 2 ? 0.5 : 1)}>{speed}×</button>
      </div>
    </div>
  )
}
