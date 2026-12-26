import { isPython, type Lang } from './runner'

/**
 * Spoken words → code. Pure: takes the document, the cursor and one phrase, returns the new document and cursor.
 * It keeps no memory between phrases. Everything it needs (open brackets, indent, names in use) is read
 * back out of the text, so you can pause mid-line, type by hand, or move the cursor in between.
 */
export interface Doc { text: string; pos: number }

const TAB = '    '
const RESERVED = new Set('if elif else for foreach while in not and or is return def class pass break continue import from lambda with try except finally None True False true false null new var int string bool char double long void public private static object global nonlocal out ref using yield print'.split(' '))
const FILLER = new Set(['um', 'uh', 'the', 'please', 'okay', 'ok', 'erm'])
const NUM: Record<string, number> = Object.fromEntries('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ').map((w, i) => [w, i]))
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 }
/** What recognisers tend to hear instead. Only used when the word isn't already a name in the file. */
const SOUNDS: Record<string, string> = { numbs: 'nums', numb: 'nums', numbers: 'nums', norms: 'nums', noms: 'nums', gnomes: 'nums', gnomz: 'nums', eye: 'i', jay: 'j', kay: 'k', ex: 'x', why: 'y', sea: 'c', see: 'c', are: 'r', tea: 't', previous: 'prev', temperature: 'temp', scene: 'seen', scenes: 'seen', wright: 'right', write: 'right', routes: 'root', route: 'root', notes: 'nodes', note: 'node' }

type Tok = { k: 'sym' | 'word' | 'num' | 'cmd' | 'kw' | 'code' | 'fn1' | 'fnN' | 'type'; v: string; close?: string; raw?: string }
const sym = (v: string): Tok => ({ k: 'sym', v })
const cmd = (v: string): Tok => ({ k: 'cmd', v })
const kw = (v: string): Tok => ({ k: 'kw', v })
const code = (v: string): Tok => ({ k: 'code', v })
const fn1 = (v: string, close = ')'): Tok => ({ k: 'fn1', v, close })
const fnN = (v: string): Tok => ({ k: 'fnN', v })

