const key = (v: unknown) => JSON.stringify(v)
const sorted = (v: unknown) => (Array.isArray(v) ? [...v].sort((a, b) => (key(a) < key(b) ? -1 : 1)) : v)

export function matches(got: unknown, expected: unknown, order?: 'any' | 'groups'): boolean {
  if (order === 'groups' && Array.isArray(got) && Array.isArray(expected))
    return key(sorted(got.map(sorted))) === key(sorted(expected.map(sorted)))
  if (order) return key(sorted(got)) === key(sorted(expected))
  return key(got) === key(expected)
}
