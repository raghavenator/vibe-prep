import { describe, expect, it } from 'vitest'
import { bySlug, starter } from '../src/data/problems'
import { dictate, type Doc } from '../src/lib/dictation'
import type { Lang } from '../src/lib/runner'

const say = (lang: Lang, phrases: string[], text = '', pos = text.length) =>
  phrases.reduce<Doc>((d, p) => dictate(d, p, lang), { text, pos }).text
const one = (lang: Lang, phrase: string, names = '') => {
  const pre = names ? names + '\n' : ''
  return say(lang, [phrase], pre).slice(pre.length)
}
const begin = (slug: string, lang: Lang): [string, number] => {
  const s = starter(bySlug.get(slug)!, lang)
  return [s, lang === 'python' ? s.length : s.indexOf('        \n') + 8]
}

describe('python lines', () => {
  it.each([
    ['x equals five', 'x = 5'],
    ['max length equals zero', 'max_length = 0'],
    ['set left to zero', 'left = 0'],
    ['seen equals empty dictionary', 'seen = {}'],
    ['for i in range length of nums new line', 'for i in range(len(nums)):\n    '],
    ['4 i in range n plus one new line', 'for i in range(n + 1):\n    '],
    ['for i from one to n new line', 'for i in range(1, n):\n    '],
    ['for i from n minus one down to zero new line', 'for i in range(n - 1, -1, -1):\n    '],
    ['for num in nums new line', 'for num in nums:\n    '],
    ['for i and num in enumerate nums new line', 'for i, num in enumerate(nums):\n    '],
    ['if need in seen new line', 'if need in seen:\n    '],
    ['if left equals right new line', 'if left == right:\n    '],
    ['while left is less than right and nums at left is not equal to zero new line', 'while left < right and nums[left] != 0:\n    '],
    ['best equals max of best and price minus low', 'best = max(best, price - low'],
    ['best equals max of best and price minus low new line', 'best = max(best, price - low)\n'],
    ['total equals nums at left plus nums at right', 'total = nums[left] + nums[right]'],
    ['stack dot append i new line', 'stack.append(i)\n'],
    ['node equals queue dot pop left', 'node = queue.popleft()'],
    ['if not node new line return none', 'if not node:\n    return None'],
    ['count at num plus equals one', 'count[num] += 1'],
    ['increment left', 'left += 1'],
    ['return left plus one comma right plus one', 'return left + 1, right + 1'],
    ['return open bracket left comma right close bracket', 'return [left, right]'],
    ['x equals negative one', 'x = -1'],
    ['if node is not none new line', 'if node is not None:\n    '],
    ['define helper with node and depth new line', 'def helper(node, depth):\n    '],
    ['key equals quote hello world quote', 'key = "hello world"'],
    ['mid equals open paren low plus high close paren floor divided by two', 'mid = (low + high) // 2'],
    ['comment walk once and remember', '# walk once and remember'],
    ['x equals twenty five', 'x = 25'],
    ['node dot next equals prev', 'node.next = prev'],
    ['camel case max profit equals zero', 'maxProfit = 0'],
    ['low equals infinity', 'low = float("inf")'],
  ])('%s', (spoken, expected) => expect(one('python', spoken)).toBe(expected))
  it('finds names already in the file', () => {
    expect(one('python', 'target sum equals numbs at eye', 'targetSum = nums[i]')).toBe('targetSum = nums[i]')
  })
  it.each([
    'self dot inverttree root dot left', 'self dot invert tree of root dot left', 'self. Inverttree with root dot left',
    'self dot in vert tree root dot left', 'self invert tree root dot left', 'self dot inverted tree of root dot left',
  ])('calls the function it is in: %s', (spoken) => {
    const [s] = begin('invert-binary-tree', 'python')
    expect(say('python', [spoken], s).slice(s.length)).toBe('self.invertTree(root.left)')
    // An older misspelling in the file must not win over the declaration.
    const messy = s + 'self.inverttree(root)\n        '
    expect(say('python', [spoken], messy).slice(messy.length)).toBe('self.invertTree(root.left)')
  })
  it('keeps the casing of functions in c#, and of helpers with several parameters', () => {
    const [s, at] = begin('invert-binary-tree', 'csharp')
    expect(say('csharp', ['root dot left equals inverttree root dot right new line'], s, at)).toContain('root.left = InvertTree(root.right);')
    expect(one('python', 'max area equals dfs row and col plus one new line', 'def dfs(r, c):\n    row = col')).toBe('max_area = dfs(row, col + 1)\n')
  })
  it('builds new names out of old ones', () => {
    expect(one('python', 'next node equals node dot next', 'node = head')).toBe('next_node = node.next')
    expect(one('python', 'left sum equals nums i', 'left = nums')).toBe('left_sum = nums[i]')
  })
  it('tells a grid from a lookup in a lookup', () => {
    expect(one('python', 'x equals grid at r at c plus one', 'grid = 0')).toBe('x = grid[r][c] + 1')
    expect(one('python', 'x equals seen at nums at i plus one', 'seen = nums')).toBe('x = seen[nums[i]] + 1')
  })
  it('tells a method on an item from a lookup by property', () => {
    expect(one('python', 'x equals seen at node dot val', 'seen = node')).toBe('x = seen[node.val]')
    expect(one('csharp', 'x equals words at i dot length', 'words = i')).toBe('x = words[i].Length')
  })
  it('knows setting to none from checking for none', () => {
    expect(one('python', 'previous equals none')).toBe('previous = None')
    expect(one('python', 'if node equals none')).toBe('if node is None')
  })
  it('lets you pause in the middle of a line', () => {
    expect(say('python', ['if nums at i', 'equals target', 'new line', 'return i'])).toBe('if nums[i] == target:\n    return i')
  })
  it('lines else up with its if', () => {
    expect(say('python', ['if x new line', 'y equals one new line', 'else new line', 'y equals two'])).toBe('if x:\n    y = 1\nelse:\n    y = 2')
    expect(say('python', ['if x new line return one new line else new line return two'])).toBe('if x:\n    return 1\nelse:\n    return 2')
  })
  it('steps out of a block', () => {
    expect(say('python', ['for x in nums new line', 'total plus equals x', 'end block', 'return total'])).toBe('for x in nums:\n    total += x\nreturn total')
  })
  it('handles punctuation the recogniser adds', () => {
    expect(one('python', 'X equals 5.')).toBe('x = 5')
    expect(one('python', 'Return left + 1')).toBe('return left + 1')
  })
})

