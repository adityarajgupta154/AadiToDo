// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-ZKCHBDLEZK
/**
 * Curated mapping from Striver's A2Z item IDs (stable slug paths) to verified
 * LeetCode problem slugs.
 *
 * RULE: Map ONLY where confident the A2Z problem matches the LeetCode problem.
 * Ambiguous or variant problems are placed in `A2Z_LEETCODE_MANUAL_REVIEW`
 * rather than guessing.
 */

export interface LeetCodeMapEntry {
  slug: string;
  /** True when the slug is also part of src/data/leetcodeProblems.ts */
  inCuratedDataset?: boolean;
  /** Optional note if minor wording/direction difference exists */
  note?: string;
}

export interface ManualReviewEntry {
  id: string;
  a2zTitle: string;
  candidateSlug?: string;
  reason: string;
}

export const A2Z_LEETCODE_MAP: Record<string, LeetCodeMapEntry> = {
  // === Beginner Problems ===
  'beginner-problems/basic-maths/palindrome-number': { slug: 'palindrome-number', inCuratedDataset: true },
  'beginner-problems/basic-strings/largest-odd-number-in-a-string': { slug: 'largest-odd-number-in-string' },
  'beginner-problems/basic-strings/longest-common-prefix': { slug: 'longest-common-prefix', inCuratedDataset: true },
  'beginner-problems/basic-strings/isomorphic-strings': { slug: 'isomorphic-strings', inCuratedDataset: true },
  'beginner-problems/basic-strings/rotate-string': { slug: 'rotate-string', inCuratedDataset: true },
  'beginner-problems/basic-strings/valid-anagram': { slug: 'valid-anagram', inCuratedDataset: true },
  'beginner-problems/basic-strings/sort-characters-by-frequency': { slug: 'sort-characters-by-frequency', inCuratedDataset: true },
  'beginner-problems/basic-recursion/fibonacci-number': { slug: 'fibonacci-number', inCuratedDataset: true },

  // === Arrays ===
  'arrays/fundamentals/maximum-consecutive-ones': { slug: 'max-consecutive-ones', inCuratedDataset: true },
  'arrays/logic-building/move-zeros-to-end': { slug: 'move-zeroes', inCuratedDataset: true },
  'arrays/logic-building/remove-duplicates-from-sorted-array': { slug: 'remove-duplicates-from-sorted-array', inCuratedDataset: true },
  'arrays/logic-building/find-missing-number': { slug: 'missing-number', inCuratedDataset: true },
  'arrays/faqs-medium/majority-element-i': { slug: 'majority-element', inCuratedDataset: true },
  'arrays/faqs-medium/rearrange-array-elements-by-sign': { slug: 'rearrange-array-elements-by-sign', inCuratedDataset: true },
  'arrays/faqs-medium/print-the-matrix-in-spiral-manner': { slug: 'spiral-matrix', inCuratedDataset: true },
  'arrays/faqs-medium/pascals-triangle-i': { slug: 'pascals-triangle', inCuratedDataset: true },
  'arrays/faqs-medium/pascals-triangle-ii': { slug: 'pascals-triangle-ii' },
  'arrays/faqs-medium/rotate-matrix-by-90-degrees': { slug: 'rotate-image', inCuratedDataset: true },
  'arrays/faqs-medium/set-matrix-zeroes': { slug: 'set-matrix-zeroes', inCuratedDataset: true },
  'arrays/faqs-medium/two-sum': { slug: 'two-sum', inCuratedDataset: true },
  'arrays/faqs-medium/3-sum': { slug: '3sum', inCuratedDataset: true },
  'arrays/faqs-medium/4-sum': { slug: '4sum', inCuratedDataset: true },
  'arrays/faqs-medium/sort-an-array-of-0s-1s-and-2s': { slug: 'sort-colors', inCuratedDataset: true },
  'arrays/faqs-medium/kadanes-algorithm': { slug: 'maximum-subarray', inCuratedDataset: true },
  'arrays/faqs-medium/next-permutation': { slug: 'next-permutation', inCuratedDataset: true },
  'arrays/faqs-hard/majority-element-ii': { slug: 'majority-element-ii' },
  'arrays/faqs-hard/reverse-pairs': { slug: 'reverse-pairs' },
  'arrays/faqs-hard/maximum-product-subarray-in-an-array': { slug: 'maximum-product-subarray', inCuratedDataset: true },

  // === Hashing ===
  'hashing/faqs/longest-consecutive-sequence-in-an-array': { slug: 'longest-consecutive-sequence', inCuratedDataset: true },
  'hashing/faqs/count-subarrays-with-given-sum': { slug: 'subarray-sum-equals-k', inCuratedDataset: true },

  // === Binary Search ===
  'binary-search/fundamentals/search-x-in-sorted-array': { slug: 'binary-search', inCuratedDataset: true },
  'binary-search/logic-building/search-insert-position': { slug: 'search-insert-position', inCuratedDataset: true },
  'binary-search/logic-building/first-and-last-occurrence': { slug: 'find-first-and-last-position-of-element-in-sorted-array', inCuratedDataset: true },
  'binary-search/logic-building/search-in-rotated-sorted-array-i': { slug: 'search-in-rotated-sorted-array', inCuratedDataset: true },
  'binary-search/logic-building/search-in-rotated-sorted-array-ii': { slug: 'search-in-rotated-sorted-array-ii', inCuratedDataset: true },
  'binary-search/logic-building/find-minimum-in-rotated-sorted-array': { slug: 'find-minimum-in-rotated-sorted-array', inCuratedDataset: true },
  'binary-search/logic-building/single-element-in-sorted-array': { slug: 'single-element-in-a-sorted-array', inCuratedDataset: true },
  'binary-search/on-answers/find-square-root-of-a-number': { slug: 'sqrtx', inCuratedDataset: true },
  'binary-search/on-answers/find-the-smallest-divisor': { slug: 'find-the-smallest-divisor-given-a-threshold', inCuratedDataset: true },
  'binary-search/on-answers/koko-eating-bananas': { slug: 'koko-eating-bananas', inCuratedDataset: true },
  'binary-search/on-answers/minimum-days-to-make-m-bouquets': { slug: 'minimum-number-of-days-to-make-m-bouquets', inCuratedDataset: true },
  'binary-search/on-answers/capacity-to-ship-packages-within-d-days': { slug: 'capacity-to-ship-packages-within-d-days', inCuratedDataset: true },
  'binary-search/on-answers/kth-missing-positive-number': { slug: 'kth-missing-positive-number', inCuratedDataset: true },
  'binary-search/faqs/find-peak-element': { slug: 'find-peak-element', inCuratedDataset: true },
  'binary-search/faqs/median-of-2-sorted-arrays': { slug: 'median-of-two-sorted-arrays', inCuratedDataset: true },
  'binary-search/faqs/split-array-largest-sum': { slug: 'split-array-largest-sum', inCuratedDataset: true },
  'binary-search/2d-arrays/search-in-a-2d-matrix': { slug: 'search-a-2d-matrix', inCuratedDataset: true },
  'binary-search/2d-arrays/search-in-2d-matrix-ii': { slug: 'search-a-2d-matrix-ii', inCuratedDataset: true },
  'binary-search/2d-arrays/find-peak-element-ii': { slug: 'find-a-peak-element-ii' },

  // === Strings (Basic and Medium) ===
  'strings-basic-and-medium/parentheses/remove-outermost-parentheses': { slug: 'remove-outermost-parentheses' },
  'strings-basic-and-medium/parentheses/maximum-nesting-depth-of-the-parentheses': { slug: 'maximum-nesting-depth-of-the-parentheses' },
  'strings-basic-and-medium/string-conversions/roman-to-integer': { slug: 'roman-to-integer', inCuratedDataset: true },
  'strings-basic-and-medium/string-conversions/string-to-integer-atoi': { slug: 'string-to-integer-atoi', inCuratedDataset: true },
  'strings-basic-and-medium/substring-problems/longest-palindromic-substring': { slug: 'longest-palindromic-substring', inCuratedDataset: true },
  'strings-basic-and-medium/substring-problems/sum-of-beauty-of-all-substrings': { slug: 'sum-of-beauty-of-all-substrings' },

  // === Recursion ===
  'recursion/implementation-problems/pow-x-n': { slug: 'powx-n', inCuratedDataset: true },
  'recursion/implementation-problems/generate-parentheses': { slug: 'generate-parentheses', inCuratedDataset: true },
  'recursion/implementation-problems/power-set': { slug: 'subsets', inCuratedDataset: true },
  'recursion/implementation-problems/count-good-numbers': { slug: 'count-good-numbers' },
  'recursion/faqs-medium/combination-sum': { slug: 'combination-sum', inCuratedDataset: true },
  'recursion/faqs-medium/combination-sum-ii': { slug: 'combination-sum-ii', inCuratedDataset: true },
  'recursion/faqs-medium/subsets-ii': { slug: 'subsets-ii', inCuratedDataset: true },
  'recursion/faqs-medium/combination-sum-iii': { slug: 'combination-sum-iii', inCuratedDataset: true },
  'recursion/hard/letter-combinations-of-a-phone-number': { slug: 'letter-combinations-of-a-phone-number', inCuratedDataset: true },
  'recursion/faqs-hard/palindrome-partitioning': { slug: 'palindrome-partitioning', inCuratedDataset: true },
  'recursion/faqs-hard/word-search': { slug: 'word-search', inCuratedDataset: true },
  'recursion/faqs-hard/n-queen': { slug: 'n-queens', inCuratedDataset: true },
  'recursion/faqs-hard/sudoku-solver': { slug: 'sudoku-solver', inCuratedDataset: true },
  'recursion/faqs-hard/expression-add-operators': { slug: 'expression-add-operators' },

  // === Linked-List ===
  'linked-list/logic-building/add-two-numbers-in-linked-list': { slug: 'add-two-numbers', inCuratedDataset: true },
  'linked-list/logic-building/segregate-odd-and-even-nodes-in-linked-list': { slug: 'odd-even-linked-list', inCuratedDataset: true },
  'linked-list/logic-building/remove-nth-node-from-the-back-of-the-ll': { slug: 'remove-nth-node-from-end-of-list', inCuratedDataset: true },
  'linked-list/logic-building/reverse-a-ll': { slug: 'reverse-linked-list', inCuratedDataset: true },
  'linked-list/faqs-medium/find-middle-of-linked-list': { slug: 'middle-of-the-linked-list', inCuratedDataset: true },
  'linked-list/faqs-medium/delete-the-middle-node-in-ll': { slug: 'delete-the-middle-node-of-a-linked-list', inCuratedDataset: true },
  'linked-list/faqs-medium/check-if-ll-is-palindrome-or-not': { slug: 'palindrome-linked-list', inCuratedDataset: true },
  'linked-list/faqs-medium/find-the-intersection-point-of-y-ll': { slug: 'intersection-of-two-linked-lists', inCuratedDataset: true },
  'linked-list/faqs-medium/detect-a-loop-in-ll': { slug: 'linked-list-cycle', inCuratedDataset: true },
  'linked-list/faqs-medium/find-the-starting-point-in-ll': { slug: 'linked-list-cycle-ii', inCuratedDataset: true },
  'linked-list/faqs-hard/reverse-ll-in-group-of-given-size-k': { slug: 'reverse-nodes-in-k-group', inCuratedDataset: true },
  'linked-list/faqs-hard/rotate-a-ll': { slug: 'rotate-list', inCuratedDataset: true },
  'linked-list/faqs-hard/merge-two-sorted-lists': { slug: 'merge-two-sorted-lists', inCuratedDataset: true },
  'linked-list/faqs-hard/sort-ll': { slug: 'sort-list', inCuratedDataset: true },
  'linked-list/faqs-hard/clone-a-ll-with-random-and-next-pointer': { slug: 'copy-list-with-random-pointer', inCuratedDataset: true },

  // === Bit Manipulation ===
  'bit-manipulation/bit-fundamentals/check-if-a-number-is-power-of-2-or-not': { slug: 'power-of-two', inCuratedDataset: true },
  'bit-manipulation/bit-fundamentals/count-the-number-of-set-bits': { slug: 'number-of-1-bits', inCuratedDataset: true },
  'bit-manipulation/problems/minimum-bit-flips-to-convert-number': { slug: 'minimum-bit-flips-to-convert-number' },
  'bit-manipulation/problems/single-number-i': { slug: 'single-number', inCuratedDataset: true },
  'bit-manipulation/problems/single-number-ii': { slug: 'single-number-ii' },
  'bit-manipulation/problems/single-number-iii': { slug: 'single-number-iii' },
  'bit-manipulation/problems/divide-two-numbers-without-multiplication-and-division': { slug: 'divide-two-integers', inCuratedDataset: true },
  'bit-manipulation/problems/power-set-bit-manipulation': { slug: 'subsets', inCuratedDataset: true },

  // === Greedy Algorithms ===
  'greedy-algorithms/easy/assign-cookies': { slug: 'assign-cookies', inCuratedDataset: true },
  'greedy-algorithms/easy/lemonade-change': { slug: 'lemonade-change', inCuratedDataset: true },
  'greedy-algorithms/easy/jump-game-i': { slug: 'jump-game', inCuratedDataset: true },
  'greedy-algorithms/scheduling-and-interval-problems/non-overlapping-intervals': { slug: 'non-overlapping-intervals', inCuratedDataset: true },
  'greedy-algorithms/scheduling-and-interval-problems/insert-interval': { slug: 'insert-interval', inCuratedDataset: true },
  'greedy-algorithms/scheduling-and-interval-problems/merge-intervals': { slug: 'merge-intervals', inCuratedDataset: true },
  'greedy-algorithms/hard/valid-parenthesis-checker': { slug: 'valid-parenthesis-string', inCuratedDataset: true },
  'greedy-algorithms/hard/candy': { slug: 'candy', inCuratedDataset: true },
  'greedy-algorithms/hard/jump-game-ii': { slug: 'jump-game-ii', inCuratedDataset: true },

  // === Sliding Window / 2 Pointer ===
  'sliding-window-2-pointer/constant-window/maximum-points-you-can-obtain-from-cards': { slug: 'maximum-points-you-can-obtain-from-cards', inCuratedDataset: true },
  'sliding-window-2-pointer/longest-and-smallest-window-problems/longest-substring-without-repeating-characters': { slug: 'longest-substring-without-repeating-characters', inCuratedDataset: true },
  'sliding-window-2-pointer/longest-and-smallest-window-problems/max-consecutive-ones-iii': { slug: 'max-consecutive-ones-iii', inCuratedDataset: true },
  'sliding-window-2-pointer/longest-and-smallest-window-problems/fruit-into-baskets': { slug: 'fruit-into-baskets', inCuratedDataset: true },
  'sliding-window-2-pointer/longest-and-smallest-window-problems/longest-substring-with-at-most-k-distinct-characters': { slug: 'longest-substring-with-at-most-k-distinct-characters' },
  'sliding-window-2-pointer/longest-and-smallest-window-problems/longest-repeating-character-replacement': { slug: 'longest-repeating-character-replacement', inCuratedDataset: true },
  'sliding-window-2-pointer/longest-and-smallest-window-problems/minimum-window-substring': { slug: 'minimum-window-substring', inCuratedDataset: true },
  'sliding-window-2-pointer/counting-subarrays-substrings-problems/number-of-substrings-containing-all-three-characters': { slug: 'number-of-substrings-containing-all-three-characters' },
  'sliding-window-2-pointer/counting-subarrays-substrings-problems/binary-subarrays-with-sum': { slug: 'binary-subarrays-with-sum', inCuratedDataset: true },
  'sliding-window-2-pointer/counting-subarrays-substrings-problems/count-number-of-nice-subarrays': { slug: 'count-number-of-nice-subarrays' },
  'sliding-window-2-pointer/counting-subarrays-substrings-problems/subarrays-with-k-different-integers': { slug: 'subarrays-with-k-different-integers', inCuratedDataset: true },

  // === Stack / Queues ===
  'stack-queues/implementation/implement-stack-using-queue': { slug: 'implement-stack-using-queues', inCuratedDataset: true },
  'stack-queues/implementation/implement-queue-using-stack': { slug: 'implement-queue-using-stacks', inCuratedDataset: true },
  'stack-queues/implementation/balanced-paranthesis': { slug: 'valid-parentheses', inCuratedDataset: true },
  'stack-queues/monotonic-stack/next-greater-element': { slug: 'next-greater-element-i', inCuratedDataset: true },
  'stack-queues/monotonic-stack/next-greater-element-2': { slug: 'next-greater-element-ii', inCuratedDataset: true },
  'stack-queues/monotonic-stack/asteroid-collision': { slug: 'asteroid-collision', inCuratedDataset: true },
  'stack-queues/monotonic-stack/sum-of-subarray-minimums': { slug: 'sum-of-subarray-minimums', inCuratedDataset: true },
  'stack-queues/monotonic-stack/sum-of-subarray-ranges': { slug: 'sum-of-subarray-ranges', inCuratedDataset: true },
  'stack-queues/monotonic-stack/remove-k-digits': { slug: 'remove-k-digits', inCuratedDataset: true },
  'stack-queues/faqs/implement-min-stack': { slug: 'min-stack', inCuratedDataset: true },
  'stack-queues/faqs/sliding-window-maximum': { slug: 'sliding-window-maximum', inCuratedDataset: true },
  'stack-queues/faqs/trapping-rainwater': { slug: 'trapping-rain-water', inCuratedDataset: true },
  'stack-queues/faqs/largest-rectangle-in-a-histogram': { slug: 'largest-rectangle-in-histogram', inCuratedDataset: true },
  'stack-queues/faqs/maximum-rectangles': { slug: 'maximal-rectangle', inCuratedDataset: true },
  'stack-queues/faqs/stock-span-problem': { slug: 'online-stock-span', inCuratedDataset: true },
  'stack-queues/faqs/lru-cache': { slug: 'lru-cache', inCuratedDataset: true },
  'stack-queues/faqs/lfu-cache': { slug: 'lfu-cache', inCuratedDataset: true },

  // === Binary Trees ===
  'binary-trees/theory-traversals/inorder-traversal': { slug: 'binary-tree-inorder-traversal', inCuratedDataset: true },
  'binary-trees/theory-traversals/preorder-traversal': { slug: 'binary-tree-preorder-traversal', inCuratedDataset: true },
  'binary-trees/theory-traversals/postorder-traversal': { slug: 'binary-tree-postorder-traversal', inCuratedDataset: true },
  'binary-trees/theory-traversals/level-order-traversal': { slug: 'binary-tree-level-order-traversal', inCuratedDataset: true },
  'binary-trees/medium-problems/maximum-depth-in-bt': { slug: 'maximum-depth-of-binary-tree', inCuratedDataset: true },
  'binary-trees/medium-problems/check-if-two-trees-are-identical-or-not': { slug: 'same-tree', inCuratedDataset: true },
  'binary-trees/medium-problems/check-for-balanced-binary-tree': { slug: 'balanced-binary-tree', inCuratedDataset: true },
  'binary-trees/medium-problems/diameter-of-binary-tree': { slug: 'diameter-of-binary-tree', inCuratedDataset: true },
  'binary-trees/medium-problems/maximum-path-sum': { slug: 'binary-tree-maximum-path-sum', inCuratedDataset: true },
  'binary-trees/medium-problems/check-for-symmetrical-bts': { slug: 'symmetric-tree', inCuratedDataset: true },
  'binary-trees/faqs/zig-zag-or-spiral-traversal': { slug: 'binary-tree-zigzag-level-order-traversal', inCuratedDataset: true },
  'binary-trees/faqs/vertical-order-traversal': { slug: 'vertical-order-traversal-of-a-binary-tree', inCuratedDataset: true },
  'binary-trees/faqs/right-left-view-of-bt': { slug: 'binary-tree-right-side-view', inCuratedDataset: true },
  'binary-trees/faqs/lowest-common-ancestor-in-bt': { slug: 'lowest-common-ancestor-of-a-binary-tree', inCuratedDataset: true },
  'binary-trees/faqs/maximum-width-of-bt': { slug: 'maximum-width-of-binary-tree', inCuratedDataset: true },
  'binary-trees/faqs/print-all-nodes-at-a-distance-of-k-in-bt': { slug: 'all-nodes-distance-k-in-binary-tree', inCuratedDataset: true },
  'binary-trees/faqs/minimum-time-taken-to-burn-the-bt-from-a-given-node': { slug: 'amount-of-time-for-binary-tree-to-be-infected' },
  'binary-trees/faqs/count-total-nodes-in-a-complete-bt': { slug: 'count-complete-tree-nodes' },
  'binary-trees/faqs/flatten-binary-tree-to-linked-list': { slug: 'flatten-binary-tree-to-linked-list', inCuratedDataset: true },
  'binary-trees/construction-problems/construct-a-bt-from-preorder-and-inorder': { slug: 'construct-binary-tree-from-preorder-and-inorder-traversal', inCuratedDataset: true },
  'binary-trees/construction-problems/construct-a-bt-from-postorder-and-inorder': { slug: 'construct-binary-tree-from-inorder-and-postorder-traversal', inCuratedDataset: true },
  'binary-trees/construction-problems/serialize-and-de-serialize-bt': { slug: 'serialize-and-deserialize-binary-tree', inCuratedDataset: true },

  // === Binary Search Trees ===
  'binary-search-trees/theory-and-basics/search-in-bst': { slug: 'search-in-a-binary-search-tree', inCuratedDataset: true },
  'binary-search-trees/medium/insert-a-given-node-in-bst': { slug: 'insert-into-a-binary-search-tree', inCuratedDataset: true },
  'binary-search-trees/medium/delete-a-node-in-bst': { slug: 'delete-node-in-a-bst', inCuratedDataset: true },
  'binary-search-trees/medium/kth-smallest-and-largest-element-in-bst': { slug: 'kth-smallest-element-in-a-bst', inCuratedDataset: true, note: 'LeetCode #230 covers Kth Smallest in BST.' },
  'binary-search-trees/medium/check-if-a-tree-is-a-bst-or-not': { slug: 'validate-binary-search-tree', inCuratedDataset: true },
  'binary-search-trees/medium/lca-in-bst': { slug: 'lowest-common-ancestor-of-a-binary-search-tree', inCuratedDataset: true },
  'binary-search-trees/medium/construct-a-bst-from-a-preorder-traversal': { slug: 'construct-binary-search-tree-from-preorder-traversal' },
  'binary-search-trees/faqs/bst-iterator': { slug: 'binary-search-tree-iterator', inCuratedDataset: true },
  'binary-search-trees/faqs/two-sum-in-bst': { slug: 'two-sum-iv-input-is-a-bst', inCuratedDataset: true },
  'binary-search-trees/faqs/correct-bst-with-two-nodes-swapped': { slug: 'recover-binary-search-tree', inCuratedDataset: true },

  // === Heaps ===
  'heaps/theory-and-implementation/k-th-largest-element-in-an-array': { slug: 'kth-largest-element-in-an-array', inCuratedDataset: true },

  // === Graphs ===
  'graphs/traversal-problems/number-of-provinces': { slug: 'number-of-provinces', inCuratedDataset: true },
  'graphs/traversal-problems/number-of-islands': { slug: 'number-of-islands', inCuratedDataset: true },
  'graphs/traversal-problems/flood-fill-algorithm': { slug: 'flood-fill', inCuratedDataset: true },
  'graphs/traversal-problems/number-of-enclaves': { slug: 'number-of-enclaves', inCuratedDataset: true },
  'graphs/traversal-problems/rotten-oranges': { slug: 'rotting-oranges', inCuratedDataset: true },
  'graphs/traversal-problems/distance-of-nearest-cell-having-one': { slug: '01-matrix', inCuratedDataset: true, note: '01 Matrix mirrors the same multi-source BFS pattern.' },
  'graphs/traversal-problems/surrounded-regions': { slug: 'surrounded-regions', inCuratedDataset: true },
  'graphs/cycles/bipartite-graph': { slug: 'is-graph-bipartite', inCuratedDataset: true },
  'graphs/hard-problems/find-eventual-safe-states': { slug: 'find-eventual-safe-states' },
  'graphs/hard-problems/course-schedule-i': { slug: 'course-schedule', inCuratedDataset: true },
  'graphs/hard-problems/course-schedule-ii': { slug: 'course-schedule-ii', inCuratedDataset: true },
  'graphs/hard-problems/alien-dictionary': { slug: 'alien-dictionary', inCuratedDataset: true },
  'graphs/hard-problems/word-ladder-i': { slug: 'word-ladder', inCuratedDataset: true },
  'graphs/hard-problems/word-ladder-ii': { slug: 'word-ladder-ii' },
  'graphs/shortest-path-algorithms/shortest-distance-in-a-binary-maze': { slug: 'shortest-path-in-binary-matrix', inCuratedDataset: true, note: 'LeetCode #1091 uses 8 directions; TUF uses 4 directions.' },
  'graphs/shortest-path-algorithms/path-with-minimum-effort': { slug: 'path-with-minimum-effort' },
  'graphs/shortest-path-algorithms/cheapest-flight-within-k-stops': { slug: 'cheapest-flights-within-k-stops', inCuratedDataset: true },
  'graphs/shortest-path-algorithms/number-of-ways-to-arrive-at-destination': { slug: 'number-of-ways-to-arrive-at-destination' },
  'graphs/shortest-path-algorithms/find-the-city-with-the-smallest-number-of-neighbors': { slug: 'find-the-city-with-the-smallest-number-of-neighbors-at-a-threshold-distance' },
  'graphs/shortest-path-algorithms/network-delay-time': { slug: 'network-delay-time', inCuratedDataset: true },
  'graphs/shortest-path-algorithms/swim-in-rising-water': { slug: 'swim-in-rising-water', inCuratedDataset: true },
  'graphs/hard-problems-ii/number-of-operations-to-make-network-connected': { slug: 'number-of-operations-to-make-network-connected' },
  'graphs/hard-problems-ii/accounts-merge': { slug: 'accounts-merge' },
  'graphs/hard-problems-ii/number-of-islands-ii': { slug: 'number-of-islands-ii' },
  'graphs/hard-problems-ii/making-a-large-island': { slug: 'making-a-large-island' },
  'graphs/hard-problems-ii/most-stones-removed-with-same-row-or-column': { slug: 'most-stones-removed-with-same-row-or-column' },
  'graphs/additional-algorithms/bridges-in-graph': { slug: 'critical-connections-in-a-network' },

  // === Dynamic Programming ===
  'dynamic-programming/1d-dp/climbing-stairs': { slug: 'climbing-stairs', inCuratedDataset: true },
  'dynamic-programming/1d-dp/maximum-sum-of-non-adjacent-elements': { slug: 'house-robber', inCuratedDataset: true },
  'dynamic-programming/1d-dp/house-robber': { slug: 'house-robber-ii', inCuratedDataset: true, note: 'A2Z circular House Robber maps to LC #213.' },
  'dynamic-programming/dp-on-grids/grid-unique-paths': { slug: 'unique-paths', inCuratedDataset: true },
  'dynamic-programming/dp-on-grids/unique-paths-ii': { slug: 'unique-paths-ii', inCuratedDataset: true },
  'dynamic-programming/dp-on-grids/minimum-falling-path-sum': { slug: 'minimum-falling-path-sum' },
  'dynamic-programming/dp-on-grids/triangle': { slug: 'triangle' },
  'dynamic-programming/dp-on-grids/cherry-pickup-ii': { slug: 'cherry-pickup-ii' },
  'dynamic-programming/dp-on-grids/count-square-submatrices-with-all-ones': { slug: 'count-square-submatrices-with-all-ones' },
  'dynamic-programming/dp-on-stocks/best-time-to-buy-and-sell-stock': { slug: 'best-time-to-buy-and-sell-stock', inCuratedDataset: true },
  'dynamic-programming/dp-on-stocks/best-time-to-buy-and-sell-stock-ii': { slug: 'best-time-to-buy-and-sell-stock-ii' },
  'dynamic-programming/dp-on-stocks/best-time-to-buy-and-sell-stock-iii': { slug: 'best-time-to-buy-and-sell-stock-iii', inCuratedDataset: true },
  'dynamic-programming/dp-on-stocks/best-time-to-buy-and-sell-stock-iv': { slug: 'best-time-to-buy-and-sell-stock-iv' },
  'dynamic-programming/dp-on-stocks/best-time-to-buy-and-sell-stock-with-transaction-fees': { slug: 'best-time-to-buy-and-sell-stock-with-transaction-fee' },
  'dynamic-programming/dp-on-stocks/best-time-to-buy-and-sell-stock-with-cooldown': { slug: 'best-time-to-buy-and-sell-stock-with-cooldown', inCuratedDataset: true },
  'dynamic-programming/dp-on-subsequences/partition-equal-subset-sum': { slug: 'partition-equal-subset-sum', inCuratedDataset: true },
  'dynamic-programming/dp-on-subsequences/partition-a-set-into-two-subsets-with-minimum-absolute-sum-difference': { slug: 'partition-array-into-two-arrays-to-minimize-sum-difference' },
  'dynamic-programming/dp-on-subsequences/minimum-coins': { slug: 'coin-change', inCuratedDataset: true },
  'dynamic-programming/dp-on-subsequences/target-sum': { slug: 'target-sum', inCuratedDataset: true },
  'dynamic-programming/dp-on-subsequences/coin-change-ii': { slug: 'coin-change-ii', inCuratedDataset: true },
  'dynamic-programming/lis/longest-increasing-subsequence': { slug: 'longest-increasing-subsequence', inCuratedDataset: true },
  'dynamic-programming/lis/largest-divisible-subset': { slug: 'largest-divisible-subset' },
  'dynamic-programming/lis/longest-string-chain': { slug: 'longest-string-chain' },
  'dynamic-programming/lis/number-of-longest-increasing-subsequences': { slug: 'number-of-longest-increasing-subsequence' },
  'dynamic-programming/dp-on-strings/longest-common-subsequence': { slug: 'longest-common-subsequence', inCuratedDataset: true },
  'dynamic-programming/dp-on-strings/longest-palindromic-subsequence': { slug: 'longest-palindromic-subsequence', inCuratedDataset: true },
  'dynamic-programming/dp-on-strings/minimum-insertions-to-make-string-palindrome': { slug: 'minimum-insertion-steps-to-make-a-string-palindrome' },
  'dynamic-programming/dp-on-strings/minimum-insertions-or-deletions-to-convert-string-a-to-b': { slug: 'delete-operation-for-two-strings' },
  'dynamic-programming/dp-on-strings/shortest-common-supersequence': { slug: 'shortest-common-supersequence', inCuratedDataset: true },
  'dynamic-programming/dp-on-strings/distinct-subsequences': { slug: 'distinct-subsequences', inCuratedDataset: true },
  'dynamic-programming/dp-on-strings/edit-distance': { slug: 'edit-distance', inCuratedDataset: true },
  'dynamic-programming/dp-on-strings/wildcard-matching': { slug: 'wildcard-matching' },
  'dynamic-programming/dp-on-strings/word-break': { slug: 'word-break', inCuratedDataset: true },
  'dynamic-programming/mcm-dp/burst-balloons': { slug: 'burst-balloons', inCuratedDataset: true },
  'dynamic-programming/mcm-dp/palindrome-partitioning-ii': { slug: 'palindrome-partitioning-ii' },
  'dynamic-programming/mcm-dp/partition-array-for-maximum-sum': { slug: 'partition-array-for-maximum-sum' },
  'dynamic-programming/mcm-dp/minimum-cost-to-cut-the-stick': { slug: 'minimum-cost-to-cut-a-stick' },

  // === Tries ===
  'tries/theory/trie-implementation-and-operations': { slug: 'implement-trie-prefix-tree' },
  'tries/problems/maximum-xor-of-two-numbers-in-an-array': { slug: 'maximum-xor-of-two-numbers-in-an-array' },

  // === Strings (Advanced Algo) ===
  'strings-advanced-algo/medium-problems/reverse-every-word-in-a-string': { slug: 'reverse-words-in-a-string', inCuratedDataset: true },
  'strings-advanced-algo/medium-problems/count-and-say': { slug: 'count-and-say' },
  'strings-advanced-algo/advanced-problems-less-asked/shortest-palindrome': { slug: 'shortest-palindrome', inCuratedDataset: true },
  'strings-advanced-algo/advanced-problems-less-asked/longest-happy-prefix': { slug: 'longest-happy-prefix' },
};

