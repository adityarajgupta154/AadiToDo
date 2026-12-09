import type {
  GoalStripItem,
  HeaderTexts,
  MonthNumber,
  SeedMonth,
  SeedProject,
  SeedResource,
  SeedTask,
  SeedWeek,
  TaskTrack,
  TaskType,
  TimetableEntry,
} from '@/types';

export const ROADMAP_VERSION = 2;

type TaskTuple =
  | [title: string, type: TaskType, estMinutes: number, track: TaskTrack]
  | [id: string, title: string, type: TaskType, estMinutes: number, track: TaskTrack];

function createTasks(weekId: string, entries: TaskTuple[]): SeedTask[] {
  return entries.map((entry, idx) => {
    if (entry.length === 5) {
      const [id, title, type, estMinutes, track] = entry;
      return { id, weekId, title, type, estMinutes, order: idx + 1, track };
    }
    const [title, type, estMinutes, track] = entry;
    return {
      id: `${weekId}-t${idx + 1}`,
      weekId,
      title,
      type,
      estMinutes,
      order: idx + 1,
      track,
    };
  });
}

export const HEADER_TEXTS: HeaderTexts = {
  eyebrow: 'B.TECH CSE • 6 MONTH CAREER ROADMAP',
  titlePrefix: 'AI',
  titleRest: 'Engineering & Applied AI',
  tagline: 'Learn • Build • Innovate • Get Placed',
  quote: ['Dream Big...', 'Build Better...', 'Achieve More...'],
  ribbonTitle: '6 Months Roadmap (24 Weeks) – Step by Step Plan',
  footerLine1: 'Consistent Effort Today =',
  footerLine2: 'A Dream Career Tomorrow',
};

export const GOAL_STRIP: GoalStripItem[] = [
  {
    id: 'goal',
    label: 'Your Goal',
    primary: 'High-Package Job',
    secondary: '(Top Product Company)',
  },
  {
    id: 'direction',
    label: 'Your Career Direction',
    primary: 'AI Engineer + Software Engineer',
    secondary: '(with DSA Strong)',
  },
  {
    id: 'stack',
    label: 'Your Tech Stack',
    primary: 'Java | Python | JavaScript | React',
    secondary: 'DSA | ML | LLM | RAG | FastAPI',
  },
  {
    id: 'vision',
    label: 'Long-Term Vision',
    primary: 'Work on Cutting-Edge AI Products',
  },
];

export const WEEKLY_TIMETABLE: TimetableEntry[] = [
  { day: 'Monday', shortDay: 'Mon', focus: 'Java + DSA + JS', hours: 3.5 },
  { day: 'Tuesday', shortDay: 'Tue', focus: 'DSA + Python (+ JS practice)', hours: 3.5 },
  { day: 'Wednesday', shortDay: 'Wed', focus: 'JS + React/Projects', hours: 3.5 },
  { day: 'Thursday', shortDay: 'Thu', focus: 'DSA + ML', hours: 3.5 },
  { day: 'Friday', shortDay: 'Fri', focus: 'AI / LLM + Dev', hours: 3.5 },
  { day: 'Saturday', shortDay: 'Sat', focus: 'Practice + Project (+ JS build)', hours: 3.5 },
  { day: 'Sunday', shortDay: 'Sun', focus: 'Revision + Mock Test', hours: 3 },
];

export const SEED_MONTHS: SeedMonth[] = [
  {
    month: 1,
    title: 'Month 1',
    weeksRange: 'Weeks 1–4',
    weekIds: ['w1', 'w2', 'w3', 'w4'],
    theme: 'Programming Foundation',
    colourName: 'Red',
    emoji: '💻',
    targetText: '25–30 DSA Qs, 15–20 Java programs, JS W4 To-Do/Quiz app',
    dsaTargetCumulative: 30,
    highlights: [
      { title: 'Java Fundamentals', subtitle: '(Variables, Loops, OOP)' },
      { title: 'DSA Basics', subtitle: '(Arrays, Strings, Complexity)' },
      { title: 'JavaScript from Week 1', subtitle: '(ES6, DOM, async)' },
    ],
  },
  {
    month: 2,
    title: 'Month 2',
    weeksRange: 'Weeks 5–8',
    weekIds: ['w5', 'w6', 'w7', 'w8'],
    theme: 'DSA + JS/React + Python',
    colourName: 'Gold/Orange',
    emoji: '🐍',
    targetText: '50–65 DSA Qs, 1 React project + JS W4–W8 mini apps',
    dsaTargetCumulative: 65,
    projectTargetCount: 1,
    highlights: [
      { title: 'Linked List, Stack, Queue' },
      { title: 'Binary Search, Trees' },
      { title: 'JS Async, Event Loop & React' },
      { title: 'Python Basics' },
    ],
  },
  {
    month: 3,
    title: 'Month 3',
    weeksRange: 'Weeks 9–12',
    weekIds: ['w9', 'w10', 'w11', 'w12'],
    theme: 'AI & ML Foundation',
    colourName: 'Blue',
    emoji: '🧠',
    targetText: '1 ML project',
    projectTargetCount: 1,
    highlights: [
      { title: 'NumPy, Pandas' },
      { title: 'Statistics & ML Basics' },
      { title: 'Supervised/Unsupervised Learning' },
      { title: 'Data Visualization' },
    ],
  },
  {
    month: 4,
    title: 'Month 4',
    weeksRange: 'Weeks 13–16',
    weekIds: ['w13', 'w14', 'w15', 'w16'],
    theme: 'Practical Machine Learning',
    colourName: 'Purple',
    emoji: '📈',
    targetText: '2 ML projects, 120+ DSA Qs',
    dsaTargetCumulative: 120,
    projectTargetCount: 2,
    highlights: [
      { title: 'Regression, Classification' },
      { title: 'Decision Trees, RF' },
      { title: 'Clustering, KNN' },
      { title: 'FastAPI' },
    ],
  },
  {
    month: 5,
    title: 'Month 5',
    weeksRange: 'Weeks 17–20',
    weekIds: ['w17', 'w18', 'w19', 'w20'],
    theme: 'Generative AI & LLM',
    colourName: 'Green',
    emoji: '🌀',
    targetText: '1 RAG project',
    projectTargetCount: 1,
    highlights: [
      { title: 'Transformers, LLMs' },
      { title: 'Embeddings, Vector DB' },
      { title: 'RAG' },
      { title: 'Prompt Engineering' },
    ],
  },
  {
    month: 6,
    title: 'Month 6',
    weeksRange: 'Weeks 21–24',
    weekIds: ['w21', 'w22', 'w23', 'w24'],
    theme: 'AI Agents + Deployment',
    colourName: 'Cyan',
    emoji: '🤖',
    targetText: '1 deployed AI app, portfolio ready',
    projectTargetCount: 1,
    highlights: [
      { title: 'AI Agents, Tool Calling' },
      { title: 'Multi-step Workflows' },
      { title: 'Docker & Deployment' },
      { title: 'Final Project' },
    ],
  },
];

