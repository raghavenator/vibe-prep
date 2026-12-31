/** Go Hard January: the village hosts a tournament from the 1st to the 31st. `day` is the day of the month. */
export function january(d = new Date()): { day: number } | null {
  return d.getMonth() === 0 ? { day: d.getDate() } : null
}

const GOLD = '#ffc47a', RED = '#c2595e', BLUE = '#5f74c4', GREEN = '#6f9a62', INK = '#2b1b2e', SNOW = '#f3e4e6', SKIN = ['#f0c3a0', '#b97f5c', '#8a5a44', '#e0a883']

/** A villager in a bobble hat, feet at 0,0. Arms start at the shoulders (0,-24), legs at the hips (0,-13). */
const Villager = ({ x, y, c, hat = GOLD, skin = 0, flip, arms = 'M-6-23l-6 9M6-23l6 9', legs = 'M-3-13l-2 12M3-13l2 12', className, delay = 0 }: {
  x: number; y: number; c: string; hat?: string; skin?: number; flip?: boolean; arms?: string; legs?: string; className?: string; delay?: number
}) => <g transform={`translate(${x} ${y})${flip ? ' scale(-1 1)' : ''}`}><g className={className} style={{ animationDelay: `${delay}s` }}>
  <path d={legs} fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
  <rect x="-7.500" y="-27" width="15" height="17" rx="6" fill={c} />
  <path d={arms} fill="none" stroke={c} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
  <circle cy="-34" r="7" fill={SKIN[skin]} /><circle cx="2" cy="-34" r="1" fill={INK} /><circle cx="5.500" cy="-34" r="1" fill={INK} />
  <path d="M-7.500-35.500a7.500 7.500 0 0 1 15 0z" fill={hat} /><path d="M-7.500-36h15" stroke={SNOW} strokeWidth="2.500" strokeLinecap="round" /><circle cy="-44" r="2.800" fill={SNOW} />
  <path d="M-5-27h10" stroke={hat} strokeWidth="4" strokeLinecap="round" />
</g></g>

const ROPES: [number, number, number, number][] = [[91, 286, 194, 248], [194, 248, 296, 286], [296, 286, 400, 240], [834, 226, 943, 282], [943, 282, 1048, 240], [1048, 240, 1147, 290]]
const FLAGS = [GOLD, '#f0a3a3', '#b9d6a3', '#b3c0f0']
/** Pennants from roof to roof. */
const Bunting = () => <>{ROPES.map(([x1, y1, x2, y2], g) => { const mx = (x1 + x2) / 2, my = Math.max(y1, y2) + 14; return <g key={g}>
  <path d={`M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`} fill="none" stroke="#24172a" strokeWidth="1.5" />
  {[1, 2, 3, 4, 5, 6].map((i) => { const t = i / 7, u = 1 - t, x = u * u * x1 + 2 * u * t * mx + t * t * x2, y = u * u * y1 + 2 * u * t * my + t * t * y2; return <path key={i} d={`M${x - 5} ${y}h10l-5 12z`} fill={FLAGS[(i + g) % 4]} /> })}
</g> })}</>

const Floodlight = ({ x, flip }: { x: number; flip?: boolean }) => <g transform={`translate(${x} 0)${flip ? ' scale(-1 1)' : ''}`}>
  <path d="M8 178L330 452H70z" fill="url(#beam)" />
  <path d="M0 412V176" stroke="#24172a" strokeWidth="6" /><rect x="-20" y="158" width="40" height="26" rx="5" fill="#24172a" />
  {[-11, 0, 11].flatMap((lx) => [165, 176].map((ly) => <circle key={`${lx}${ly}`} cx={lx} cy={ly} r="4" fill="#fff0cf" />))}
</g>

