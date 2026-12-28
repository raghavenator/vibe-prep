import type { ReactNode } from 'react'
import type { Who } from '../data/chatter'
import { Cat } from './Nook'

export const PEOPLE: { id: Who; name: string; job: string }[] = [
  { id: 'priya', name: 'Priya', job: 'Engineering manager' }, { id: 'marcus', name: 'Marcus', job: 'Senior engineer' },
  { id: 'yuki', name: 'Yuki', job: 'Staff engineer' }, { id: 'dana', name: 'Dana', job: 'Product' },
]
interface Look { skin: string; shade: string; hair: string; top: string; room: ReactNode; back?: ReactNode; front: ReactNode; extra?: ReactNode; beard?: ReactNode }
const BOOKS = ['#c2595e', '#ffc47a', '#7484c9', '#7fa86a', '#e0a15a', '#b3c0f0']
const books = (x: number, y: number, n: number, s: number) => Array.from({ length: n }, (_, i) => { const h = 20 + ((i * 7 + s) % 9); return <path key={i} d={`M${x + i * 9} ${y - h}h7v${h}h-7z`} fill={BOOKS[(i + s) % 6]} opacity=".85" /> })

const LOOKS: Record<Who, Look> = {
  priya: {
    skin: '#b97a56', shade: '#9c6143', hair: '#2b1a20', top: '#c2595e',
    room: <><path d="M0 0h240v160H0z" fill="#553a55" /><path d="M8 44h66v4H8zM8 88h66v4H8zM172 58h62v4h-62z" fill="#8a5b48" />{books(12, 44, 6, 0)}{books(14, 88, 4, 3)}{books(178, 58, 5, 1)}<path d="M54 88c-2-10 14-10 12 0z" fill="#d98a4e" /><path d="M60 79c-6-10-12-8-12-14 8 0 12 6 12 14 0-10 6-16 13-14 0 8-8 8-13 14z" fill="#7fa86a" /></>,
    back: <path d="M87 80c-6-52 72-52 66 0 0 26 6 40 6 54H81c0-14 6-28 6-54z" fill="#2b1a20" />,
    front: <path d="M93 80c-2-30 12-36 27-36s29 6 27 36c-8-6-20-12-26-25-6 13-20 19-28 25z" fill="#2b1a20" />,
    extra: <><circle cx="92" cy="93" r="2.500" fill="#ffc47a" /><circle cx="148" cy="93" r="2.500" fill="#ffc47a" /></>,
  },
  marcus: {
    skin: '#7d5039', shade: '#65402e', hair: '#1f1518', top: '#5f7a56',
    room: <><path d="M0 0h240v160H0z" fill="#5b4038" /><path d="M150 14h76v70h-76z" fill="#8a5b48" /><path d="M155 19h31v60h-31zM190 19h31v60h-31z" fill="#2a2140" /><g className="flakes" fill="#f3e4e6">{[[162, 30], [176, 46], [168, 64], [198, 26], [212, 42], [204, 60], [216, 70], [180, 24]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.700" />)}</g><path d="M22 160l4-34h26l4 34z" fill="#c27a6c" /><path d="M39 128C20 112 12 92 14 76c16 6 24 24 25 52 0-34 6-52 24-60 2 22-8 46-24 60zM39 126C36 96 34 76 40 56c8 18 6 46-1 70z" fill="#6f9a5c" /></>,
    front: <path d="M92 74c-5-14 2-24 10-25 4-8 18-9 22-4 10-3 20 3 20 11 6 5 5 13 3 18-5-7-11-11-27-11s-22 4-28 11z" fill="#1f1518" />,
    beard: <path d="M94 84c0 26 12 34 26 34s26-8 26-34c-3 9-9 11-14 11-7-4-17-4-24 0-5 0-11-2-14-11z" fill="#1f1518" />,
    extra: <><path d="M90 78c0-42 60-42 60 0" fill="none" stroke="#cbb7ba" strokeWidth="4" /><rect x="85" y="74" width="10" height="20" rx="5" fill="#cbb7ba" /><rect x="145" y="74" width="10" height="20" rx="5" fill="#cbb7ba" /></>,
  },
  yuki: {
    skin: '#f0cba8', shade: '#d9ad88', hair: '#33262e', top: '#e0a15a',
    room: <><path d="M0 0h240v160H0z" fill="#46566a" /><path d="M10 54h74v5H10zM160 74h72v5h-72z" fill="#a8714f" /><path d="M18 38h14v16H18zM42 38h14v16H42z" fill="#f3dfc6" /><path d="M32 42c8-1 8 9 0 8M56 42c8-1 8 9 0 8" fill="none" stroke="#f3dfc6" strokeWidth="2.500" /><path d="M66 32h10v22H66z" fill="#c2595e" /><path d="M178 74c-4-22 2-28 14-28s18 6 14 28z" fill="#c9b2c6" /><path d="M206 58l12-8M184 46c2-10 14-10 16 0" fill="none" stroke="#c9b2c6" strokeWidth="4" strokeLinecap="round" /><path className="steam" d="M220 44c-4-5 4-8 0-14M227 42c-4-5 4-8 0-12" fill="none" stroke="#f6ebe1" strokeWidth="2" strokeLinecap="round" opacity=".6" /></>,
    back: <path d="M85 104c-4-6-2-20-2-32 0-40 74-40 74 0 0 12 2 26-2 32-6 6-14 5-18 1h-34c-4 4-12 5-18-1z" fill="#33262e" />,
    front: <path d="M92 74c0-24 14-30 28-30s28 6 28 30c-18-6-38-6-56 0z" fill="#33262e" />,
    extra: <g fill="none" stroke="#5a3b4c" strokeWidth="2.200"><circle cx="109" cy="82" r="9" /><circle cx="131" cy="82" r="9" /><path d="M118 81q2-2 4 0" /></g>,
  },
  dana: {
    skin: '#eec0a0', shade: '#d6a07f', hair: '#a8573f', top: '#7484c9',
    room: <><path d="M0 0h240v160H0z" fill="#4d5d57" /><path d="M16 20h38v30H16zM62 34h26v34H62z" fill="#a8714f" /><path d="M20 24h30v22H20z" fill="#e9cfa8" /><path d="M20 46l10-12 7 7 5-5 8 10z" fill="#7fa86a" /><path d="M66 38h18v26H66z" fill="#6b4260" /><circle cx="75" cy="49" r="5" fill="#ffc47a" /><path d="M164 104h76v6h-76z" fill="#a8714f" /><path d="M168 110h5v50h-5zM230 110h5v50h-5z" fill="#8a5b48" /></>,
    back: <><circle cx="120" cy="37" r="13" fill="#a8573f" /><path d="M90 86c-6-46 66-46 60 0z" fill="#a8573f" /></>,
    front: <path d="M93 80c-2-30 12-37 27-37s29 7 27 37c-3-12-10-20-17-22-10 6-28 4-34 6-2 4-2 10-3 16z" fill="#a8573f" />,
    extra: <path d="M96 122c12 9 36 9 48 0l4 9c-16 11-40 11-56 0z" fill="#ffc47a" />,
  },
}

/** Someone on the call, at their desk at home, looking at you. */
export function Interviewer({ id, talking, happy }: { id: Who; talking: boolean; happy: boolean }) {
  const p = LOOKS[id]
  return (
    <svg className={`person ${id} ${talking ? 'talking' : ''}`} viewBox="0 0 240 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {p.room}
      {id === 'dana' && <g transform="translate(170 26) scale(.62)"><g transform="translate(0 44)"><Cat mood={happy ? 'happy' : talking ? 'awake' : 'asleep'} size={112} /></g></g>}
      <g className="sway">
        {p.back}
        <path d="M54 164c2-32 26-42 50-46h32c24 4 48 14 50 46z" fill={p.top} />
        <path d="M109 98h22v18c0 10-22 10-22 0z" fill={p.shade} />
        <g className="nod">
          <circle cx="93" cy="84" r="5.500" fill={p.shade} /><circle cx="147" cy="84" r="5.500" fill={p.shade} />
          <path d="M93 76c0-22 12-30 27-30s27 8 27 30c0 24-12 38-27 38S93 100 93 76z" fill={p.skin} />
          {p.beard}{p.front}
          <g className="brows" fill="none" stroke={p.hair} strokeWidth="2.600" strokeLinecap="round"><path d="M103 72q6-4 11-1M126 71q5-3 11 1" /></g>
          <g className="eyes" fill="#2b1b2e"><ellipse cx="109" cy="82" rx="2.900" ry="3.700" /><ellipse cx="131" cy="82" rx="2.900" ry="3.700" /></g>
          <path d="M120 86q3 5-1 6" fill="none" stroke={p.shade} strokeWidth="2" strokeLinecap="round" />
          {talking ? <ellipse className="mouth" cx="120" cy="102" rx="6.500" ry="4.500" fill="#6b2d35" /> : <path d={happy ? 'M110 99q10 11 20 0z' : 'M112 101q8 5 16 0'} fill={happy ? '#f6ebe1' : 'none'} stroke={id === 'marcus' ? '#e9b7a4' : '#7a3a38'} strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" />}
          {id !== 'dana' && p.extra}
        </g>
        {id === 'dana' && p.extra}
      </g>
    </svg>
  )
}
