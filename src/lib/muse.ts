import { problems } from '../data/problems'

export interface SetProblem { slug: string; title: string; fresh?: boolean; note?: string }
export interface SetReview { title: string; brief: string; code: string; outro: string; expected?: number }
export interface MuseSet { date: string; problems: SetProblem[]; review?: SetReview; questions: string[]; questionsNote?: string }

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
const kebab = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Finds one of our problems from however Muse happened to write its name. */
export function matchProblem(raw: string): SetProblem {
  const text = raw.replace(/[*_`]/g, '').replace(/^\s*(?:LC\s*)?#?\d+\s*[.:)]\s*/i, '').trim()
  const [, name, rest] = /^(.*?)(?:\s*\((.*)\)\s*|\s+[—–-]\s+(.*))?$/.exec(text) ?? [, text]
  const note = (rest ?? (/\s[—–-]\s(.*)$/.exec(text)?.[1]))?.trim()
  const title = (name || text).replace(/[.:]+$/, '').trim()
  const key = squash(title)
  const found = problems.find((p) => squash(p.title) === key || squash(p.slug) === key)
    // "Two Sum II - Input Array Is Sorted": longest title that starts the text wins
    ?? [...problems].sort((a, b) => b.title.length - a.title.length).find((p) => squash(p.title).length > 8 && key.startsWith(squash(p.title)))
  return found ? { slug: found.slug, title: found.title, note } : { slug: `pad-${kebab(title)}`, title, note }
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function findDate(head: string, today: Date): string {
  const m = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})\b/i.exec(head)
  const m2 = /\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.exec(head)
  const month = MONTHS.indexOf((m?.[1] ?? m2?.[2] ?? '').toLowerCase())
  const day = Number(m?.[2] ?? m2?.[1])
  if (month < 0 || !day || day > 31) return dayKey(today)
  // No year in the message: use whichever year puts the date nearest to today.
  const options = [-1, 0, 1].map((n) => new Date(today.getFullYear() + n, month, day, 12))
  options.sort((a, b) => Math.abs(+a - +today) - Math.abs(+b - +today))
  return dayKey(options[0])
}

type Section = 'head' | 'problems' | 'fresh' | 'review' | 'questions'
function heading(line: string): Section | null {
  const s = line.replace(/^[\s#*_>]+/, '').replace(/[*_]+/g, '').trim()
  if (s.length > 90 || /^\d+[.)]/.test(s)) return null
  if (/^leet\s?code\b/i.test(s)) return 'problems'
  if (/^(new|bonus|extra) (question|problem)/i.test(s)) return 'fresh'
  if (/^code review\b/i.test(s)) return 'review'
  if (/^(\.net|dot\s?net|c#|asp\.net)\b.*questions?/i.test(s)) return 'questions'
  return null
}

const ITEM = /^\s*(?:\d+[.)]|[*•\-–])\s+(.+)$/

/** Numbered or bulleted items, joining wrapped lines. Falls back to plain lines, as some apps drop the numbers on copy. */
function items(lines: string[], plain: (l: string) => boolean): string[] {
  const out: string[] = []
  let open = false
  for (const line of lines) {
    const m = ITEM.exec(line)
    if (m) { out.push(m[1].trim()); open = true }
    else if (!line.trim()) open = false
    else if (open && !/[.?!]$/.test(out[out.length - 1])) out[out.length - 1] += ' ' + line.trim()
    else open = false
  }
  return out.length ? out : lines.map((l) => l.trim()).filter((l) => l && plain(l))
}

const CODE_START = /^\s*(using\s+[\w.]+;|namespace\s|public\s|internal\s|private\s|\[\w+|\/\/|(static|sealed|abstract)?\s*class\s|record\s|import\s|from\s+\w+\s+import|def\s)/
const CODE_LINE = /[{};]\s*$|^\s*(\/\/|[{}]|\)|\.\w+\()/
const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']

/** "7 issues in one list", "seven planted bugs" */
export function issueCount(text: string): number | undefined {
  const n = new RegExp(`\\b(\\d+|${NUMBERS.slice(1).join('|')})\\s+(?:[\\w-]+\\s+)?(?:issues|problems|bugs|things)\\b`, 'i').exec(text)?.[1].toLowerCase()
  const count = n === undefined ? 0 : /^\d+$/.test(n) ? Number(n) : NUMBERS.indexOf(n)
  return count > 0 && count < 50 ? count : undefined
}

function review(lines: string[]): SetReview | undefined {
  let from = lines.findIndex((l) => /^\s*```/.test(l))
  let to = -1
  let code = ''
  if (from >= 0) {
    to = lines.findIndex((l, i) => i > from && /^\s*```/.test(l))
    if (to < 0) to = lines.length
    code = lines.slice(from + 1, to).join('\n')
  } else {
    from = lines.findIndex((l) => CODE_START.test(l))
    if (from >= 0) {
      to = from
      lines.forEach((l, i) => { if (i >= from && CODE_LINE.test(l)) to = i })
      code = lines.slice(from, ++to).join('\n')
    }
  }
  const tidy = (part: string[]) => part.map((l) => l.replace(/\*\*/g, '').trim()).filter((l) => l && !/^(csharp|c#|cs|python|copy( code)?)$/i.test(l))
  const intro = tidy(from >= 0 ? lines.slice(0, from) : lines)
  const outro = from >= 0 ? tidy(lines.slice(to).filter((l) => !/^\s*```/.test(l))).join(' ') : ''
  if (!code && !intro.length) return
  const first = (intro[0] ?? 'Code review').replace(/^PR:\s*/i, '')
  const [title, ...more] = first.split(/\s+[—–]\s+/)
  const brief = [more.join(' — '), ...intro.slice(1)].filter(Boolean).join('\n')
  return { title, brief, code: code.replace(/^\n+|\s+$/g, ''), outro, expected: issueCount(`${outro} ${brief}`) }
}

export function parseMuse(message: string, today = new Date()): MuseSet {
  const parts: Record<Section, string[]> = { head: [], problems: [], fresh: [], review: [], questions: [] }
  let section: Section = 'head'
  let fenced = false
  let questionsNote: string | undefined
  for (const line of message.replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').split('\n')) {
    if (/^\s*```/.test(line)) fenced = !fenced
    const next = fenced ? null : heading(line)
    if (next) {
      section = next
      if (next === 'questions') questionsNote = /\((.*)\)/.exec(line)?.[1]
      const inline = /^[^:]{0,40}:\s*(\S.+)$/.exec(line)?.[1] // "New question: Coin Change"
      if (inline) parts[section].push(inline.replace(/\*\*/g, ''))
    } else parts[section].push(line)
  }
  const isName = (l: string) => l.length < 80 && !/[?!:]$/.test(l)
  const set = [
    ...items(parts.problems, isName).map(matchProblem),
    ...items(parts.fresh, isName).map((l) => ({ ...matchProblem(l), fresh: true })),
  ]
  return {
    date: findDate(parts.head.join('\n'), today),
    problems: set.filter((p, i) => p.title && set.findIndex((q) => q.slug === p.slug) === i),
    review: review(parts.review),
    questions: items(parts.questions, (l) => l.endsWith('?')).map((q) => q.replace(/\*\*/g, '')),
    questionsNote,
  }
}

export const isEmptySet = (s: MuseSet) => !s.problems.length && !s.review && !s.questions.length