it('writes python 2 where it differs', () => {
  expect(one('python2', 'print total new line')).toBe('print total\n')
  expect(one('python2', 'for i in x range n new line')).toBe('for i in xrange(n):\n    ')
  expect(one('python2', 'if left equals right new line')).toBe('if left == right:\n    ')
  const s = starter(bySlug.get('invert-binary-tree')!, 'python2')
  expect(say('python2', ['self dot inverttree root dot left'], s).slice(s.length)).toBe('self.invertTree(root.left)')
})

describe('c# lines', () => {
  it.each([
    ['int left equals zero new line', 'int left = 0;\n'],
    ['var max length equals zero', 'var maxLength = 0'],
    ['var seen equals new dictionary of int to int new line', 'var seen = new Dictionary<int, int>();\n'],
    ['var groups equals new dictionary of string to list of string', 'var groups = new Dictionary<string, List<string>>()'],
    ['var seen equals new hash set of int', 'var seen = new HashSet<int>()'],
    ['var dp equals new int array of size n plus one new line', 'var dp = new int[n + 1];\n'],
    ['for i in range nums dot length', 'for (int i = 0; i < nums.Length; i++)'],
    ['for i from one to n', 'for (int i = 1; i < n; i++)'],
    ['for i from n minus one down to zero', 'for (int i = n - 1; i >= 0; i--)'],
    ['for each num in nums new line', 'foreach (var num in nums)\n{\n    \n}'],
    ['if left is less than right new line', 'if (left < right)\n{\n    \n}'],
    ['if seen dot contains key need and x is greater than zero new line', 'if (seen.ContainsKey(need) && x > 0)\n{\n    \n}'],
    ['best equals max of best and price minus low new line', 'best = Math.Max(best, price - low);\n'],
    ['return true new line', 'return true;\n'],
    ['left plus plus new line', 'left++;\n'],
    ['increment left', 'left++'],
    ['stack dot push i new line', 'stack.Push(i);\n'],
    ['if node is null new line', 'if (node == null)\n{\n    \n}'],
    ['node dot next equals prev new line', 'node.next = prev;\n'],
    ['if not seen dot add num new line', 'if (!seen.Add(num))\n{\n    \n}'],
    ['total equals length of nums minus one', 'total = nums.Length - 1'],
    ['return new int array open brace i comma j close brace new line', 'return new int[] { i, j };\n'],
  ])('%s', (spoken, expected) => expect(one('csharp', spoken)).toBe(expected))
  it('steps out past the closing brace, and lines up else', () => {
    expect(say('csharp', ['if x new line', 'return one new line', 'else new line', 'return two', 'end block', 'return three']))
      .toBe('if (x)\n{\n    return 1;\n}\nelse\n{\n    return 2;\n}\nreturn 3')
  })
})