export const SEED_WEEKS: SeedWeek[] = [
  // Month 1
  {
    id: 'w1',
    index: 1,
    month: 1,
    title: 'Week 1: Java + JS Basics & Control Flow',
    theme: 'Java & JS fundamentals, conditionals, loops & starter DSA',
    summary:
      'Java basics (variables, operators, loops), JS setup (Node/console, let/const, ===, conditionals/loops), 5 programs in Java & JS',
    dsaTargetCount: 6,
  },
  {
    id: 'w2',
    index: 2,
    month: 1,
    title: 'Week 2: Methods, Arrays, Strings & JS Functions',
    theme: 'Java + JS arrays/strings/functions & DSA arrays foundation',
    summary:
      'Java methods/arrays/strings; JS functions, arrow fns & array/string methods; 6 beginner JS array/string problems + DSA arrays',
    dsaTargetCount: 8,
  },
  {
    id: 'w3',
    index: 3,
    month: 1,
    title: 'Week 3: Java OOP, JS Objects/ES6 & DSA Strings',
    theme: 'OOP vs JS classes, ES6 modules/closures & string algorithms',
    summary:
      'Java OOP pillars; JS objects, destructuring, spread/rest, closures, classes vs Java OOP, console Student Record Manager; DSA strings',
    dsaTargetCount: 8,
  },
  {
    id: 'w4',
    index: 4,
    month: 1,
    title: 'Week 4: Big-O, DOM, Async JS & Mini App',
    theme: 'Complexity analysis, DOM/Async JS, localStorage app & Month 1 mock',
    summary:
      'Time and space complexity (Big-O); DOM manipulation, events, JSON, Promises & Fetch; Vanilla JS To-Do/Quiz app + mock test',
    dsaTargetCount: 8,
  },

  // Month 2
  {
    id: 'w5',
    index: 5,
    month: 2,
    title: 'Week 5: Linked Lists, Python Basics & Async JS',
    theme: 'Pointer manipulation, Python syntax & Fetch/async JS',
    summary: 'Linked List; Python basics (syntax, data structures); deep async/await, Fetch error handling & API page',
    dsaTargetCount: 8,
  },
  {
    id: 'w6',
    index: 6,
    month: 2,
    title: 'Week 6: Stacks, Queues, JS Event Loop & React',
    theme: 'Linear ADTs, this/prototypes/Event Loop & React UI components',
    summary: 'Stack, Queue; JS this, call/apply/bind, prototypes & event loop; React components and props',
    dsaTargetCount: 9,
  },
  {
    id: 'w7',
    index: 7,
    month: 2,
    title: 'Week 7: Binary Search, Python OOP, Immutable JS & React',
    theme: 'Search reduction, Python OOP, React patterns & module refactoring',
    summary: 'Binary Search; Python OOP & file handling; ES modules, immutability & React state patterns',
    dsaTargetCount: 9,
  },
  {
    id: 'w8',
    index: 8,
    month: 2,
    title: 'Week 8: Trees, React Hooks, JS Helpers & React App',
    theme: 'Binary trees/BST, JS in React hooks & shipping 1 React app',
    summary: 'Trees (traversals, BST); JS inside React hooks + async utils; build 1 React project & JS revision quiz',
    dsaTargetCount: 9,
  },

  // Month 3
  {
    id: 'w9',
    index: 9,
    month: 3,
    title: 'Week 9: NumPy & Vectorized Computing',
    theme: 'Arrays, broadcasting & linear algebra in NumPy',
    summary: 'NumPy',
    dsaTargetCount: 6,
  },
  {
    id: 'w10',
    index: 10,
    month: 3,
    title: 'Week 10: Pandas Data Wrangling',
    theme: 'DataFrames, cleaning, joins & exploratory analysis',
    summary: 'Pandas',
    dsaTargetCount: 6,
  },
  {
    id: 'w11',
    index: 11,
    month: 3,
    title: 'Week 11: Statistics & ML Foundations',
    theme: 'Probability, distributions, metrics & train/test splits',
    summary: 'Statistics and ML basics',
    dsaTargetCount: 6,
  },
  {
    id: 'w12',
    index: 12,
    month: 3,
    title: 'Week 12: ML Paradigms, Visualization & 1st ML Project',
    theme: 'Supervised/unsupervised overview + Matplotlib/Seaborn + ML build',
    summary: 'Supervised vs unsupervised learning; data visualization; build 1 ML project',
    dsaTargetCount: 6,
  },

  // Month 4
  {
    id: 'w13',
    index: 13,
    month: 4,
    title: 'Week 13: Linear & Regularized Regression',
    theme: 'Predictive modeling, gradient descent, Ridge/Lasso',
    summary: 'Regression',
    dsaTargetCount: 8,
  },
  {
    id: 'w14',
    index: 14,
    month: 4,
    title: 'Week 14: Classification & Decision Trees',
    theme: 'Logistic regression, ROC/AUC, Gini/Entropy trees',
    summary: 'Classification; Decision Trees',
    dsaTargetCount: 8,
  },
  {
    id: 'w15',
    index: 15,
    month: 4,
    title: 'Week 15: Ensembles, Clustering & KNN',
    theme: 'Random Forest, K-Means, KNN & hyperparameter tuning',
    summary: 'Random Forest; Clustering; KNN',
    dsaTargetCount: 8,
  },
  {
    id: 'w16',
    index: 16,
    month: 4,
    title: 'Week 16: FastAPI & 2nd ML Project',
    theme: 'Serving ML models via REST endpoints in FastAPI',
    summary: 'FastAPI; build 2nd ML project (serve model via API)',
    dsaTargetCount: 8,
  },

  // Month 5
  {
    id: 'w17',
    index: 17,
    month: 5,
    title: 'Week 17: Transformers & LLM Internals',
    theme: 'Self-attention, tokenization, context windows & LLM APIs',
    summary: 'Transformers, LLMs',
    dsaTargetCount: 5,
  },
  {
    id: 'w18',
    index: 18,
    month: 5,
    title: 'Week 18: Embeddings & Vector Databases',
    theme: 'Dense vectors, cosine similarity, Chroma/FAISS/Pinecone',
    summary: 'Embeddings, Vector DB',
    dsaTargetCount: 5,
  },
  {
    id: 'w19',
    index: 19,
    month: 5,
    title: 'Week 19: End-to-End RAG Pipeline',
    theme: 'Document chunking, hybrid retrieval & grounded generation',
    summary: 'RAG pipeline',
    dsaTargetCount: 5,
  },
  {
    id: 'w20',
    index: 20,
    month: 5,
    title: 'Week 20: Prompt Engineering & RAG Project Build',
    theme: 'Structured outputs, few-shot prompts & shipping RAG app',
    summary: 'Prompt engineering; build RAG project',
    dsaTargetCount: 5,
  },

  // Month 6
  {
    id: 'w21',
    index: 21,
    month: 6,
    title: 'Week 21: AI Agents & Tool Calling',
    theme: 'ReAct loops, function/tool schemas & agent memory',
    summary: 'AI agents, tool calling',
    dsaTargetCount: 5,
  },
  {
    id: 'w22',
    index: 22,
    month: 6,
    title: 'Week 22: Multi-Step Agentic Workflows',
    theme: 'LangGraph/stateful orchestration, retries & evals',
    summary: 'Multi-step workflows',
    dsaTargetCount: 5,
  },
  {
    id: 'w23',
    index: 23,
    month: 6,
    title: 'Week 23: Docker & Cloud Deployment',
    theme: 'Containerizing FastAPI/React + deploying live AI services',
    summary: 'Docker and deployment',
    dsaTargetCount: 5,
  },
  {
    id: 'w24',
    index: 24,
    month: 6,
    title: 'Week 24: Capstone Polish & Interview Readiness',
    theme: 'Final deployed AI app, READMEs, portfolio & mock interviews',
    summary: 'Final project, portfolio polish',
    dsaTargetCount: 5,
  },
];

