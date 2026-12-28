import type { ReactNode } from 'react'
import type { Who } from '../data/chatter'
import { Cat } from './Nook'

export const PEOPLE: { id: Who; name: string; job: string }[] = [
  { id: 'priya', name: 'Priya', job: 'Engineering manager' }, { id: 'marcus', name: 'Marcus', job: 'Senior engineer' },
  { id: 'yuki', name: 'Yuki', job: 'Staff engineer' }, { id: 'dana', name: 'Dana', job: 'Product' },
  { id: 'omar', name: 'Omar', job: 'Principal engineer' }, { id: 'grace', name: 'Grace', job: 'Engineering director' },
  { id: 'leo', name: 'Leo', job: 'Software engineer' }, { id: 'amara', name: 'Amara', job: 'Test lead' },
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
  omar: {
    skin: '#cf9a72', shade: '#b27f59', hair: '#4a3b40', top: '#4f6d8c',
    room: <><path d="M0 0h240v160H0z" fill="#6a4a3c" /><path d="M10 18h68v50H10z" fill="#8a5b48" /><path d="M15 23h58v40H15z" fill="#d9b48a" /><path d="M21 29h12v11H21zM40 34h12v11H40zM58 27h11v11H58zM26 47h12v11H26zM53 47h12v11H53z" fill="#ffd98a" /><path d="M41 34h11v11H41zM54 47h11v11H54z" fill="#e58f86" /><path d="M33 35l7 4M52 38l6-4M36 47l6-2" stroke="#6a4a3c" strokeWidth="1.500" /><path d="M176 96h64v6h-64z" fill="#a8714f" /><path d="M202 60h5v36h-5zM194 92h21v4h-21z" fill="#3f2c30" /><path d="M192 34h25l9 28h-43z" fill="#ffc47a" /></>,
    front: <path d="M92 76c-3-22 4-35 28-35s31 13 28 35c-3-6-4-12-7-16-14 3-28 3-42 0-3 4-4 10-7 16z" fill="#4a3b40" />,
    beard: <path d="M107 98c3-6 9-6 13-3 4-3 10-3 13 3-5 0-9-1-13-1s-8 1-13 1zM114 109q6-3 12 0-1 6-6 6t-6-6z" fill="#4a3b40" />,
  },
  grace: {
    skin: '#f2cdb6', shade: '#dbab92', hair: '#d8d0d6', top: '#7d5472',
    room: <><path d="M0 0h240v160H0z" fill="#5a3a42" /><path d="M158 66h82v94h-82z" fill="#8c5a4c" /><path d="M150 58h90v9h-90z" fill="#b98262" /><path d="M172 84h56v76h-56z" fill="#2a181d" /><g className="fire"><path d="M182 146c-4-22 10-24 12-42 14 12 24 22 20 42z" fill="#e58a4a" /><path d="M190 146c-2-12 6-14 8-24 8 8 12 14 9 24z" fill="#ffd98a" /></g><path d="M172 146h56v8h-56z" fill="#5b4038" /><path d="M168 38h9v20h-9zM218 44h9v14h-9z" fill="#f3dfc6" /><path d="M172 28q5 6 0 9-5-3 0-9zM222 34q5 6 0 9-5-3 0-9z" fill="#ffc47a" /><path d="M14 22h54v42H14z" fill="#b98262" /><path d="M19 27h44v32H19z" fill="#46566a" /><path d="M19 59l14-20 10 12 7-8 13 16z" fill="#c9b2c6" /></>,
    back: <path d="M86 92c-10-6-9-20-4-26-2-36 78-36 76 0 5 6 6 20-4 26z" fill="#c4bac3" />,
    front: <path d="M92 78c-4-26 10-36 28-36s32 8 28 36c-3-9-9-14-16-20-10 8-22 6-30 5-5 4-8 9-10 15z" fill="#d8d0d6" />,
    extra: <><circle cx="92" cy="94" r="3" fill="#f6ebe1" /><circle cx="148" cy="94" r="3" fill="#f6ebe1" /></>,
  },
  leo: {
    skin: '#f0c4a0', shade: '#d6a47e', hair: '#c98d45', top: '#8a9a5b',
    room: <><path d="M0 0h240v160H0z" fill="#3f4a6b" /><path d="M190 8h9v66h-9z" fill="#5b4038" /><path d="M187 4h15v12h-15z" fill="#3f2c30" /><path d="M194 66c14-2 18 10 15 18 16 12 12 44-15 44s-31-32-15-44c-3-8 1-20 15-18z" fill="#c2763f" /><circle cx="194" cy="92" r="8" fill="#3f2c30" /><path d="M184 110h20v4h-20z" fill="#5b4038" /><path d="M193 14v96M196 14v96" stroke="#f3dfc6" strokeWidth=".8" /><path d="M14 18h36v48H14z" fill="#c2595e" /><circle cx="32" cy="38" r="11" fill="#ffc47a" /><path d="M20 56h24v4H20z" fill="#f3dfc6" /><path d="M58 34h22v28H58z" fill="#7fa86a" /><path d="M62 56l7-14 7 14z" fill="#f3dfc6" /></>,
    front: <path d="M91 76c-9-6-6-16 0-19-2-10 8-15 14-13 5-9 19-8 23-2 9-3 17 3 16 11 9 3 11 16 5 23-3-3-4-7-5-11-5 2-9 0-11-4-5 4-11 4-14 0-4 4-10 4-13 0-3 4-7 5-11 4-1 4-2 8-4 11z" fill="#c98d45" />,
    extra: <g fill="#d08f68"><circle cx="102" cy="92" r="1.200" /><circle cx="106" cy="95" r="1.200" /><circle cx="101" cy="97" r="1.200" /><circle cx="138" cy="92" r="1.200" /><circle cx="134" cy="95" r="1.200" /><circle cx="139" cy="97" r="1.200" /></g>,
  },
  amara: {
    skin: '#8a5a41', shade: '#6f4632', hair: '#2a1a1d', top: '#d98a4e',
    room: <><path d="M0 0h240v160H0z" fill="#35595c" /><path d="M160 100h80v7h-80z" fill="#a8714f" /><path d="M168 50h66v50h-66z" fill="#7fb4c9" /><path d="M168 50h66v7h-66z" fill="#35424f" /><path d="M168 92h66v8h-66z" fill="#e9cfa8" /><path d="M178 92c-5-9 4-12 0-22M184 92c4-7-3-10 1-16" fill="none" stroke="#5f9a5c" strokeWidth="3" strokeLinecap="round" /><g className="fish"><path d="M200 70c5-6 13-5 16 0-3 5-11 6-16 0l-6 5v-10z" fill="#ff9d5c" /></g><g className="fish two"><path d="M212 84c4-5 10-4 13 0-3 4-9 5-13 0l-5 4v-8z" fill="#ffd98a" /></g><path d="M6 20q36 22 74 0" fill="none" stroke="#2a3f41" strokeWidth="2" /><path d="M14 25l12 5-9 10zM34 31h13l-6 12zM56 30l12-5-2 14z" fill="#ffc47a" /><path d="M20 96h30l-4 26H24z" fill="#c2595e" /><path d="M35 98C18 90 14 78 16 68c12 4 18 14 19 30 0-18 5-28 17-34 2 14-4 26-17 34z" fill="#7fa86a" /></>,
    back: <path d="M80 96c-14-6-16-22-9-32-4-18 10-30 22-31 10-12 44-12 54 0 12 1 26 13 22 31 7 10 5 26-9 32-6 5-12 4-16 0h-48c-4 4-10 5-16 0z" fill="#2a1a1d" />,
    front: <><path d="M93 74c-1-22 11-30 27-30s28 8 27 30c-6-10-14-15-27-15s-21 5-27 15z" fill="#2a1a1d" /><path d="M91 66c6-14 16-19 29-19s23 5 29 19l-2 5c-6-11-14-16-27-16s-21 5-27 16z" fill="#f0a9a0" /></>,
    extra: <g fill="none" stroke="#ffc47a" strokeWidth="2.200"><circle cx="91" cy="97" r="5.500" /><circle cx="149" cy="97" r="5.500" /></g>,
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
          <g className="brows" fill="none" stroke={id === 'grace' ? '#a08f9b' : p.hair} strokeWidth="2.600" strokeLinecap="round"><path d="M103 72q6-4 11-1M126 71q5-3 11 1" /></g>
          <g className="eyes" fill="#2b1b2e"><ellipse cx="109" cy="82" rx="2.900" ry="3.700" /><ellipse cx="131" cy="82" rx="2.900" ry="3.700" /></g>
          <path d="M120 86q3 5-1 6" fill="none" stroke={p.shade} strokeWidth="2" strokeLinecap="round" />
          {talking ? <ellipse className="mouth" cx="120" cy="102" rx="6.500" ry="4.500" fill="#6b2d35" /> : <path d={happy ? 'M110 99q10 11 20 0z' : 'M112 101q8 5 16 0'} fill={happy ? '#f6ebe1' : 'none'} stroke={id === 'marcus' || id === 'amara' ? '#e9b7a4' : '#7a3a38'} strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" />}
          {id !== 'dana' && p.extra}
        </g>
        {id === 'dana' && p.extra}
      </g>
    </svg>
  )
}
