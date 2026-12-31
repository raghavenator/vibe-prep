/** New Year week, 26 December to 5 January. `days` is how long until the new year starts; 0 once it has. */
export function newYear(d = new Date()): { year: number; days: number } | null {
  const m = d.getMonth(), n = d.getDate()
  if (m === 11 && n >= 26) return { year: d.getFullYear() + 1, days: 32 - n }
  if (m === 0 && n <= 5) return { year: d.getFullYear(), days: 0 }
  return null
}

const BURSTS: [x: number, y: number, r: number, colour: string, delay: number][] = [
  [1010, 92, 46, '#ffc47a', 0], [150, 104, 42, '#f0a3a3', 2.3], [500, 206, 30, '#b3c0f0', 4.1], [1120, 168, 30, '#b9d6a3', 5.4], [-190, 120, 44, '#ffc47a', 3.2], [1390, 96, 44, '#f0a3a3', 1.4],
]
/** Quiet fireworks, behind the roofs. */
export const Fireworks = ({ skip }: { skip?: number }) => <g className="fireworks" fill="none" strokeWidth="2.4" strokeLinecap="round">
  {BURSTS.filter(([x]) => x !== skip).map(([x, y, r, c, delay]) => <g key={x} transform={`translate(${x} ${y})`}><g className="burst" stroke={c} style={{ animationDelay: `${delay}s` }}>
    {Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2, from = i % 2 ? 0.45 : 0.6, to = i % 2 ? 0.75 : 1; return <path key={i} d={`M${(Math.cos(a) * r * from).toFixed(1)} ${(Math.sin(a) * r * from).toFixed(1)}L${(Math.cos(a) * r * to).toFixed(1)} ${(Math.sin(a) * r * to).toFixed(1)}`} /> })}
  </g></g>)}
</g>

const GARLAND: [number, number, number, number][] = [[401, 242, 502, 280], [502, 280, 612, 238], [612, 238, 724, 270], [724, 270, 834, 228], [834, 228, 943, 284], [943, 284, 1048, 242]]
const BULBS = ['#ffc47a', '#f0a3a3', '#b9d6a3', '#b3c0f0']
/** Lights strung from roof to roof, number balloons, and a snowman dressed for the party. */
export function Party({ year }: { year: number }) {
  return (
    <g>
      {GARLAND.map(([x1, y1, x2, y2], g) => { const mx = (x1 + x2) / 2, my = Math.max(y1, y2) + 14; return <g key={g}>
        <path d={`M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`} fill="none" stroke="#24172a" strokeWidth="1.5" />
        {[1, 2, 3, 4, 5].map((i) => { const t = i / 6, u = 1 - t; return <circle key={i} className="fairy" style={{ animationDelay: `${((i + g) % 4) * 0.7}s` }} cx={u * u * x1 + 2 * u * t * mx + t * t * x2} cy={u * u * y1 + 2 * u * t * my + t * t * y2 + 3} r="3" fill={BULBS[(i + g) % 4]} /> })}
      </g> })}
      <g className="balloons">
        {[...String(year)].map((n, i) => { const x = 684 + i * 27, y = 196 + (i % 2) * 7; return <g key={i}>
          <path d={`M${x} ${y + 17}Q${x + (1.5 - i) * 6} ${y + 46} 725 272`} fill="none" stroke="#e9cfd0" strokeWidth="1" opacity=".6" />
          <text x={x} y={y + 13} textAnchor="middle" fontSize="42" fontWeight="800" fill="#ffc47a" stroke="#b5653f" strokeWidth="5" strokeLinejoin="round" paintOrder="stroke" style={{ fontFamily: 'var(--title)' }}>{n}</text></g> })}
      </g>
      <g transform="translate(552 404)">
        <circle cy="-11" r="13" fill="#f3e4e6" /><circle cy="-31" r="9.500" fill="#f3e4e6" />
        <path d="M-8-38 1-60l8 21z" fill="#f0a3a3" /><path d="M-4.500-47l11 2" stroke="#ffc47a" strokeWidth="2.500" /><circle cx="1" cy="-61" r="3" fill="#ffc47a" />
        <circle cx="-3" cy="-33" r="1.300" fill="#2b1b2e" /><circle cx="4" cy="-33" r="1.300" fill="#2b1b2e" /><path d="M0-30l8 2-8 1z" fill="#e0843f" /><path d="M-9-24q9 5 18 0" fill="none" stroke="#c2595e" strokeWidth="4" strokeLinecap="round" />
        <path d="M-12-15l-9-9M12-15l10-7" stroke="#5a3b4c" strokeWidth="2" strokeLinecap="round" />
      </g>
    </g>
  )
}
