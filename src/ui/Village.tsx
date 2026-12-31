import { useMemo, type ReactNode } from 'react'
import { january, JanuaryBack, JanuaryFront } from './January'
import { Fireworks, newYear, Party } from './NewYear'

/** x, ground y, width, wall height, roof height, floors, windows per floor, wall colour. Nearest the middle light up first. */
const HOUSES: [number, number, number, number, number, number, number, string][] = [
  [560, 372, 104, 84, 52, 2, 3, '#5a3b4c'], [682, 380, 88, 66, 46, 2, 2, '#4b3346'], [462, 384, 82, 62, 44, 2, 2, '#4d3549'],
  [780, 366, 112, 92, 48, 2, 3, '#573a48'], [352, 370, 96, 80, 50, 2, 3, '#543749'], [904, 384, 80, 58, 44, 2, 2, '#4a3245'],
  [256, 386, 80, 58, 42, 2, 2, '#4b3347'], [998, 370, 100, 80, 50, 2, 3, '#553848'], [146, 374, 96, 78, 48, 2, 3, '#523648'],
  [1108, 386, 78, 56, 40, 2, 2, '#483144'], [48, 388, 84, 60, 42, 2, 2, '#4a3246'],
]
const windows = HOUSES.flatMap(([x, y, w, h, , floors, per], house) =>
  Array.from({ length: floors * per }, (_, i) => {
    const col = i % per, row = Math.floor(i / per), gap = w / (per + 1)
    return { x: x + gap * (col + 1) - 7, y: y - h + 12 + row * ((h - 14) / floors), house }
  }))
export const WINDOWS = windows.length

/** The land carries on past the village on wide screens, as its own mirror image. */
const Land = ({ children }: { children: ReactNode }) => <>{children}<g transform="translate(1.5 0) scale(-1 1)">{children}</g><g transform="translate(2398.5 0) scale(-1 1)">{children}</g></>

export function Village({ lit, smoke, left }: { lit: number; smoke: boolean; left: [done: number, left: number] }) {
  const month = new Date().getMonth()
  const party = newYear(), games = january(), top = games ? -60 : 0
  const winter = month === 11 || month < 2
  const stars = useMemo(() => Array.from({ length: 120 }, (_, i) => [((i * 197.3) % 2400) - 600, (i * 83.7) % 190, 0.6 + ((i * 7) % 5) / 4]), [])
  const count = lit === 0 ? 0 : ((lit - 1) % WINDOWS) + 1
  return (
    <svg className={games ? 'village games' : 'village'} viewBox={games ? '-600 -60 2400 530' : '-600 0 2400 420'} preserveAspectRatio="xMidYMax slice" role="img" aria-label={`A village at dusk with ${count} of ${WINDOWS} windows lit${games ? ', hosting the Go Hard January games' : ''}`}>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a1e3a" /><stop offset=".62" stopColor="#6b4260" /><stop offset="1" stopColor="#c27a6c" /></linearGradient>
        <radialGradient id="glow"><stop offset="0" stopColor="#ffc47a" stopOpacity=".55" /><stop offset="1" stopColor="#ffc47a" stopOpacity="0" /></radialGradient>
      </defs>
      <rect x="-600" y={top} width="2400" height={420 - top} fill="url(#sky)" />
      {stars.map(([x, y, r], i) => <circle key={i} cx={x} cy={top + y * (1 - top / 190)} r={r} fill="#ffeede" opacity={0.75 - y / 320} />)}
      <path d="M846 49a34 34 0 1 1-41 41 30 30 0 0 0 41-41z" fill="#ffe6c4" />
      {party && <Fireworks skip={games ? 500 : undefined} />}
      <Land><path d="M0 262C130 196 250 214 372 238S610 172 744 206s240 44 456-22v236H0z" fill="#5b3a5a" />
      <path d="M0 316c150-52 280-40 420-22s180-66 300-46 270 66 480 6v166H0z" fill="#432b46" />
      {[[40, 306], [92, 300], [330, 290], [880, 292], [936, 298], [1130, 290], [1176, 284], [500, 282]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 52}l17 34h-9l14 28h-44l14-28h-9z`} fill="#33213a" />)}</Land>
      {[[-40, 352], [-84, 346], [-150, 356], [-206, 348], [-262, 356], [-330, 350], [-400, 358], [-480, 350], [1212, 354], [1262, 346], [1322, 356], [1380, 348], [1446, 356], [1510, 350], [1590, 356], [1670, 350]].map(([x, y]) => <path key={x} d={`M${x} ${y - 66}l21 42h-11l18 36h-56l18-36h-11z`} fill="#2c1d33" />)}
      <Land><path d="M0 372c220-26 420-20 620-14s380-18 580 4v58H0z" fill={winter ? '#8d7291' : '#352439'} /></Land>
      {games && <JanuaryBack />}
      {HOUSES.map(([x, y, w, h, r, , , c], i) => (
        <g key={i}>
          {i % 2 === 0 && <><rect x={x + w * 0.68} y={y - h - r * 0.92} width="13" height={r * 0.8} fill="#3a2638" />
            {smoke && i < 6 && [0, 1, 2].map((n) => <circle key={n} className="smoke" style={{ animationDelay: `${n * 1.7 + i * 0.4}s` }} cx={x + w * 0.68 + 6} cy={y - h - r * 0.98} r="6" fill="#e9cfd0" />)}</>}
          <rect x={x} y={y - h} width={w} height={h + 14} fill={c} />
          <rect x={x + w * 0.62} y={y - h} width={w * 0.38} height={h + 14} fill="#2a1a2c" opacity=".28" />
          <path d={`M${x - 9} ${y - h + 2}L${x + w / 2} ${y - h - r}L${x + w + 9} ${y - h + 2}z`} fill="#38243a" />
          {winter && <path d={`M${x - 9} ${y - h + 2}L${x + w / 2} ${y - h - r}L${x + w + 9} ${y - h + 2}q-8 3-13-3-9 1-12-7L${x + w / 2} ${y - h - r + 15}L${x + 16} ${y - h - 8}q-4 8-12 6-4 6-13 4z`} fill="#f3e4e6" />}
        </g>
      ))}
      {windows.map((p, i) => i < count
        ? <g key={i}><circle cx={p.x + 7} cy={p.y + 9} r="26" fill="url(#glow)" /><rect x={p.x} y={p.y} width="14" height="18" rx="2" fill="#ffcf8c" /><path d={`M${p.x + 7} ${p.y}v18M${p.x} ${p.y + 8}h14`} stroke="#a8653f" strokeWidth="1.5" /></g>
        : <rect key={i} x={p.x} y={p.y} width="14" height="18" rx="2" fill="#2b1b2e" />)}
      <Land><path d="M0 398c260-14 480 4 700-4s340-8 500 2v24H0z" fill={winter ? '#c9b2c6' : '#2a1c2e'} /></Land>
      {games ? <JanuaryFront done={left[0]} left={left[1]} /> : party && <Party year={party.year} />}
    </svg>
  )
}
