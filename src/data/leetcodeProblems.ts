// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-PJ4LBKG4UW
export type ProblemDifficulty = 'Easy' | 'Medium' | 'Hard';
export type CuratedList = 'Blind75' | 'NeetCode150' | 'Striver';

export interface CuratedProblem {
  number: number;
  title: string;
  slug: string;
  difficulty: ProblemDifficulty;
  topics: string[];
  premium: boolean;
  list?: CuratedList[];
}

export interface TopicMeta {
  name: string;
  leetcodeSlug: string;
  aliases: string[];
}

export const PRACTICE_TOPICS: TopicMeta[] = [
  { name: 'Array', leetcodeSlug: 'array', aliases: ['arr', 'arrays', 'matrix'] },
  { name: 'String', leetcodeSlug: 'string', aliases: ['str', 'strings', 'text'] },
  { name: 'Hash Map', leetcodeSlug: 'hash-table', aliases: ['hm', 'hash', 'hashmap', 'hashtable', 'map', 'dict'] },
  { name: 'Two Pointers', leetcodeSlug: 'two-pointers', aliases: ['2p', 'pointers', 'twopointers'] },
  { name: 'Sliding Window', leetcodeSlug: 'sliding-window', aliases: ['sw', 'window', 'sliding'] },
  { name: 'Binary Search', leetcodeSlug: 'binary-search', aliases: ['bs', 'bsearch', 'bisect'] },
  { name: 'Linked List', leetcodeSlug: 'linked-list', aliases: ['ll', 'linkedlist', 'list'] },
  { name: 'Stack', leetcodeSlug: 'stack', aliases: ['stk', 'monotonic'] },
  { name: 'Queue', leetcodeSlug: 'queue', aliases: ['que', 'deque', 'bfs'] },
  { name: 'Recursion', leetcodeSlug: 'recursion', aliases: ['rec', 'recursive'] },
  { name: 'Sorting', leetcodeSlug: 'sorting', aliases: ['sort', 'mergesort', 'quicksort'] },
  { name: 'Tree', leetcodeSlug: 'tree', aliases: ['trees', 'bt', 'binary tree'] },
  { name: 'Binary Search Tree', leetcodeSlug: 'binary-search-tree', aliases: ['bst'] },
  { name: 'Heap', leetcodeSlug: 'heap-priority-queue', aliases: ['pq', 'priority queue', 'minheap', 'maxheap'] },
  { name: 'Graph', leetcodeSlug: 'graph', aliases: ['graphs', 'bfs', 'dfs', 'topological', 'dijkstra'] },
  { name: 'Backtracking', leetcodeSlug: 'backtracking', aliases: ['bt', 'subsets', 'permutations'] },
  { name: 'Greedy', leetcodeSlug: 'greedy', aliases: ['grd', 'interval', 'intervals'] },
  { name: 'Dynamic Programming', leetcodeSlug: 'dynamic-programming', aliases: ['dp', 'memo', 'knapsack'] },
  { name: 'Math', leetcodeSlug: 'math', aliases: ['maths', 'number', 'geometry', 'prime'] },
  { name: 'Bit Manipulation', leetcodeSlug: 'bit-manipulation', aliases: ['bit', 'bits', 'xor'] },
];

export function getProblemUrl(slug: string): string {
  return `https://leetcode.com/problems/${slug}/`;
}

export function getLeetCodeTopicFallbackUrl(
  topicSlug: string,
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD'
): string {
  const base = `https://leetcode.com/problemset/?topicSlugs=${encodeURIComponent(topicSlug)}`;
  return difficulty ? `${base}&difficulty=${difficulty}` : base;
}