type Table = Map<string, Tok>
function table(lang: Lang): Table {
  const t: Table = new Map()
  const add = (spoken: string, tok: Tok) => spoken.split('|').forEach((s) => t.set(s, tok))
  const py = isPython(lang)

  add('new line|newline|next line|enter|new lines|then', cmd('newline'))
  add('end block|close block|and block|n block|unindent|un indent|dedent|outdent|out dent|step out|go back out', cmd('out'))
  add('indent|tab', cmd('indent'))
  add('delete line|clear line', cmd('deleteLine'))
  add('delete word|backspace', cmd('deleteWord'))
  add('end of line|go to end of line', cmd('eol'))
  add('go to end|go to the end|end of file', cmd('eof'))
  add('go to line', cmd('goto'))

  add('open paren|open parenthesis|open parentheses|left paren|left parenthesis|open round bracket|open parent|open parens', sym('('))
  add('close paren|close parenthesis|close parentheses|right paren|right parenthesis|close round bracket|close parent|closed paren|close parens', sym(')'))
  add('open bracket|open square bracket|left bracket|bracket|square bracket|open square', sym('['))
  add('close bracket|close square bracket|right bracket|closed bracket|close square', sym(']'))
  add('open brace|open curly|open curly brace|left brace|open curly bracket', sym('{'))
  add('close brace|close curly|close curly brace|right brace|close curly bracket', sym('}'))
  add('empty parens|empty parentheses|open close paren|no arguments|parens|with no arguments', sym('()'))
  add('close', cmd('close'))
  add('comma', sym(',')); add('colon', sym(':')); add('semicolon|semi colon', sym(';')); add('dot|period|point', sym('.'))
  add('question mark', sym('?')); add('underscore', sym('_')); add('pipe', sym('|')); add('ampersand', sym('&')); add('caret', sym('^'))
  add('equals|equal|equal to|equals to', cmd('equals'))
  add('assign|gets|is assigned', sym('='))
  add('double equals|equals equals|equal equal|double equal|is equal to|is equals to|is the same as', sym('=='))
  add('not equals|not equal|not equal to|not equals to|is not equal to|does not equal|doesnt equal|bang equals|isnt equal to', sym('!='))
  for (const is of ['', 'is ']) {
    add(`${is}less than or equal to|${is}less than or equal|${is}less than or equals|${is}less than equal to|${is}less than equals|${is}at most`, sym('<='))
    add(`${is}greater than or equal to|${is}greater than or equal|${is}greater than or equals|${is}greater than equal to|${is}greater than equals|${is}at least|${is}more than or equal to`, sym('>='))
    add(`${is}less than|${is}smaller than`, sym('<')); add(`${is}greater than|${is}bigger than|${is}more than|${is}larger than`, sym('>'))
  }
  add('plus equals|plus equal|plus is equal to', sym('+=')); add('minus equals|minus equal', sym('-=')); add('times equals|times equal', sym('*='))
  add('plus|added to', sym('+')); add('minus|subtract|dash|negative', sym('-')); add('times|multiplied by|star|asterisk', sym('*'))
  add('plus plus', sym(py ? '+= 1' : '++')); add('minus minus', sym(py ? '-= 1' : '--'))
  add('divided by|divide by|slash', sym('/')); add('floor divide|floor divided by|integer divide|integer divided by|integer divide by|double slash|floor divide by', sym(py ? '//' : '/'))
  add('mod|modulo|modulus|percent|remainder', sym('%')); if (py) add('to the power of|power of|power', sym('**'))
  add('arrow|fat arrow|lambda arrow|goes to', sym(py ? '->' : '=>'))
  add('and', cmd('and')); add('or', kw(py ? 'or' : '||')); add('not|bang', py ? kw('not') : sym('!'))
  if (!py) add('null coalesce|question question', sym('??'))

  add('is none|is null|is nothing', { ...sym(py ? 'is None' : '== null') })
  add('is not none|is not null|is not nothing|isnt none|isnt null|not equal to null|not equals null', { ...sym(py ? 'is not None' : '!= null') })
  add('true', code(py ? 'True' : 'true')); add('false', code(py ? 'False' : 'false')); add('none|null|nil', code(py ? 'None' : 'null'))
  add('negative infinity|minus infinity', code(py ? 'float("-inf")' : 'int.MinValue')); add('infinity|int max|max int', code(py ? 'float("inf")' : 'int.MaxValue'))
  add('empty string', code('""')); add('int min|min int', code(py ? 'float("-inf")' : 'int.MinValue'))
  for (const w of ['break', 'continue', 'return', 'in']) add(w, kw(w))

  if (py) {
    for (const w of ['pass', 'lambda', 'nonlocal', 'global', 'yield', 'from', 'import', 'is']) add(w, kw(w))
    add('non local', kw('nonlocal')); add('not in|is not in|isnt in', kw('not in')); add('is not', kw('is not')); add('is in', kw('in'))
    add('empty list|new list|empty array|new array', code('[]')); add('empty dictionary|new dictionary|empty dict|new dict|empty map|new map|empty hash map|new hash map|empty hashmap', code('{}'))
    add('empty set|new set|new hash set', code('set()')); add('empty deque|new deque|empty queue|new queue|new deck|empty deck', code('deque()'))
    add('default dict of list|default dictionary of list|default dict list|defaultdict of list|default dict of lists', code('defaultdict(list)'))
    add('default dict of int|default dictionary of int|default dict int|defaultdict of int|default dict of integers', code('defaultdict(int)'))
    add('default dict of set', code('defaultdict(set)'))
    add('length of|len of|size of', fn1('len(')); add('enumerate|enumerate of', fn1('enumerate(')); add('reversed|reversed of', fn1('reversed('))
    add('sorted|sorted of', fn1('sorted(')); add('sum of', fn1('sum(')); add('absolute value of|abs of', fn1('abs(')); add('set of', fn1('set(')); add('list of', fn1('list('))
    add('string of|str of', fn1('str(')); add('integer of|int of', fn1('int(')); add('counter of|counter', fn1('Counter(')); add('ord of', fn1('ord(')); add('tuple of', fn1('tuple('))
    add('max of|maximum of', fnN('max(')); add('min of|minimum of', fnN('min(')); add('range|range of|range from', fnN('range(')); add('zip|zip of', fnN('zip('))
    if (lang === 'python2') { add('print', kw('print')); add('x range|x range of|xrange|ex range', fnN('xrange(')) } else add('print', fnN('print(')); add('heap push', fnN('heappush(')); add('heap pop', fnN('heappop('))
  } else {
    add('length of|len of|size of', fn1('', '.Length')); add('count of', fn1('', '.Count'))
    add('absolute value of|abs of', fn1('Math.Abs(')); add('max of|maximum of|math max of|math dot max of', fnN('Math.Max(')); add('min of|minimum of|math min of|math dot min of', fnN('Math.Min('))
    add('print|console write line|write line', fnN('Console.WriteLine(')); add('new', cmd('new')); add('is', sym('=='))
    add('array empty|empty array|empty int array', code('Array.Empty<int>()'))
    for (const w of ['public', 'private', 'static', 'void', 'out', 'ref', 'out var']) add(w, kw(w))
    for (const w of ['int', 'string', 'bool', 'char', 'double', 'long', 'var', 'object', 'list of', 'dictionary of', 'hash set of', 'hashset of', 'set of', 'queue of', 'stack of', 'tree node', 'list node']) add(w, { k: 'type', v: w })
    add('integer|end', { k: 'type', v: 'int' }); t.delete('end')
    add('boolean', { k: 'type', v: 'bool' }); add('variable|far', { k: 'type', v: 'var' })
  }
  return t
}
const TABLES = { python: table('python'), python2: table('python2'), csharp: table('csharp') }

