/** on = looking at it now, ok = settled / part of the answer, dim = out of play, bad = conflict */
export type Tone = 'on' | 'ok' | 'dim' | 'bad' | 'alt'
export type Tones = Record<string | number, Tone>
export type Item =
  | { k: 'arr'; label?: string; v: unknown[]; tone?: Tones; ptr?: Record<string, number>; index?: boolean; box?: [number, number] }
  | { k: 'bars'; label?: string; v: number[]; tone?: Tones; ptr?: Record<string, number>; line?: number; base?: number; link?: [number, number] }
  | { k: 'map'; label: string; v: [unknown, unknown][]; tone?: Tones }
  | { k: 'set'; label: string; v: unknown[]; tone?: Tones }
  | { k: 'groups'; label: string; v: { name: string; items: unknown[] }[]; tone?: Tones }
  | { k: 'grid'; v: string[][]; tone?: Tones }
  | { k: 'tree'; label?: string; v: (number | null)[]; tone?: Tones; badge?: Record<number, string> }
  | { k: 'list'; v: number[]; back: number; ptr?: Record<string, number> }
  | { k: 'graph'; nodes: number[]; edges: [number, number][]; directed?: boolean; tone?: Tones; edgeTone?: Tones; badge?: Record<number, string> }
  | { k: 'spans'; label?: string; v: [number, number][]; tone?: Tones; max: number }
export interface Frame { note: string; items: Item[]; vars?: Record<string, unknown> }
export interface Scene { question: Frame[]; approach: Frame[] }
