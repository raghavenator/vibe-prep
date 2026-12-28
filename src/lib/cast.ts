import type { Bit, Who } from '../data/chatter'
import { shuffle } from './shuffle'

export const EVERYONE: Who[] = ['priya', 'marcus', 'yuki', 'dana', 'omar', 'grace', 'leo', 'amara']
export interface Rota { /** Foursomes already seen. */ seen: string[]; /** Who sat out last time, if it's their turn next. */ next?: Who[] }
const keyOf = (four: Who[]) => [...four].sort().join()

/** Four people for this call. The other four come next time, then the groups are mixed again. No foursome repeats until all have been seen. */
export function draw(rota: Rota): [Who[], Rota] {
  const note = (four: Who[], next?: Who[]): [Who[], Rota] => [shuffle(four), { seen: [...rota.seen, keyOf(four)], next }]
  if (rota.next) return note(rota.next)
  const [first, ...others] = EVERYONE, groups: Who[][] = []
  for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) for (let c = b + 1; c < 7; c++) groups.push([first, others[a], others[b], others[c]])
  let left = groups.filter((g) => !rota.seen.includes(keyOf(g)))
  if (!left.length) { left = groups.filter((g) => !rota.seen.slice(-2).includes(keyOf(g))); rota = { seen: [] } }
  const one = shuffle(left)[0], two = EVERYONE.filter((w) => !one.includes(w))
  return Math.random() < .5 ? note(one, two) : note(two, one)
}

const KEY = 'vibe-prep-cast'
export function nextCast(): Who[] {
  let rota: Rota = { seen: [] }
  try {
    const r = JSON.parse(localStorage.getItem(KEY) ?? '') as Rota
    if (Array.isArray(r.seen) && (!r.next || (r.next.length === 4 && r.next.every((w) => EVERYONE.includes(w))))) rota = r
  } catch { /* first call */ }
  const [four, after] = draw(rota)
  try { localStorage.setItem(KEY, JSON.stringify(after)) } catch { /* storage full or off: still a fine call */ }
  return four
}

/** Can these four say this? Numbers are anyone, names have to be on the call. */
export const fits = (bit: Bit, cast: Who[]) => bit.every(([w]) => typeof w === 'number' || cast.includes(w))
/** Gives the numbered parts to people on the call. "{0}" in a line becomes that person's name. */
export function assign(bit: Bit, cast: Who[], nameOf: (w: Who) => string): { who: Who; text: string }[] {
  const free = shuffle(cast.filter((w) => !bit.some(([x]) => x === w)))
  return bit.map(([w, text]) => ({ who: typeof w === 'number' ? free[w] : w, text: text.replace(/\{(\d)\}/g, (_, n) => nameOf(free[Number(n)])) }))
}