/** Methods after a dot. '0' takes nothing, '1' takes one value, 'n' takes everything up to the end of the line, 'p' is a property. */
const members = (spec: string) => new Map(spec.trim().split(/\s+/).map((e) => { const [name, arity] = e.split(':'); return [name.toLowerCase().replace(/_/g, ''), { name, arity }] }))
const MEMBERS = {
  python: members('append:n appendleft:n extend:n add:n remove:1 discard:1 insert:n get:n pop:0 popleft:0 keys:0 values:0 items:0 lower:0 upper:0 isalnum:0 isalpha:0 isdigit:0 copy:0 sort:0 reverse:0 split:0 strip:0 join:1 update:n val:p next:p left:p right:p'),
  csharp: members('Add:n AddRange:n ContainsKey:1 ContainsValue:1 Contains:1 TryAdd:n TryGetValue:n GetValueOrDefault:n Remove:1 RemoveAt:1 Insert:n Push:n Pop:0 Peek:0 Enqueue:n Dequeue:0 Clear:0 Count:p Length:p Keys:p Values:p Key:p Value:p ToList:0 ToArray:0 ToCharArray:0 ToString:0 Sum:0 Max:0 Min:0 First:0 Last:0 Reverse:0 val:p next:p left:p right:p'),
}

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
const isBlank = (s: string) => !s.trim()
const indentOf = (line: string) => /^\s*/.exec(line)![0].length

/** Brackets still open in a line, ignoring strings and comments. */
function openBrackets(line: string): { ch: string; at: number }[] {
  const stack: { ch: string; at: number }[] = []
  let quote = ''
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = '' }
    else if (c === '"' || c === "'") quote = c
    else if (c === '#' || (c === '/' && line[i + 1] === '/' && line.trimStart().startsWith('//'))) break
    else if ('([{'.includes(c)) stack.push({ ch: c, at: i })
    else if (')]}'.includes(c)) stack.pop()
  }
  return stack
}
const CLOSER: Record<string, string> = { '(': ')', '[': ']', '{': '}' }

class Writer {
  /** Closers owed after the value being spoken: "length of nums" → len( … ) */
  private owed: string[] = []
  private operand = false
  /** Opening brackets where "and" means a comma. */
  private lists = new Set<number>()
  private assignTo = false
  constructor(public before: string, public after: string, private lang: Lang) {}

  get py() { return isPython(this.lang) }
  get line() { return this.before.slice(this.before.lastIndexOf('\n') + 1) }
  get lineStart() { return this.before.length - this.line.length }

