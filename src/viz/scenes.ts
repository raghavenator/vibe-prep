import type { Frame, Item, Scene, Tones } from './types'

/** Collects frames; every value is copied so later steps can't change earlier pictures. */
class Film {
  frames: Frame[] = []
  add(note: string, items: Item[], vars?: Record<string, unknown>) {
    if (this.frames.length < 400) this.frames.push(structuredClone({ note, items, vars }))
  }
}
const tones = (idx: Iterable<number | string>, tone: 'on' | 'ok' | 'dim' | 'bad' | 'alt'): Tones => Object.fromEntries([...idx].map((i) => [i, tone]))
const span = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i)
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`
type Make = (q: Film, a: Film, ...args: any[]) => void

// ---- trees: level-order array → nodes addressed by heap position (children of i are 2i+1, 2i+2)
function heapify(level: (number | null)[]): (number | null)[] {
  const out: (number | null)[] = []
  if (!level.length || level[0] === null) return out
  out[0] = level[0]
  const queue = [0]
  let i = 1
  while (queue.length && i < level.length) {
    const at = queue.shift()!
    for (const child of [2 * at + 1, 2 * at + 2]) {
      const v = level[i++]
      if (v !== null && v !== undefined) { out[child] = v; queue.push(child) }
    }
  }
  return Array.from(out, (v) => v ?? null)
}
const has = (t: (number | null)[], i: number) => t[i] !== null && t[i] !== undefined
const nodesOf = (t: (number | null)[]) => t.flatMap((_, i) => (has(t, i) ? [i] : []))

const scenes: Record<string, Make> = {
  'two-sum': (q, a, nums: number[], target: number) => {
    let pair: number[] = []
    nums.forEach((x, i) => nums.forEach((y, j) => { if (!pair.length && i < j && x + y === target) pair = [i, j] }))
    q.add(`Somewhere in this row, two numbers add up to ${target}.`, [{ k: 'arr', v: nums, index: true }], { target })
    q.add(pair.length ? `${nums[pair[0]]} + ${nums[pair[1]]} = ${target}. The answer is their positions, not the values: [${pair}].` : 'No pair adds up to the target here.', [{ k: 'arr', v: nums, index: true, tone: tones(pair, 'ok') }], { target, answer: pair })
    const seen: [number, number][] = []
    a.add('Walk left to right, writing down each number and where it was.', [{ k: 'arr', v: nums, index: true }, { k: 'map', label: 'seen (value → position)', v: seen }], { target })
    for (let i = 0; i < nums.length; i++) {
      const need = target - nums[i], hit = seen.find(([v]) => v === need)
      a.add(`At ${nums[i]}. Its partner would be ${target} − ${nums[i]} = ${need}. Is ${need} in the notes?`, [{ k: 'arr', v: nums, index: true, tone: { [i]: 'on' }, ptr: { i } }, { k: 'map', label: 'seen (value → position)', v: seen, tone: hit ? { [need]: 'ok' } : {} }], { target, need })
      if (hit) { a.add(`Yes, at position ${hit[1]}. Return [${hit[1]}, ${i}].`, [{ k: 'arr', v: nums, index: true, tone: tones([hit[1], i], 'ok') }, { k: 'map', label: 'seen (value → position)', v: seen, tone: { [need]: 'ok' } }], { target, need, answer: [hit[1], i] }); return }
      const old = seen.findIndex(([v]) => v === nums[i])
      if (old >= 0) seen[old] = [nums[i], i]; else seen.push([nums[i], i])
      a.add(`Not yet. Write down ${nums[i]} at position ${i} and move on.`, [{ k: 'arr', v: nums, index: true, tone: { [i]: 'dim' } }, { k: 'map', label: 'seen (value → position)', v: seen, tone: { [nums[i]]: 'on' } }], { target })
    }
  },

  'contains-duplicate': (q, a, nums: number[]) => {
    const second = nums.findIndex((n, i) => nums.indexOf(n) !== i)
    q.add('Does any value show up twice?', [{ k: 'arr', v: nums }])
    q.add(second < 0 ? 'Every value is different, so the answer is false.' : `${nums[second]} is here more than once, so the answer is true.`, [{ k: 'arr', v: nums, tone: second < 0 ? {} : tones(nums.flatMap((n, i) => (n === nums[second] ? [i] : [])), 'ok') }], { answer: second >= 0 })
    const seen: number[] = []
    for (let i = 0; i < nums.length; i++) {
      const dup = seen.includes(nums[i])
      a.add(dup ? `${nums[i]} is already in the set. Return true and stop early.` : `${nums[i]} is new. Add it to the set.`, [{ k: 'arr', v: nums, tone: { ...tones(span(0, i - 1), 'dim'), [i]: dup ? 'ok' : 'on' }, ptr: { i } }, { k: 'set', label: 'seen', v: dup ? seen : [...seen, nums[i]], tone: { [nums[i]]: dup ? 'ok' : 'on' } }])
      if (dup) return
      seen.push(nums[i])
    }
    a.add('Reached the end with no repeats. Return false.', [{ k: 'arr', v: nums, tone: tones(span(0, nums.length - 1), 'dim') }, { k: 'set', label: 'seen', v: seen }])
  },

  'valid-anagram': (q, a, s: string, t: string) => {
    const same = [...s].sort().join() === [...t].sort().join()
    q.add('Can you rearrange the first word to make the second?', [{ k: 'arr', label: 's', v: [...s] }, { k: 'arr', label: 't', v: [...t] }])
    q.add(`Sort the letters of both to compare them. They ${same ? 'match: true' : 'differ: false'}.`, [{ k: 'arr', label: 's, sorted', v: [...s].sort(), tone: tones(span(0, s.length - 1), same ? 'ok' : 'bad') }, { k: 'arr', label: 't, sorted', v: [...t].sort(), tone: tones(span(0, t.length - 1), same ? 'ok' : 'bad') }], { answer: same })
    if (s.length !== t.length) { a.add('The lengths differ, so they can\'t be anagrams. Return false.', [{ k: 'arr', label: 's', v: [...s] }, { k: 'arr', label: 't', v: [...t] }]); return }
    const c = new Map<string, number>()
    const show = (si: number, ti: number, ch: string, bad = false): Item[] => [{ k: 'arr', label: 's', v: [...s], tone: si >= 0 ? { [si]: 'on' } : {} }, { k: 'arr', label: 't', v: [...t], tone: ti >= 0 ? { [ti]: bad ? 'bad' : 'on' } : {} }, { k: 'map', label: 'count', v: [...c], tone: { [ch]: bad ? 'bad' : 'on' } }]
    for (let i = 0; i < s.length; i++) { c.set(s[i], (c.get(s[i]) ?? 0) + 1); a.add(`Count up for "${s[i]}" in s.`, show(i, -1, s[i])) }
    for (let i = 0; i < t.length; i++) {
      c.set(t[i], (c.get(t[i]) ?? 0) - 1)
      if (c.get(t[i])! < 0) { a.add(`"${t[i]}" drops below zero: t uses more of it than s has. Return false.`, show(-1, i, t[i], true)); return }
      a.add(`Take one "${t[i]}" away for t.`, show(-1, i, t[i]))
    }
    a.add('Everything came back to zero. Return true.', show(-1, -1, ''))
  },

  'group-anagrams': (q, a, strs: string[]) => {
    const key = (w: string) => [...w].sort().join('')
    const groups = new Map<string, string[]>()
    const g = () => [...groups].map(([name, items]) => ({ name: name || '(empty)', items }))
    q.add('Which of these words are the same letters in a different order?', [{ k: 'arr', v: strs }])
    strs.forEach((w) => groups.set(key(w), [...(groups.get(key(w)) ?? []), w]))
    q.add(`They fall into ${plural(groups.size, 'group')}. The order of groups doesn't matter.`, [{ k: 'arr', v: strs, tone: tones(span(0, strs.length - 1), 'dim') }, { k: 'groups', label: 'answer', v: g() }])
    groups.clear()
    strs.forEach((w, i) => {
      a.add(`Sort the letters of "${w}" to get its label: "${key(w)}".`, [{ k: 'arr', v: strs, tone: { [i]: 'on' } }, { k: 'groups', label: 'groups by label', v: g() }], { label: key(w) })
      const fresh = !groups.has(key(w))
      groups.set(key(w), [...(groups.get(key(w)) ?? []), w])
      a.add(fresh ? 'No bucket has that label yet. Start one.' : 'That bucket exists. Drop the word in.', [{ k: 'arr', v: strs, tone: { [i]: 'dim' } }, { k: 'groups', label: 'groups by label', v: g(), tone: { [key(w) || '(empty)']: 'on' } }])
    })
    a.add('The buckets are the answer.', [{ k: 'groups', label: 'answer', v: g() }])
  },

  'top-k-frequent-elements': (q, a, nums: number[], k: number) => {
    const count = new Map<number, number>()
    nums.forEach((n) => count.set(n, (count.get(n) ?? 0) + 1))
    const best = [...count].sort((x, y) => y[1] - x[1]).slice(0, k).map(([n]) => n)
    q.add(`Which ${plural(k, 'value')} appear${k === 1 ? 's' : ''} most often?`, [{ k: 'arr', v: nums }], { k })
    q.add(`Count them, then take the top ${k}: ${best.join(' and ')}.`, [{ k: 'arr', v: nums, tone: tones(nums.flatMap((n, i) => (best.includes(n) ? [i] : [])), 'ok') }, { k: 'map', label: 'times seen', v: [...count], tone: tones(best, 'ok') }], { k, answer: best })
    const c: Map<number, number> = new Map()
    nums.forEach((n, i) => { c.set(n, (c.get(n) ?? 0) + 1); a.add(`Count ${n}.`, [{ k: 'arr', v: nums, tone: { [i]: 'on' } }, { k: 'map', label: 'count', v: [...c], tone: { [n]: 'on' } }], { k }) })
    const shelves = Array.from({ length: nums.length + 1 }, (_, i) => ({ name: `${i}×`, items: [] as number[] }))
    a.add(`A count can be at most ${nums.length}, so make one shelf for each possible count.`, [{ k: 'map', label: 'count', v: [...c] }, { k: 'groups', label: 'shelves', v: shelves }], { k })
    for (const [n, f] of c) { shelves[f].items.push(n); a.add(`${n} was seen ${plural(f, 'time')}. Put it on shelf ${f}.`, [{ k: 'map', label: 'count', v: [...c], tone: { [n]: 'on' } }, { k: 'groups', label: 'shelves', v: shelves, tone: { [`${f}×`]: 'on' } }], { k }) }
    const res: number[] = []
    for (let f = nums.length; f > 0 && res.length < k; f--) { res.push(...shelves[f].items); a.add(shelves[f].items.length ? `Shelf ${f} has ${shelves[f].items.join(', ')}. Take it.` : `Shelf ${f} is empty. Go down one.`, [{ k: 'groups', label: 'shelves', v: shelves, tone: { [`${f}×`]: shelves[f].items.length ? 'ok' : 'on' } }, { k: 'arr', label: 'result', v: res, tone: tones(span(0, res.length - 1), 'ok') }], { k }) }
  },

  'longest-consecutive-sequence': (q, a, nums: number[]) => {
    const set = new Set(nums), sorted = [...set].sort((x, y) => x - y)
    let best: number[] = []
    for (const n of sorted) if (!set.has(n - 1)) { let e = n; while (set.has(e + 1)) e++; if (e - n + 1 > best.length) best = span(n, e) }
    q.add('Find values that follow on from each other, wherever they sit in the list.', [{ k: 'arr', v: nums }])
    q.add(best.length ? `${best.join(', ')} is the longest run, so the answer is ${best.length}.` : 'The list is empty, so the answer is 0.', [{ k: 'arr', v: nums, tone: tones(nums.flatMap((n, i) => (best.includes(n) ? [i] : [])), 'ok') }], { answer: best.length })
    let top = 0
    a.add('Put everything in a set, so "is this number here?" is instant. (Drawn sorted for you; the set has no order.)', [{ k: 'arr', v: nums }, { k: 'set', label: 'values', v: sorted }], { best: top })
    for (const n of set) {
      if (set.has(n - 1)) { a.add(`${n}: ${n - 1} is in the set, so ${n} is the middle of a run. Skip it.`, [{ k: 'set', label: 'values', v: sorted, tone: { [n]: 'dim', [n - 1]: 'alt' } }], { best: top }); continue }
      let e = n
      a.add(`${n}: ${n - 1} is missing, so a run starts here.`, [{ k: 'set', label: 'values', v: sorted, tone: { [n]: 'on' } }], { length: 1, best: top })
      while (set.has(e + 1)) { e++; a.add(`${e} is there too. Keep going.`, [{ k: 'set', label: 'values', v: sorted, tone: tones(span(n, e), 'on') }], { length: e - n + 1, best: top }) }
      top = Math.max(top, e - n + 1)
      a.add(`${e + 1} is missing. This run is ${e - n + 1} long. Best so far: ${top}.`, [{ k: 'set', label: 'values', v: sorted, tone: tones(span(n, e), 'ok') }], { length: e - n + 1, best: top })
    }
  },

  'valid-palindrome': (q, a, s: string) => {
    const ok = (c: string) => /[a-z0-9]/i.test(c), clean = [...s.toLowerCase()].filter(ok), chars = [...s].map((c) => (c === ' ' ? '␣' : c))
    const yes = clean.join('') === [...clean].reverse().join('')
    q.add('Ignore spaces, punctuation and capitals.', [{ k: 'arr', v: chars, tone: tones([...s].flatMap((c, i) => (ok(c) ? [] : [i])), 'dim') }])
    q.add(`Read what's left both ways. ${yes ? 'Same: true.' : 'Different: false.'}`, [{ k: 'arr', label: 'forwards', v: clean }, { k: 'arr', label: 'backwards', v: [...clean].reverse(), tone: tones(clean.flatMap((c, i) => (c === clean[clean.length - 1 - i] ? [] : [i])), 'bad') }], { answer: yes })
    let l = 0, r = s.length - 1
    const done: number[] = []
    const pic = (tone: Tones): Item[] => [{ k: 'arr', v: chars, tone: { ...tones(done, 'dim'), ...tone }, ptr: { left: l, right: r } }]
    while (l < r) {
      if (!ok(s[l])) { a.add(`Left is on "${chars[l]}", which doesn't count. Step past it.`, pic({ [l]: 'alt' })); done.push(l++); continue }
      if (!ok(s[r])) { a.add(`Right is on "${chars[r]}", which doesn't count. Step past it.`, pic({ [r]: 'alt' })); done.push(r--); continue }
      const same = s[l].toLowerCase() === s[r].toLowerCase()
      a.add(same ? `"${s[l]}" and "${s[r]}" match. Move both inwards.` : `"${s[l]}" and "${s[r]}" don't match. Return false.`, pic(tones([l, r], same ? 'ok' : 'bad')))
      if (!same) return
      done.push(l++, r--)
    }
    a.add('The pointers met without a mismatch. Return true.', [{ k: 'arr', v: chars, tone: tones(span(0, s.length - 1), 'ok') }])
  },

  'two-sum-ii': (q, a, v: number[], target: number) => {
    let l = 0, r = v.length - 1
    while (l < r && v[l] + v[r] !== target) v[l] + v[r] < target ? l++ : r--
    q.add(`The row is sorted. Which two values add up to ${target}?`, [{ k: 'arr', v }], { target })
    q.add(`${v[l]} + ${v[r]} = ${target}. Count positions from 1: [${l + 1}, ${r + 1}].`, [{ k: 'arr', v, tone: tones([l, r], 'ok') }], { target, answer: [l + 1, r + 1] })
    l = 0; r = v.length - 1
    while (l < r) {
      const sum = v[l] + v[r], out = tones([...span(0, l - 1), ...span(r + 1, v.length - 1)], 'dim')
      const hit = sum === target
      a.add(hit ? `${v[l]} + ${v[r]} = ${sum}. Found it. Return [${l + 1}, ${r + 1}].` : sum < target ? `${v[l]} + ${v[r]} = ${sum}, too small. Only a bigger left value can help, so move left up.` : `${v[l]} + ${v[r]} = ${sum}, too big. Only a smaller right value can help, so move right down.`, [{ k: 'arr', v, tone: { ...out, ...tones([l, r], hit ? 'ok' : 'on') }, ptr: { left: l, right: r } }], { target, sum })
      if (hit) return
      sum < target ? l++ : r--
    }
  },

  'best-time-to-buy-and-sell-stock': (q, a, p: number[]) => {
    let lo = 0, b = 0, s = 0
    p.forEach((x, i) => { if (x < p[lo]) lo = i; if (x - p[lo] > p[s] - p[b]) { b = lo; s = i } })
    q.add('One bar per day. Buy on one day, sell on a later one.', [{ k: 'bars', v: p }])
    q.add(s === b ? 'The price never rises after a purchase, so the answer is 0.' : `Buy at ${p[b]} on day ${b}, sell at ${p[s]} on day ${s}. Profit: ${p[s] - p[b]}.`, [{ k: 'bars', v: p, tone: s === b ? {} : { [b]: 'alt', [s]: 'ok' }, link: s === b ? undefined : [b, s] }], { answer: p[s] - p[b] })
    lo = 0; let best = 0
    p.forEach((x, i) => {
      if (x < p[lo]) lo = i
      const gain = x - p[lo], better = gain > best
      best = Math.max(best, gain)
      a.add(lo === i ? `Day ${i}: ${x} is the cheapest so far. Remember it.` : `Day ${i}: sell now for ${x} − ${p[lo]} = ${gain}. ${better ? 'New best.' : 'Not better.'}`, [{ k: 'bars', v: p, tone: { ...tones(span(i + 1, p.length - 1), 'dim'), [i]: better ? 'ok' : 'on', [lo]: 'alt' }, ptr: lo === i ? { low: i } : { low: lo, today: i }, line: p[lo] }], { low: p[lo], best })
    })
  },

  'longest-substring-without-repeating-characters': (q, a, s: string) => {
    const c = [...s], show = c.map((x) => (x === ' ' ? '␣' : x))
    let l = 0, b: [number, number] = [0, -1]
    const run = (each?: (i: number, prev: number | undefined, last: Map<string, number>) => void) => {
      const last = new Map<string, number>()
      l = 0; b = [0, -1]
      c.forEach((ch, i) => { const prev = last.get(ch); const clash = prev !== undefined && prev >= l; if (clash) l = prev! + 1; last.set(ch, i); if (i - l > b[1] - b[0]) b = [l, i]; each?.(i, clash ? prev : undefined, last) })
    }
    run()
    q.add('Find the longest stretch of neighbours with no letter repeated.', [{ k: 'arr', v: show }])
    q.add(b[1] < 0 ? 'Nothing here, so the answer is 0.' : `"${s.slice(b[0], b[1] + 1)}" is the longest one: ${b[1] - b[0] + 1}.`, [{ k: 'arr', v: show, tone: tones(span(...b), 'ok') }], { answer: b[1] - b[0] + 1 })
    run((i, prev, last) => a.add(prev !== undefined ? `"${show[i]}" is already in the window, at ${prev}. Jump left past it, to ${l}.` : `"${show[i]}" isn't in the window. Stretch to include it.`, [{ k: 'arr', v: show, index: true, box: [l, i], tone: { ...tones(span(0, l - 1), 'dim'), ...(prev !== undefined ? { [prev]: 'bad' as const } : {}), [i]: 'on' }, ptr: { left: l, right: i } }, { k: 'map', label: 'last seen at', v: [...last], tone: { [c[i]]: 'on' } }], { window: i - l + 1, best: b[1] - b[0] + 1 }))
  },

  'longest-repeating-character-replacement': (q, a, s: string, k: number) => {
    const c = [...s]
    let best: [number, number] = [0, -1]
    for (let i = 0; i < c.length; i++) for (let j = i; j < c.length; j++) { const n: Record<string, number> = {}; for (let x = i; x <= j; x++) n[c[x]] = (n[c[x]] ?? 0) + 1; if (j - i + 1 - Math.max(...Object.values(n)) <= k && j - i > best[1] - best[0]) best = [i, j] }
    const win = c.slice(best[0], best[1] + 1), main = [...new Set(win)].sort((x, y) => win.filter((z) => z === y).length - win.filter((z) => z === x).length)[0]
    q.add(`You may repaint up to ${plural(k, 'letter')}. How long a stretch of one letter can you make?`, [{ k: 'arr', v: c }], { k })
    q.add(`Turn this stretch into all ${main}. Length: ${win.length}.`, [{ k: 'arr', label: 'before', v: c, tone: Object.fromEntries(span(...best).map((i) => [i, c[i] === main ? 'ok' : 'alt'])) }, { k: 'arr', label: 'after', v: c.map((x, i) => (i >= best[0] && i <= best[1] ? main : x)), tone: tones(span(...best), 'ok') }], { k, answer: win.length })
    const n = new Map<string, number>()
    let l = 0, most = 0, top = 0
    c.forEach((ch, i) => {
      n.set(ch, (n.get(ch) ?? 0) + 1); most = Math.max(most, n.get(ch)!)
      const pic = (tone: Tones): Item[] => [{ k: 'arr', v: c, box: [l, i], ptr: { left: l, right: i }, tone: { ...tones(span(0, l - 1), 'dim'), ...tone } }, { k: 'map', label: 'letters in the window', v: [...n], tone: { [ch]: 'on' } }]
      const need = i - l + 1 - most
      a.add(`Take in "${ch}". Window of ${i - l + 1}, most common letter ${most}×, so ${need} to repaint.${need > k ? ` That's more than ${k}.` : ' Allowed.'}`, pic({ [i]: need > k ? 'bad' : 'on' }), { k, repaint: need, best: need > k ? top : Math.max(top, i - l + 1) })
      if (need > k) { n.set(c[l], n.get(c[l])! - 1); l++; a.add('Drop the leftmost letter to make the window legal again.', pic({ [i]: 'on' }), { k, repaint: i - l + 1 - most, best: top }) }
      top = Math.max(top, i - l + 1)
    })
  },

  'koko-eating-bananas': (q, a, piles: number[], h: number) => {
    const hrs = (v: number) => piles.map((p) => Math.ceil(p / v)), sum = (v: number) => hrs(v).reduce((x, y) => x + y, 0)
    let lo = 1, hi = Math.max(...piles)
    while (lo < hi) { const m = (lo + hi) >> 1; sum(m) <= h ? (hi = m) : (lo = m + 1) }
    q.add(`Eat every pile within ${h} hours. One pile per hour, at one fixed speed. How slow can you go?`, [{ k: 'bars', label: 'piles', v: piles }], { h })
    q.add(`At ${lo} per hour each pile takes ${hrs(lo).join(' + ')} = ${sum(lo)} hours. ${lo > 1 ? `At ${lo - 1} it takes ${sum(lo - 1)}, which is too long.` : ''}`, [{ k: 'bars', label: 'piles', v: piles, line: lo, tone: tones(span(0, piles.length - 1), 'ok') }, { k: 'arr', label: 'hours for each pile', v: hrs(lo) }], { h, answer: lo })
    const top = Math.max(...piles); lo = 1; hi = top
    const small = top <= 40
    const range = (m: number, tone: 'on' | 'ok' | 'bad'): Item => small ? { k: 'arr', label: 'possible speeds', v: span(1, top), tone: { ...tones([...span(0, lo - 2), ...span(hi, top - 1)], 'dim'), [m - 1]: tone }, ptr: { low: lo - 1, mid: m - 1, high: hi - 1 } } : { k: 'arr', label: 'possible speeds (low, mid, high)', v: [lo, m, hi], tone: { 1: tone } }
    while (lo < hi) {
      const m = (lo + hi) >> 1, ok = sum(m) <= h
      a.add(`Try the middle speed, ${m}. It takes ${sum(m)} hours. ${ok ? 'Fast enough, so the answer is this or slower.' : 'Too slow, so the answer is faster.'}`, [range(m, ok ? 'ok' : 'bad'), { k: 'bars', label: 'piles', v: piles, line: m }, { k: 'arr', label: 'hours for each pile', v: hrs(m) }], { h, hours: sum(m) })
      ok ? (hi = m) : (lo = m + 1)
    }
    a.add(`Low and high meet at ${lo}. That is the slowest speed that works.`, [range(lo, 'ok'), { k: 'bars', label: 'piles', v: piles, line: lo }], { h, answer: lo })
  },

  'reverse-linked-list': (q, a, v: number[]) => {
    q.add('Every node points to the next one.', [{ k: 'list', v, back: 0, ptr: v.length ? { head: 0 } : {} }])
    q.add('Turn every arrow around. The old last node becomes the head.', [{ k: 'list', v, back: v.length, ptr: v.length ? { 'new head': v.length - 1 } : {} }], { answer: [...v].reverse() })
    a.add('Start with prev on nothing and node on the head.', [{ k: 'list', v, back: 0, ptr: { prev: -1, node: 0 } }])
    v.forEach((x, i) => {
      a.add(`On ${x}. Save the next node first (${v[i + 1] ?? 'none'}), or you lose the rest of the list.`, [{ k: 'list', v, back: i, ptr: { prev: i - 1, node: i, next: i + 1 } }])
      a.add(`Point ${x} back at ${i ? v[i - 1] : 'nothing'}.`, [{ k: 'list', v, back: i + 1, ptr: { prev: i - 1, node: i, next: i + 1 } }])
      a.add('Step both names forward.', [{ k: 'list', v, back: i + 1, ptr: { prev: i, node: i + 1 } }])
    })
    a.add('Node has run off the end. Prev is the new head.', [{ k: 'list', v, back: v.length, ptr: { prev: v.length - 1 } }])
  },

  'invert-binary-tree': (q, a, level: (number | null)[]) => {
    const t = heapify(level)
    const flip = (src: (number | null)[], i: number) => { // swap the two subtrees under i
      const out = [...src]
      const move = (from: number, to: number) => { out[to] = src[from] ?? null; if (from < src.length) { move(2 * from + 1, 2 * to + 1); move(2 * from + 2, 2 * to + 2) } }
      move(2 * i + 1, 2 * i + 2); move(2 * i + 2, 2 * i + 1)
      return Array.from(out, (x) => x ?? null)
    }
    let cur = [...t]
    const go = (i: number, film?: Film) => {
      if (!has(cur, i)) return
      const kids = [2 * i + 1, 2 * i + 2]
      if (kids.some((c) => has(cur, c))) {
        film?.add(`At ${cur[i]}: swap its two children, with everything under them.`, [{ k: 'tree', v: cur, tone: { [i]: 'on', ...tones(kids, 'alt') } }])
        cur = flip(cur, i)
        film?.add(`Swapped under ${cur[i]}. Now do the same for each child.`, [{ k: 'tree', v: cur, tone: { [i]: 'ok', ...tones(kids, 'alt') } }])
      } else film?.add(`${cur[i]} has no children, so there is nothing to swap.`, [{ k: 'tree', v: cur, tone: { [i]: 'ok' } }])
      go(kids[0], film); go(kids[1], film)
    }
    go(0)
    q.add('Imagine a mirror standing next to this tree.', [{ k: 'tree', label: 'root', v: t }])
    q.add('This is what you would see in it. Every left child is now a right child.', [{ k: 'tree', label: 'root', v: t, tone: tones(nodesOf(t), 'dim') }, { k: 'tree', label: 'answer', v: cur, tone: tones(nodesOf(cur), 'ok') }])
    cur = [...t]
    go(0, a)
    a.add('Every node has been swapped. Return the root.', [{ k: 'tree', v: cur, tone: tones(nodesOf(cur), 'ok') }])
  },

  'maximum-depth-of-binary-tree': (q, a, level: (number | null)[]) => {
    const t = heapify(level), d = (i: number): number => (has(t, i) ? 1 + Math.max(d(2 * i + 1), d(2 * i + 2)) : 0)
    const path: number[] = []
    for (let i = 0; has(t, i); i = d(2 * i + 1) >= d(2 * i + 2) ? 2 * i + 1 : 2 * i + 2) path.push(i)
    q.add('How many levels does this tree have?', [{ k: 'tree', v: t }])
    q.add(`The longest way down passes ${plural(path.length, 'node')}, so the answer is ${path.length}.`, [{ k: 'tree', v: t, tone: tones(path, 'ok') }], { answer: path.length })
    const badge: Record<number, string> = {}
    const go = (i: number) => {
      const [l, r] = [2 * i + 1, 2 * i + 2]
      a.add(`Ask ${t[i]} how deep it goes. It asks its children first.`, [{ k: 'tree', v: t, badge, tone: { [i]: 'on' } }])
      if (has(t, l)) go(l); if (has(t, r)) go(r)
      badge[i] = String(d(i))
      a.add(`${t[i]}: left ${d(l)}, right ${d(r)}. Larger one plus 1 = ${d(i)}.`, [{ k: 'tree', v: t, badge, tone: { [i]: 'ok' } }])
    }
    if (has(t, 0)) go(0); else a.add('An empty tree has depth 0.', [{ k: 'tree', v: t }])
  },

  'diameter-of-binary-tree': (q, a, level: (number | null)[]) => {
    const t = heapify(level), d = (i: number): number => (has(t, i) ? 1 + Math.max(d(2 * i + 1), d(2 * i + 2)) : 0)
    const down = (i: number): number[] => (has(t, i) ? [i, ...down(d(2 * i + 1) >= d(2 * i + 2) ? 2 * i + 1 : 2 * i + 2)] : [])
    const bend = (i: number) => d(2 * i + 1) + d(2 * i + 2)
    const top = nodesOf(t).reduce((b, i) => (bend(i) > bend(b) ? i : b), 0)
    const path = [top, ...down(2 * top + 1), ...down(2 * top + 2)]
    q.add('What is the longest walk between two nodes, counted in edges?', [{ k: 'tree', v: t }])
    q.add(`This path has ${plural(path.length, 'node')}, so ${plural(path.length - 1, 'edge')}. It turns at ${t[top]}.`, [{ k: 'tree', v: t, tone: { ...tones(path, 'ok'), [top]: 'on' } }], { answer: path.length - 1 })
    const badge: Record<number, string> = {}; let best = 0
    const go = (i: number) => {
      const [l, r] = [2 * i + 1, 2 * i + 2]
      if (has(t, l)) go(l); if (has(t, r)) go(r)
      const better = bend(i) > best; best = Math.max(best, bend(i))
      a.add(`If the path turns at ${t[i]}: ${d(l)} down the left + ${d(r)} down the right = ${bend(i)}.${better ? ' New best.' : ''}`, [{ k: 'tree', v: t, badge, tone: { ...tones([...down(l), ...down(r)], 'alt'), [i]: better ? 'ok' : 'on' } }], { best })
      badge[i] = String(d(i))
      a.add(`Tell the parent how deep ${t[i]} goes: ${d(i)}.`, [{ k: 'tree', v: t, badge, tone: { [i]: 'on' } }], { best })
    }
    if (has(t, 0)) go(0)
  },

  'number-of-islands': (q, a, grid: string[][]) => {
    const R = grid.length, C = grid[0].length, id: Tones = {}, seen = new Set<string>(), names = ['ok', 'alt', 'on', 'bad'] as const
    const flood = (r: number, c: number, each: (k: string) => void) => { const st = [[r, c]]; while (st.length) { const [y, x] = st.pop()!; const k = `${y},${x}`; if (y < 0 || x < 0 || y >= R || x >= C || grid[y][x] !== '1' || seen.has(k)) continue; seen.add(k); each(k); st.push([y, x - 1], [y - 1, x], [y, x + 1], [y + 1, x]) } }
    let n = 0
    grid.forEach((row, r) => row.forEach((v, c) => { if (v === '1' && !seen.has(`${r},${c}`)) { flood(r, c, (k) => (id[k] = names[n % 4])); n++ } }))
    q.add('1 is land, 0 is water. Land that touches side by side is one island.', [{ k: 'grid', v: grid }])
    q.add(`Each colour is one island. The answer is ${n}. Corners touching doesn't join them.`, [{ k: 'grid', v: grid, tone: id }], { answer: n })
    seen.clear(); n = 0
    const tone: Tones = {}
    a.add('Look at every square, row by row.', [{ k: 'grid', v: grid }], { islands: 0 })
    grid.forEach((row, r) => row.forEach((v, c) => {
      if (v !== '1' || seen.has(`${r},${c}`)) return
      n++
      let first = true
      flood(r, c, (k) => { a.add(first ? `New land at row ${r}, column ${c}. That's island ${n}. Flood it.` : 'Connected land. Mark it as visited.', [{ k: 'grid', v: grid, tone: { ...tone, [k]: 'on' } }], { islands: n }); tone[k] = 'ok'; first = false })
    }))
    a.add(`Every square has been checked. ${plural(n, 'island')}.`, [{ k: 'grid', v: grid, tone }], { islands: n })
  },

  'climbing-stairs': (q, a, n: number) => {
    const w = [1, 1]; for (let i = 2; i <= n; i++) w[i] = w[i - 1] + w[i - 2]
    const steps = span(0, n)
    q.add(`Get from the floor to step ${n}, climbing 1 or 2 at a time.`, [{ k: 'bars', label: 'stairs', v: steps.map((i) => i + 1), tone: { [n]: 'ok' } }], { n })
    const ways: number[][] = []
    const walk = (left: number, path: number[]) => { if (ways.length > 7) return; if (!left) { ways.push(path); return } walk(left - 1, [...path, 1]); if (left > 1) walk(left - 2, [...path, 2]) }
    walk(n, [])
    q.add(`There are ${w[n]} ways${w[n] > ways.length ? `. Here are ${ways.length} of them` : ''}.`, [{ k: 'groups', label: 'moves', v: ways.map((p, i) => ({ name: `way ${i + 1}`, items: p })) }], { n, answer: w[n] })
    a.add('There is 1 way to be on the floor (do nothing) and 1 way to reach step 1.', [{ k: 'arr', label: 'ways to reach each step', index: true, v: steps.map((i) => (i < 2 ? 1 : '')), tone: { 0: 'on', 1: 'on' } }])
    for (let i = 2; i <= n; i++) a.add(`Step ${i}: you came from step ${i - 1} (${w[i - 1]}) or step ${i - 2} (${w[i - 2]}). ${w[i - 1]} + ${w[i - 2]} = ${w[i]}.`, [{ k: 'arr', label: 'ways to reach each step', index: true, v: steps.map((s) => (s <= i ? w[s] : '')), tone: { [i - 1]: 'alt', [i - 2]: 'alt', [i]: 'on' } }])
    a.add(`${w[n]} ways to reach the top. Only the last two values were ever needed.`, [{ k: 'arr', label: 'ways to reach each step', index: true, v: steps.map((s) => w[s]), tone: { [n]: 'ok' } }])
  },

  'course-schedule': (q, a, n: number, pre: [number, number][]) => {
    const nodes = span(0, n - 1), edges = pre.map(([x, y]) => [y, x] as [number, number])
    const wait = nodes.map((i) => edges.filter(([, y]) => y === i).length)
    const w = [...wait], ready = nodes.filter((i) => !w[i]), order: number[] = []
    while (ready.length) { const d = ready.shift()!; order.push(d); edges.forEach(([x, y]) => { if (x === d && !--w[y]) ready.push(y) }) }
    const stuck = nodes.filter((i) => !order.includes(i))
    q.add('An arrow from A to B means: finish A before B. Can you finish them all?', [{ k: 'graph', nodes, edges, directed: true }])
    q.add(stuck.length ? `No. ${stuck.join(', ')} can never start: there is a loop, so they wait on each other.` : `Yes, for example in the order ${order.join(' → ')}.`, [{ k: 'graph', nodes, edges, directed: true, tone: { ...tones(order, 'ok'), ...tones(stuck, 'bad') } }], { answer: !stuck.length })
    const w2 = [...wait], line = nodes.filter((i) => !w2[i]), done: number[] = []
    const badge = () => Object.fromEntries(nodes.map((i) => [i, String(w2[i])]))
    const pic = (tone: Tones): Item[] => [{ k: 'graph', nodes, edges, directed: true, badge: badge(), tone: { ...tones(done, 'dim'), ...tone } }, { k: 'arr', label: 'ready to take', v: line }]
    a.add('The small number is how many courses each one still waits for. Those on 0 are ready.', pic(tones(line, 'on')), { taken: 0 })
    while (line.length) {
      const d = line.shift()!; done.push(d)
      const freed: number[] = []
      edges.forEach(([x, y]) => { if (x === d) { w2[y]--; if (!w2[y]) { line.push(y); freed.push(y) } } })
      a.add(`Take course ${d}.${freed.length ? ` That frees up ${freed.join(' and ')}.` : ' Nothing new opens up.'}`, pic({ [d]: 'ok', ...tones(freed, 'on') }), { taken: done.length })
    }
    a.add(done.length === n ? `All ${n} taken. Return true.` : `Nothing is ready, but ${plural(n - done.length, 'course')} remain${n - done.length === 1 ? 's' : ''}. That's a loop. Return false.`, pic(tones(nodes.filter((i) => !done.includes(i)), 'bad')), { taken: done.length })
  },

  'coin-change': (q, a, coins: number[], amount: number) => {
    const f = [0], from = [0]
    for (let t = 1; t <= amount; t++) { f[t] = Infinity; coins.forEach((c) => { if (c <= t && f[t - c] + 1 < f[t]) { f[t] = f[t - c] + 1; from[t] = c } }) }
    const used: number[] = []; if (f[amount] < Infinity) for (let t = amount; t > 0; t -= from[t]) used.push(from[t])
    q.add(`Pay exactly ${amount} with as few coins as you can. You have plenty of each.`, [{ k: 'arr', label: 'coins', v: coins }], { amount })
    q.add(f[amount] === Infinity ? `No mix of these coins makes ${amount}, so the answer is −1.` : `${used.join(' + ') || 'No coins'} = ${amount}. That's ${plural(used.length, 'coin')}.`, [{ k: 'arr', label: 'coins', v: coins }, { k: 'arr', label: 'paid with', v: used, tone: tones(span(0, used.length - 1), 'ok') }], { amount, answer: f[amount] === Infinity ? -1 : f[amount] })
    const cell = (x: number) => (x === Infinity ? '∞' : x)
    const table = (upto: number, tone: Tones): Item => ({ k: 'arr', label: 'fewest coins for each amount', index: true, v: span(0, amount).map((i) => (i <= upto ? cell(f[i]) : '')), tone })
    a.add('Amount 0 needs 0 coins. Fill in the rest from left to right.', [{ k: 'arr', label: 'coins', v: coins }, table(0, { 0: 'on' })])
    for (let t = 1; t <= amount; t++) {
      const tries = coins.filter((c) => c <= t)
      a.add(tries.length ? `Amount ${t}: ${tries.map((c) => `last coin ${c} → 1 + ${cell(f[t - c])}`).join(', ')}. Best: ${cell(f[t])}.` : `Amount ${t}: every coin is too big. Mark it impossible.`, [{ k: 'arr', label: 'coins', v: coins, tone: tones(coins.flatMap((c, i) => (c === from[t] ? [i] : [])), 'ok') }, table(t, { ...tones(tries.map((c) => t - c), 'alt'), [t]: 'on' })])
    }
  },

  'subsets': (q, a, nums: number[]) => {
    const name = (s: number[]) => `[${s.join(', ')}]`
    const all: number[][] = []; for (let m = 0; m < 1 << nums.length; m++) all.push(nums.filter((_, i) => m & (1 << i)))
    q.add('List every way to pick some, all or none of these.', [{ k: 'arr', v: nums }])
    q.add(`Each number is in or out, so ${nums.map(() => '2').join(' × ')} = ${all.length} subsets.`, [{ k: 'arr', v: nums }, { k: 'set', label: 'answer', v: all.map(name) }])
    const path: number[] = [], out: string[] = []
    const pic = (i: number, tone: Tones): Item[] => [{ k: 'arr', label: 'numbers', v: nums, tone, ptr: i < nums.length ? { i } : {} }, { k: 'arr', label: 'path', v: path }, { k: 'set', label: 'result', v: out, tone: i === nums.length ? { [out.at(-1)!]: 'ok' } : {} }]
    const colours = (i: number): Tones => Object.fromEntries(nums.map((n, j) => [j, j < i ? (path.includes(n) ? 'ok' : 'dim') : j === i ? 'on' : 'alt']).filter(([, t]) => t !== 'alt'))
    const go = (i: number) => {
      if (i === nums.length) { out.push(name(path)); a.add(`Every number is decided. Save a copy of ${name(path)}.`, pic(i, colours(i))); return }
      path.push(nums[i]); a.add(`Take ${nums[i]}, then decide the rest.`, pic(i, colours(i))); go(i + 1)
      path.pop(); a.add(`Back at ${nums[i]}. Take it out again, then decide the rest without it.`, pic(i, colours(i))); go(i + 1)
    }
    go(0)
  },

  'merge-intervals': (q, a, iv: [number, number][]) => {
    const max = Math.max(...iv.map((x) => x[1])), s = [...iv].sort((x, y) => x[0] - y[0]), m: [number, number][] = []
    s.forEach(([x, y]) => { const l = m.at(-1); l && x <= l[1] ? (l[1] = Math.max(l[1], y)) : m.push([x, y]) })
    q.add('Each bar covers a stretch of the line. Some of them overlap.', [{ k: 'spans', v: iv, max }])
    q.add(`Join the ones that touch, and ${plural(m.length, 'bar')} remain${m.length === 1 ? 's' : ''}.`, [{ k: 'spans', label: 'before', v: iv, max, tone: tones(span(0, iv.length - 1), 'dim') }, { k: 'spans', label: 'answer', v: m, max, tone: tones(span(0, m.length - 1), 'ok') }])
    const out: [number, number][] = []
    a.add('Sort by where each one starts. Overlaps are now next to each other.', [{ k: 'spans', label: 'sorted', v: s, max }])
    s.forEach(([x, y], i) => {
      const l = out.at(-1), join = !!l && x <= l[1]
      const note = !l ? `Keep [${x}, ${y}] as the first block.` : join ? `[${x}, ${y}] starts at ${x}, before the last block ends at ${l[1]}. Stretch that block to ${Math.max(l[1], y)}.` : `[${x}, ${y}] starts after ${l[1]}. There's a gap, so begin a new block.`
      if (join) l![1] = Math.max(l![1], y); else out.push([x, y])
      a.add(note, [{ k: 'spans', label: 'sorted', v: s, max, tone: { ...tones(span(0, i - 1), 'dim'), [i]: 'on' } }, { k: 'spans', label: 'merged', v: out, max, tone: { [out.length - 1]: 'ok' } }])
    })
  },

  'daily-temperatures': (q, a, t: number[]) => {
    const ans = t.map((x, i) => { const j = t.findIndex((y, k) => k > i && y > x); return j < 0 ? 0 : j - i }), i0 = Math.max(0, ans.indexOf(Math.max(...ans)))
    q.add('One bar per day. From each day, how long until a taller bar?', [{ k: 'bars', base: Math.min(...t) - 3, v: t }])
    q.add(ans[i0] ? `From day ${i0} (${t[i0]}°) the first warmer day is ${i0 + ans[i0]} (${t[i0 + ans[i0]]}°): wait ${ans[i0]}. Do this for every day.` : 'No day is followed by a warmer one, so every answer is 0.', [{ k: 'bars', base: Math.min(...t) - 3, v: t, tone: ans[i0] ? { [i0]: 'on', [i0 + ans[i0]]: 'ok' } : {}, link: ans[i0] ? [i0, i0 + ans[i0]] : undefined }, { k: 'arr', label: 'answer', v: ans, tone: { [i0]: 'on' } }])
    const wait = t.map(() => 0), st: number[] = []
    const pic = (tone: Tones): Item[] => [{ k: 'bars', base: Math.min(...t) - 3, v: t, tone: { ...tones(st, 'alt'), ...tone } }, { k: 'arr', label: 'stack: days still waiting', v: st.map((d) => `day ${d}`), tone: st.length ? { [st.length - 1]: 'alt' } : {} }, { k: 'arr', label: 'wait', index: true, v: wait }]
    t.forEach((x, d) => {
      while (st.length && t[st.at(-1)!] < x) { const e = st.pop()!; wait[e] = d - e; a.add(`Day ${d} (${x}°) is warmer than day ${e} (${t[e]}°). Day ${e} waited ${d - e}.`, pic({ [d]: 'on', [e]: 'ok' })) }
      st.push(d); a.add(`Day ${d} (${x}°) joins the stack to wait for something warmer.`, pic({ [d]: 'on' }))
    })
    a.add('Days left on the stack never get a warmer day. They stay at 0.', pic({}))
  },

  'redundant-connection': (q, a, edges: [number, number][]) => {
    const nodes = [...new Set(edges.flat())].sort((x, y) => x - y)
    const parent = new Map(nodes.map((n) => [n, n])), find = (x: number): number => (parent.get(x) === x ? x : find(parent.get(x)!))
    const bad = edges.findIndex(([x, y]) => { const [p, r] = [find(x), find(y)]; if (p === r) return true; parent.set(p, r); return false })
    q.add('This was a tree until one extra edge closed a loop.', [{ k: 'graph', nodes, edges }])
    q.add(bad < 0 ? 'There is no loop here.' : `Take away ${edges[bad].join('–')} and it is a tree again. It's the last edge in the list that is part of the loop.`, [{ k: 'graph', nodes, edges, edgeTone: bad < 0 ? {} : { [bad]: 'bad' } }], { answer: edges[bad] })
    nodes.forEach((n) => parent.set(n, n))
    const badge = () => Object.fromEntries(nodes.map((n) => [n, String(find(n))]))
    a.add('Start with no edges. Every node leads its own group (the small number).', [{ k: 'graph', nodes, edges: [], badge: badge() }])
    for (let i = 0; i < edges.length; i++) {
      const [x, y] = edges[i], p = find(x), r = find(y)
      if (p === r) { a.add(`${x} and ${y} are already in the same group, led by ${p}. This edge closes the loop. Return [${x}, ${y}].`, [{ k: 'graph', nodes, edges: edges.slice(0, i + 1), badge: badge(), tone: tones([x, y], 'bad'), edgeTone: { [i]: 'bad' } }]); return }
      parent.set(p, r)
      a.add(`Add ${x}–${y}. Different groups, so join them. ${r} leads now.`, [{ k: 'graph', nodes, edges: edges.slice(0, i + 1), badge: badge(), tone: tones([x, y], 'on'), edgeTone: { [i]: 'on' } }])
    }
  },
}

export const canDraw = (slug: string) => slug in scenes
export function draw(slug: string, args: unknown[]): Scene {
  const q = new Film(), a = new Film()
  scenes[slug](q, a, ...structuredClone(args))
  return { question: q.frames, approach: a.frames }
}