/** Behind the houses: floodlights, and the banner on its poles. */
export const JanuaryBack = () => <g>
  <defs><linearGradient id="beam" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stopColor="#ffe6b8" stopOpacity=".34" /><stop offset="1" stopColor="#ffe6b8" stopOpacity="0" /></linearGradient>
    <path id="banner-line" d="M428 215Q610 229 792 215" /></defs>
  <Floodlight x={-134} /><Floodlight x={1334} flip />
  <path d="M424 400V178M796 400V178" stroke="#24172a" strokeWidth="6" strokeLinecap="round" /><circle cx="424" cy="175" r="6" fill={GOLD} /><circle cx="796" cy="175" r="6" fill={GOLD} />
  <path d="M424 184Q610 198 796 184V224Q610 238 424 224z" fill={RED} /><path d="M428 189Q610 203 792 189M428 219Q610 233 792 219" fill="none" stroke={GOLD} strokeWidth="2" />
  <text fontSize="36" fontWeight="800" fill="#fff3df" textAnchor="middle" dy="-0.500" style={{ fontFamily: 'var(--title)' }}><textPath href="#banner-line" startOffset="50%">Go Hard January!</textPath></text>
</g>

const Stand = () => <g transform="translate(-112 0)">
  <path d="M-8 336L132 324V334L-8 346z" fill={RED} /><path d="M-4 340V424M128 330V424" stroke="#24172a" strokeWidth="5" />
  {[0, 1, 2].map((r) => <g key={r}>
    {Array.from({ length: 6 }, (_, i) => { const n = r * 6 + i; return <g key={i} className="cheer" style={{ animationDelay: `${(n * 0.37) % 1.6}s` }}>
      <circle cx={12 + i * 20 + (r % 2) * 6} cy={364 + r * 21} r="6" fill={SKIN[n % 4]} /><path d={`M${5.5 + i * 20 + (r % 2) * 6} ${363 + r * 21}a6.500 6.500 0 0 1 13 0z`} fill={[GOLD, BLUE, RED, GREEN, '#f0a3a3'][n % 5]} />
      {n % 4 === 1 && <path d={`M${20 + i * 20 + (r % 2) * 6} ${368 + r * 21}v-22l12 4-12 5`} fill={GOLD} stroke={INK} strokeWidth="1.200" />}</g> })}
    <rect x="-2" y={370 + r * 21} width="128" height="16" rx="3" fill={['#5a3b4c', '#694657', '#785062'][r]} /></g>)}
</g>

const Board = ({ done, left }: { done: number; left: number }) => <g transform="translate(1244 43) scale(.9)" style={{ fontFamily: 'var(--title)' }} textAnchor="middle" fontWeight="800">
  <path d="M-34 350V430M34 350V430" stroke="#24172a" strokeWidth="6" /><rect x="-56" y="286" width="112" height="78" rx="9" fill="#24172a" stroke={GOLD} strokeWidth="2.500" />
  <text y="303" fontSize="13" fill={SNOW}>Today</text><path d="M0 312v44" stroke="#5a3b4c" strokeWidth="2" />
  <text x="-27" y="338" fontSize="30" fill={GOLD}>{done}</text><text x="27" y="338" fontSize="30" fill={GOLD}>{left}</text>
  <text x="-27" y="355" fontSize="12" fill={SNOW}>done</text><text x="27" y="355" fontSize="12" fill={SNOW}>to go</text>
</g>

const Tent = ({ x, c }: { x: number; c: string }) => <g transform={`translate(${x} 428)`}>
  <path d="M-40 0V-34H40V0z" fill={SNOW} /><path d="M-24 0V-34H-8V0zM8 0V-34H24V0z" fill={c} /><path d="M-48-32L0-66 48-32z" fill={c} /><path d="M-16-32L0-66 16-32z" fill={SNOW} /><path d="M0-66v-18l15 5-15 6" fill={GOLD} stroke={INK} strokeWidth="1.500" />
</g>