describe('whole solutions by voice', () => {
  it('two sum in python', () => {
    expect(say('python', [
      'seen equals empty dictionary new line',
      'for i and num in enumerate nums new line',
      'need equals target minus num new line',
      'if need in seen new line',
      'return open bracket seen at need comma i close bracket new line',
      'seen at num equals i',
    ], ...begin('two-sum', 'python'))).toBe(`class Solution:
    def twoSum(self, nums: List[int], target: int) -> List[int]:
        seen = {}
        for i, num in enumerate(nums):
            need = target - num
            if need in seen:
                return [seen[need], i]
            seen[num] = i`)
  })
  it('reverse linked list in python', () => {
    expect(say('python', ['Previous equals none new line', 'node equals head', 'new line', 'while node new line', 'next node equals node dot next', 'new line', 'node dot next equals previous new line', 'previous equals node new line', 'node equals next node', 'end block', 'return previous'], ...begin('reverse-linked-list', 'python')))
      .toContain('previous = None\n        node = head\n        while node:\n            next_node = node.next\n            node.next = previous\n            previous = node\n            node = next_node\n        return previous')
  })
  it('number of islands and valid palindrome lines in python', () => {
    expect(say('python', ['rows equals length of grid new line', 'cols equals length of grid at zero new line', 'for row in range rows new line', 'for col in range cols new line', 'if grid at row at col equals quote 1 quote new line', 'count plus equals one'], 'grid = []\n')).toBe('grid = []\nrows = len(grid)\ncols = len(grid[0])\nfor row in range(rows):\n    for col in range(cols):\n        if grid[row][col] == "1":\n            count += 1')
    expect(one('python', 'if not s at left dot is al num new line', 's = left')).toBe('if not s[left].isalnum():\n    ')
    expect(one('python', 'if s at left dot lower not equal to s at right dot lower new line', 's = left = right')).toBe('if s[left].lower() != s[right].lower():\n    ')
    expect(one('python', 'return one plus max of self dot max depth of root dot left and self dot max depth of root dot right new line', 'def maxDepth(self, root)')).toBe('return 1 + max(self.maxDepth(root.left), self.maxDepth(root.right))\n')
  })
  it('best time to buy and sell stock in c#', () => {
    expect(say('csharp', [
      'int low equals prices at zero new line',
      'int best equals zero new line',
      'for each price in prices new line',
      'low equals min of low and price new line',
      'best equals max of best and price minus low',
      'end block',
      'return best',
    ], ...begin('best-time-to-buy-and-sell-stock', 'csharp'))).toBe(`public class Solution
{
    public int MaxProfit(int[] prices)
    {
        int low = prices[0];
        int best = 0;
        foreach (var price in prices)
        {
            low = Math.Min(low, price);
            best = Math.Max(best, price - low);
        }
        return best
    }
}`)
  })
})