export function toLeetCodeTopicSlug(topicName: string): string {
  const clean = topicName.trim().toLowerCase();
  const matched = PRACTICE_TOPICS.find(
    (t) => t.name.toLowerCase() === clean || t.leetcodeSlug === clean
  );
  if (matched) return matched.leetcodeSlug;
  return clean.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const p = (
  number: number,
  title: string,
  slug: string,
  difficulty: ProblemDifficulty,
  topics: string[],
  list?: CuratedList[],
  premium = false
): CuratedProblem => ({ number, title, slug, difficulty, topics, premium, list });

export const LEETCODE_PROBLEMS: CuratedProblem[] = [
  // === ARRAY, HASH MAP, TWO POINTERS, SLIDING WINDOW ===
  p(1, 'Two Sum', 'two-sum', 'Easy', ['Array', 'Hash Map'], ['Blind75', 'NeetCode150', 'Striver']),
  p(26, 'Remove Duplicates from Sorted Array', 'remove-duplicates-from-sorted-array', 'Easy', ['Array', 'Two Pointers'], ['Striver']),
  p(27, 'Remove Element', 'remove-element', 'Easy', ['Array', 'Two Pointers']),
  p(88, 'Merge Sorted Array', 'merge-sorted-array', 'Easy', ['Array', 'Two Pointers', 'Sorting'], ['Striver']),
  p(121, 'Best Time to Buy and Sell Stock', 'best-time-to-buy-and-sell-stock', 'Easy', ['Array', 'Greedy', 'Dynamic Programming'], ['Blind75', 'NeetCode150', 'Striver']),
  p(136, 'Single Number', 'single-number', 'Easy', ['Array', 'Bit Manipulation'], ['NeetCode150', 'Striver']),
  p(169, 'Majority Element', 'majority-element', 'Easy', ['Array', 'Hash Map', 'Sorting'], ['Striver']),
  p(217, 'Contains Duplicate', 'contains-duplicate', 'Easy', ['Array', 'Hash Map', 'Sorting'], ['Blind75', 'NeetCode150']),
  p(242, 'Valid Anagram', 'valid-anagram', 'Easy', ['String', 'Hash Map', 'Sorting'], ['Blind75', 'NeetCode150', 'Striver']),
  p(268, 'Missing Number', 'missing-number', 'Easy', ['Array', 'Hash Map', 'Math', 'Bit Manipulation'], ['Blind75', 'NeetCode150', 'Striver']),
  p(283, 'Move Zeroes', 'move-zeroes', 'Easy', ['Array', 'Two Pointers'], ['Striver']),
  p(344, 'Reverse String', 'reverse-string', 'Easy', ['String', 'Two Pointers', 'Recursion']),
  p(349, 'Intersection of Two Arrays', 'intersection-of-two-arrays', 'Easy', ['Array', 'Hash Map', 'Two Pointers', 'Binary Search', 'Sorting']),
  p(350, 'Intersection of Two Arrays II', 'intersection-of-two-arrays-ii', 'Easy', ['Array', 'Hash Map', 'Two Pointers', 'Binary Search', 'Sorting']),
  p(387, 'First Unique Character in a String', 'first-unique-character-in-a-string', 'Easy', ['String', 'Hash Map', 'Queue']),
  p(392, 'Is Subsequence', 'is-subsequence', 'Easy', ['String', 'Two Pointers', 'Dynamic Programming']),
  p(485, 'Max Consecutive Ones', 'max-consecutive-ones', 'Easy', ['Array', 'Sliding Window'], ['Striver']),
  p(724, 'Find Pivot Index', 'find-pivot-index', 'Easy', ['Array']),
  p(977, 'Squares of a Sorted Array', 'squares-of-a-sorted-array', 'Easy', ['Array', 'Two Pointers', 'Sorting']),
  p(125, 'Valid Palindrome', 'valid-palindrome', 'Easy', ['String', 'Two Pointers'], ['Blind75', 'NeetCode150']),
  p(14, 'Longest Common Prefix', 'longest-common-prefix', 'Easy', ['String'], ['Striver']),
  p(58, 'Length of Last Word', 'length-of-last-word', 'Easy', ['String']),
  p(205, 'Isomorphic Strings', 'isomorphic-strings', 'Easy', ['String', 'Hash Map'], ['Striver']),
  p(290, 'Word Pattern', 'word-pattern', 'Easy', ['String', 'Hash Map']),
  p(383, 'Ransom Note', 'ransom-note', 'Easy', ['String', 'Hash Map']),
  p(680, 'Valid Palindrome II', 'valid-palindrome-ii', 'Easy', ['String', 'Two Pointers', 'Greedy']),
  p(796, 'Rotate String', 'rotate-string', 'Easy', ['String'], ['Striver']),
  p(1021, 'Remove Outermost Parentheses', 'remove-outermost-parentheses', 'Easy', ['String', 'Stack'], ['Striver']),
  p(1752, 'Check if Array Is Sorted and Rotated', 'check-if-array-is-sorted-and-rotated', 'Easy', ['Array'], ['Striver']),
  p(1903, 'Largest Odd Number in String', 'largest-odd-number-in-string', 'Easy', ['String', 'Greedy', 'Math'], ['Striver']),
  p(219, 'Contains Duplicate II', 'contains-duplicate-ii', 'Easy', ['Array', 'Hash Map', 'Sliding Window']),
  p(643, 'Maximum Average Subarray I', 'maximum-average-subarray-i', 'Easy', ['Array', 'Sliding Window']),

  // Medium Array / Hash Map / Two Pointers / Sliding Window / String / Sorting
  p(3, 'Longest Substring Without Repeating Characters', 'longest-substring-without-repeating-characters', 'Medium', ['String', 'Hash Map', 'Sliding Window'], ['Blind75', 'NeetCode150', 'Striver']),
  p(5, 'Longest Palindromic Substring', 'longest-palindromic-substring', 'Medium', ['String', 'Two Pointers', 'Dynamic Programming'], ['Blind75', 'NeetCode150', 'Striver']),
  p(11, 'Container With Most Water', 'container-with-most-water', 'Medium', ['Array', 'Two Pointers', 'Greedy'], ['Blind75', 'NeetCode150']),
  p(15, '3Sum', '3sum', 'Medium', ['Array', 'Two Pointers', 'Sorting'], ['Blind75', 'NeetCode150', 'Striver']),
  p(18, '4Sum', '4sum', 'Medium', ['Array', 'Two Pointers', 'Sorting'], ['Striver']),
  p(31, 'Next Permutation', 'next-permutation', 'Medium', ['Array', 'Two Pointers'], ['Striver']),
  p(36, 'Valid Sudoku', 'valid-sudoku', 'Medium', ['Array', 'Hash Map'], ['NeetCode150']),
  p(48, 'Rotate Image', 'rotate-image', 'Medium', ['Array', 'Math'], ['Blind75', 'NeetCode150', 'Striver']),
  p(49, 'Group Anagrams', 'group-anagrams', 'Medium', ['Array', 'Hash Map', 'String', 'Sorting'], ['Blind75', 'NeetCode150']),
  p(53, 'Maximum Subarray', 'maximum-subarray', 'Medium', ['Array', 'Dynamic Programming', 'Greedy'], ['Blind75', 'NeetCode150', 'Striver']),
  p(54, 'Spiral Matrix', 'spiral-matrix', 'Medium', ['Array'], ['Blind75', 'NeetCode150', 'Striver']),
  p(56, 'Merge Intervals', 'merge-intervals', 'Medium', ['Array', 'Sorting', 'Greedy'], ['Blind75', 'NeetCode150', 'Striver']),
  p(57, 'Insert Interval', 'insert-interval', 'Medium', ['Array', 'Greedy'], ['Blind75', 'NeetCode150']),
  p(73, 'Set Matrix Zeroes', 'set-matrix-zeroes', 'Medium', ['Array', 'Hash Map'], ['Blind75', 'NeetCode150', 'Striver']),
  p(75, 'Sort Colors', 'sort-colors', 'Medium', ['Array', 'Two Pointers', 'Sorting'], ['Striver']),
  p(128, 'Longest Consecutive Sequence', 'longest-consecutive-sequence', 'Medium', ['Array', 'Hash Map'], ['Blind75', 'NeetCode150', 'Striver']),
  p(151, 'Reverse Words in a String', 'reverse-words-in-a-string', 'Medium', ['String', 'Two Pointers'], ['Striver']),
  p(152, 'Maximum Product Subarray', 'maximum-product-subarray', 'Medium', ['Array', 'Dynamic Programming'], ['Blind75', 'NeetCode150', 'Striver']),
  p(167, 'Two Sum II - Input Array Is Sorted', 'two-sum-ii-input-array-is-sorted', 'Medium', ['Array', 'Two Pointers', 'Binary Search'], ['NeetCode150']),
  p(189, 'Rotate Array', 'rotate-array', 'Medium', ['Array', 'Two Pointers', 'Math'], ['Striver']),
  p(209, 'Minimum Size Subarray Sum', 'minimum-size-subarray-sum', 'Medium', ['Array', 'Sliding Window', 'Binary Search']),
  p(238, 'Product of Array Except Self', 'product-of-array-except-self', 'Medium', ['Array'], ['Blind75', 'NeetCode150']),
  p(347, 'Top K Frequent Elements', 'top-k-frequent-elements', 'Medium', ['Array', 'Hash Map', 'Heap', 'Sorting'], ['Blind75', 'NeetCode150']),
  p(424, 'Longest Repeating Character Replacement', 'longest-repeating-character-replacement', 'Medium', ['String', 'Hash Map', 'Sliding Window'], ['Blind75', 'NeetCode150', 'Striver']),
  p(438, 'Find All Anagrams in a String', 'find-all-anagrams-in-a-string', 'Medium', ['String', 'Hash Map', 'Sliding Window']),
  p(451, 'Sort Characters By Frequency', 'sort-characters-by-frequency', 'Medium', ['String', 'Hash Map', 'Sorting', 'Heap'], ['Striver']),
  p(560, 'Subarray Sum Equals K', 'subarray-sum-equals-k', 'Medium', ['Array', 'Hash Map'], ['Striver']),
  p(567, 'Permutation in String', 'permutation-in-string', 'Medium', ['String', 'Hash Map', 'Two Pointers', 'Sliding Window'], ['NeetCode150']),
  p(647, 'Palindromic Substrings', 'palindromic-substrings', 'Medium', ['String', 'Two Pointers', 'Dynamic Programming'], ['Blind75', 'NeetCode150']),
  p(904, 'Fruit Into Baskets', 'fruit-into-baskets', 'Medium', ['Array', 'Hash Map', 'Sliding Window'], ['Striver']),
  p(930, 'Binary Subarrays With Sum', 'binary-subarrays-with-sum', 'Medium', ['Array', 'Hash Map', 'Sliding Window'], ['Striver']),
  p(1004, 'Max Consecutive Ones III', 'max-consecutive-ones-iii', 'Medium', ['Array', 'Sliding Window', 'Binary Search'], ['Striver']),
  p(1423, 'Maximum Points You Can Obtain from Cards', 'maximum-points-you-can-obtain-from-cards', 'Medium', ['Array', 'Sliding Window'], ['Striver']),
  p(2149, 'Rearrange Array Elements by Sign', 'rearrange-array-elements-by-sign', 'Medium', ['Array', 'Two Pointers'], ['Striver']),
  p(271, 'Encode and Decode Strings', 'encode-and-decode-strings', 'Medium', ['Array', 'String'], ['Blind75', 'NeetCode150'], true),

  // Hard Array / String / Two Pointers / Sliding Window / Hash Map
  p(42, 'Trapping Rain Water', 'trapping-rain-water', 'Hard', ['Array', 'Two Pointers', 'Stack', 'Dynamic Programming'], ['NeetCode150', 'Striver']),
  p(76, 'Minimum Window Substring', 'minimum-window-substring', 'Hard', ['String', 'Hash Map', 'Sliding Window'], ['Blind75', 'NeetCode150', 'Striver']),
  p(239, 'Sliding Window Maximum', 'sliding-window-maximum', 'Hard', ['Array', 'Queue', 'Sliding Window', 'Heap'], ['NeetCode150', 'Striver']),
  p(41, 'First Missing Positive', 'first-missing-positive', 'Hard', ['Array', 'Hash Map']),
  p(214, 'Shortest Palindrome', 'shortest-palindrome', 'Hard', ['String', 'Two Pointers']),
  p(992, 'Subarrays with K Different Integers', 'subarrays-with-k-different-integers', 'Hard', ['Array', 'Hash Map', 'Sliding Window'], ['Striver']),
  p(127, 'Word Ladder', 'word-ladder', 'Hard', ['String', 'Hash Map', 'Graph', 'Queue'], ['NeetCode150', 'Striver']),

  // === BINARY SEARCH ===
  p(704, 'Binary Search', 'binary-search', 'Easy', ['Array', 'Binary Search'], ['NeetCode150', 'Striver']),
  p(35, 'Search Insert Position', 'search-insert-position', 'Easy', ['Array', 'Binary Search'], ['Striver']),
  p(69, 'Sqrt(x)', 'sqrtx', 'Easy', ['Math', 'Binary Search'], ['Striver']),
  p(278, 'First Bad Version', 'first-bad-version', 'Easy', ['Binary Search']),
  p(367, 'Valid Perfect Square', 'valid-perfect-square', 'Easy', ['Math', 'Binary Search']),
  p(374, 'Guess Number Higher or Lower', 'guess-number-higher-or-lower', 'Easy', ['Binary Search']),
  p(744, 'Find Smallest Letter Greater Than Target', 'find-smallest-letter-greater-than-target', 'Easy', ['Array', 'Binary Search']),
  p(1539, 'Kth Missing Positive Number', 'kth-missing-positive-number', 'Easy', ['Array', 'Binary Search'], ['Striver']),
  p(33, 'Search in Rotated Sorted Array', 'search-in-rotated-sorted-array', 'Medium', ['Array', 'Binary Search'], ['Blind75', 'NeetCode150', 'Striver']),
  p(34, 'Find First and Last Position of Element in Sorted Array', 'find-first-and-last-position-of-element-in-sorted-array', 'Medium', ['Array', 'Binary Search'], ['Striver']),
  p(74, 'Search a 2D Matrix', 'search-a-2d-matrix', 'Medium', ['Array', 'Binary Search'], ['NeetCode150', 'Striver']),
  p(81, 'Search in Rotated Sorted Array II', 'search-in-rotated-sorted-array-ii', 'Medium', ['Array', 'Binary Search'], ['Striver']),
  p(153, 'Find Minimum in Rotated Sorted Array', 'find-minimum-in-rotated-sorted-array', 'Medium', ['Array', 'Binary Search'], ['Blind75', 'NeetCode150', 'Striver']),
  p(162, 'Find Peak Element', 'find-peak-element', 'Medium', ['Array', 'Binary Search'], ['Striver']),
  p(240, 'Search a 2D Matrix II', 'search-a-2d-matrix-ii', 'Medium', ['Array', 'Binary Search'], ['Striver']),
  p(540, 'Single Element in a Sorted Array', 'single-element-in-a-sorted-array', 'Medium', ['Array', 'Binary Search'], ['Striver']),
  p(875, 'Koko Eating Bananas', 'koko-eating-bananas', 'Medium', ['Array', 'Binary Search'], ['NeetCode150', 'Striver']),
  p(981, 'Time Based Key-Value Store', 'time-based-key-value-store', 'Medium', ['Hash Map', 'Binary Search'], ['NeetCode150']),
  p(1011, 'Capacity To Ship Packages Within D Days', 'capacity-to-ship-packages-within-d-days', 'Medium', ['Array', 'Binary Search'], ['Striver']),
  p(1283, 'Find the Smallest Divisor Given a Threshold', 'find-the-smallest-divisor-given-a-threshold', 'Medium', ['Array', 'Binary Search'], ['Striver']),
  p(1482, 'Minimum Number of Days to Make m Bouquets', 'minimum-number-of-days-to-make-m-bouquets', 'Medium', ['Array', 'Binary Search'], ['Striver']),
  p(4, 'Median of Two Sorted Arrays', 'median-of-two-sorted-arrays', 'Hard', ['Array', 'Binary Search'], ['NeetCode150', 'Striver']),
  p(410, 'Split Array Largest Sum', 'split-array-largest-sum', 'Hard', ['Array', 'Binary Search', 'Dynamic Programming', 'Greedy'], ['Striver']),

  // === LINKED LIST ===
  p(21, 'Merge Two Sorted Lists', 'merge-two-sorted-lists', 'Easy', ['Linked List', 'Recursion'], ['Blind75', 'NeetCode150', 'Striver']),
  p(83, 'Remove Duplicates from Sorted List', 'remove-duplicates-from-sorted-list', 'Easy', ['Linked List']),
  p(141, 'Linked List Cycle', 'linked-list-cycle', 'Easy', ['Linked List', 'Two Pointers', 'Hash Map'], ['Blind75', 'NeetCode150', 'Striver']),
  p(160, 'Intersection of Two Linked Lists', 'intersection-of-two-linked-lists', 'Easy', ['Linked List', 'Two Pointers', 'Hash Map'], ['Striver']),
  p(203, 'Remove Linked List Elements', 'remove-linked-list-elements', 'Easy', ['Linked List', 'Recursion']),
  p(206, 'Reverse Linked List', 'reverse-linked-list', 'Easy', ['Linked List', 'Recursion'], ['Blind75', 'NeetCode150', 'Striver']),
  p(234, 'Palindrome Linked List', 'palindrome-linked-list', 'Easy', ['Linked List', 'Two Pointers', 'Stack', 'Recursion'], ['Striver']),
  p(876, 'Middle of the Linked List', 'middle-of-the-linked-list', 'Easy', ['Linked List', 'Two Pointers'], ['Striver']),
  p(2, 'Add Two Numbers', 'add-two-numbers', 'Medium', ['Linked List', 'Math', 'Recursion'], ['NeetCode150', 'Striver']),
  p(19, 'Remove Nth Node From End of List', 'remove-nth-node-from-end-of-list', 'Medium', ['Linked List', 'Two Pointers'], ['Blind75', 'NeetCode150', 'Striver']),
  p(24, 'Swap Nodes in Pairs', 'swap-nodes-in-pairs', 'Medium', ['Linked List', 'Recursion']),
  p(61, 'Rotate List', 'rotate-list', 'Medium', ['Linked List', 'Two Pointers'], ['Striver']),
  p(138, 'Copy List with Random Pointer', 'copy-list-with-random-pointer', 'Medium', ['Linked List', 'Hash Map'], ['NeetCode150', 'Striver']),
  p(142, 'Linked List Cycle II', 'linked-list-cycle-ii', 'Medium', ['Linked List', 'Two Pointers', 'Hash Map'], ['Striver']),
  p(143, 'Reorder List', 'reorder-list', 'Medium', ['Linked List', 'Two Pointers', 'Stack'], ['Blind75', 'NeetCode150']),
  p(146, 'LRU Cache', 'lru-cache', 'Medium', ['Hash Map', 'Linked List'], ['NeetCode150', 'Striver']),
  p(148, 'Sort List', 'sort-list', 'Medium', ['Linked List', 'Two Pointers', 'Sorting'], ['Striver']),
  p(237, 'Delete Node in a Linked List', 'delete-node-in-a-linked-list', 'Medium', ['Linked List'], ['Striver']),
  p(287, 'Find the Duplicate Number', 'find-the-duplicate-number', 'Medium', ['Array', 'Two Pointers', 'Binary Search', 'Bit Manipulation'], ['NeetCode150']),
  p(328, 'Odd Even Linked List', 'odd-even-linked-list', 'Medium', ['Linked List'], ['Striver']),
  p(2095, 'Delete the Middle Node of a Linked List', 'delete-the-middle-node-of-a-linked-list', 'Medium', ['Linked List', 'Two Pointers'], ['Striver']),
  p(23, 'Merge k Sorted Lists', 'merge-k-sorted-lists', 'Hard', ['Linked List', 'Heap', 'Sorting'], ['Blind75', 'NeetCode150', 'Striver']),
  p(25, 'Reverse Nodes in k-Group', 'reverse-nodes-in-k-group', 'Hard', ['Linked List', 'Recursion'], ['NeetCode150', 'Striver']),
  p(460, 'LFU Cache', 'lfu-cache', 'Hard', ['Hash Map', 'Linked List'], ['Striver']),

  // === STACK & QUEUE ===
  p(20, 'Valid Parentheses', 'valid-parentheses', 'Easy', ['String', 'Stack'], ['Blind75', 'NeetCode150', 'Striver']),
  p(225, 'Implement Stack using Queues', 'implement-stack-using-queues', 'Easy', ['Stack', 'Queue'], ['Striver']),
  p(232, 'Implement Queue using Stacks', 'implement-queue-using-stacks', 'Easy', ['Stack', 'Queue'], ['Striver']),
  p(496, 'Next Greater Element I', 'next-greater-element-i', 'Easy', ['Array', 'Hash Map', 'Stack'], ['Striver']),
  p(682, 'Baseball Game', 'baseball-game', 'Easy', ['Array', 'Stack']),
  p(933, 'Number of Recent Calls', 'number-of-recent-calls', 'Easy', ['Queue']),
  p(1047, 'Remove All Adjacent Duplicates In String', 'remove-all-adjacent-duplicates-in-string', 'Easy', ['String', 'Stack']),
  p(150, 'Evaluate Reverse Polish Notation', 'evaluate-reverse-polish-notation', 'Medium', ['Array', 'Stack', 'Math'], ['NeetCode150']),
  p(155, 'Min Stack', 'min-stack', 'Medium', ['Stack'], ['NeetCode150', 'Striver']),
  p(394, 'Decode String', 'decode-string', 'Medium', ['String', 'Stack', 'Recursion']),
  p(402, 'Remove K Digits', 'remove-k-digits', 'Medium', ['String', 'Stack', 'Greedy'], ['Striver']),
  p(503, 'Next Greater Element II', 'next-greater-element-ii', 'Medium', ['Array', 'Stack'], ['Striver']),
  p(622, 'Design Circular Queue', 'design-circular-queue', 'Medium', ['Array', 'Linked List', 'Queue']),
  p(735, 'Asteroid Collision', 'asteroid-collision', 'Medium', ['Array', 'Stack'], ['Striver']),
  p(739, 'Daily Temperatures', 'daily-temperatures', 'Medium', ['Array', 'Stack'], ['NeetCode150']),
  p(853, 'Car Fleet', 'car-fleet', 'Medium', ['Array', 'Stack', 'Sorting'], ['NeetCode150']),
  p(901, 'Online Stock Span', 'online-stock-span', 'Medium', ['Stack'], ['Striver']),
  p(907, 'Sum of Subarray Minimums', 'sum-of-subarray-minimums', 'Medium', ['Array', 'Stack', 'Dynamic Programming'], ['Striver']),
  p(2104, 'Sum of Subarray Ranges', 'sum-of-subarray-ranges', 'Medium', ['Array', 'Stack'], ['Striver']),
  p(84, 'Largest Rectangle in Histogram', 'largest-rectangle-in-histogram', 'Hard', ['Array', 'Stack'], ['NeetCode150', 'Striver']),
  p(85, 'Maximal Rectangle', 'maximal-rectangle', 'Hard', ['Array', 'Stack', 'Dynamic Programming'], ['Striver']),
  p(224, 'Basic Calculator', 'basic-calculator', 'Hard', ['Math', 'String', 'Stack', 'Recursion']),

  // === TREE & BINARY SEARCH TREE ===
  p(94, 'Binary Tree Inorder Traversal', 'binary-tree-inorder-traversal', 'Easy', ['Tree', 'Stack', 'Recursion'], ['Striver']),
  p(100, 'Same Tree', 'same-tree', 'Easy', ['Tree', 'Recursion'], ['Blind75', 'NeetCode150', 'Striver']),
  p(101, 'Symmetric Tree', 'symmetric-tree', 'Easy', ['Tree', 'Recursion', 'Queue'], ['Striver']),
  p(104, 'Maximum Depth of Binary Tree', 'maximum-depth-of-binary-tree', 'Easy', ['Tree', 'Recursion', 'Queue'], ['Blind75', 'NeetCode150', 'Striver']),
  p(108, 'Convert Sorted Array to Binary Search Tree', 'convert-sorted-array-to-binary-search-tree', 'Easy', ['Array', 'Tree', 'Binary Search Tree', 'Recursion']),
  p(110, 'Balanced Binary Tree', 'balanced-binary-tree', 'Easy', ['Tree', 'Recursion'], ['NeetCode150', 'Striver']),
  p(112, 'Path Sum', 'path-sum', 'Easy', ['Tree', 'Recursion']),
  p(144, 'Binary Tree Preorder Traversal', 'binary-tree-preorder-traversal', 'Easy', ['Tree', 'Stack', 'Recursion'], ['Striver']),
  p(145, 'Binary Tree Postorder Traversal', 'binary-tree-postorder-traversal', 'Easy', ['Tree', 'Stack', 'Recursion'], ['Striver']),
  p(226, 'Invert Binary Tree', 'invert-binary-tree', 'Easy', ['Tree', 'Recursion', 'Queue'], ['Blind75', 'NeetCode150']),
  p(543, 'Diameter of Binary Tree', 'diameter-of-binary-tree', 'Easy', ['Tree', 'Recursion'], ['NeetCode150', 'Striver']),
  p(572, 'Subtree of Another Tree', 'subtree-of-another-tree', 'Easy', ['Tree', 'Recursion'], ['Blind75', 'NeetCode150']),
  p(700, 'Search in a Binary Search Tree', 'search-in-a-binary-search-tree', 'Easy', ['Tree', 'Binary Search Tree', 'Recursion'], ['Striver']),
  p(653, 'Two Sum IV - Input is a BST', 'two-sum-iv-input-is-a-bst', 'Easy', ['Hash Map', 'Two Pointers', 'Tree', 'Binary Search Tree'], ['Striver']),
  p(98, 'Validate Binary Search Tree', 'validate-binary-search-tree', 'Medium', ['Tree', 'Binary Search Tree', 'Recursion'], ['Blind75', 'NeetCode150', 'Striver']),
  p(102, 'Binary Tree Level Order Traversal', 'binary-tree-level-order-traversal', 'Medium', ['Tree', 'Queue'], ['Blind75', 'NeetCode150', 'Striver']),
  p(103, 'Binary Tree Zigzag Level Order Traversal', 'binary-tree-zigzag-level-order-traversal', 'Medium', ['Tree', 'Queue'], ['Striver']),
  p(105, 'Construct Binary Tree from Preorder and Inorder Traversal', 'construct-binary-tree-from-preorder-and-inorder-traversal', 'Medium', ['Array', 'Hash Map', 'Tree', 'Recursion'], ['Blind75', 'NeetCode150', 'Striver']),
  p(106, 'Construct Binary Tree from Inorder and Postorder Traversal', 'construct-binary-tree-from-inorder-and-postorder-traversal', 'Medium', ['Array', 'Hash Map', 'Tree', 'Recursion'], ['Striver']),
  p(114, 'Flatten Binary Tree to Linked List', 'flatten-binary-tree-to-linked-list', 'Medium', ['Linked List', 'Stack', 'Tree'], ['Striver']),
  p(173, 'Binary Search Tree Iterator', 'binary-search-tree-iterator', 'Medium', ['Stack', 'Tree', 'Binary Search Tree'], ['Striver']),
  p(199, 'Binary Tree Right Side View', 'binary-tree-right-side-view', 'Medium', ['Tree', 'Queue'], ['NeetCode150', 'Striver']),
  p(230, 'Kth Smallest Element in a BST', 'kth-smallest-element-in-a-bst', 'Medium', ['Tree', 'Binary Search Tree', 'Stack'], ['Blind75', 'NeetCode150', 'Striver']),
  p(235, 'Lowest Common Ancestor of a Binary Search Tree', 'lowest-common-ancestor-of-a-binary-search-tree', 'Medium', ['Tree', 'Binary Search Tree', 'Recursion'], ['Blind75', 'NeetCode150', 'Striver']),
  p(236, 'Lowest Common Ancestor of a Binary Tree', 'lowest-common-ancestor-of-a-binary-tree', 'Medium', ['Tree', 'Recursion'], ['Striver']),
  p(450, 'Delete Node in a BST', 'delete-node-in-a-bst', 'Medium', ['Tree', 'Binary Search Tree', 'Recursion'], ['Striver']),
  p(662, 'Maximum Width of Binary Tree', 'maximum-width-of-binary-tree', 'Medium', ['Tree', 'Queue'], ['Striver']),
  p(701, 'Insert into a Binary Search Tree', 'insert-into-a-binary-search-tree', 'Medium', ['Tree', 'Binary Search Tree', 'Recursion'], ['Striver']),
  p(863, 'All Nodes Distance K in Binary Tree', 'all-nodes-distance-k-in-binary-tree', 'Medium', ['Tree', 'Graph', 'Queue'], ['Striver']),
  p(1448, 'Count Good Nodes in Binary Tree', 'count-good-nodes-in-binary-tree', 'Medium', ['Tree', 'Recursion'], ['NeetCode150']),
  p(99, 'Recover Binary Search Tree', 'recover-binary-search-tree', 'Medium', ['Tree', 'Binary Search Tree'], ['Striver']),
  p(124, 'Binary Tree Maximum Path Sum', 'binary-tree-maximum-path-sum', 'Hard', ['Tree', 'Dynamic Programming', 'Recursion'], ['Blind75', 'NeetCode150', 'Striver']),
  p(297, 'Serialize and Deserialize Binary Tree', 'serialize-and-deserialize-binary-tree', 'Hard', ['String', 'Tree', 'Queue'], ['Blind75', 'NeetCode150', 'Striver']),
  p(987, 'Vertical Order Traversal of a Binary Tree', 'vertical-order-traversal-of-a-binary-tree', 'Hard', ['Hash Map', 'Tree', 'Sorting'], ['Striver']),

  // === HEAP / PRIORITY QUEUE ===
  p(703, 'Kth Largest Element in a Stream', 'kth-largest-element-in-a-stream', 'Easy', ['Tree', 'Binary Search Tree', 'Heap'], ['NeetCode150', 'Striver']),
  p(1046, 'Last Stone Weight', 'last-stone-weight', 'Easy', ['Array', 'Heap'], ['NeetCode150']),
  p(215, 'Kth Largest Element in an Array', 'kth-largest-element-in-an-array', 'Medium', ['Array', 'Heap', 'Sorting'], ['NeetCode150', 'Striver']),
  p(355, 'Design Twitter', 'design-twitter', 'Medium', ['Hash Map', 'Linked List', 'Heap'], ['NeetCode150', 'Striver']),
  p(621, 'Task Scheduler', 'task-scheduler', 'Medium', ['Array', 'Hash Map', 'Greedy', 'Heap', 'Queue'], ['NeetCode150', 'Striver']),
  p(846, 'Hand of Straights', 'hand-of-straights', 'Medium', ['Array', 'Hash Map', 'Greedy', 'Sorting'], ['NeetCode150', 'Striver']),
  p(973, 'K Closest Points to Origin', 'k-closest-points-to-origin', 'Medium', ['Array', 'Math', 'Sorting', 'Heap'], ['NeetCode150']),
  p(295, 'Find Median from Data Stream', 'find-median-from-data-stream', 'Hard', ['Two Pointers', 'Sorting', 'Heap'], ['Blind75', 'NeetCode150', 'Striver']),

  // === GRAPH ===
  p(733, 'Flood Fill', 'flood-fill', 'Easy', ['Array', 'Graph', 'Queue'], ['Striver']),
  p(997, 'Find the Town Judge', 'find-the-town-judge', 'Easy', ['Array', 'Hash Map', 'Graph']),
  p(1971, 'Find if Path Exists in Graph', 'find-if-path-exists-in-graph', 'Easy', ['Graph', 'Queue']),
  p(130, 'Surrounded Regions', 'surrounded-regions', 'Medium', ['Array', 'Graph', 'Queue'], ['NeetCode150', 'Striver']),
  p(133, 'Clone Graph', 'clone-graph', 'Medium', ['Hash Map', 'Graph', 'Queue'], ['Blind75', 'NeetCode150']),
  p(200, 'Number of Islands', 'number-of-islands', 'Medium', ['Array', 'Graph', 'Queue'], ['Blind75', 'NeetCode150', 'Striver']),
  p(207, 'Course Schedule', 'course-schedule', 'Medium', ['Graph', 'Queue'], ['Blind75', 'NeetCode150', 'Striver']),
  p(210, 'Course Schedule II', 'course-schedule-ii', 'Medium', ['Graph', 'Queue'], ['NeetCode150', 'Striver']),
  p(417, 'Pacific Atlantic Water Flow', 'pacific-atlantic-water-flow', 'Medium', ['Array', 'Graph', 'Queue'], ['Blind75', 'NeetCode150']),
  p(542, '01 Matrix', '01-matrix', 'Medium', ['Array', 'Graph', 'Queue', 'Dynamic Programming'], ['Striver']),
  p(547, 'Number of Provinces', 'number-of-provinces', 'Medium', ['Graph', 'Queue'], ['Striver']),
  p(684, 'Redundant Connection', 'redundant-connection', 'Medium', ['Graph'], ['NeetCode150']),
  p(695, 'Max Area of Island', 'max-area-of-island', 'Medium', ['Array', 'Graph', 'Queue'], ['NeetCode150']),
  p(743, 'Network Delay Time', 'network-delay-time', 'Medium', ['Graph', 'Heap'], ['NeetCode150', 'Striver']),
  p(785, 'Is Graph Bipartite?', 'is-graph-bipartite', 'Medium', ['Graph', 'Queue'], ['Striver']),
  p(787, 'Cheapest Flights Within K Stops', 'cheapest-flights-within-k-stops', 'Medium', ['Graph', 'Queue', 'Heap', 'Dynamic Programming'], ['NeetCode150', 'Striver']),
  p(994, 'Rotting Oranges', 'rotting-oranges', 'Medium', ['Array', 'Graph', 'Queue'], ['NeetCode150', 'Striver']),
  p(1020, 'Number of Enclaves', 'number-of-enclaves', 'Medium', ['Array', 'Graph', 'Queue'], ['Striver']),
  p(1091, 'Shortest Path in Binary Matrix', 'shortest-path-in-binary-matrix', 'Medium', ['Array', 'Graph', 'Queue'], ['Striver']),
  p(1584, 'Min Cost to Connect All Points', 'min-cost-to-connect-all-points', 'Medium', ['Array', 'Graph', 'Heap'], ['NeetCode150']),
  p(261, 'Graph Valid Tree', 'graph-valid-tree', 'Medium', ['Graph', 'Queue'], ['Blind75', 'NeetCode150'], true),
  p(323, 'Number of Connected Components in an Undirected Graph', 'number-of-connected-components-in-an-undirected-graph', 'Medium', ['Graph', 'Queue'], ['Blind75', 'NeetCode150'], true),
  p(269, 'Alien Dictionary', 'alien-dictionary', 'Hard', ['Array', 'String', 'Graph', 'Queue'], ['Blind75', 'NeetCode150', 'Striver'], true),
  p(332, 'Reconstruct Itinerary', 'reconstruct-itinerary', 'Hard', ['Graph', 'Stack'], ['NeetCode150']),
  p(778, 'Swim in Rising Water', 'swim-in-rising-water', 'Hard', ['Array', 'Binary Search', 'Graph', 'Heap'], ['NeetCode150', 'Striver']),

  // === BACKTRACKING & RECURSION ===
  p(17, 'Letter Combinations of a Phone Number', 'letter-combinations-of-a-phone-number', 'Medium', ['Hash Map', 'String', 'Backtracking', 'Recursion'], ['NeetCode150', 'Striver']),
  p(22, 'Generate Parentheses', 'generate-parentheses', 'Medium', ['String', 'Dynamic Programming', 'Backtracking', 'Recursion'], ['NeetCode150', 'Striver']),
  p(39, 'Combination Sum', 'combination-sum', 'Medium', ['Array', 'Backtracking', 'Recursion'], ['Blind75', 'NeetCode150', 'Striver']),
  p(40, 'Combination Sum II', 'combination-sum-ii', 'Medium', ['Array', 'Backtracking', 'Recursion'], ['NeetCode150', 'Striver']),
  p(46, 'Permutations', 'permutations', 'Medium', ['Array', 'Backtracking', 'Recursion'], ['NeetCode150', 'Striver']),
  p(50, 'Pow(x, n)', 'powx-n', 'Medium', ['Math', 'Recursion'], ['NeetCode150', 'Striver']),
  p(78, 'Subsets', 'subsets', 'Medium', ['Array', 'Backtracking', 'Recursion', 'Bit Manipulation'], ['NeetCode150', 'Striver']),
  p(79, 'Word Search', 'word-search', 'Medium', ['Array', 'String', 'Backtracking'], ['Blind75', 'NeetCode150', 'Striver']),
  p(90, 'Subsets II', 'subsets-ii', 'Medium', ['Array', 'Backtracking', 'Recursion'], ['NeetCode150', 'Striver']),
  p(131, 'Palindrome Partitioning', 'palindrome-partitioning', 'Medium', ['String', 'Dynamic Programming', 'Backtracking'], ['NeetCode150', 'Striver']),
  p(216, 'Combination Sum III', 'combination-sum-iii', 'Medium', ['Array', 'Backtracking', 'Recursion'], ['Striver']),
  p(37, 'Sudoku Solver', 'sudoku-solver', 'Hard', ['Array', 'Hash Map', 'Backtracking'], ['Striver']),
  p(51, 'N-Queens', 'n-queens', 'Hard', ['Array', 'Backtracking', 'Recursion'], ['NeetCode150', 'Striver']),

  // === GREEDY ===
  p(455, 'Assign Cookies', 'assign-cookies', 'Easy', ['Array', 'Two Pointers', 'Greedy', 'Sorting'], ['Striver']),
  p(860, 'Lemonade Change', 'lemonade-change', 'Easy', ['Array', 'Greedy'], ['Striver']),
  p(45, 'Jump Game II', 'jump-game-ii', 'Medium', ['Array', 'Dynamic Programming', 'Greedy'], ['NeetCode150', 'Striver']),
  p(55, 'Jump Game', 'jump-game', 'Medium', ['Array', 'Dynamic Programming', 'Greedy'], ['Blind75', 'NeetCode150', 'Striver']),
  p(134, 'Gas Station', 'gas-station', 'Medium', ['Array', 'Greedy'], ['NeetCode150']),
  p(435, 'Non-overlapping Intervals', 'non-overlapping-intervals', 'Medium', ['Array', 'Dynamic Programming', 'Greedy', 'Sorting'], ['Blind75', 'NeetCode150', 'Striver']),
  p(678, 'Valid Parenthesis String', 'valid-parenthesis-string', 'Medium', ['String', 'Dynamic Programming', 'Stack', 'Greedy'], ['NeetCode150', 'Striver']),
  p(763, 'Partition Labels', 'partition-labels', 'Medium', ['Hash Map', 'Two Pointers', 'String', 'Greedy'], ['NeetCode150']),
  p(135, 'Candy', 'candy', 'Hard', ['Array', 'Greedy'], ['Striver']),

  // === DYNAMIC PROGRAMMING ===
  p(70, 'Climbing Stairs', 'climbing-stairs', 'Easy', ['Math', 'Dynamic Programming', 'Recursion'], ['Blind75', 'NeetCode150', 'Striver']),
  p(118, "Pascal's Triangle", 'pascals-triangle', 'Easy', ['Array', 'Dynamic Programming'], ['Striver']),
  p(509, 'Fibonacci Number', 'fibonacci-number', 'Easy', ['Math', 'Dynamic Programming', 'Recursion']),
  p(746, 'Min Cost Climbing Stairs', 'min-cost-climbing-stairs', 'Easy', ['Array', 'Dynamic Programming'], ['NeetCode150']),
  p(62, 'Unique Paths', 'unique-paths', 'Medium', ['Math', 'Dynamic Programming'], ['Blind75', 'NeetCode150', 'Striver']),
  p(63, 'Unique Paths II', 'unique-paths-ii', 'Medium', ['Array', 'Dynamic Programming'], ['Striver']),
  p(64, 'Minimum Path Sum', 'minimum-path-sum', 'Medium', ['Array', 'Dynamic Programming'], ['Striver']),
  p(91, 'Decode Ways', 'decode-ways', 'Medium', ['String', 'Dynamic Programming'], ['Blind75', 'NeetCode150']),
  p(139, 'Word Break', 'word-break', 'Medium', ['Array', 'Hash Map', 'String', 'Dynamic Programming'], ['Blind75', 'NeetCode150', 'Striver']),
  p(198, 'House Robber', 'house-robber', 'Medium', ['Array', 'Dynamic Programming'], ['Blind75', 'NeetCode150', 'Striver']),
  p(213, 'House Robber II', 'house-robber-ii', 'Medium', ['Array', 'Dynamic Programming'], ['Blind75', 'NeetCode150', 'Striver']),
  p(300, 'Longest Increasing Subsequence', 'longest-increasing-subsequence', 'Medium', ['Array', 'Binary Search', 'Dynamic Programming'], ['Blind75', 'NeetCode150', 'Striver']),
  p(309, 'Best Time to Buy and Sell Stock with Cooldown', 'best-time-to-buy-and-sell-stock-with-cooldown', 'Medium', ['Array', 'Dynamic Programming'], ['NeetCode150', 'Striver']),
  p(322, 'Coin Change', 'coin-change', 'Medium', ['Array', 'Dynamic Programming'], ['Blind75', 'NeetCode150', 'Striver']),
  p(416, 'Partition Equal Subset Sum', 'partition-equal-subset-sum', 'Medium', ['Array', 'Dynamic Programming'], ['NeetCode150', 'Striver']),
  p(494, 'Target Sum', 'target-sum', 'Medium', ['Array', 'Dynamic Programming', 'Backtracking'], ['NeetCode150', 'Striver']),
  p(516, 'Longest Palindromic Subsequence', 'longest-palindromic-subsequence', 'Medium', ['String', 'Dynamic Programming'], ['Striver']),
  p(518, 'Coin Change II', 'coin-change-ii', 'Medium', ['Array', 'Dynamic Programming'], ['NeetCode150', 'Striver']),
  p(1143, 'Longest Common Subsequence', 'longest-common-subsequence', 'Medium', ['String', 'Dynamic Programming'], ['Blind75', 'NeetCode150', 'Striver']),
  p(72, 'Edit Distance', 'edit-distance', 'Medium', ['String', 'Dynamic Programming'], ['NeetCode150', 'Striver']),
  p(10, 'Regular Expression Matching', 'regular-expression-matching', 'Hard', ['String', 'Dynamic Programming', 'Recursion'], ['NeetCode150']),
  p(115, 'Distinct Subsequences', 'distinct-subsequences', 'Hard', ['String', 'Dynamic Programming'], ['NeetCode150', 'Striver']),
  p(123, 'Best Time to Buy and Sell Stock III', 'best-time-to-buy-and-sell-stock-iii', 'Hard', ['Array', 'Dynamic Programming'], ['Striver']),
  p(312, 'Burst Balloons', 'burst-balloons', 'Hard', ['Array', 'Dynamic Programming'], ['NeetCode150', 'Striver']),
  p(329, 'Longest Increasing Path in a Matrix', 'longest-increasing-path-in-a-matrix', 'Hard', ['Array', 'Dynamic Programming', 'Graph'], ['NeetCode150']),
  p(1092, 'Shortest Common Supersequence', 'shortest-common-supersequence', 'Hard', ['String', 'Dynamic Programming'], ['Striver']),

  // === MATH & BIT MANIPULATION ===
  p(9, 'Palindrome Number', 'palindrome-number', 'Easy', ['Math'], ['Striver']),
  p(13, 'Roman to Integer', 'roman-to-integer', 'Easy', ['Hash Map', 'Math', 'String'], ['Striver']),
  p(66, 'Plus One', 'plus-one', 'Easy', ['Array', 'Math'], ['NeetCode150']),
  p(190, 'Reverse Bits', 'reverse-bits', 'Easy', ['Bit Manipulation'], ['Blind75', 'NeetCode150']),
  p(191, 'Number of 1 Bits', 'number-of-1-bits', 'Easy', ['Bit Manipulation'], ['Blind75', 'NeetCode150', 'Striver']),
  p(202, 'Happy Number', 'happy-number', 'Easy', ['Hash Map', 'Math', 'Two Pointers'], ['NeetCode150']),
  p(231, 'Power of Two', 'power-of-two', 'Easy', ['Math', 'Bit Manipulation', 'Recursion'], ['Striver']),
  p(326, 'Power of Three', 'power-of-three', 'Easy', ['Math', 'Recursion']),
  p(338, 'Counting Bits', 'counting-bits', 'Easy', ['Dynamic Programming', 'Bit Manipulation'], ['Blind75', 'NeetCode150']),
  p(7, 'Reverse Integer', 'reverse-integer', 'Medium', ['Math'], ['NeetCode150', 'Striver']),
  p(29, 'Divide Two Integers', 'divide-two-integers', 'Medium', ['Math', 'Bit Manipulation'], ['Striver']),
  p(43, 'Multiply Strings', 'multiply-strings', 'Medium', ['Math', 'String'], ['NeetCode150']),
  p(204, 'Count Primes', 'count-primes', 'Medium', ['Array', 'Math'], ['Striver']),
  p(371, 'Sum of Two Integers', 'sum-of-two-integers', 'Medium', ['Math', 'Bit Manipulation'], ['Blind75', 'NeetCode150']),
  p(149, 'Max Points on a Line', 'max-points-on-a-line', 'Hard', ['Array', 'Hash Map', 'Math']),
];