/** In front of the houses: the snow pitch and everyone on it. */
export const JanuaryFront = ({ done, left }: { done: number; left: number }) => <g>
  <rect x="-600" y="414" width="2400" height="60" fill="#c9b2c6" />
  <Bunting /><Stand /><Board done={done} left={left} />
  <Tent x={-240} c={BLUE} /><Tent x={1440} c={GREEN} />

  {/* skiers, for wide screens */}
  {[[-350, RED, GOLD, 1], [-430, BLUE, RED, 2], [1560, GREEN, RED, 0]].map(([x, c, hat, skin], i) => <g key={i}><path d={`M${+x - 24} 449h46l6-4`} fill="none" stroke={GOLD} strokeWidth="3" strokeLinecap="round" /><path d={`M${+x + 13} 424l-9 24M${+x - 13} 426l-12 21`} stroke={INK} strokeWidth="2" />
    <Villager x={+x} y={447} c={String(c)} hat={String(hat)} skin={+skin} arms="M6-23l8 2M-6-23l-7 4" legs="M-3-13l-5 6 3 6M3-13l5 5-1 7" /></g>)}

  {/* weightlifter */}
  <rect x="58" y="444" width="84" height="7" rx="3" fill="#785062" />
  <Villager x={100} y={444} c={RED} skin={3} arms="M-6-23l-8-8 1-16M6-23l8-8-1-16" legs="M-3-13l-6 5 0 7M3-13l6 5 0 7" />
  <g className="lift"><path d="M66 396h68" stroke={INK} strokeWidth="3" /><rect x="62" y="382" width="7" height="28" rx="3" fill={BLUE} /><rect x="131" y="382" width="7" height="28" rx="3" fill={BLUE} /><rect x="55" y="387" width="6" height="18" rx="3" fill={GOLD} /><rect x="139" y="387" width="6" height="18" rx="3" fill={GOLD} /></g>

  {/* relay runners */}
  <path d="M170 456H372" stroke={SNOW} strokeWidth="3" strokeDasharray="14 9" />
  <Villager x={214} y={450} c={GREEN} hat={RED} skin={2} className="jog" arms="M-6-23l-9 5-1-8M6-23l8 5 6-6" legs="M-3-13l-8 4-6-4M3-13l8 3-1 9" />
  <Villager x={296} y={450} c={BLUE} hat={GOLD} skin={0} className="jog" delay={0.2} arms="M-6-23l-9 5-1-8M6-23l8 5 7-7" legs="M-3-13l-8 4-6-4M3-13l8 3-1 9" />
  <path d="M316 424l8-9" stroke={GOLD} strokeWidth="4" strokeLinecap="round" />

  {/* the podium and its cup */}
  <g transform="translate(436 446)"><rect x="-45" y="-17" width="30" height="17" rx="2" fill="#9a93b4" /><rect x="-15" y="-29" width="30" height="29" rx="2" fill="#d08a3c" /><rect x="15" y="-12" width="30" height="12" rx="2" fill="#a8653f" />
    <g fontSize="13" fontWeight="800" fill={INK} textAnchor="middle" style={{ fontFamily: 'var(--title)' }}><text x="-30" y="-4">2</text><text y="-9">1</text><text x="30" y="-1.500">3</text></g>
    <g transform="translate(0 -29)"><path d="M-9-22c-9 0-7 11 1 11M9-22c9 0 7 11-1 11" fill="none" stroke={GOLD} strokeWidth="2.500" /><path d="M-10-26h20c0 12-4 17-8 18v4h6V0H-8v-4h6v-4c-4-1-8-6-8-18z" fill={GOLD} /><path d="M-5-23c0 6 1 9 3 11" fill="none" stroke="#fff3df" strokeWidth="2" strokeLinecap="round" /></g></g>

  {/* the final: snow football */}
  <path d="M506 424H804L826 464H486z" fill="#e9dbe6" /><path d="M506 424H804L826 464H486zM655 424V464" fill="none" stroke="#a98bb0" strokeWidth="2" /><ellipse cx="655" cy="444" rx="32" ry="10" fill="none" stroke="#a98bb0" strokeWidth="2" />
  <path d="M762 442V396l26-6v62M762 396l12 0 22-3v52" fill="none" stroke="#a98bb0" strokeWidth="1" />
  <path d="M768 398l22 50M762 412l30 0M762 428l30 0M776 394v52" stroke="#a98bb0" strokeWidth="1" /><path d="M762 446V396L790 390V456" fill="none" stroke="#fffaf5" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
  {/* the cat keeps goal */}
  <g transform="translate(744 452)"><g className="keep"><path d="M8-6q14 0 11-15" fill="none" stroke="#d08a3c" strokeWidth="4" strokeLinecap="round" /><ellipse cy="-10" rx="10" ry="11" fill="#d08a3c" /><path d="M-7-14l-9-8M7-14l8-9" stroke="#d08a3c" strokeWidth="5" strokeLinecap="round" /><circle cx="-17" cy="-23" r="4.500" fill={BLUE} /><circle cx="16" cy="-24" r="4.500" fill={BLUE} />
    <path d="M-9-24l-1-13 7 5h6l7-5-1 13a9.500 8.500 0 0 1-18 0z" fill="#d08a3c" /><path d="M-9-30h18" stroke={RED} strokeWidth="3.500" /><circle cx="-4" cy="-25" r="1.300" fill={INK} /><circle cx="3" cy="-25" r="1.300" fill={INK} /><path d="M-2-21.500l1.500 1.500 1.500-1.500" fill="none" stroke={INK} strokeWidth="1.200" /></g></g>
  <Villager x={634} y={450} c={RED} hat={GOLD} skin={1} arms="M-6-23l-10-3M6-23l9 6" legs="M-3-13l-4 12M3-13l11 6 5-3" />
  <Villager x={570} y={446} c={RED} hat={GOLD} skin={3} className="cheer" arms="M-6-23l-7-11M6-23l7-11" />
  <Villager x={694} y={440} c={BLUE} hat={SNOW} skin={0} flip className="jog" delay={0.3} arms="M-6-23l-9 5M6-23l9 4" legs="M-3-13l-7 5-4-2M3-13l6 5-1 7" />
  <g className="kick"><circle cx="662" cy="443" r="5.500" fill="#fffaf5" stroke={INK} strokeWidth="1.200" /><path d="M662 440l3 2-1 3.500h-4l-1-3.500z" fill={INK} /></g>

  {/* the snowman referees */}
  <g transform="translate(524 456)"><circle cy="-11" r="13" fill="#fffaf5" stroke="#c9b2c6" /><circle cy="-31" r="9.500" fill="#fffaf5" /><path d="M-9.500-34q9.500-4 19 0" fill="none" stroke={RED} strokeWidth="4" /><path d="M-6-21v17M0-23v24M6-21v17" stroke={INK} strokeWidth="2.500" />
    <circle cx="-2" cy="-31" r="1.300" fill={INK} /><circle cx="4" cy="-31" r="1.300" fill={INK} /><path d="M3-26h8v4H6z" fill={GOLD} /><path d="M-12-15l-9 5M12-15l9-14" stroke="#5a3b4c" strokeWidth="2.500" strokeLinecap="round" /><rect x="17" y="-41" width="8" height="12" rx="1" fill={GOLD} /></g>

  {/* basketball */}
  <g transform="translate(0 22)"><path d="M986 430V374" stroke="#24172a" strokeWidth="6" strokeLinecap="round" /><rect x="966" y="358" width="7" height="34" rx="2" fill="#fffaf5" /><path d="M973 376h13" stroke="#24172a" strokeWidth="4" /><path d="M944 386h22" stroke="#e0843f" strokeWidth="3.500" strokeLinecap="round" /><path d="M946 388l4 14h10l4-14M952 388l6 14M959 388l-5 14" fill="none" stroke="#fffaf5" strokeWidth="1.300" /></g>
  <Villager x={886} y={450} c={GREEN} hat={BLUE} skin={2} arms="M-6-23l-1-13M6-23l8-13" legs="M-3-13l-3 12M3-13l4 12" />
  <circle className="shot" cx="904" cy="410" r="6.500" fill="#e0843f" stroke={INK} strokeWidth="1.200" />

  {/* tug of war */}
  <path d="M1052 431H1186" stroke="#7a5236" strokeWidth="3.500" /><path d="M1119 431v12" stroke={RED} strokeWidth="5" />
  <g className="tug"><Villager x={1056} y={450} c={BLUE} hat={GOLD} skin={3} arms="M-6-23l10 5M6-23l8 5" legs="M-3-13l-1 12M3-13l10 11" /><Villager x={1086} y={450} c={BLUE} hat={RED} skin={2} arms="M-6-23l10 5M6-23l8 5" legs="M-3-13l-1 12M3-13l10 11" />
    <Villager x={1152} y={450} c={RED} hat={SNOW} skin={0} flip arms="M-6-23l10 5M6-23l8 5" legs="M-3-13l-1 12M3-13l10 11" /><Villager x={1182} y={450} c={RED} hat={GREEN} skin={1} flip arms="M-6-23l10 5M6-23l8 5" legs="M-3-13l-1 12M3-13l10 11" /></g>
</g>
