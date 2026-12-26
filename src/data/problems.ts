import { type Lang } from '../lib/runner'
import type { Problem, TestCase } from './types'

const t = (expected: unknown, ...args: unknown[]): TestCase => ({ args, expected })
const range = (n: number, f: (i: number) => number = (i) => i) => Array.from({ length: n }, (_, i) => f(i))
/** Same shuffle every time, so results are repeatable. */
const shuffled = (n: number) => range(n, (i) => (i * 7919) % n)

export const problems: Problem[] = [
  {
    slug: 'two-sum', title: 'Two Sum', difficulty: 'Easy', topic: 'Arrays & hashing',
    ask: 'You get a list of numbers `nums` and a number `target`. Two of the numbers add up to `target`. Return the positions of those two numbers.\n\nThere is always exactly one pair, and you can\'t use the same position twice. Either order is fine.',
    constraints: ['2 ≤ nums.length ≤ 10⁴', 'Values can be negative', 'Exactly one answer exists'],
    params: [['nums', 'int[]'], ['target', 'int']], returns: 'int[]', method: { python: 'twoSum', csharp: 'TwoSum' }, order: 'any', shown: 2,
    tests: () => [t([0, 1], [2, 7, 11, 15], 9), t([1, 2], [3, 2, 4], 6), t([0, 1], [3, 3], 6), t([2, 4], [-1, -2, -3, -4, -5], -8), t([0, 2], [-3, 4, 3, 90], 0), t([0, 3], [0, 4, 3, 0], 0), t([9998, 9999], range(10000, (i) => i * 2), 39994)],
    hints: ['For one number x, you know exactly which other number you need. What is it?', 'Checking "have I already seen that number?" should be instant. Which structure does that?', 'Walk once. At each x, look up target − x in a map of value → position, then add x.'],
    idea: 'Remember every number you have walked past, with its position. Each new number then only has to ask one question: has my partner already gone by?',
    complexity: 'O(n) time, O(n) space',
    solution: {
      python: `class Solution:
    def twoSum(self, nums: List[int], target: int) -> List[int]:
        seen = {}
        for i, num in enumerate(nums):
            need = target - num
            if need in seen:
                return [seen[need], i]
            seen[num] = i
        return []`,
      csharp: `public class Solution
{
    public int[] TwoSum(int[] nums, int target)
    {
        var seen = new Dictionary<int, int>();
        for (int i = 0; i < nums.Length; i++)
        {
            if (seen.TryGetValue(target - nums[i], out int j))
                return new[] { j, i };
            seen[nums[i]] = i;
        }
        return Array.Empty<int>();
    }
}`,
    },
  },
  {
    slug: 'contains-duplicate', title: 'Contains Duplicate', difficulty: 'Easy', topic: 'Arrays & hashing',
    ask: 'Given a list `nums`, return `true` if any value turns up more than once. Return `false` if every value is different.',
    constraints: ['1 ≤ nums.length ≤ 10⁵', 'Values can be negative'],
    params: [['nums', 'int[]']], returns: 'bool', method: { python: 'containsDuplicate', csharp: 'ContainsDuplicate' }, shown: 2,
    tests: () => [t(true, [1, 2, 3, 1]), t(false, [1, 2, 3, 4]), t(true, [1, 1, 1, 3, 3, 4, 3, 2, 4, 2]), t(false, [7]), t(true, [-1, 0, -1]), t(false, shuffled(30000)), t(true, [...shuffled(30000), 5])],
    hints: ['Comparing every pair works, but how many pairs is that for 100,000 numbers?', 'Which structure refuses to hold the same value twice?', 'Add each number to a set. If it is already there, you are done.'],
    idea: 'A set is a guest list. The first number to find its own name already on it is the duplicate.',
    complexity: 'O(n) time, O(n) space',
    solution: {
      python: `class Solution:
    def containsDuplicate(self, nums: List[int]) -> bool:
        seen = set()
        for num in nums:
            if num in seen:
                return True
            seen.add(num)
        return False`,
      csharp: `public class Solution
{
    public bool ContainsDuplicate(int[] nums)
    {
        var seen = new HashSet<int>();
        foreach (var num in nums)
        {
            if (!seen.Add(num)) return true;
        }
        return false;
    }
}`,
    },
  },
  {
    slug: 'valid-anagram', title: 'Valid Anagram', difficulty: 'Easy', topic: 'Arrays & hashing',
    ask: 'Given two strings `s` and `t`, return `true` if `t` uses exactly the same letters as `s`, the same number of times each, in any order.',
    constraints: ['1 ≤ s.length, t.length ≤ 5 × 10⁴', 'Lowercase English letters only'],
    params: [['s', 'string'], ['t', 'string']], returns: 'bool', method: { python: 'isAnagram', csharp: 'IsAnagram' }, shown: 2,
    tests: () => [t(true, 'listen', 'silent'), t(false, 'rat', 'car'), t(false, 'a', 'ab'), t(false, 'aacc', 'ccac'), t(true, 'z', 'z'), t(false, 'ab', 'a'), t(true, 'ab'.repeat(20000), 'a'.repeat(20000) + 'b'.repeat(20000))],
    hints: ['If the lengths differ you already know the answer.', 'Order doesn\'t matter, so what does?', 'Count up for each letter in s and down for each letter in t. Everything should land on zero.'],
    idea: 'Two words are anagrams when their letter counts match. Add letters from one, take away letters from the other, and never dip below zero.',
    complexity: 'O(n) time, O(1) space (26 letters)',
    solution: {
      python: `class Solution:
    def isAnagram(self, s: str, t: str) -> bool:
        if len(s) != len(t):
            return False
        count = defaultdict(int)
        for ch in s:
            count[ch] += 1
        for ch in t:
            count[ch] -= 1
            if count[ch] < 0:
                return False
        return True`,
      csharp: `public class Solution
{
    public bool IsAnagram(string s, string t)
    {
        if (s.Length != t.Length) return false;
        var count = new int[26];
        foreach (var ch in s) count[ch - 'a']++;
        foreach (var ch in t)
        {
            if (--count[ch - 'a'] < 0) return false;
        }
        return true;
    }
}`,
    },
  },
  {
    slug: 'group-anagrams', title: 'Group Anagrams', difficulty: 'Medium', topic: 'Arrays & hashing',
    ask: 'Given a list of words `strs`, put words that are anagrams of each other into the same group. Return the groups.\n\nThe groups, and the words inside them, can be in any order.',
    constraints: ['1 ≤ strs.length ≤ 10⁴', '0 ≤ word length ≤ 100', 'Lowercase English letters only'],
    params: [['strs', 'string[]']], returns: 'IList<IList<string>>', method: { python: 'groupAnagrams', csharp: 'GroupAnagrams' }, order: 'groups', shown: 2,
    tests: () => [t([['bat'], ['nat', 'tan'], ['ate', 'eat', 'tea']], ['eat', 'tea', 'tan', 'ate', 'nat', 'bat']), t([['a']], ['a']), t([['']], ['']), t([['', '']], ['', '']), t([['abb'], ['aab']], ['abb', 'aab']), t([['stop', 'pots', 'tops'], ['loop', 'pool']], ['stop', 'loop', 'pots', 'pool', 'tops'])],
    hints: ['You need a label that is the same for "eat", "tea" and "ate", and different for everything else.', 'What happens if you sort the letters of each word?', 'Map from label → list of words. The map\'s values are the answer.'],
    idea: 'Give every word a label that ignores letter order. Words with the same label drop into the same bucket.',
    complexity: 'O(n · k log k) time, O(n · k) space',
    solution: {
      python: `class Solution:
    def groupAnagrams(self, strs: List[str]) -> List[List[str]]:
        groups = defaultdict(list)
        for word in strs:
            key = "".join(sorted(word))
            groups[key].append(word)
        return list(groups.values())`,
      csharp: `public class Solution
{
    public IList<IList<string>> GroupAnagrams(string[] strs)
    {
        var groups = new Dictionary<string, IList<string>>();
        foreach (var word in strs)
        {
            var letters = word.ToCharArray();
            Array.Sort(letters);
            var key = new string(letters);
            if (!groups.ContainsKey(key)) groups[key] = new List<string>();
            groups[key].Add(word);
        }
        return groups.Values.ToList();
    }
}`,
    },
  },
  {
    slug: 'top-k-frequent-elements', title: 'Top K Frequent Elements', difficulty: 'Medium', topic: 'Heap & buckets',
    ask: 'Given a list `nums` and a number `k`, return the `k` values that appear most often.\n\nThe answer is always unique, and you can return it in any order.',
    constraints: ['1 ≤ nums.length ≤ 10⁵', '1 ≤ k ≤ number of different values', 'Aim for better than O(n log n)'],
    params: [['nums', 'int[]'], ['k', 'int']], returns: 'int[]', method: { python: 'topKFrequent', csharp: 'TopKFrequent' }, order: 'any', shown: 2,
    tests: () => [t([1, 2], [1, 1, 1, 2, 2, 3], 2), t([1], [1], 1), t([-1, 2], [4, 1, -1, 2, -1, 2, 3], 2), t([1, 2], [3, 0, 1, 1, 2, 2, 1, 2], 2), t([5, 6, 7], [5, 5, 5, 6, 6, 7, 7, 8], 3), t([7], [...range(10000), 7, 7], 1)],
    hints: ['Step one is counting. Step two is picking the biggest counts.', 'You could sort the counts, but how large can one count possibly be?', 'Make a bucket for every possible count, 0 to n. Drop each value in its bucket and read from the top.'],
    idea: 'No value can appear more than n times, so a count can be used as a shelf number. Put each value on its shelf, then collect from the highest shelf down.',
    complexity: 'O(n) time, O(n) space',
    solution: {
      python: `class Solution:
    def topKFrequent(self, nums: List[int], k: int) -> List[int]:
        count = Counter(nums)
        buckets = [[] for _ in range(len(nums) + 1)]
        for num, freq in count.items():
            buckets[freq].append(num)
        result = []
        for freq in range(len(nums), 0, -1):
            for num in buckets[freq]:
                result.append(num)
                if len(result) == k:
                    return result
        return result`,
      csharp: `public class Solution
{
    public int[] TopKFrequent(int[] nums, int k)
    {
        var count = new Dictionary<int, int>();
        foreach (var num in nums) count[num] = count.GetValueOrDefault(num) + 1;

        var buckets = new List<int>[nums.Length + 1];
        foreach (var (num, freq) in count) (buckets[freq] ??= new List<int>()).Add(num);

        var result = new List<int>();
        for (int freq = nums.Length; freq > 0 && result.Count < k; freq--)
        {
            if (buckets[freq] != null) result.AddRange(buckets[freq]);
        }
        return result.ToArray();
    }
}`,
    },
  },
  {
    slug: 'longest-consecutive-sequence', title: 'Longest Consecutive Sequence', difficulty: 'Medium', topic: 'Arrays & hashing',
    ask: 'Given an unsorted list `nums`, find the longest run of consecutive values, such as 4, 5, 6, 7. Return how long it is.\n\nThe values can be anywhere in the list. Aim for O(n), which rules out sorting.',
    constraints: ['0 ≤ nums.length ≤ 10⁵', 'Values can repeat and can be negative'],
    params: [['nums', 'int[]']], returns: 'int', method: { python: 'longestConsecutive', csharp: 'LongestConsecutive' }, shown: 2,
    tests: () => [t(4, [100, 4, 200, 1, 3, 2]), t(9, [0, 3, 7, 2, 5, 8, 4, 6, 0, 1]), t(0, []), t(3, [1, 0, 1, 2]), t(1, [9]), t(4, [-2, -1, 0, 1, 50]), t(30000, shuffled(30000))],
    hints: ['With a set, "is x + 1 here?" is instant.', 'Counting up from every number repeats work. Which numbers are worth starting from?', 'Only start at x when x − 1 is missing. That is the left end of a run.'],
    idea: 'Every run has exactly one start: a number whose left neighbour is missing. Count upwards only from starts, and each number is visited once.',
    complexity: 'O(n) time, O(n) space',
    solution: {
      python: `class Solution:
    def longestConsecutive(self, nums: List[int]) -> int:
        values = set(nums)
        best = 0
        for num in values:
            if num - 1 in values:
                continue
            length = 1
            while num + length in values:
                length += 1
            best = max(best, length)
        return best`,
      csharp: `public class Solution
{
    public int LongestConsecutive(int[] nums)
    {
        var values = new HashSet<int>(nums);
        int best = 0;
        foreach (var num in values)
        {
            if (values.Contains(num - 1)) continue;
            int length = 1;
            while (values.Contains(num + length)) length++;
            best = Math.Max(best, length);
        }
        return best;
    }
}`,
    },
  },
  {
    slug: 'valid-palindrome', title: 'Valid Palindrome', difficulty: 'Easy', topic: 'Two pointers',
    ask: 'Given a string `s`, ignore everything except letters and digits, and ignore upper and lower case. Return `true` if what is left reads the same forwards and backwards.\n\nAn empty result counts as a palindrome.',
    constraints: ['1 ≤ s.length ≤ 2 × 10⁵', 'Printable ASCII characters'],
    params: [['s', 'string']], returns: 'bool', method: { python: 'isPalindrome', csharp: 'IsPalindrome' }, shown: 2,
    tests: () => [t(true, 'Never odd, or even!'), t(false, 'race a car'), t(true, ' '), t(false, '0P'), t(true, 'a.'), t(false, 'ab'), t(true, 'Was it a car or a cat I saw?'), t(true, 'ab,'.repeat(10000) + 'a')],
    hints: ['You could clean the string and reverse it. Can you do it without a second string?', 'Put one finger at each end and walk inwards.', 'Skip characters that aren\'t letters or digits before comparing. Mind the loop bounds while skipping.'],
    idea: 'One pointer at each end, both walking inwards. Skip the punctuation, compare the rest, stop at the first mismatch.',
    complexity: 'O(n) time, O(1) space',
    solution: {
      python: `class Solution:
    def isPalindrome(self, s: str) -> bool:
        left, right = 0, len(s) - 1
        while left < right:
            if not s[left].isalnum():
                left += 1
            elif not s[right].isalnum():
                right -= 1
            elif s[left].lower() != s[right].lower():
                return False
            else:
                left += 1
                right -= 1
        return True`,
      csharp: `public class Solution
{
    public bool IsPalindrome(string s)
    {
        int left = 0, right = s.Length - 1;
        while (left < right)
        {
            if (!char.IsLetterOrDigit(s[left])) left++;
            else if (!char.IsLetterOrDigit(s[right])) right--;
            else if (char.ToLower(s[left]) != char.ToLower(s[right])) return false;
            else { left++; right--; }
        }
        return true;
    }
}`,
    },
  },
  {
    slug: 'two-sum-ii', title: 'Two Sum II', difficulty: 'Medium', topic: 'Two pointers',
    ask: 'Given `numbers`, a list that is already sorted from small to large, find the two values that add up to `target`.\n\nReturn their positions counting from 1, smaller position first. Use only constant extra space.',
    constraints: ['2 ≤ numbers.length ≤ 3 × 10⁴', 'Sorted, and may hold repeats', 'Exactly one answer exists'],
    params: [['numbers', 'int[]'], ['target', 'int']], returns: 'int[]', method: { python: 'twoSum', csharp: 'TwoSum' }, shown: 2,
    tests: () => [t([1, 2], [2, 7, 11, 15], 9), t([1, 3], [2, 3, 4], 6), t([1, 2], [-1, 0], -1), t([4, 5], [1, 2, 3, 4, 4, 9, 56, 90], 8), t([2, 3], [-10, -5, -3, 40], -8), t([14999, 15000], range(15000), 29997)],
    hints: ['The list is sorted. What does that tell you when a sum comes out too big?', 'Start with the smallest and the largest value.', 'Sum too small → move the left pointer up. Too big → move the right pointer down.'],
    idea: 'Squeeze from both ends. A sum that is too big can only be fixed by lowering the right side; one that is too small, by raising the left.',
    complexity: 'O(n) time, O(1) space',
    solution: {
      python: `class Solution:
    def twoSum(self, numbers: List[int], target: int) -> List[int]:
        left, right = 0, len(numbers) - 1
        while left < right:
            total = numbers[left] + numbers[right]
            if total == target:
                return [left + 1, right + 1]
            if total < target:
                left += 1
            else:
                right -= 1
        return []`,
      csharp: `public class Solution
{
    public int[] TwoSum(int[] numbers, int target)
    {
        int left = 0, right = numbers.Length - 1;
        while (left < right)
        {
            int total = numbers[left] + numbers[right];
            if (total == target) return new[] { left + 1, right + 1 };
            if (total < target) left++;
            else right--;
        }
        return Array.Empty<int>();
    }
}`,
    },
  },
  {
    slug: 'best-time-to-buy-and-sell-stock', title: 'Best Time to Buy and Sell Stock', difficulty: 'Easy', topic: 'Sliding window',
    ask: '`prices[i]` is the price of a stock on day `i`. Buy on one day and sell on a later day. Return the largest profit you can make, or `0` if no trade makes money.',
    constraints: ['1 ≤ prices.length ≤ 10⁵', '0 ≤ price ≤ 10⁴', 'You must buy before you sell'],
    params: [['prices', 'int[]']], returns: 'int', method: { python: 'maxProfit', csharp: 'MaxProfit' }, shown: 2,
    tests: () => [t(5, [7, 1, 5, 3, 6, 4]), t(0, [7, 6, 4, 3, 1]), t(0, [5]), t(5, [3, 8, 1, 5]), t(9, [2, 11, 1, 4]), t(0, [2, 2, 2]), t(9999, range(10000))],
    hints: ['If you had to sell today, which day would you want to have bought on?', 'You only need one fact about the past: the lowest price so far.', 'At each day: profit = price − lowest so far. Keep the best.'],
    idea: 'Walk through the days carrying the cheapest price seen. Each day asks, "what if I sold right now?"',
    complexity: 'O(n) time, O(1) space',
    solution: {
      python: `class Solution:
    def maxProfit(self, prices: List[int]) -> int:
        low = prices[0]
        best = 0
        for price in prices:
            low = min(low, price)
            best = max(best, price - low)
        return best`,
      csharp: `public class Solution
{
    public int MaxProfit(int[] prices)
    {
        int low = prices[0], best = 0;
        foreach (var price in prices)
        {
            low = Math.Min(low, price);
            best = Math.Max(best, price - low);
        }
        return best;
    }
}`,
    },
  },
  {
    slug: 'longest-substring-without-repeating-characters', title: 'Longest Substring Without Repeating Characters', difficulty: 'Medium', topic: 'Sliding window',
    ask: 'Given a string `s`, find the longest stretch of neighbouring characters with no character repeated. Return its length.',
    constraints: ['0 ≤ s.length ≤ 5 × 10⁴', 'Letters, digits, symbols and spaces'],
    params: [['s', 'string']], returns: 'int', method: { python: 'lengthOfLongestSubstring', csharp: 'LengthOfLongestSubstring' }, shown: 2,
    tests: () => [t(3, 'abcabcbb'), t(3, 'pwwkew'), t(1, 'bbbbb'), t(0, ''), t(1, ' '), t(2, 'abba'), t(3, 'dvdf'), t(26, 'abcdefghijklmnopqrstuvwxyz'.repeat(500))],
    hints: ['Keep a window that never holds a repeat. What do you do when the next character breaks that?', 'Move the left edge until the window is clean again.', 'Shortcut: store the last position of each character and jump left straight past it. Never move left backwards ("abba").'],
    idea: 'Stretch a window to the right. When a repeat arrives, pull the left edge past the earlier copy. The widest clean window wins.',
    complexity: 'O(n) time, O(distinct characters) space',
    solution: {
      python: `class Solution:
    def lengthOfLongestSubstring(self, s: str) -> int:
        last = {}
        left = best = 0
        for right, ch in enumerate(s):
            if last.get(ch, -1) >= left:
                left = last[ch] + 1
            last[ch] = right
            best = max(best, right - left + 1)
        return best`,
      csharp: `public class Solution
{
    public int LengthOfLongestSubstring(string s)
    {
        var last = new Dictionary<char, int>();
        int left = 0, best = 0;
        for (int right = 0; right < s.Length; right++)
        {
            if (last.TryGetValue(s[right], out int seen) && seen >= left) left = seen + 1;
            last[s[right]] = right;
            best = Math.Max(best, right - left + 1);
        }
        return best;
    }
}`,
    },
  },
  {
    slug: 'longest-repeating-character-replacement', title: 'Longest Repeating Character Replacement', difficulty: 'Medium', topic: 'Sliding window',
    ask: 'Given a string `s` of capital letters and a number `k`, you may change up to `k` characters to any other capital letter.\n\nReturn the length of the longest stretch you can make where every letter is the same.',
    constraints: ['1 ≤ s.length ≤ 10⁵', '0 ≤ k ≤ s.length', 'Capital letters only'],
    params: [['s', 'string'], ['k', 'int']], returns: 'int', method: { python: 'characterReplacement', csharp: 'CharacterReplacement' }, shown: 2,
    tests: () => [t(4, 'ABAB', 2), t(4, 'AABABBA', 1), t(1, 'A', 0), t(4, 'AAAA', 2), t(2, 'ABCDE', 1), t(4, 'ABBB', 2), t(20001, 'AB'.repeat(20000), 10000)],
    hints: ['For one window, how many letters must change? You would keep the most common letter.', 'Changes needed = window length − count of the most common letter.', 'Grow to the right. When changes needed goes over k, slide the left edge by one.'],
    idea: 'In any window, keep the most common letter and repaint the rest. The window is legal while the repaint count is at most k.',
    complexity: 'O(n) time, O(1) space (26 letters)',
    solution: {
      python: `class Solution:
    def characterReplacement(self, s: str, k: int) -> int:
        count = defaultdict(int)
        left = most = best = 0
        for right, ch in enumerate(s):
            count[ch] += 1
            most = max(most, count[ch])
            while right - left + 1 - most > k:
                count[s[left]] -= 1
                left += 1
            best = max(best, right - left + 1)
        return best`,
      csharp: `public class Solution
{
    public int CharacterReplacement(string s, int k)
    {
        var count = new int[26];
        int left = 0, most = 0, best = 0;
        for (int right = 0; right < s.Length; right++)
        {
            most = Math.Max(most, ++count[s[right] - 'A']);
            while (right - left + 1 - most > k)
            {
                count[s[left] - 'A']--;
                left++;
            }
            best = Math.Max(best, right - left + 1);
        }
        return best;
    }
}`,
    },
  },
  {
    slug: 'koko-eating-bananas', title: 'Koko Eating Bananas', difficulty: 'Medium', topic: 'Binary search',
    ask: 'Koko has several `piles` of bananas and `h` hours until the guards return. She picks one eating speed, in bananas per hour.\n\nEach hour she chooses one pile and eats up to that many. If the pile runs out early, she waits for the next hour. Return the slowest speed that finishes everything within `h` hours.',
    constraints: ['1 ≤ piles.length ≤ 10⁴', 'piles.length ≤ h ≤ 10⁹', '1 ≤ pile ≤ 10⁹'],
    params: [['piles', 'int[]'], ['h', 'int']], returns: 'int', method: { python: 'minEatingSpeed', csharp: 'MinEatingSpeed' }, shown: 2,
    tests: () => [t(4, [3, 6, 7, 11], 8), t(30, [30, 11, 23, 4, 20], 5), t(23, [30, 11, 23, 4, 20], 6), t(1, [1], 1), t(500000000, [1000000000], 2), t(3, [805306368, 805306368, 805306368], 1000000000), t(1, [1, 1, 1, 1], 9)],
    hints: ['For a given speed you can work out the hours needed: round up pile ÷ speed, for each pile.', 'If speed 5 is enough, is 6? If 5 isn\'t, is 4?', 'Speeds go "too slow … too slow, fast enough … fast enough". Binary search for the switch. Watch for overflow when adding up hours in C#.'],
    idea: 'You aren\'t searching the piles, you are searching the possible speeds. They split into "too slow" and "fast enough", so halve the range until you hit the border.',
    complexity: 'O(n log(max pile)) time, O(1) space',
    solution: {
      python: `class Solution:
    def minEatingSpeed(self, piles: List[int], h: int) -> int:
        low, high = 1, max(piles)
        while low < high:
            mid = (low + high) // 2
            hours = sum((pile + mid - 1) // mid for pile in piles)
            if hours <= h:
                high = mid
            else:
                low = mid + 1
        return low`,
      csharp: `public class Solution
{
    public int MinEatingSpeed(int[] piles, int h)
    {
        int low = 1, high = piles.Max();
        while (low < high)
        {
            int mid = low + (high - low) / 2;
            long hours = 0;
            foreach (var pile in piles) hours += ((long)pile + mid - 1) / mid;
            if (hours <= h) high = mid;
            else low = mid + 1;
        }
        return low;
    }
}`,
    },
  },
  {
    slug: 'reverse-linked-list', title: 'Reverse Linked List', difficulty: 'Easy', topic: 'Linked list',
    ask: 'You get `head`, the first node of a singly linked list. Turn the list around so every arrow points the other way, and return the new first node.\n\nIn the examples a list is written as an array, first node first.',
    constraints: ['0 ≤ number of nodes ≤ 5000', 'Try it with a loop, then with recursion'],
    params: [['head', 'ListNode']], returns: 'ListNode', method: { python: 'reverseList', csharp: 'ReverseList' }, shown: 2,
    tests: (deep = 1000) => [t([5, 4, 3, 2, 1], [1, 2, 3, 4, 5]), t([2, 1], [1, 2]), t([], []), t([7], [7]), t([3, 3, -1], [-1, 3, 3]), t(range(deep, (i) => deep - 1 - i), range(deep))],
    hints: ['Each node only knows what comes after it. What must you save before changing its arrow?', 'Carry two names as you walk: the node you are on, and the one behind it.', 'Save next, point back to prev, step both forward. At the end, prev is the new head.'],
    idea: 'Walk the list turning one arrow at a time. Hold on to the next node before you turn, or the rest of the list floats away.',
    complexity: 'O(n) time, O(1) space',
    solution: {
      python: `class Solution:
    def reverseList(self, head: Optional[ListNode]) -> Optional[ListNode]:
        prev = None
        node = head
        while node:
            next_node = node.next
            node.next = prev
            prev = node
            node = next_node
        return prev`,
      csharp: `public class Solution
{
    public ListNode ReverseList(ListNode head)
    {
        ListNode prev = null;
        var node = head;
        while (node != null)
        {
            var next = node.next;
            node.next = prev;
            prev = node;
            node = next;
        }
        return prev;
    }
}`,
    },
  },
  {
    slug: 'invert-binary-tree', title: 'Invert Binary Tree', difficulty: 'Easy', topic: 'Trees',
    ask: 'Given the `root` of a binary tree, flip it left to right, as if you were looking at it in a mirror. Return the root.\n\nTrees are written level by level, with `null` where a child is missing.',
    constraints: ['0 ≤ number of nodes ≤ 100'],
    params: [['root', 'TreeNode']], returns: 'TreeNode', method: { python: 'invertTree', csharp: 'InvertTree' }, shown: 2,
    tests: () => [t([4, 7, 2, 9, 6, 3, 1], [4, 2, 7, 1, 3, 6, 9]), t([2, 3, 1], [2, 1, 3]), t([], []), t([1, null, 2], [1, 2]), t([1, 3, 2, null, null, null, 4], [1, 2, 3, 4])],
    hints: ['What has to happen at a single node?', 'After swapping a node\'s two children, what is left to do?', 'Swap, then do the same to each child. An empty spot is the stopping point.'],
    idea: 'Swap the two children at every node. Do it at the root, then let each child do the same for its own small tree.',
    complexity: 'O(n) time, O(height) space',
    solution: {
      python: `class Solution:
    def invertTree(self, root: Optional[TreeNode]) -> Optional[TreeNode]:
        if not root:
            return None
        root.left, root.right = self.invertTree(root.right), self.invertTree(root.left)
        return root`,
      csharp: `public class Solution
{
    public TreeNode InvertTree(TreeNode root)
    {
        if (root == null) return null;
        (root.left, root.right) = (InvertTree(root.right), InvertTree(root.left));
        return root;
    }
}`,
    },
  },
  {
    slug: 'maximum-depth-of-binary-tree', title: 'Maximum Depth of Binary Tree', difficulty: 'Easy', topic: 'Trees',
    ask: 'Given the `root` of a binary tree, return how many levels it has: the number of nodes on the longest path from the root down to a leaf.',
    constraints: ['0 ≤ number of nodes ≤ 10⁴'],
    params: [['root', 'TreeNode']], returns: 'int', method: { python: 'maxDepth', csharp: 'MaxDepth' }, shown: 2,
    tests: () => [t(3, [3, 9, 20, null, null, 15, 7]), t(2, [1, null, 2]), t(0, []), t(1, [0]), t(4, [1, 2, 3, 4, null, null, null, 5]), t(12, range(4095))],
    hints: ['If someone told you the depth of the left side and of the right side, what would the answer be?', 'An empty tree has depth 0.', 'depth(node) = 1 + the larger of depth(left) and depth(right).'],
    idea: 'Ask each child how deep it goes, take the larger answer, add one for yourself.',
    complexity: 'O(n) time, O(height) space',
    solution: {
      python: `class Solution:
    def maxDepth(self, root: Optional[TreeNode]) -> int:
        if not root:
            return 0
        return 1 + max(self.maxDepth(root.left), self.maxDepth(root.right))`,
      csharp: `public class Solution
{
    public int MaxDepth(TreeNode root)
    {
        if (root == null) return 0;
        return 1 + Math.Max(MaxDepth(root.left), MaxDepth(root.right));
    }
}`,
    },
  },
  {
    slug: 'diameter-of-binary-tree', title: 'Diameter of Binary Tree', difficulty: 'Easy', topic: 'Trees',
    ask: 'Given the `root` of a binary tree, return the length of the longest path between any two nodes, counted in edges.\n\nThe path may or may not go through the root.',
    constraints: ['1 ≤ number of nodes ≤ 10⁴'],
    params: [['root', 'TreeNode']], returns: 'int', method: { python: 'diameterOfBinaryTree', csharp: 'DiameterOfBinaryTree' }, shown: 2,
    tests: () => [t(3, [1, 2, 3, 4, 5]), t(1, [1, 2]), t(0, [1]), t(4, [1, 2, null, 3, 4, 5, null, null, 6]), t(6, [1, 2, null, 3, 4, 5, null, null, 6, 7, null, null, 8]), t(22, range(4095))],
    hints: ['Every path has one highest node, where it turns. How long is the longest path that turns at a given node?', 'It is the depth of the left side plus the depth of the right side.', 'Compute depths from the bottom up, and update a running best at every node.'],
    idea: 'Measure depth as usual, but at each node also ask: what if the longest path bends right here? That length is left depth plus right depth.',
    complexity: 'O(n) time, O(height) space',
    solution: {
      python: `class Solution:
    def diameterOfBinaryTree(self, root: Optional[TreeNode]) -> int:
        best = 0

        def depth(node):
            nonlocal best
            if not node:
                return 0
            left, right = depth(node.left), depth(node.right)
            best = max(best, left + right)
            return 1 + max(left, right)

        depth(root)
        return best`,
      python2: `class Solution(object):
    def diameterOfBinaryTree(self, root):
        best = [0]  # a list, because Python 2 has no nonlocal

        def depth(node):
            if not node:
                return 0
            left, right = depth(node.left), depth(node.right)
            best[0] = max(best[0], left + right)
            return 1 + max(left, right)

        depth(root)
        return best[0]`,
      csharp: `public class Solution
{
    private int best;

    public int DiameterOfBinaryTree(TreeNode root)
    {
        Depth(root);
        return best;
    }

    private int Depth(TreeNode node)
    {
        if (node == null) return 0;
        int left = Depth(node.left), right = Depth(node.right);
        best = Math.Max(best, left + right);
        return 1 + Math.Max(left, right);
    }
}`,
    },
  },
  {
    slug: 'number-of-islands', title: 'Number of Islands', difficulty: 'Medium', topic: 'Graphs',
    ask: 'You get a `grid` where `"1"` is land and `"0"` is water. Land squares that touch up, down, left or right belong to the same island. Diagonals don\'t count.\n\nReturn how many islands there are.',
    constraints: ['1 ≤ rows, columns ≤ 300', 'Cells are the characters "0" and "1", not numbers'],
    params: [['grid', 'char[][]']], returns: 'int', method: { python: 'numIslands', csharp: 'NumIslands' }, shown: 2,
    tests: () => {
      const g = (...rows: string[]) => rows.map((r) => [...r])
      return [t(1, g('11110', '11010', '11000', '00000')), t(3, g('11000', '11000', '00100', '00011')), t(0, g('0')), t(1, g('1')), t(5, g('101', '010', '101')), t(1, g('111', '101', '111')), t(800, range(40).map((r) => [...range(40)].map((c) => ((r + c) % 2 ? '0' : '1'))))]
    },
    hints: ['Scan the grid. When you step on land you haven\'t visited, you have found a new island.', 'How do you avoid counting that island again?', 'Flood it: visit every land square you can reach and mark it, by DFS or BFS.'],
    idea: 'Scan square by square. The first time you touch an island, count it and flood the whole thing so you never count it twice.',
    complexity: 'O(rows · columns) time and space',
    solution: {
      python: `class Solution:
    def numIslands(self, grid: List[List[str]]) -> int:
        rows, cols = len(grid), len(grid[0])
        count = 0
        for r in range(rows):
            for c in range(cols):
                if grid[r][c] != "1":
                    continue
                count += 1
                grid[r][c] = "0"
                stack = [(r, c)]
                while stack:
                    y, x = stack.pop()
                    for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                        if 0 <= ny < rows and 0 <= nx < cols and grid[ny][nx] == "1":
                            grid[ny][nx] = "0"
                            stack.append((ny, nx))
        return count`,
      csharp: `public class Solution
{
    public int NumIslands(char[][] grid)
    {
        int count = 0;
        for (int r = 0; r < grid.Length; r++)
        {
            for (int c = 0; c < grid[0].Length; c++)
            {
                if (grid[r][c] != '1') continue;
                count++;
                Flood(grid, r, c);
            }
        }
        return count;
    }

    private void Flood(char[][] grid, int r, int c)
    {
        if (r < 0 || c < 0 || r >= grid.Length || c >= grid[0].Length || grid[r][c] != '1') return;
        grid[r][c] = '0';
        Flood(grid, r + 1, c);
        Flood(grid, r - 1, c);
        Flood(grid, r, c + 1);
        Flood(grid, r, c - 1);
    }
}`,
    },
  },
  {
    slug: 'climbing-stairs', title: 'Climbing Stairs', difficulty: 'Easy', topic: 'Dynamic programming',
    ask: 'A staircase has `n` steps. Each move takes you up 1 or 2 steps. Return how many different ways there are to reach the top.',
    constraints: ['1 ≤ n ≤ 45'],
    params: [['n', 'int']], returns: 'int', method: { python: 'climbStairs', csharp: 'ClimbStairs' }, shown: 2,
    tests: () => [t(2, 2), t(3, 3), t(1, 1), t(8, 5), t(89, 10), t(1836311903, 45)],
    hints: ['Which steps could you have been standing on just before the last move?', 'ways(n) = ways(n − 1) + ways(n − 2).', 'Plain recursion repeats itself a lot at n = 45. Build up from the bottom, keeping only the last two values.'],
    idea: 'You reach a step from one below or two below, so its number of ways is the sum of those two. Start at the bottom and add upwards.',
    complexity: 'O(n) time, O(1) space',
    solution: {
      python: `class Solution:
    def climbStairs(self, n: int) -> int:
        prev, ways = 1, 1
        for _ in range(n - 1):
            prev, ways = ways, prev + ways
        return ways`,
      csharp: `public class Solution
{
    public int ClimbStairs(int n)
    {
        int prev = 1, ways = 1;
        for (int i = 2; i <= n; i++) (prev, ways) = (ways, prev + ways);
        return ways;
    }
}`,
    },
  },
  {
    slug: 'course-schedule', title: 'Course Schedule', difficulty: 'Medium', topic: 'Graphs',
    ask: 'There are `numCourses` courses, numbered from 0. Each pair `[a, b]` in `prerequisites` means you must finish `b` before you can take `a`.\n\nReturn `true` if there is an order that lets you finish every course.',
    constraints: ['1 ≤ numCourses ≤ 2000', '0 ≤ prerequisites.length ≤ 5000', 'All pairs are different'],
    params: [['numCourses', 'int'], ['prerequisites', 'int[][]']], returns: 'bool', method: { python: 'canFinish', csharp: 'CanFinish' }, shown: 3,
    tests: (deep = 2000) => [t(true, 2, [[1, 0]]), t(false, 2, [[1, 0], [0, 1]]), t(true, 5, [[1, 0], [2, 0], [3, 1], [3, 2], [4, 3]]), t(true, 1, []), t(false, 4, [[1, 0], [2, 1], [3, 2], [1, 3]]), t(true, 3, [[0, 1], [0, 2], [1, 2]]), t(true, deep, range(deep - 1).map((i) => [i, i + 1]))],
    hints: ['Draw an arrow from each prerequisite to its course. What shape makes it impossible?', 'It is impossible exactly when there is a loop.', 'Keep taking courses with nothing left to wait for. If you get stuck before the end, there is a loop.'],
    idea: 'Take any course that isn\'t waiting on anything, cross it off, and see what that unlocks. If courses remain and none is free, they are waiting on each other.',
    complexity: 'O(courses + pairs) time and space',
    solution: {
      python: `class Solution:
    def canFinish(self, numCourses: int, prerequisites: List[List[int]]) -> bool:
        unlocks = defaultdict(list)
        waiting = [0] * numCourses
        for course, pre in prerequisites:
            unlocks[pre].append(course)
            waiting[course] += 1
        ready = deque(c for c in range(numCourses) if waiting[c] == 0)
        taken = 0
        while ready:
            done = ready.popleft()
            taken += 1
            for course in unlocks[done]:
                waiting[course] -= 1
                if waiting[course] == 0:
                    ready.append(course)
        return taken == numCourses`,
      csharp: `public class Solution
{
    public bool CanFinish(int numCourses, int[][] prerequisites)
    {
        var unlocks = new List<int>[numCourses];
        for (int i = 0; i < numCourses; i++) unlocks[i] = new List<int>();
        var waiting = new int[numCourses];
        foreach (var pair in prerequisites)
        {
            unlocks[pair[1]].Add(pair[0]);
            waiting[pair[0]]++;
        }

        var ready = new Queue<int>();
        for (int c = 0; c < numCourses; c++) if (waiting[c] == 0) ready.Enqueue(c);
        int taken = 0;
        while (ready.Count > 0)
        {
            int done = ready.Dequeue();
            taken++;
            foreach (var course in unlocks[done])
            {
                if (--waiting[course] == 0) ready.Enqueue(course);
            }
        }
        return taken == numCourses;
    }
}`,
    },
  },
  {
    slug: 'coin-change', title: 'Coin Change', difficulty: 'Medium', topic: 'Dynamic programming',
    ask: 'You have an unlimited supply of each coin in `coins`. Return the fewest coins that add up to exactly `amount`.\n\nReturn `-1` if it can\'t be done. An amount of 0 needs 0 coins.',
    constraints: ['1 ≤ coins.length ≤ 12', '0 ≤ amount ≤ 10⁴'],
    params: [['coins', 'int[]'], ['amount', 'int']], returns: 'int', method: { python: 'coinChange', csharp: 'CoinChange' }, shown: 2,
    tests: () => [t(3, [1, 2, 5], 11), t(2, [1, 3, 4], 6), t(-1, [2], 3), t(0, [1], 0), t(20, [186, 419, 83, 408], 6249), t(20, [1, 2, 5], 100), t(-1, [5, 10], 7)],
    hints: ['Always taking the biggest coin fails. Try coins 1, 3, 4 and amount 6.', 'If the last coin you add is c, how many coins did you need before it?', 'fewest(a) = 1 + the smallest fewest(a − c) over all coins c. Fill a table from 0 up to amount.'],
    idea: 'Solve every smaller amount first. For each amount, try each coin as the last one and add 1 to the best answer for what remains.',
    complexity: 'O(amount · coins) time, O(amount) space',
    solution: {
      python: `class Solution:
    def coinChange(self, coins: List[int], amount: int) -> int:
        fewest = [0] + [float("inf")] * amount
        for total in range(1, amount + 1):
            for coin in coins:
                if coin <= total:
                    fewest[total] = min(fewest[total], fewest[total - coin] + 1)
        return fewest[amount] if fewest[amount] != float("inf") else -1`,
      csharp: `public class Solution
{
    public int CoinChange(int[] coins, int amount)
    {
        var fewest = new int[amount + 1];
        Array.Fill(fewest, amount + 1);
        fewest[0] = 0;
        for (int total = 1; total <= amount; total++)
        {
            foreach (var coin in coins)
            {
                if (coin <= total) fewest[total] = Math.Min(fewest[total], fewest[total - coin] + 1);
            }
        }
        return fewest[amount] > amount ? -1 : fewest[amount];
    }
}`,
    },
  },
  {
    slug: 'subsets', title: 'Subsets', difficulty: 'Medium', topic: 'Backtracking',
    ask: 'Given a list `nums` of different numbers, return every possible subset, including the empty one and the full list.\n\nNo subset may appear twice. Any order is fine.',
    constraints: ['1 ≤ nums.length ≤ 10', 'All numbers are different'],
    params: [['nums', 'int[]']], returns: 'IList<IList<int>>', method: { python: 'subsets', csharp: 'Subsets' }, order: 'groups', shown: 2,
    tests: () => {
      const all = (n: number[]) => range(1 << n.length).map((m) => n.filter((_, i) => m & (1 << i)))
      return [[1, 2, 3], [0], [4, 9], [-1, 5, 2, 8], range(10)].map((n) => t(all(n), n))
    },
    hints: ['Each number is either in or out. How many combinations is that?', 'Decide on one number at a time, then move on to the next.', 'Add the number, recurse, take it back out, recurse again. Save a copy of the path, not the path itself.'],
    idea: 'Stand in front of each number and choose: take it or leave it. Follow both choices and every road ends at a different subset.',
    complexity: 'O(n · 2ⁿ) time, O(n) space besides the answer',
    solution: {
      python: `class Solution:
    def subsets(self, nums: List[int]) -> List[List[int]]:
        result, path = [], []

        def choose(i):
            if i == len(nums):
                result.append(path[:])
                return
            path.append(nums[i])
            choose(i + 1)
            path.pop()
            choose(i + 1)

        choose(0)
        return result`,
      csharp: `public class Solution
{
    public IList<IList<int>> Subsets(int[] nums)
    {
        var result = new List<IList<int>>();
        var path = new List<int>();

        void Choose(int i)
        {
            if (i == nums.Length)
            {
                result.Add(new List<int>(path));
                return;
            }
            path.Add(nums[i]);
            Choose(i + 1);
            path.RemoveAt(path.Count - 1);
            Choose(i + 1);
        }

        Choose(0);
        return result;
    }
}`,
    },
  },
  {
    slug: 'merge-intervals', title: 'Merge Intervals', difficulty: 'Medium', topic: 'Intervals',
    ask: 'Each entry of `intervals` is `[start, end]`. Join all intervals that overlap, and return the ones that remain, covering the same ground.\n\nIntervals that only touch, like `[1, 4]` and `[4, 5]`, count as overlapping. Any order is fine.',
    constraints: ['1 ≤ intervals.length ≤ 10⁴', 'start ≤ end', 'The input may be unsorted'],
    params: [['intervals', 'int[][]']], returns: 'int[][]', method: { python: 'merge', csharp: 'Merge' }, order: 'any', shown: 3,
    tests: () => [t([[1, 6], [8, 10], [15, 18]], [[1, 3], [2, 6], [8, 10], [15, 18]]), t([[1, 5]], [[1, 4], [4, 5]]), t([[1, 9], [11, 13]], [[11, 13], [1, 9], [3, 5]]), t([[0, 0]], [[0, 0]]), t([[0, 4]], [[1, 4], [0, 4]]), t([[1, 10]], [[2, 3], [4, 5], [6, 7], [8, 9], [1, 10]]), t([[0, 5000]], range(5000).map((i) => [i, i + 1]))],
    hints: ['What order would make overlaps sit next to each other?', 'Sort by start. Then each interval only has to be compared with the last one you kept.', 'Overlap when start ≤ last end. The new end is the larger of the two; one can sit inside the other.'],
    idea: 'Line the intervals up by start time. Each one either stretches the block you are building or begins a new one.',
    complexity: 'O(n log n) time, O(n) space',
    solution: {
      python: `class Solution:
    def merge(self, intervals: List[List[int]]) -> List[List[int]]:
        intervals.sort()
        merged = []
        for start, end in intervals:
            if merged and start <= merged[-1][1]:
                merged[-1][1] = max(merged[-1][1], end)
            else:
                merged.append([start, end])
        return merged`,
      csharp: `public class Solution
{
    public int[][] Merge(int[][] intervals)
    {
        Array.Sort(intervals, (a, b) => a[0].CompareTo(b[0]));
        var merged = new List<int[]>();
        foreach (var interval in intervals)
        {
            if (merged.Count > 0 && interval[0] <= merged[^1][1])
                merged[^1][1] = Math.Max(merged[^1][1], interval[1]);
            else
                merged.Add(interval);
        }
        return merged.ToArray();
    }
}`,
    },
  },
  {
    slug: 'daily-temperatures', title: 'Daily Temperatures', difficulty: 'Medium', topic: 'Stack',
    ask: '`temperatures[i]` is the temperature on day `i`. For each day, return how many days you must wait for a warmer one. Use `0` if no warmer day ever comes.',
    constraints: ['1 ≤ temperatures.length ≤ 10⁵', 'Equal is not warmer'],
    params: [['temperatures', 'int[]']], returns: 'int[]', method: { python: 'dailyTemperatures', csharp: 'DailyTemperatures' }, shown: 2,
    tests: () => [t([1, 1, 4, 2, 1, 1, 0, 0], [73, 74, 75, 71, 69, 72, 76, 73]), t([1, 1, 1, 0], [30, 40, 50, 60]), t([0], [50]), t([0, 0, 0], [60, 50, 40]), t([0, 0], [55, 55]), t(range(30000, () => 0), range(30000, (i) => 30000 - i))],
    hints: ['Looking ahead from each day repeats the same walk. Flip it: which earlier days does today answer?', 'Days still waiting are always in falling temperature order. Why?', 'Keep waiting days on a stack. While today is warmer than the top, pop it: its wait is today − that day.'],
    idea: 'Days without an answer wait on a stack, coldest on top. Each warm day pops everyone it can answer, then joins the stack itself.',
    complexity: 'O(n) time, O(n) space',
    solution: {
      python: `class Solution:
    def dailyTemperatures(self, temperatures: List[int]) -> List[int]:
        wait = [0] * len(temperatures)
        stack = []
        for day, temp in enumerate(temperatures):
            while stack and temperatures[stack[-1]] < temp:
                earlier = stack.pop()
                wait[earlier] = day - earlier
            stack.append(day)
        return wait`,
      csharp: `public class Solution
{
    public int[] DailyTemperatures(int[] temperatures)
    {
        var wait = new int[temperatures.Length];
        var stack = new Stack<int>();
        for (int day = 0; day < temperatures.Length; day++)
        {
            while (stack.Count > 0 && temperatures[stack.Peek()] < temperatures[day])
            {
                int earlier = stack.Pop();
                wait[earlier] = day - earlier;
            }
            stack.Push(day);
        }
        return wait;
    }
}`,
    },
  },
  {
    slug: 'redundant-connection', title: 'Redundant Connection', difficulty: 'Medium', topic: 'Graphs',
    ask: 'A tree with nodes numbered 1 to n had one extra edge added, which made a loop. You get all the `edges`, in the order they were added.\n\nReturn the edge that can be removed to turn it back into a tree. If several would work, return the one that comes last in the list.',
    constraints: ['3 ≤ n ≤ 1000', 'edges.length = n', 'The graph is connected, with no repeated edges'],
    params: [['edges', 'int[][]']], returns: 'int[]', method: { python: 'findRedundantConnection', csharp: 'FindRedundantConnection' }, shown: 2,
    tests: (deep = 1000) => [t([2, 3], [[1, 2], [1, 3], [2, 3]]), t([1, 4], [[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]]), t([2, 4], [[1, 2], [1, 3], [3, 4], [2, 4]]), t([3, 5], [[1, 2], [2, 3], [3, 4], [4, 5], [3, 5]]), t([1, deep], [...range(deep - 1).map((i) => [i + 1, i + 2]), [1, deep]])],
    hints: ['Add the edges one at a time. What is special about the one that closes the loop?', 'Its two ends were already connected before you added it.', 'Union-find: give each node a group leader. Same leader on both ends → that is the edge. Otherwise merge the groups.'],
    idea: 'Every useful edge joins two separate groups. The first edge whose ends are already in the same group is the one that closes the loop.',
    complexity: 'O(n · α(n)), close to O(n), time; O(n) space',
    solution: {
      python: `class Solution:
    def findRedundantConnection(self, edges: List[List[int]]) -> List[int]:
        parent = list(range(len(edges) + 1))

        def find(x):
            while parent[x] != x:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x

        for a, b in edges:
            root_a, root_b = find(a), find(b)
            if root_a == root_b:
                return [a, b]
            parent[root_a] = root_b
        return []`,
      csharp: `public class Solution
{
    public int[] FindRedundantConnection(int[][] edges)
    {
        var parent = Enumerable.Range(0, edges.Length + 1).ToArray();

        int Find(int x)
        {
            while (parent[x] != x) x = parent[x] = parent[parent[x]];
            return x;
        }

        foreach (var edge in edges)
        {
            int a = Find(edge[0]), b = Find(edge[1]);
            if (a == b) return edge;
            parent[a] = b;
        }
        return Array.Empty<int>();
    }
}`,
    },
  },
]