export const SEED_TASKS: SeedTask[] = [
  // Month 1
  ...createTasks('w1', [
    ['w1-t1', 'Java: study variables, primitive data types, and operators', 'study', 90, 'java'],
    ['w1-t2', 'Java: master if-else, switch, for/while/do-while loops', 'study', 90, 'java'],
    ['w1-t3', 'Java: write 5 programs on loops, primes, and number patterns', 'build', 120, 'java'],
    ['w1-t4', 'DSA: solve 6 basic math & loop problems (Striver A2Z Step 1)', 'practice', 120, 'dsa'],
    ['w1-t5', 'Java: dry-run 10 nested loop & condition tracing snippets', 'practice', 60, 'java'],
    ['w1-js-01', 'JS: set up Node.js + VS Code + console; variables (let/const/var), types & ===', 'study', 60, 'js'],
    ['w1-js-02', 'JS: practice operators, conditionals & loops (for/while/switch)', 'practice', 60, 'js'],
    ['w1-js-03', 'JS: write 5 starter programs mirroring W1 Java + Java vs JS syntax notes', 'build', 60, 'js'],
    ['w1-js-04', 'JS: revise Week 1 syntax, scope & type coercion + dry-runs', 'revise', 60, 'js'],
    ['w1-t6', 'Sunday revision & 45-min Java + JS syntax & loops mock quiz', 'revise', 90, 'general'],
  ]),
  ...createTasks('w2', [
    ['w2-t1', 'Java: learn methods, pass-by-value, 1D/2D arrays & StringBuilder', 'study', 90, 'java'],
    ['w2-t2', 'Java: write 5 programs on array traversal, matrix & string manipulation', 'build', 120, 'java'],
    ['w2-t3', 'DSA: solve 8 easy array problems (two-sum, rotate, max subarray)', 'practice', 150, 'dsa'],
    ['w2-t4', 'DSA: implement linear search, second-largest & prefix sum from scratch', 'practice', 90, 'dsa'],
    ['w2-t5', 'Code review: refactor Week 1-2 solutions into clean helper methods', 'revise', 60, 'java'],
    ['w2-js-01', 'JS: study functions, parameters, arrow functions & lexical scope', 'study', 60, 'js'],
    ['w2-js-02', 'JS: practice array methods (push/pop/slice/splice, map/filter/reduce/find/some/every/sort)', 'practice', 60, 'js'],
    ['w2-js-03', 'JS: practice string methods & clean parsing patterns', 'study', 60, 'js'],
    ['w2-js-04', 'JS: solve 6 beginner array & string problems in JavaScript', 'practice', 60, 'js'],
    ['w2-t6', 'Sunday revision & timed 2-problem array mock test', 'revise', 90, 'general'],
  ]),
  ...createTasks('w3', [
    ['w3-t1', 'Java OOP: study classes, objects, constructors & access modifiers', 'study', 90, 'java'],
    ['w3-t2', 'Java OOP: learn inheritance, polymorphism, encapsulation & abstraction', 'study', 105, 'java'],
    ['w3-t3', 'Java OOP: build 5 mini programs (BankAccount, Shape hierarchy, etc.)', 'build', 120, 'java'],
    ['w3-t4', 'DSA: solve 8 string problems (palindrome, anagram, longest prefix)', 'practice', 150, 'dsa'],
    ['w3-t5', 'DSA: revisit 3 missed array problems from Week 2 without hints', 'practice', 75, 'dsa'],
    ['w3-js-01', 'JS: master objects, destructuring, spread/rest, template literals & ?.', 'study', 60, 'js'],
    ['w3-js-02', 'JS: learn ES modules (import/export), closures & hoisting intro', 'study', 60, 'js'],
    ['w3-js-03', 'JS: learn ES6 classes & write Java OOP vs JS classes comparison notes', 'revise', 45, 'js'],
    ['w3-js-04', 'JS: build console Student Record Manager project with modules & objects', 'build', 75, 'js'],
    ['w3-t6', 'Sunday revision & OOP concepts + string coding mock test', 'revise', 90, 'general'],
  ]),
  ...createTasks('w4', [
    ['w4-t1', 'DSA: master Big-O time & space complexity with recursion tree basics', 'study', 90, 'dsa'],
    ['w4-js-01', 'JS: master DOM selection/manipulation, events, forms & JSON parsing', 'study', 60, 'js'],
    ['w4-js-02', 'JS: learn callbacks -> Promises -> async/await & Fetch public API', 'study', 60, 'js'],
    ['w4-js-03', 'JS: build mini project — Vanilla JS To-Do or Quiz app with localStorage', 'build', 75, 'js'],
    ['w4-t4', 'DSA: solve 8 mixed Arrays + Strings problems on LeetCode', 'practice', 150, 'dsa'],
    ['w4-t5', 'Analyze time & space complexity of all Month 1 solved problems', 'revise', 75, 'dsa'],
    ['w4-js-04', 'JS: revise ES6 + DOM + async patterns & 1 timed JS mock check', 'revise', 45, 'js'],
    ['w4-t6', 'Sunday Month 1 grand revision + 60-min timed DSA mock test', 'revise', 120, 'general'],
  ]),

  // Month 2
  ...createTasks('w5', [
    ['w5-t1', 'DSA: study Singly & Doubly Linked Lists (pointers, fast/slow)', 'study', 90, 'dsa'],
    ['w5-t2', 'Python: learn syntax, lists, tuples, dicts, sets & comprehensions', 'study', 105, 'python'],
    ['w5-t3', 'DSA: solve 8 Linked List problems on LeetCode (reverse, cycle, merge)', 'practice', 150, 'dsa'],
    ['w5-t4', 'Python: write 5 utility scripts using dicts & list comprehensions', 'build', 90, 'python'],
    ['w5-js-01', 'JS: practice async/await, Fetch & try/catch error handling in depth', 'study', 45, 'js'],
    ['w5-js-02', 'JS: build a small API-driven page with loading/error states', 'build', 45, 'js'],
    ['w5-js-03', 'JS: solve 4 JS array & object problems for DSA fluency', 'practice', 30, 'js'],
    ['w5-t5', 'DSA: review 3 tricky Month 1 array/string questions', 'revise', 60, 'dsa'],
    ['w5-t6', 'Sunday revision & Linked List timed mock test (2 mediums)', 'revise', 90, 'general'],
  ]),
  ...createTasks('w6', [
    ['w6-t1', 'DSA: study Stack, Queue, Monotonic Stack & Circular Queue patterns', 'study', 90, 'dsa'],
    ['w6-t2', 'React: study JSX, functional components, props & conditional rendering', 'study', 90, 'react'],
    ['w6-t3', 'DSA: solve 9 Stack & Queue problems (valid parens, next greater element)', 'practice', 150, 'dsa'],
    ['w6-t4', 'React: build reusable ProfileCard & BadgeList UI components', 'build', 90, 'react'],
    ['w6-t5', 'Python: practice 5 stack/queue problems using collections.deque', 'practice', 75, 'python'],
    ['w6-js-01', 'JS: master this keyword, call/apply/bind & prototype chain basics', 'study', 45, 'js'],
    ['w6-js-02', 'JS: understand event loop, call stack, Web APIs & microtask queue', 'study', 45, 'js'],
    ['w6-js-03', 'JS: practice UI component thinking & state flow before React hooks', 'practice', 30, 'js'],
    ['w6-t6', 'Sunday revision & Stack/Queue + React props mini mock review', 'revise', 90, 'general'],
  ]),
  ...createTasks('w7', [
    ['w7-t1', 'DSA: master Binary Search on arrays & Binary Search on answer space', 'study', 90, 'dsa'],
    ['w7-t2', 'Python: learn functions, *args/**kwargs, OOP classes & file handling', 'study', 105, 'python'],
    ['w7-t3', 'React: master useState, controlled forms & lifting state up', 'study', 90, 'react'],
    ['w7-t4', 'DSA: solve 9 Binary Search problems (rotated array, koko bananas)', 'practice', 150, 'dsa'],
    ['w7-t5', 'Python: build a CLI JSON/CSV expense tracker with file persistence', 'build', 105, 'python'],
    ['w7-js-01', 'JS: practice ES modules, pure functions & immutable object/array patterns', 'study', 45, 'js'],
    ['w7-js-02', 'JS: practice array/object transformation patterns used in React state', 'practice', 45, 'js'],
    ['w7-js-03', 'JS: refactor Month 1 JS mini project into modular clean helpers', 'build', 30, 'js'],
    ['w7-t6', 'Sunday revision & Binary Search timed 2-question mock test', 'revise', 90, 'general'],
  ]),
  ...createTasks('w8', [
    ['w8-t1', 'DSA: study Binary Trees (DFS/BFS traversals) & BST operations', 'study', 105, 'dsa'],
    ['w8-t2', 'React: master useEffect, custom hooks & API fetching states', 'study', 90, 'react'],
    ['w8-t3', 'DSA: solve 9 Tree/BST problems on LeetCode (level order, LCA, depth)', 'practice', 150, 'dsa'],
    ['w8-t4', 'Build 1 React project (API-driven multi-view app with clean state)', 'build', 180, 'react'],
    ['w8-t5', 'Deploy React project preview & document features in README', 'build', 60, 'react'],
    ['w8-js-01', 'JS: understand closures, async cleanup & fetch helpers inside React hooks', 'study', 45, 'js'],
    ['w8-js-02', 'JS: extract clean JS utility & API formatter modules in React app', 'build', 45, 'js'],
    ['w8-js-03', 'JS: complete 1 JavaScript ES6-to-Async comprehensive revision session', 'revise', 30, 'js'],
    ['w8-t6', 'Sunday Month 2 revision + 60-min mixed DSA mock test', 'revise', 120, 'general'],
  ]),

  // Month 3
  ...createTasks('w9', [
    ['w9-t1', 'NumPy: study ndarrays, indexing, slicing, shapes & broadcasting', 'study', 90, 'ml'],
    ['w9-t2', 'NumPy: practice vectorized math, dot products & linear algebra ops', 'practice', 90, 'ml'],
    ['w9-t3', 'NumPy: implement cosine similarity & normalization without Python loops', 'build', 90, 'ml'],
    ['w9-t4', 'DSA: solve 6 Recursion & Backtracking warm-up problems', 'practice', 120, 'dsa'],
    ['w9-t5', 'Write a short NumPy cheat sheet comparing array vs list speed', 'revise', 60, 'ml'],
    ['w9-t6', 'Sunday revision & NumPy + DSA timed practice session', 'revise', 90, 'general'],
  ]),
  ...createTasks('w10', [
    ['w10-t1', 'Pandas: learn Series, DataFrames, loc/iloc & reading CSV/JSON', 'study', 90, 'ml'],
    ['w10-t2', 'Pandas: master missing values, groupby, merge/join & pivot tables', 'study', 105, 'ml'],
    ['w10-t3', 'Pandas: clean & analyze a messy Kaggle dataset end-to-end', 'build', 120, 'ml'],
    ['w10-t4', 'DSA: solve 6 Hashing & Sliding Window problems on LeetCode', 'practice', 120, 'dsa'],
    ['w10-t5', 'Review NumPy + Pandas indexing pitfalls and memory types', 'revise', 60, 'ml'],
    ['w10-t6', 'Sunday revision & EDA notebook check + DSA mock quiz', 'revise', 90, 'general'],
  ]),
  ...createTasks('w11', [
    ['w11-t1', 'Stats: study mean, variance, std dev, correlation & covariance', 'study', 90, 'ml'],
    ['w11-t2', 'Stats: learn probability distributions, Bayes theorem & hypothesis testing', 'study', 90, 'ml'],
    ['w11-t3', 'ML Basics: understand bias-variance tradeoff, overfitting & CV splits', 'study', 90, 'ml'],
    ['w11-t4', 'DSA: solve 6 Heap / Priority Queue & Two-Pointer problems', 'practice', 120, 'dsa'],
    ['w11-t5', 'Implement train-test split & MSE/accuracy metrics from scratch in NumPy', 'build', 90, 'ml'],
    ['w11-t6', 'Sunday revision & Statistics + ML fundamentals mock test', 'revise', 90, 'general'],
  ]),
  ...createTasks('w12', [
    ['w12-t1', 'ML: compare Supervised vs Unsupervised learning & scikit-learn Pipeline', 'study', 90, 'ml'],
    ['w12-t2', 'Data Viz: build insightful EDA charts with Matplotlib & Seaborn', 'practice', 90, 'ml'],
    ['w12-t3', 'DSA: solve 6 Graph traversal (BFS/DFS) starter problems', 'practice', 120, 'dsa'],
    ['w12-t4', 'Build 1 ML project: full EDA + baseline scikit-learn model on real data', 'build', 180, 'ml'],
    ['w12-t5', 'Document model metrics, plots & learnings in project README', 'build', 60, 'ml'],
    ['w12-t6', 'Sunday Month 3 revision + ML evaluation metrics & DSA mock test', 'revise', 105, 'general'],
  ]),

  // Month 4
  ...createTasks('w13', [
    ['w13-t1', 'ML: study Linear, Polynomial Regression & Gradient Descent math', 'study', 90, 'ml'],
    ['w13-t2', 'ML: learn Ridge/Lasso regularization & RMSE/MAE/R² evaluation', 'study', 90, 'ml'],
    ['w13-t3', 'Build a housing/salary predictor notebook with feature engineering', 'build', 120, 'ml'],
    ['w13-t4', 'DSA: solve 8 Dynamic Programming (1D DP: climb stairs, house robber)', 'practice', 150, 'dsa'],
    ['w13-t5', 'Compare feature scaling (StandardScaler vs MinMaxScaler) impact', 'practice', 60, 'ml'],
    ['w13-t6', 'Sunday revision & Regression + 1D DP timed mock test', 'revise', 90, 'general'],
  ]),
  ...createTasks('w14', [
    ['w14-t1', 'ML: study Logistic Regression, precision/recall, F1 & ROC-AUC', 'study', 90, 'ml'],
    ['w14-t2', 'ML: learn Decision Trees (Gini impurity, entropy, pruning)', 'study', 90, 'ml'],
    ['w14-t3', 'Build a customer churn / credit risk classifier with confusion matrix', 'build', 120, 'ml'],
    ['w14-t4', 'DSA: solve 8 2D DP & Greedy problems on LeetCode', 'practice', 150, 'dsa'],
    ['w14-t5', 'Handle class imbalance using class_weight & stratified K-fold', 'practice', 75, 'ml'],
    ['w14-t6', 'Sunday revision & Classification metrics + DP mock test', 'revise', 90, 'general'],
  ]),
  ...createTasks('w15', [
    ['w15-t1', 'ML: study Random Forest, bagging vs boosting & feature importance', 'study', 90, 'ml'],
    ['w15-t2', 'ML: learn K-Means clustering (elbow method) & KNN distance scaling', 'study', 90, 'ml'],
    ['w15-t3', 'Experiment with GridSearchCV / RandomizedSearchCV model tuning', 'build', 105, 'ml'],
    ['w15-t4', 'DSA: solve 8 Graph & Shortest Path / Topological Sort problems', 'practice', 150, 'dsa'],
    ['w15-t5', 'Revisit 4 medium DSA problems marked Revisit from Months 2-3', 'revise', 75, 'dsa'],
    ['w15-t6', 'Sunday revision & Tree Ensembles + Graph DSA mock test', 'revise', 90, 'general'],
  ]),
  ...createTasks('w16', [
    ['w16-t1', 'FastAPI: study Pydantic schemas, path/query params & async endpoints', 'study', 90, 'python'],
    ['w16-t2', 'FastAPI: learn model serialization (joblib/pickle) & /predict validation', 'study', 90, 'python'],
    ['w16-t3', 'Build 2nd ML project: train model & serve predictions via FastAPI + Swagger', 'build', 180, 'ml'],
    ['w16-t4', 'DSA: solve 8 mixed Medium problems targeting 120+ cumulative Qs', 'practice', 150, 'dsa'],
    ['w16-t5', 'Write API tests with pytest/TestClient for prediction edge cases', 'practice', 75, 'python'],
    ['w16-t6', 'Sunday Month 4 grand revision + 60-min timed DSA mock test', 'revise', 120, 'general'],
  ]),

  // Month 5
  ...createTasks('w17', [
    ['w17-t1', 'GenAI: study Transformer architecture (self-attention, positional encoding)', 'study', 105, 'ai'],
    ['w17-t2', 'LLMs: learn tokenization, temperature, top-p & structured JSON outputs', 'study', 90, 'ai'],
    ['w17-t3', 'Hands-on: call an LLM API via Python/FastAPI with streaming responses', 'build', 105, 'ai'],
    ['w17-t4', 'DSA: solve 5 mixed Interview Medium problems (Trees/Graphs/DP)', 'practice', 120, 'dsa'],
    ['w17-t5', 'Summarize Transformer attention flow in personal architecture notes', 'revise', 60, 'ai'],
    ['w17-t6', 'Sunday revision & LLM fundamentals + 2-problem DSA mock test', 'revise', 90, 'general'],
  ]),
  ...createTasks('w18', [
    ['w18-t1', 'GenAI: study dense embeddings, chunking strategies & cosine similarity', 'study', 90, 'ai'],
    ['w18-t2', 'Vector DB: learn Chroma / FAISS / Pinecone indexing & metadata filters', 'study', 90, 'ai'],
    ['w18-t3', 'Build semantic search over 50+ PDF/Markdown notes with local/API embeddings', 'build', 120, 'ai'],
    ['w18-t4', 'DSA: solve 5 Trie / Sliding Window / Heap interview problems', 'practice', 120, 'dsa'],
    ['w18-t5', 'Benchmark chunk sizes (300 vs 800 tokens) on retrieval relevance', 'practice', 60, 'ai'],
    ['w18-t6', 'Sunday revision & Embeddings/Vector DB check + DSA mock test', 'revise', 90, 'general'],
  ]),
  ...createTasks('w19', [
    ['w19-t1', 'RAG: design end-to-end ingestion -> retrieval -> rerank -> synthesis flow', 'study', 90, 'ai'],
    ['w19-t2', 'RAG: handle citations, source grounding & "I don\'t know" guardrails', 'study', 90, 'ai'],
    ['w19-t3', 'Build core RAG backend endpoint with PDF upload & cited answers', 'build', 150, 'ai'],
    ['w19-t4', 'DSA: solve 5 Graph/DP LeetCode problems to stay sharp', 'practice', 120, 'dsa'],
    ['w19-t5', 'Evaluate retrieval recall on 10 curated test questions', 'practice', 75, 'ai'],
    ['w19-t6', 'Sunday revision & RAG pipeline architecture walkthrough', 'revise', 90, 'general'],
  ]),
  ...createTasks('w20', [
    ['w20-t1', 'Prompting: master few-shot, chain-of-thought & system prompt hardening', 'study', 90, 'ai'],
    ['w20-t2', 'RAG Project: build clean React + FastAPI frontend for AI Document Assistant', 'build', 180, 'ai'],
    ['w20-t3', 'Add prompt evaluation test cases & latency/token logging', 'build', 90, 'ai'],
    ['w20-t4', 'DSA: solve 5 timed LeetCode Medium problems (45 min cap)', 'practice', 120, 'dsa'],
    ['w20-t5', 'Polish RAG project README with architecture diagram & demo screenshots', 'revise', 60, 'ai'],
    ['w20-t6', 'Sunday Month 5 revision & RAG project end-to-end demo check', 'revise', 90, 'general'],
  ]),

  // Month 6
  ...createTasks('w21', [
    ['w21-t1', 'Agents: study ReAct loop, tool schemas & structured function calling', 'study', 90, 'ai'],
    ['w21-t2', 'Agents: implement short-term conversation memory & safe tool sandboxing', 'study', 90, 'ai'],
    ['w21-t3', 'Build a Python AI agent with 3 tools (web/doc search, calculator, DB query)', 'build', 150, 'ai'],
    ['w21-t4', 'DSA: solve 5 Company-tagged Medium/Hard revision problems', 'practice', 120, 'dsa'],
    ['w21-t5', 'Trace & debug failure cases when LLM outputs malformed tool arguments', 'practice', 60, 'ai'],
    ['w21-t6', 'Sunday revision & Agent tool-calling design + DSA mock test', 'revise', 90, 'general'],
  ]),
  ...createTasks('w22', [
    ['w22-t1', 'Workflows: study multi-step agent graphs (planner -> executor -> verifier)', 'study', 90, 'ai'],
    ['w22-t2', 'Workflows: add retries, fallback models & human-in-the-loop checkpoints', 'study', 90, 'ai'],
    ['w22-t3', 'Build a multi-step research/code-helper workflow with trace logging', 'build', 150, 'ai'],
    ['w22-t4', 'DSA: solve 5 blind-75 style mixed interview problems', 'practice', 120, 'dsa'],
    ['w22-t5', 'Write automated eval checks for multi-step workflow completion accuracy', 'practice', 75, 'ai'],
    ['w22-t6', 'Sunday revision & System Design for AI Apps mock session', 'revise', 90, 'general'],
  ]),
  ...createTasks('w23', [
    ['w23-t1', 'Docker: write multi-stage Dockerfile & docker-compose for React + FastAPI', 'study', 90, 'devops'],
    ['w23-t2', 'Deployment: configure env vars, CORS, healthchecks & cloud hosting', 'study', 90, 'devops'],
    ['w23-t3', 'Deploy your AI app publicly (Render/Railway/Fly + Vercel/Firebase Hosting)', 'build', 180, 'devops'],
    ['w23-t4', 'DSA: solve 5 timed interview problems focusing on clean optimal code', 'practice', 120, 'dsa'],
    ['w23-t5', 'Verify production logs, error handling & cold-start latency on phone', 'practice', 60, 'devops'],
    ['w23-t6', 'Sunday revision & Deployment + CI/CD checklist review', 'revise', 90, 'general'],
  ]),
  ...createTasks('w24', [
    ['w24-t1', 'Capstone: finalize UI polish, empty states & sample prompts on live AI app', 'build', 150, 'ai'],
    ['w24-t2', 'Portfolio: update GitHub profile, pinned repos, live links & resume bullets', 'build', 120, 'devops'],
    ['w24-t3', 'DSA: clear remaining Revisit queue questions & review top patterns', 'practice', 120, 'dsa'],
    ['w24-t4', 'Record a 2-min walkthrough video/GIF for your flagship AI project', 'build', 60, 'general'],
    ['w24-t5', 'Run full mock interview (1 DSA + 1 ML/RAG architecture deep-dive)', 'revise', 120, 'general'],
    ['w24-t6', 'Sunday celebration review: reflect on 24-week journey & next career steps', 'revise', 60, 'general'],
  ]),
];

