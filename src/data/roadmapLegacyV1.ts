// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-3GT7GYBR6X
/**
 * Immutable snapshot of v1 seeded titles (before JavaScript was added in Task J1)
 * used by migrateRoadmap to safely detect untouched default tasks vs user edits.
 */
export const OLD_V1_DEFAULT_TITLES: Record<string, string> = {
  'w1-t1': 'Java: study variables, primitive data types, and operators',
  'w1-t2': 'Java: master if-else, switch, for/while/do-while loops',
  'w1-t3': 'Java: write 5 programs on loops, primes, and number patterns',
  'w1-t4': 'DSA: solve 6 basic math & loop problems (Striver A2Z Step 1)',
  'w1-t5': 'Java: dry-run 10 nested loop & condition tracing snippets',
  'w1-t6': 'Sunday revision & 45-min Java syntax + loops mock quiz',
  'w2-t1': 'Java: learn methods, pass-by-value, 1D/2D arrays & StringBuilder',
  'w2-t2': 'Java: write 5 programs on array traversal, matrix & string manipulation',
  'w2-t3': 'DSA: solve 8 easy array problems (two-sum, rotate, max subarray)',
  'w2-t4': 'DSA: implement linear search, second-largest & prefix sum from scratch',
  'w2-t5': 'Code review: refactor Week 1-2 solutions into clean helper methods',
  'w2-t6': 'Sunday revision & timed 2-problem array mock test',
  'w3-t1': 'Java OOP: study classes, objects, constructors & access modifiers',
  'w3-t2': 'Java OOP: learn inheritance, polymorphism, encapsulation & abstraction',
  'w3-t3': 'Java OOP: build 5 mini programs (BankAccount, Shape hierarchy, etc.)',
  'w3-t4': 'DSA: solve 8 string problems (palindrome, anagram, longest prefix)',
  'w3-t5': 'DSA: revisit 3 missed array problems from Week 2 without hints',
  'w3-t6': 'Sunday revision & OOP concepts + string coding mock test',
  'w4-t1': 'DSA: master Big-O time & space complexity with recursion tree basics',
  'w4-t2': 'JavaScript: learn ES6 (let/const, arrow fns, destructuring, map/filter)',
  'w4-t3': 'JavaScript: build a small DOM interactive todo/counter script',
  'w4-t4': 'DSA: solve 8 mixed Arrays + Strings problems on LeetCode',
  'w4-t5': 'Analyze time & space complexity of all Month 1 solved problems',
  'w4-t6': 'Sunday Month 1 grand revision + 60-min timed DSA mock test',
  'w5-t1': 'DSA: study Singly & Doubly Linked Lists (pointers, fast/slow)',
  'w5-t2': 'Python: learn syntax, lists, tuples, dicts, sets & comprehensions',
  'w5-t3': 'DSA: solve 8 Linked List problems on LeetCode (reverse, cycle, merge)',
  'w5-t4': 'Python: write 5 utility scripts using dicts & list comprehensions',
  'w5-t5': 'DSA: review 3 tricky Month 1 array/string questions',
  'w5-t6': 'Sunday revision & Linked List timed mock test (2 mediums)',
  'w6-t1': 'DSA: study Stack, Queue, Monotonic Stack & Circular Queue patterns',
  'w6-t2': 'React: study JSX, functional components, props & conditional rendering',
  'w6-t3': 'DSA: solve 9 Stack & Queue problems (valid parens, next greater element)',
  'w6-t4': 'React: build reusable ProfileCard & BadgeList UI components',
  'w6-t5': 'Python: practice 5 stack/queue problems using collections.deque',
  'w6-t6': 'Sunday revision & Stack/Queue + React props mini mock review',
  'w7-t1': 'DSA: master Binary Search on arrays & Binary Search on answer space',
  'w7-t2': 'Python: learn functions, *args/**kwargs, OOP classes & file handling',
  'w7-t3': 'React: master useState, controlled forms & lifting state up',
  'w7-t4': 'DSA: solve 9 Binary Search problems (rotated array, koko bananas)',
  'w7-t5': 'Python: build a CLI JSON/CSV expense tracker with file persistence',
  'w7-t6': 'Sunday revision & Binary Search timed 2-question mock test',
  'w8-t1': 'DSA: study Binary Trees (DFS/BFS traversals) & BST operations',
  'w8-t2': 'React: master useEffect, custom hooks & API fetching states',
  'w8-t3': 'DSA: solve 9 Tree/BST problems on LeetCode (level order, LCA, depth)',
  'w8-t4': 'Build 1 React project (API-driven multi-view app with clean state)',
  'w8-t5': 'Deploy React project preview & document features in README',
  'w8-t6': 'Sunday Month 2 revision + 60-min mixed DSA mock test',
};

export const OLD_V1_WEEK_TITLES: Record<string, { title: string; theme: string }> = {
  w1: {
    title: 'Week 1: Java Basics & Control Flow',
    theme: 'Java fundamentals, conditionals, loops & starter DSA',
  },
  w2: {
    title: 'Week 2: Methods, Arrays & Strings',
    theme: 'Java arrays/strings + DSA arrays foundation',
  },
  w3: {
    title: 'Week 3: Java OOP & DSA Strings',
    theme: 'Object-Oriented Programming pillars + string algorithms',
  },
  w4: {
    title: 'Week 4: Big-O Complexity & JavaScript Basics',
    theme: 'Complexity analysis, ES6/DOM & Month 1 consolidation',
  },
  w5: {
    title: 'Week 5: Linked Lists & Python Basics',
    theme: 'Pointer manipulation + Python syntax & core collections',
  },
  w6: {
    title: 'Week 6: Stacks, Queues & React Components',
    theme: 'Linear ADTs + declarative React UI fundamentals',
  },
  w7: {
    title: 'Week 7: Binary Search, Python OOP & React State',
    theme: 'Search space reduction + Python OOP + stateful React UI',
  },
  w8: {
    title: 'Week 8: Trees, React Hooks & React Project',
    theme: 'Binary trees/BST + useEffect + shipping 1 React app',
  },
};
