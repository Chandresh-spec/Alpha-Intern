import { CodingProblem } from "@/types";

export const DSA_TOPICS = [
  "Arrays",
  "Strings",
  "Linked Lists",
  "Binary Search",
  "Recursion",
  "Stack and Queue",
  "Trees",
  "Graphs",
  "Dynamic Programming",
  "Greedy Algorithms",
  "Sliding Window",
  "Backtracking",
] as const;

export const mockProblems: CodingProblem[] = [
  {
    id: "p-1",
    slug: "two-sum",
    title: "Two Sum",
    topic: "Arrays",
    difficulty: "Easy",
    acceptanceRate: 52.4,
    description:
      "Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to `target`.\n\nYou may assume that each input would have exactly one solution, and you may not use the same element twice.",
    constraints: [
      "2 <= nums.length <= 10^4",
      "-10^9 <= nums[i] <= 10^9",
      "-10^9 <= target <= 10^9",
      "Only one valid answer exists.",
    ],
    examples: [
      {
        input: "nums = [2, 7, 11, 15], target = 9",
        output: "[0, 1]",
        explanation: "Because nums[0] + nums[1] == 9, we return [0, 1].",
      },
      {
        input: "nums = [3, 2, 4], target = 6",
        output: "[1, 2]",
      },
    ],
    starterCode: {
      python: `def two_sum(nums: list[int], target: int) -> list[int]:
    # Write your solution here
    pass`,
      javascript: `function twoSum(nums, target) {
  // Write your solution here
}`,
      cpp: `class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        // Write your solution here
    }
};`,
      java: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        // Write your solution here
        return new int[]{};
    }
}`,
    },
    editorial:
      "Use a hash map to store each number's index as you iterate. For each element `x`, check if `target - x` is already in the map. This gives O(n) time and O(n) space.",
    solutionCode: `def two_sum(nums: list[int], target: int) -> list[int]:
    seen = {}
    for i, num in enumerate(nums):
        if target - num in seen:
            return [seen[target - num], i]
        seen[num] = i
    return []`,
    hint: "Instead of checking every pair in O(n^2), can you remember the numbers you have already seen in O(1)?",
    externalUrl: "https://leetcode.com/problems/two-sum/",
  },
  {
    id: "p-2",
    slug: "maximum-subarray",
    title: "Maximum Subarray (Kadane's Algorithm)",
    topic: "Arrays",
    difficulty: "Medium",
    acceptanceRate: 50.8,
    description:
      "Given an integer array `nums`, find the contiguous subarray with the largest sum, and return its sum.",
    constraints: ["1 <= nums.length <= 10^5", "-10^4 <= nums[i] <= 10^4"],
    examples: [
      {
        input: "nums = [-2,1,-3,4,-1,2,1,-5,4]",
        output: "6",
        explanation: "The subarray [4,-1,2,1] has the largest sum 6.",
      },
    ],
    starterCode: {
      python: `def max_subarray(nums: list[int]) -> int:
    pass`,
      javascript: `function maxSubArray(nums) {
}`,
      cpp: `int maxSubArray(vector<int>& nums) {
}`,
      java: `public int maxSubArray(int[] nums) {
    return 0;
}`,
    },
    editorial:
      "Kadane's algorithm tracks the maximum subarray ending at the current index: `curr = max(num, curr + num)` and updates `best = max(best, curr)`.",
    solutionCode: `def max_subarray(nums: list[int]) -> int:
    best = curr = nums[0]
    for n in nums[1:]:
        curr = max(n, curr + n)
        best = max(best, curr)
    return best`,
    hint: "If the running sum becomes negative, starting fresh from the current element is always better.",
    externalUrl: "https://leetcode.com/problems/maximum-subarray/",
  },
  {
    id: "p-3",
    slug: "valid-anagram",
    title: "Valid Anagram",
    topic: "Strings",
    difficulty: "Easy",
    acceptanceRate: 64.1,
    description:
      "Given two strings `s` and `t`, return `true` if `t` is an anagram of `s`, and `false` otherwise.",
    constraints: ["1 <= s.length, t.length <= 5 * 10^4"],
    examples: [
      { input: 's = "anagram", t = "nagaram"', output: "true" },
      { input: 's = "rat", t = "car"', output: "false" },
    ],
    starterCode: {
      python: `def is_anagram(s: str, t: str) -> bool:
    pass`,
      javascript: `function isAnagram(s, t) {}`,
      cpp: `bool isAnagram(string s, string t) {}`,
      java: `public boolean isAnagram(String s, String t) { return false; }`,
    },
    editorial: "Count character frequencies in both strings and compare.",
    solutionCode: `from collections import Counter

def is_anagram(s: str, t: str) -> bool:
    return Counter(s) == Counter(t)`,
    hint: "Two strings are anagrams if they have the exact same character counts.",
  },
  {
    id: "p-4",
    slug: "reverse-linked-list",
    title: "Reverse Linked List",
    topic: "Linked Lists",
    difficulty: "Easy",
    acceptanceRate: 76.2,
    description: "Given the head of a singly linked list, reverse the list, and return the reversed list.",
    constraints: ["0 <= Number of nodes <= 5000"],
    examples: [{ input: "head = [1,2,3,4,5]", output: "[5,4,3,2,1]" }],
    starterCode: {
      python: `def reverse_list(head):
    pass`,
      javascript: `function reverseList(head) {}`,
      cpp: `ListNode* reverseList(ListNode* head) {}`,
      java: `public ListNode reverseList(ListNode head) { return null; }`,
    },
    editorial: "Maintain `prev = None` and `curr = head`, reversing `curr.next = prev` iteratively.",
    solutionCode: `def reverse_list(head):
    prev, curr = None, head
    while curr:
        nxt = curr.next
        curr.next = prev
        prev = curr
        curr = nxt
    return prev`,
    hint: "Save `curr.next` before overwriting it.",
  },
  {
    id: "p-5",
    slug: "binary-search",
    title: "Binary Search",
    topic: "Binary Search",
    difficulty: "Easy",
    acceptanceRate: 57.5,
    description: "Given a sorted array `nums` and `target`, return its index or -1.",
    constraints: ["1 <= nums.length <= 10^4"],
    examples: [{ input: "nums = [-1,0,3,5,9,12], target = 9", output: "4" }],
    starterCode: {
      python: `def search(nums: list[int], target: int) -> int:
    pass`,
      javascript: `function search(nums, target) {}`,
      cpp: `int search(vector<int>& nums, int target) {}`,
      java: `public int search(int[] nums, int target) { return -1; }`,
    },
    editorial: "Standard two-pointer binary search in O(log n).",
    solutionCode: `def search(nums: list[int], target: int) -> int:
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`,
    hint: "Compare the middle element with target to halve the search space.",
  },
  {
    id: "p-6",
    slug: "valid-parentheses",
    title: "Valid Parentheses",
    topic: "Stack and Queue",
    difficulty: "Easy",
    acceptanceRate: 40.9,
    description: "Determine if the input string of brackets is valid.",
    constraints: ["1 <= s.length <= 10^4"],
    examples: [{ input: 's = "()[]{}"', output: "true" }],
    starterCode: {
      python: `def is_valid(s: str) -> bool:
    pass`,
      javascript: `function isValid(s) {}`,
      cpp: `bool isValid(string s) {}`,
      java: `public boolean isValid(String s) { return false; }`,
    },
    editorial: "Push opening brackets onto a stack and match closing brackets.",
    solutionCode: `def is_valid(s: str) -> bool:
    stack = []
    pairs = {")": "(", "]": "[", "}": "{"}
    for ch in s:
        if ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
        else:
            stack.append(ch)
    return not stack`,
    hint: "Use a stack to track the most recent unmatched opening bracket.",
  },
  {
    id: "p-7",
    slug: "level-order-traversal",
    title: "Binary Tree Level Order Traversal",
    topic: "Trees",
    difficulty: "Medium",
    acceptanceRate: 67.3,
    description: "Return the level order traversal of a binary tree's node values.",
    constraints: ["0 <= Number of nodes <= 2000"],
    examples: [{ input: "root = [3,9,20,null,null,15,7]", output: "[[3],[9,20],[15,7]]" }],
    starterCode: {
      python: `def level_order(root):
    pass`,
      javascript: `function levelOrder(root) {}`,
      cpp: `vector<vector<int>> levelOrder(TreeNode* root) {}`,
      java: `public List<List<Integer>> levelOrder(TreeNode root) { return List.of(); }`,
    },
    editorial: "Use a queue (BFS) and process `len(queue)` nodes per level.",
    solutionCode: `from collections import deque

def level_order(root):
    if not root:
        return []
    res, q = [], deque([root])
    while q:
        level = []
        for _ in range(len(q)):
            node = q.popleft()
            level.append(node.val)
            if node.left: q.append(node.left)
            if node.right: q.append(node.right)
        res.append(level)
    return res`,
    hint: "Breadth-first search naturally visits nodes level by level.",
  },
  {
    id: "p-8",
    slug: "number-of-islands",
    title: "Number of Islands",
    topic: "Graphs",
    difficulty: "Medium",
    acceptanceRate: 59.4,
    description: "Count the number of islands in a 2D binary grid.",
    constraints: ["1 <= m, n <= 300"],
    examples: [{ input: 'grid = [["1","1","0"],["1","1","0"],["0","0","1"]]', output: "2" }],
    starterCode: {
      python: `def num_islands(grid: list[list[str]]) -> int:
    pass`,
      javascript: `function numIslands(grid) {}`,
      cpp: `int numIslands(vector<vector<char>>& grid) {}`,
      java: `public int numIslands(char[][] grid) { return 0; }`,
    },
    editorial: "Run DFS/BFS from every unvisited '1' cell and mark connected land as visited.",
    solutionCode: `def num_islands(grid: list[list[str]]) -> int:
    rows, cols = len(grid), len(grid[0])
    def dfs(r, c):
        if r < 0 or c < 0 or r >= rows or c >= cols or grid[r][c] != "1":
            return
        grid[r][c] = "0"
        dfs(r+1, c); dfs(r-1, c); dfs(r, c+1); dfs(r, c-1)
    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "1":
                count += 1
                dfs(r, c)
    return count`,
    hint: "Each connected component of '1's is one island.",
  },
  {
    id: "p-9",
    slug: "climbing-stairs",
    title: "Climbing Stairs",
    topic: "Dynamic Programming",
    difficulty: "Easy",
    acceptanceRate: 52.9,
    description: "You can climb 1 or 2 steps. How many distinct ways can you climb to the top `n`?",
    constraints: ["1 <= n <= 45"],
    examples: [{ input: "n = 3", output: "3" }],
    starterCode: {
      python: `def climb_stairs(n: int) -> int:
    pass`,
      javascript: `function climbStairs(n) {}`,
      cpp: `int climbStairs(int n) {}`,
      java: `public int climbStairs(int n) { return 0; }`,
    },
    editorial: "Fibonacci recurrence: `dp[i] = dp[i-1] + dp[i-2]` in O(1) space.",
    solutionCode: `def climb_stairs(n: int) -> int:
    a, b = 1, 1
    for _ in range(n - 1):
        a, b = b, a + b
    return b`,
    hint: "To reach step `n`, you must come from step `n-1` or `n-2`.",
  },
  {
    id: "p-10",
    slug: "longest-substring-without-repeating",
    title: "Longest Substring Without Repeating Characters",
    topic: "Sliding Window",
    difficulty: "Medium",
    acceptanceRate: 34.8,
    description: "Find the length of the longest substring without repeating characters.",
    constraints: ["0 <= s.length <= 5 * 10^4"],
    examples: [{ input: 's = "abcabcbb"', output: "3" }],
    starterCode: {
      python: `def length_of_longest_substring(s: str) -> int:
    pass`,
      javascript: `function lengthOfLongestSubstring(s) {}`,
      cpp: `int lengthOfLongestSubstring(string s) {}`,
      java: `public int lengthOfLongestSubstring(String s) { return 0; }`,
    },
    editorial: "Maintain a sliding window `[left, right]` and a map of last seen indices.",
    solutionCode: `def length_of_longest_substring(s: str) -> int:
    last_seen = {}
    left = best = 0
    for right, ch in enumerate(s):
        if ch in last_seen and last_seen[ch] >= left:
            left = last_seen[ch] + 1
        last_seen[ch] = right
        best = max(best, right - left + 1)
    return best`,
    hint: "When you see a duplicate inside the window, jump `left` past its previous index.",
  },
];