export const bySlug = new Map(problems.map((p) => [p.slug, p]))

const PY: Record<string, string> = { int: 'int', bool: 'bool', string: 'str', char: 'str', ListNode: 'Optional[ListNode]', TreeNode: 'Optional[TreeNode]' }
export function pyType(type: string): string {
  if (type.endsWith('[]')) return `List[${pyType(type.slice(0, -2))}]`
  const inner = /^IList<(.+)>$/.exec(type)
  return inner ? `List[${pyType(inner[1])}]` : PY[type]
}

/** The Python 2 engine runs out of stack a few hundred calls down, so its biggest tests are shallower. */
export const testsFor = (p: Problem, lang: Lang) => (lang === 'python2' ? p.tests(PY2_DEPTH) : p.tests())
const PY2_DEPTH = 150

export function starter(p: Problem, lang: Lang): string {
  if (lang === 'python')
    return `class Solution:\n    def ${p.method.python}(self, ${p.params.map(([n, ty]) => `${n}: ${pyType(ty)}`).join(', ')}) -> ${pyType(p.returns)}:\n        `
  if (lang === 'python2') // the same shape LeetCode gives you
    return `class Solution(object):\n    def ${p.method.python}(self, ${p.params.map(([n]) => n).join(', ')}):\n        """\n${p.params.map(([n, ty]) => `        :type ${n}: ${pyType(ty)}\n`).join('')}        :rtype: ${pyType(p.returns)}\n        """\n        `
  return `public class Solution\n{\n    public ${p.returns} ${p.method.csharp}(${p.params.map(([n, ty]) => `${ty} ${n}`).join(', ')})\n    {\n        \n    }\n}`
}

export function solutionFor(p: Problem, lang: Lang): string {
  if (lang !== 'python2') return p.solution[lang]
  return p.solution.python2 ?? p.solution.python
    .replace('class Solution:', 'class Solution(object):')
    .replace(/(def \w+\(self, ).*\) -> .*:/, (_, start) => `${start}${p.params.map(([n]) => n).join(', ')}):`)
}