export const KEY_PROJECTS: SeedProject[] = [
  {
    id: 'proj-rag-assistant',
    order: 1,
    name: 'AI Document Assistant (RAG + LLM)',
    description:
      'Upload PDFs/notes, chunk & embed into a vector database, and chat with grounded source citations.',
    techUsed: ['Python', 'FastAPI', 'LangChain', 'Vector DB', 'React'],
    month: 5,
    defaultMilestones: [
      'PDF ingestion & chunking pipeline',
      'Embeddings + Vector DB retrieval',
      'Grounded LLM response with citations',
      'React chat UI & live deployment',
    ],
  },
  {
    id: 'proj-recommendation-system',
    order: 2,
    name: 'Intelligent Recommendation System',
    description:
      'End-to-end machine learning recommendation & ranking engine exposed via a FastAPI inference service.',
    techUsed: ['Python', 'Pandas', 'Scikit-Learn', 'FastAPI'],
    month: 4,
    defaultMilestones: [
      'EDA & feature engineering notebook',
      'Train & evaluate recommendation/ML model',
      'Serve model predictions via FastAPI',
      'Write evaluation report & API tests',
    ],
  },
  {
    id: 'proj-ai-dashboard',
    order: 3,
    name: 'AI-Powered Dashboard (Full Stack + AI)',
    description:
      'Deployed full-stack AI agent workflow application combining React UI, multi-step tool calling, and Docker.',
    techUsed: ['React', 'TypeScript', 'FastAPI', 'AI Agents', 'Docker'],
    month: 6,
    defaultMilestones: [
      'Agent tool-calling & multi-step workflow',
      'Interactive React dashboard frontend',
      'Containerize with Docker & configure env',
      'Deploy live URL & polish portfolio README',
    ],
  },
];