/**
 * Ambiguous or variant A2Z problems intentionally excluded from auto-mapping
 * until manually verified so no wrong LeetCode link is ever shown.
 */
export const A2Z_LEETCODE_MANUAL_REVIEW: ManualReviewEntry[] = [
  {
    id: 'beginner-problems/basic-maths/reverse-a-number',
    a2zTitle: 'Reverse a number',
    candidateSlug: 'reverse-integer',
    reason: 'LC #7 handles 32-bit signed overflow returning 0; Basic Maths version reverses digits of positive integers.',
  },
  {
    id: 'beginner-problems/basic-maths/count-of-prime-numbers-till-n',
    a2zTitle: 'Count of Prime Numbers till N',
    candidateSlug: 'count-primes',
    reason: 'LC #204 counts strictly less than n whereas till N may be inclusive.',
  },
  {
    id: 'beginner-problems/basic-strings/reverse-a-string-ii',
    a2zTitle: 'Reverse a String II',
    candidateSlug: 'reverse-string',
    reason: 'Name collides with LC #541 Reverse String II (different 2k problem); Striver version may be char-array reverse.',
  },
  {
    id: 'beginner-problems/basic-strings/palindrome-check',
    a2zTitle: 'Palindrome Check',
    candidateSlug: 'valid-palindrome',
    reason: 'Simple string check vs LC #125 alphanumeric filtering.',
  },
  {
    id: 'arrays/fundamentals/left-rotate-array-by-k-places',
    a2zTitle: 'Left Rotate Array by K Places',
    candidateSlug: 'rotate-array',
    reason: 'TUF rotates LEFT by K; LC #189 rotates RIGHT by K.',
  },
  {
    id: 'arrays/faqs-medium/leaders-in-an-array',
    a2zTitle: 'Leaders in an Array',
    candidateSlug: 'buildings-with-an-ocean-view',
    reason: 'TUF links premium LC #1762 Buildings With an Ocean View while GFG uses Leaders in an Array.',
  },
  {
    id: 'arrays/faqs-medium/pascals-triangle-iii',
    a2zTitle: "Pascal's Triangle III",
    reason: 'TUF A2Z sheet has no LeetCode link attached to Pascal’s Triangle III.',
  },
  {
    id: 'arrays/faqs-hard/merge-two-sorted-arrays-without-extra-space',
    a2zTitle: 'Merge two sorted arrays without extra space',
    candidateSlug: 'merge-sorted-array',
    reason: 'Two-array gap method vs LC #88 single padded nums1 array.',
  },
  {
    id: 'recursion/faqs-medium/subsets-i',
    a2zTitle: 'Subsets I',
    reason: 'In A2Z Recursion FAQs, Subsets I is Subset Sums (Power Set is already mapped to subsets).',
  },
  {
    id: 'linked-list/fundamentals-single-ll/delete-the-element-with-value-x',
    a2zTitle: 'Delete the element with value X',
    candidateSlug: 'remove-linked-list-elements',
    reason: 'Single value deletion vs LC #203 removing all occurrences / LC #237 without head.',
  },
  {
    id: 'dynamic-programming/mcm-dp/different-ways-to-evaluate-a-boolean-expression',
    a2zTitle: 'Different Ways to Evaluate a Boolean Expression',
    candidateSlug: 'parsing-a-boolean-expression',
    reason: 'Counting ways to evaluate to True vs LC #1106 evaluating boolean expression value.',
  },
  {
    id: 'strings-advanced-algo/medium-problems/minimum-number-of-bracket-reversals-to-make-an-expression-balanced',
    a2zTitle: 'Minimum number of bracket reversals to make an expression balanced',
    candidateSlug: 'minimum-add-to-make-parentheses-valid',
    reason: 'Reversals (half pairs rounded up) vs insertions (LC #921).',
  },
  {
    id: 'tries/problems/maximum-xor-with-an-element-from-an-array',
    a2zTitle: 'Maximum Xor with an element from an array',
    candidateSlug: 'maximum-xor-with-an-element-from-array',
    reason: 'Slug returned not-found during verification; queued for manual slug check instead of guessing.',
  },
];