  names(): Map<string, string> {
    const map = new Map<string, string>()
    const text = (this.before + ' ' + this.after).replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|(?:#|\/\/).*/g, ' ')
    for (const [id] of text.matchAll(/[A-Za-z_]\w*/g)) {
      const k = squash(id)
      const had = map.get(k)
      if (!RESERVED.has(id) && (!had || (/^[A-Z]/.test(had) && /^[a-z]/.test(id)))) map.set(k, id)
    }
    // The declaration has the true spelling, even if a misspelt copy sits elsewhere in the file.
    for (const id of this.functions()) map.set(squash(id), id)
    return map
  }
  /** Functions declared in this file. */
  functions(): string[] {
    const text = this.before + this.after
    return this.py
      ? [...text.matchAll(/\bdef (?!__)(\w+)/g)].map((m) => m[1])
      : [...text.matchAll(/^[ \t]*(?!return\b|new\b|await\b|throw\b|else\b)(?:[\w<>[\],?]+ )+(\w+)\([^;=\n]*\)[ \t]*(?=\n|=>|\{|$)/gm)].map((m) => m[1])
  }
  /** Opens a call. One parameter: closes after one value. More: stays open and "and" means a comma. */
  openCall(callee: string) {
    const list = new RegExp(`${this.py ? '\\bdef ' : '\\b'}${callee}\\(([^)]*)\\)${this.py ? '' : '\\s*(?:\\{|=>)'}`).exec(this.before + this.after)?.[1].split(',').filter((x) => x.trim() && x.trim() !== 'self')
    if (list?.length === 1) this.open1('(', ')')
    else this.openList('(')
  }

  put(s: string) {
    if (!s) return
    const line = this.line
    const L = line.trimStart()
    const p = L.at(-1) ?? ''
    const opener = '(['.includes(s[0])
    const tight =
      !L || p === ' ' || /[(\[!~.]$/.test(L) ||
      /^[),\];.]/.test(s) || s === '++' || s === '--' ||
      (s === ':' && !(!this.py && L.includes(' ? '))) ||
      /(?:^|[(\[,=<>+*/%:?]|\b(?:return|and|or|not|in|if|while|elif)|&&|\|\|)\s*-$/.test(L) || // unary minus
      (opener && /[\w)\]"'>]$/.test(L) && !/\b(?:if|while|for|foreach|in|return|and|or|not|elif|is|print)$/.test(L))
    this.before += (tight ? '' : ' ') + s
  }

  value(s: string) { this.put(s); this.operand = true }
  symbol(s: string) { this.put(s); this.operand = /[)\]]$/.test(s) }

  /** Called with the next token: closes "length of nums" once the value is clearly over. */
  settle(next?: string, then?: string) {
    if (!this.owed.length || !this.operand) return
    if ((next === 'at' || next === 'sub') && this.owed.at(-1) === ']') {
      // "grid at row at col" → grid[row][col], but "seen at nums at i" → seen[nums[i]]
      const inner = /(\w+)$/.exec(this.before)?.[1] ?? ''
      const isList = /s$/i.test(inner) || new RegExp(`\\b${inner}(?:\\[|: List)|\\] ${inner}\\b`).test(this.before.slice(0, -inner.length) + this.after)
      if (!isList) this.before += this.owed.pop()
      return
    }
    if (next === '.' && this.owed.at(-1) === ']' && !['val', 'value', 'next', 'left', 'right'].includes(then ?? '')) {
      // "s at left dot lower" → s[left].lower(), but "seen at node dot val" → seen[node.val]
      this.before += this.owed.pop()
      return
    }
    if (next && ['.', 'at', 'of', '(', '[', 'sub', '()'].includes(next)) return
    while (this.owed.length) this.before += this.owed.pop()
  }
  open1(open: string, close: string) { if (open) this.put(open); this.owed.push(close); this.operand = false }
  openList(open: string) { this.put(open); this.lists.add(this.before.length - 1); this.operand = false }
  target() { this.assignTo = true }

  /** "and" / "to" separate arguments inside max(…), range(…), a def, or "call … with". */
  separates(): boolean {
    const open = openBrackets(this.line).at(-1)
    if (!open || open.ch !== '(') return false
    if (this.lists.has(this.lineStart + open.at)) return true
    const head = this.line.slice(0, open.at)
    return /(?:\b(?:max|min|x?range|zip|Max|Min)|\bdef \w+)$/.test(head)
  }
  takeAssign(): boolean { const a = this.assignTo; this.assignTo = false; return a }
  comparing(): boolean { return /^\s*(?:if|elif|while|else if|return)\b/.test(this.line) }

  closeInnermost() { const o = openBrackets(this.line).at(-1); if (o) { this.owed.pop(); this.symbol(CLOSER[o.ch]) } }

  toLineEnd() { const n = this.after.indexOf('\n'); const rest = n < 0 ? this.after : this.after.slice(0, n); this.before += rest; this.after = this.after.slice(rest.length) }

  /** Adds whatever the line still needs: brackets, colon or semicolon. Returns true if it opens a block. */
  private finish(): boolean {
    this.settle()
    this.toLineEnd()
    this.before = this.before.slice(0, this.lineStart) + (isBlank(this.line) ? this.line : this.line.trimEnd())
    const L = this.line.trim()
    if (!L || /^(#|\/\/)/.test(L)) return false
    this.before += openBrackets(this.line).reverse().map((o) => CLOSER[o.ch]).join('')
    const done = this.line.trim()
    if (this.py) {
      if (/^(if|elif|else|for|while|def|class|try|except|finally|with)\b/.test(done) && !done.endsWith(':')) this.before += ':'
      return this.line.endsWith(':')
    }
    if (/^(if|else|for|foreach|while|do|try|catch|finally|switch)\b/.test(done) && !/[;{}]$/.test(done)) return true
    if (/^(?!return\b|new\b|await\b|throw\b)(?:[\w<>[\],?]+ )+\w+\([^;=]*\)$/.test(done) || /^(?:\w+ )*class \w+$/.test(done)) return true
    if (!/[;{},]$/.test(done) || (done.endsWith('}') && /\bnew\b|=/.test(done))) this.before += ';'
    return false
  }

  newline() {
    const pad = ' '.repeat(indentOf(this.line))
    const L = this.line.trim()
    const block = this.finish()
    if (block && !this.py) {
      this.before += `\n${pad}{\n${pad}${TAB}`
      this.after = `\n${pad}}` + this.after
    } else if (block) this.before += `\n${pad}${TAB}`
    else if (this.py && /^(return|break|continue|pass|raise)\b/.test(L)) this.before += `\n${pad.slice(4)}`
    else this.before += `\n${pad}`
    this.operand = false
    this.assignTo = false
  }

  /** Leaves the current block. */
  out() {
    if (this.py) {
      if (!isBlank(this.line)) this.newline()
      const pad = Math.max(0, indentOf(this.line) - 4)
      // After "return" the line has already stepped back once; stepping out again is what was asked for.
      this.before = this.before.slice(0, this.lineStart) + ' '.repeat(pad)
      return
    }
    const cur = isBlank(this.line) ? this.line.length : indentOf(this.line)
    const m = /\n([ \t]*)\}[ \t]*;?(?=\n|$)/.exec(this.after)
    if (!m || m[1].length >= Math.max(cur, 1)) return
    if (isBlank(this.line)) {
      this.before = this.before.slice(0, Math.max(0, this.lineStart - 1))
      if (this.before.endsWith('{')) this.before += `\n${m[1]}${TAB}`
    } else this.finish()
    const end = m.index + m[0].length
    const skipped = this.after.slice(0, end)
    this.before += (isBlank(skipped.slice(0, m.index)) ? skipped.slice(m.index) : skipped) + `\n${m[1]}`
    this.after = this.after.slice(end)
    this.operand = false
  }

  /** Puts "else" / "else if" level with the "if" it belongs to. */
  alignElse() {
    if (!isBlank(this.line)) return
    const lines = this.before.split('\n').slice(0, -1)
    if (this.py) {
      const cur = this.line.length
      for (const l of lines.reverse()) {
        if (/^\s*(if|elif)\b/.test(l) && indentOf(l) <= cur) {
          this.before = this.before.slice(0, this.lineStart) + ' '.repeat(indentOf(l))
          return
        }
      }
      return
    }
    for (let i = lines.length - 1; i > 0; i--) {
      if (lines[i].trim() === '{' && indentOf(lines[i]) < this.line.length) {
        if (/^\s*(if|else if)\b/.test(lines[i - 1])) this.out()
        return
      }
    }
  }

  deleteLine() {
    this.toLineEnd()
    this.before = this.before.slice(0, this.lineStart) + ' '.repeat(indentOf(this.line))
  }
  deleteWord() { this.before = this.before.replace(/(?:\w+|[^\w\s]+)[ \t]*$/, '').replace(/([^\s]) +$/, '$1') }
  goto(n: number) {
    const all = this.before + this.after
    const lines = all.split('\n')
    const row = Math.min(Math.max(n, 1), lines.length)
    const at = lines.slice(0, row).join('\n').length
    this.before = all.slice(0, at); this.after = all.slice(at)
  }
  eof() {
    const all = this.before + this.after
    this.before = all; this.after = ''
  }
}

function split(phrase: string): string[] {
  return (phrase.toLowerCase().replace(/[’']/g, '').replace(/\bself\.\s+/g, 'self.').replace(/[.?!]+\s*$/, '').replace(/[.?!]\s+/g, ' ')
    .match(/[a-z_][a-z0-9_]*|\d+(?:\.\d+)?|[=!<>+\-*]=|\/\/|\+\+|--|&&|\|\||->|=>|[^\s\w]/g) ?? [])
    .filter((w) => !FILLER.has(w))
}

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]
}

function casing(words: string[], style: 'snake' | 'camel' | 'pascal'): string {
  if (style === 'snake') return words.join('_')
  return words.map((w, i) => (i || style === 'pascal' ? w[0].toUpperCase() + w.slice(1) : w)).join('')
}

/** "seven hundred and" is rare in code, so: digits, 0–99, and an optional hundred/thousand. */
function readNumber(w: string[], i: number): [string, number] | null {
  if (/^\d/.test(w[i])) return [w[i], i + 1]
  let n: number, j = i + 1
  if (w[i] in TENS) { n = TENS[w[i]]; if (j < w.length && NUM[w[j]] > 0 && NUM[w[j]] < 10) n += NUM[w[j++]] }
  else if (w[i] in NUM) n = NUM[w[i]]
  else return null
  while (w[j] === 'hundred' || w[j] === 'thousand') n *= w[j++] === 'hundred' ? 100 : 1000
  return [String(n), j]
}

export function dictate(doc: Doc, phrase: string, lang: Lang): Doc {
  const out = new Writer(doc.text.slice(0, doc.pos), doc.text.slice(doc.pos), lang)
  run(out, split(phrase), lang)
  return { text: out.before + out.after, pos: out.before.length }
}

/** Turns a stretch of words into an expression on its own, for headers that must be built whole. */
function expression(words: string[], lang: Lang, near: Writer): string {
  const mark = '\u0001'
  const sub = new Writer(`${near.before}\n${mark}`, near.after, lang)
  sub.before = `${near.before}\n${near.py ? 'x = ' : 'x = '}`
  const start = sub.before.length
  run(sub, words, lang)
  return sub.before.slice(start).trim()
}

function run(out: Writer, w: string[], lang: Lang) {
  const T = TABLES[lang]
  const py = isPython(lang)
  const phraseAt = (i: number): [Tok, number] | null => {
    for (let n = Math.min(7, w.length - i); n > 0; n--) {
      const tok = T.get(w.slice(i, i + n).join(' '))
      if (tok) return [tok, i + n]
    }
    return null
  }
  const at = (i: number, ...options: string[]) => options.find((o) => o.split(' ').every((x, k) => w[i + k] === x))
  const isNewline = (i: number) => { const p = phraseAt(i); return p?.[0].k === 'cmd' && p[0].v === 'newline' }
  let i = 0
  let calling = false
  /** Set when a function name was followed straight away by its argument. */
  let callNow = ''
  /** A declared function, even when the mic splits or bends its name: "in vert tree", "inverted tree". */
  const heardFunction = (loose: boolean): string | null => {
    let best: [string, number, number] | null = null
    for (const f of out.functions()) {
      const key = squash(f)
      for (let n = 1; n <= Math.min(5, w.length - i); n++) {
        const d = distance(w.slice(i, i + n).join(''), key)
        if (d <= (loose ? Math.floor(key.length / 5) : 0) && (!best || d < best[1])) best = [f, d, n]
      }
    }
    if (!best) return null
    i += best[2]
    return best[0]
  }
  const functionValue = (f: string) => {
    out.value(f)
    if (i >= w.length) return
    if (w[i] === 'with' || w[i] === 'of' || w[i] === 'on') { i++; out.openCall(f) }
    else if (/^[a-z_]/.test(w[i]) && (!phraseAt(i) || ['code', 'fn1', 'fnN'].includes(phraseAt(i)![0].k))) out.openCall(f)
  }

  /** Reads a name. Prefers names already in the file, so "max length" finds maxLength. */
  const name = (stop: (j: number) => boolean = () => false, style?: 'snake' | 'camel' | 'pascal'): string => {
    const names = out.names()
    const words: string[] = []
    const plain = (j: number) => j < w.length && /^[a-z_]/.test(w[j]) && !stop(j) && !phraseAt(j) && !(w[j] in NUM) && !(w[j] in TENS)
      && !['at', 'sub', 'of', 'with', 'to', 'be', 'by', 'if', 'else', 'for', 'from', 'as'].includes(w[j])
    // Two names side by side never make sense, so neighbouring words are always one name.
    do words.push(w[i++]); while (plain(i))
    const alias = (x: string) => names.get(x) ?? (SOUNDS[x] && (names.has(SOUNDS[x]) || SOUNDS[x].length === 1) ? names.get(SOUNDS[x]) ?? SOUNDS[x] : undefined)
    const whole = names.get(words.join(''))
    if (whole) return whole
    // "invert tree root" → invertTree(root …), unless it's a new name being set: "helper count equals"
    const setting = isBlank(out.line) && phraseAt(i)?.[0].v === 'equals'
    const functions = out.functions()
    for (let n = words.length - 1; n > 0 && !setting; n--) {
      const f = names.get(words.slice(0, n).join(''))
      if (f && functions.includes(f)) { i -= words.length - n; callNow = f; return f }
    }
    if (words.length === 1) return alias(words[0]) ?? casing(words, style ?? (py ? 'snake' : 'camel'))
    // "nums i" → nums[i]
    const last = alias(words.at(-1)!) ?? words.at(-1)!, list = names.get(words.slice(0, -1).join('')) ?? (words.length === 2 ? alias(words[0]) : undefined)
    if (list && last.length === 1) return `${list}[${last}]`
    return casing(words, style ?? (py ? 'snake' : 'camel'))
  }

  /** C# types: "dictionary of int to list of string" → Dictionary<int, List<string>> */
  const type = (): string => {
    const [tok, next] = phraseAt(i)!
    i = next
    const inner = (): string => { const p = phraseAt(i); return p?.[0].k === 'type' ? type() : casing([w[i++] ?? 'int'], 'pascal') }
    const wrap: Record<string, string> = { 'list of': 'List', 'hash set of': 'HashSet', 'hashset of': 'HashSet', 'set of': 'HashSet', 'queue of': 'Queue', 'stack of': 'Stack' }
    let s: string
    if (wrap[tok.v]) s = `${wrap[tok.v]}<${inner()}>`
    else if (tok.v === 'dictionary of') { const k = inner(); if (['to', 'and', 'comma', ',', 'two', '2'].includes(w[i])) i++; s = `Dictionary<${k}, ${inner()}>` }
    else s = tok.v === 'tree node' ? 'TreeNode' : tok.v === 'list node' ? 'ListNode' : tok.v
    while (at(i, 'array', 'arrays')) { i++; s += '[]' }
    return s
  }

  /** The rest of the words up to "new line". */
  const rest = (): string[] => { const from = i; while (i < w.length && !isNewline(i)) i++; return w.slice(from, i) }

  const forLoop = () => {
    i++
    if (at(i, 'each', 'every')) i++
    if (at(i, 'int', 'var')) i++
    const v = name((j) => ['in', 'from', 'equals', 'and'].includes(w[j]))
    if ((w[i] === 'and' || w[i] === ',' || w[i] === 'comma') && py) {
      i++
      const v2 = name((j) => w[j] === 'in')
      out.put(`for ${v}, ${v2}`)
      return
    }
    const counted = at(i, 'in range from', 'in range of', 'in range', 'from', 'equals', 'in the range')
    if (!counted) {
      if (py) out.put(`for ${v}`)
      else if (w[i] === 'in') { i++; out.put(`foreach (var ${v} in`) }
      else out.put(`for (int ${v}`)
      return
    }
    i += counted.split(' ').length
    const words = rest()
    const down = words.findIndex((x, k) => x === 'down' && words[k + 1] === 'to')
    if (down >= 0) {
      const from = expression(words.slice(0, down), lang, out), to = expression(words.slice(down + 2), lang, out)
      const past = /^\d+$/.test(to) ? String(Number(to) - 1) : `${to} - 1`
      out.put(py ? `for ${v} in range(${from}, ${past}, -1)` : `for (int ${v} = ${from}; ${v} >= ${to}; ${v}--)`)
      return
    }
    const parts: string[][] = [[]]
    for (let k = 0; k < words.length; k++) {
      if (words[k] === 'up' && words[k + 1] === 'to') continue
      if (['to', 'comma', ','].includes(words[k]) || (counted !== 'in range' && ['two', 'too'].includes(words[k]) && k > 0 && k < words.length - 1 && parts.length === 1 && !T.has(words[k - 1]))) parts.push([])
      else parts.at(-1)!.push(words[k])
    }
    const args = parts.filter((p) => p.length).map((p) => expression(p, lang, out))
    if (py) { out.put(`for ${v} in range(${args.join(', ')}` + (args.length ? ')' : '')); return }
    const [from, to, step] = args.length < 2 ? ['0', args[0] ?? ''] : args
    out.put(`for (int ${v} = ${from}; ${v} < ${to}; ${step ? `${v} += ${step}` : `${v}++`})`)
  }

  /** Things that only mean something at the start of a line. Returns false if it isn't one. */
  const statement = (): boolean => {
    const s = w[i]
    if (at(i, 'comment')) { i++; out.put(`${py ? '#' : '//'} ${w.slice(i).join(' ')}`); i = w.length; return true }
    if (['for', 'four', '4', 'foreach'].includes(s) && w.length > i + 1) { forLoop(); return true }
    const elseIf = at(i, 'else if', 'elif', 'el if', 'elsif', 'l if')
    if (elseIf) { out.alignElse(); i += elseIf.split(' ').length; out.put(py ? 'elif' : 'else if ('); return true }
    if (s === 'else') { out.alignElse(); i++; out.put('else'); return true }
    if (s === 'if') { i++; out.put(py ? 'if' : 'if ('); return true }
    if (['while', 'wild', 'wile'].includes(s)) { i++; out.put(py ? 'while' : 'while ('); return true }
    if (s === 'set' || s === 'let' || s === 'make') { if (!phraseAt(i)) { i++; out.target(); return true } }
    const inc = at(i, 'increment', 'decrement')
    if (inc) { i++; const v = name(); out.value(v); const up = inc === 'increment'; if (w[i] === 'by') { i++; out.symbol(up ? '+=' : '-=') } else if (!['at', 'sub', 'of', 'dot'].includes(w[i])) out.symbol(py ? (up ? '+= 1' : '-= 1') : up ? '++' : '--'); return true }
    const by = at(i, 'increase', 'decrease')
    if (by) { i++; out.value(name()); if (w[i] === 'by') i++; out.symbol(by === 'increase' ? '+=' : '-='); return true }
    if (py) {
      const def = at(i, 'define a function called', 'define function', 'define', 'def', 'function', 'deaf', 'death')
      if (def) {
        i += def.split(' ').length
        const words: string[] = []
        while (i < w.length && !['with', 'taking', 'of', '('].includes(w[i]) && !phraseAt(i)) words.push(w[i++])
        if (['with', 'taking', 'of', '('].includes(w[i])) i++
        out.openList(`def ${casing(words.length ? words : ['helper'], 'snake')}(`)
        return true
      }
    }
    if (s === 'class') { i++; out.put(`class ${casing(w.slice(i, w.length).filter((x) => /^[a-z]/.test(x) && !['new', 'line'].includes(x)), 'pascal')}`); while (i < w.length && !isNewline(i)) i++; return true }
    return false
  }

  while (i < w.length) {
    const word = w[i]
    const peek = phraseAt(i)
    out.settle(peek ? peek[0].v : word, w[peek ? peek[1] : i + 1])
    const start = isBlank(out.line)

    if (start && statement()) continue

    // Text: "quote hello world quote"
    const quote = at(i, 'open quote', 'quote', 'quotes', '"')
    if (quote) {
      i += quote.split(' ').length
      const words: string[] = []
      let end: string | undefined
      while (i < w.length && !(end = at(i, 'end quote', 'close quote', 'unquote', 'quote', 'quotes', '"'))) words.push(w[i++])
      if (end) i += end.split(' ').length
      out.value(`"${words.length === 1 && words[0] === 'space' ? ' ' : words.join(' ')}"`)
      continue
    }
    if (!py && word === 'character' && w[i + 1]) { const n = readNumber(w, i + 1); out.value(`'${n ? n[0] : w[i + 1] === 'space' ? ' ' : w[i + 1][0]}'`); i = n ? n[1] : i + 2; continue }
    const style = at(i, 'camel case', 'snake case', 'pascal case')
    if (style) {
      i += 2
      const words: string[] = []
      while (i < w.length && !phraseAt(i) && /^[a-z]/.test(w[i])) words.push(w[i++])
      if (words.length) out.value(casing(words, style.split(' ')[0] as 'camel'))
      continue
    }
    if (word === 'call') { i++; calling = true; continue }

    // "self invert tree" → self.invertTree
    if (py && word === 'self' && i + 1 < w.length && /^[a-z]/.test(w[i + 1]) && !(phraseAt(i + 1) && !out.functions().some((f) => squash(f).startsWith(w[i + 1])))) { i++; out.value('self'); out.symbol('.'); calling = false; continue }
    if (py ? out.line.endsWith('self.') : !out.line.endsWith('.')) {
      const f = heardFunction(py)
      if (f) { functionValue(f); if (calling && !/^(with|of|on|dot)$/.test(w[i] ?? '') && out.line.endsWith(f)) out.symbol('()'); calling = false; continue }
    }

    // After a dot: a method or property
    if (out.line.endsWith('.') && /^[a-z]/.test(word)) {
      const M = MEMBERS[py ? 'python' : 'csharp']
      let hit: { name: string; arity: string } | undefined
      for (let n = Math.min(4, w.length - i); n > 0 && !hit; n--) { hit = M.get(w.slice(i, i + n).join('')); if (hit) i += n }
      if (!hit) { out.value(name(undefined, py ? 'snake' : 'pascal')); if (callNow) { out.openCall(callNow); callNow = '' } continue }
      out.value(hit.name)
      if (hit.arity === 'p') continue
      const next = phraseAt(i)?.[0].v
      if (next === '(' || next === '()') continue
      if (w[i] === 'with' || w[i] === 'of') i++
      const nothing = i >= w.length || (phraseAt(i) && !['code', 'type', 'fn1', 'fnN'].includes(phraseAt(i)![0].k) && phraseAt(i)![0].v !== '-' && phraseAt(i)![0].v !== 'new')
      if (hit.arity === '0' && (nothing || !/^\d/.test(w[i]) || isBlank(w[i]))) out.symbol('()')
      else if (nothing && hit.arity !== 'n') out.symbol('(')
      else if (hit.arity === '1') out.open1('(', ')')
      else out.openList('(')
      continue
    }

    if (word === 'with' || word === 'taking') {
      i++; calling = false
      const callee = /(\w+)$/.exec(out.line)?.[1] ?? ''
      if (out.functions().includes(callee)) out.openCall(callee); else out.openList('(')
      continue
    }
    if (word === 'at' || word === 'sub' || word === 'of') {
      i++
      const callee = /(\w+)$/.exec(out.line)?.[1]
      const isFn = callee && word === 'of' && new RegExp(`(?:\\bdef |[\\w>\\]] )${callee}\\(`).test(out.before + out.after)
      if (isFn) {
        out.openCall(callee)
      } else out.open1('[', ']')
      continue
    }
    if ((word === 'to' || word === 'be' || word === 'as') && out.takeAssign()) { i++; out.symbol('='); continue }
    if (word === 'to' && out.separates()) { i++; out.symbol(','); continue }

    if (peek) {
      const [tok, next] = peek
      if (tok.k === 'type') { const s = type(); out.put(s); continue }
      i = next
      if (tok.k === 'sym') {
        if (tok.v === '=') out.takeAssign()
        if (tok.v === '_') { out.before += '_'; continue }
        out.symbol(tok.v)
      } else if (tok.k === 'kw') out.symbol(tok.v)
      else if (tok.k === 'code') out.value(tok.v)
      else if (tok.k === 'fn1') out.open1(tok.v, tok.close!)
      else if (tok.k === 'fnN') out.openList(tok.v)
      else switch (tok.v) {
        case 'newline': out.newline(); break
        case 'out': out.out(); break
        case 'indent': if (start) out.before += TAB; break
        case 'deleteLine': out.deleteLine(); break
        case 'deleteWord': out.deleteWord(); break
        case 'eol': out.toLineEnd(); break
        case 'eof': out.eof(); break
        case 'goto': { const n = i < w.length ? readNumber(w, i) : null; if (n) { i = n[1]; out.goto(Number(n[0])) } break }
        case 'close': out.closeInnermost(); break
        case 'and': out.symbol(out.separates() ? ',' : py ? 'and' : '&&'); break
        case 'equals': {
          const test = !out.takeAssign() && out.comparing()
          out.symbol(!test ? '=' : py && phraseAt(i)?.[0].v === 'None' ? 'is' : '==')
          break
        }
        case 'new': {
          if (phraseAt(i)?.[0].k !== 'type') { out.put('new'); break }
          const s = type()
          if (s.endsWith('[]')) {
            const size = at(i, 'of size', 'of length', 'size', 'with size')
            if (size) { i += size.split(' ').length; out.openList(`new ${s.slice(0, -2)}[`) } else out.value(`new ${s}`)
          } else if (/Node$/.test(s)) out.openList(`new ${s}(`)
          else out.value(`new ${s}()`)
        }
      }
      continue
    }

    const num = readNumber(w, i)
    if (num) { i = num[1]; out.value(num[0]); continue }
    if (/^[a-z_]/.test(word)) {
      const pascal = !py && /\bnew$/.test(out.line)
      const s = name(undefined, pascal ? 'pascal' : undefined)
      if (s) out.value(s); else { out.value(word); i++ }
      if (callNow) { out.openCall(callNow); callNow = ''; calling = false; continue }
      if (calling && !['with', 'of', 'dot', '('].includes(w[i]) && phraseAt(i)?.[0].v !== '(') out.symbol('()')
      if (w[i] !== 'dot') calling = false
      continue
    }
    out.symbol(word)
    i++
  }
  out.settle()
}