export const LEARNING_RESOURCES: SeedResource[] = [
  {
    id: 'res-striver',
    category: 'Java + DSA',
    title: 'Striver A2Z DSA Sheet',
    url: 'https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/',
  },
  {
    id: 'res-leetcode',
    category: 'Java + DSA',
    title: 'LeetCode',
    url: 'https://leetcode.com/',
  },
  {
    id: 'res-mdn',
    category: 'JavaScript',
    title: 'MDN JavaScript Docs',
    url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript',
  },
  {
    id: 'res-js-info',
    category: 'JavaScript',
    title: 'JavaScript.info (The Modern JS Tutorial)',
    url: 'https://javascript.info/',
  },
  {
    id: 'res-fcc-js',
    category: 'JavaScript',
    title: 'freeCodeCamp JS Algorithms & Data Structures',
    url: 'https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures-v8/',
  },
  {
    id: 'res-lc-30js',
    category: 'JavaScript',
    title: 'LeetCode: 30 Days of JavaScript',
    url: 'https://leetcode.com/studyplan/30-days-of-javascript/',
  },
  {
    id: 'res-react',
    category: 'Web Dev',
    title: 'React Docs',
    url: 'https://react.dev/',
  },
  {
    id: 'res-kaggle',
    category: 'Python + ML',
    title: 'Kaggle Learn',
    url: 'https://www.kaggle.com/learn',
  },
  {
    id: 'res-google-ml',
    category: 'Python + ML',
    title: 'Google ML Crash Course',
    url: 'https://developers.google.com/machine-learning/crash-course',
  },
  {
    id: 'res-hf',
    category: 'Generative AI',
    title: 'Hugging Face Docs',
    url: 'https://huggingface.co/docs',
  },
  {
    id: 'res-langchain',
    category: 'Generative AI',
    title: 'LangChain Docs',
    url: 'https://python.langchain.com/docs/introduction/',
  },
  {
    id: 'res-docker',
    category: 'DevOps',
    title: 'Docker Docs',
    url: 'https://docs.docker.com/',
  },
  {
    id: 'res-aws',
    category: 'DevOps',
    title: 'AWS Skill Builder',
    url: 'https://explore.skillbuilder.aws/',
  },
  {
    id: 'res-scaler',
    category: 'System Design',
    title: 'Scaler Topics (System Design)',
    url: 'https://www.scaler.com/topics/system-design/',
  },
  {
    id: 'res-gfg',
    category: 'System Design',
    title: 'GeeksforGeeks System Design',
    url: 'https://www.geeksforgeeks.org/system-design-tutorial/',
  },
];

export const IMPORTANT_RULES: string[] = [
  'Consistency > Everything',
  "Practice, don't just watch",
  'Build real projects',
  'Revise regularly',
  'Learn with AI, not copy',
];

export function getWeeksByMonth(month: MonthNumber): SeedWeek[] {
  return SEED_WEEKS.filter((w) => w.month === month);
}

export function getTasksByWeek(weekId: string): SeedTask[] {
  return SEED_TASKS.filter((t) => t.weekId === weekId);
}

export function getTaskCountByMonth(month: MonthNumber): number {
  const weekIds = new Set(getWeeksByMonth(month).map((w) => w.id));
  return SEED_TASKS.filter((t) => weekIds.has(t.weekId)).length;
}
