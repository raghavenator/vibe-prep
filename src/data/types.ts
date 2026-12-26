export type Difficulty = 'Easy' | 'Medium' | 'Hard'
export interface TestCase { args: unknown[]; expected: unknown }
export interface Problem {
  slug: string
  title: string
  difficulty: Difficulty
  topic: string
  /** Own-words statement; blank lines split paragraphs, `code` is highlighted. */
  ask: string
  constraints: string[]
  /** C# types drive everything; Python hints are derived from them. */
  params: [name: string, type: string][]
  returns: string
  method: { python: string; csharp: string }
  /** The first `shown` cases are the visible examples. */
  shown: number
  tests: () => TestCase[]
  /** 'any' = outer order is free, 'groups' = order is free inside each group too. */
  order?: 'any' | 'groups'
  hints: string[]
  idea: string
  complexity: string
  solution: { python: string; csharp: string }
}
