import type {
  GoalStripItem,
  HeaderTexts,
  MonthNumber,
  SeedMonth,
  SeedProject,
  SeedResource,
  SeedTask,
  SeedWeek,
  TaskType,
  TimetableEntry,
} from '@/types';

type TaskTuple = [title: string, type: TaskType, estMinutes: number];

function createTasks(weekId: string, entries: TaskTuple[]): SeedTask[] {
  return entries.map(([title, type, estMinutes], idx) => ({
    id: `${weekId}-t${idx + 1}`,
    weekId,
    title,
    type,
    estMinutes,
    order: idx + 1,
  }));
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
  { day: 'Monday', shortDay: 'Mon', focus: 'Java + DSA + Web Dev', hours: 3.5 },
  { day: 'Tuesday', shortDay: 'Tue', focus: 'DSA + Python', hours: 3.5 },
  { day: 'Wednesday', shortDay: 'Wed', focus: 'React + Projects', hours: 3.5 },
  { day: 'Thursday', shortDay: 'Thu', focus: 'DSA + ML', hours: 3.5 },
  { day: 'Friday', shortDay: 'Fri', focus: 'AI / LLM + Dev', hours: 3.5 },
  { day: 'Saturday', shortDay: 'Sat', focus: 'Practice + Project', hours: 3.5 },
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
    targetText: '25–30 DSA Qs, 15–20 Java programs',
    dsaTargetCumulative: 30,
    highlights: [
      { title: 'Java Fundamentals', subtitle: '(Variables, Loops, OOP)' },
      { title: 'DSA Basics', subtitle: '(Arrays, Strings, Complexity)' },
      { title: 'JavaScript Basics', subtitle: '(ES6, DOM)' },
    ],
  },
  {
    month: 2,
    title: 'Month 2',
    weeksRange: 'Weeks 5–8',
    weekIds: ['w5', 'w6', 'w7', 'w8'],
    theme: 'DSA + Web Dev + Python',
    colourName: 'Gold/Orange',
    emoji: '🐍',
    targetText: '50–65 DSA Qs, 1 React project',
    dsaTargetCumulative: 65,
    projectTargetCount: 1,
    highlights: [
      { title: 'Linked List, Stack, Queue' },
      { title: 'Binary Search, Trees' },
      { title: 'React (Components, Hooks)' },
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
    title: 'Week 1: Java Basics & Control Flow',
    theme: 'Java fundamentals, conditionals, loops & starter DSA',
    summary: 'Java basics (variables, data types, operators), conditionals, loops, 5 Java programs',
    dsaTargetCount: 6,
  },
  {
    id: 'w2',
    index: 2,
    month: 1,
    title: 'Week 2: Methods, Arrays & Strings',
    theme: 'Java arrays/strings + DSA arrays foundation',
    summary: 'Java methods, arrays, strings; DSA arrays basics; 5 Java programs',
    dsaTargetCount: 8,
  },
  {
    id: 'w3',
    index: 3,
    month: 1,
    title: 'Week 3: Java OOP & DSA Strings',
    theme: 'Object-Oriented Programming pillars + string algorithms',
    summary:
      'Java OOP (classes, objects, inheritance, polymorphism, encapsulation, abstraction), 5 programs; DSA strings',
    dsaTargetCount: 8,
  },
  {
    id: 'w4',
    index: 4,
    month: 1,
    title: 'Week 4: Big-O Complexity & JavaScript Basics',
    theme: 'Complexity analysis, ES6/DOM & Month 1 consolidation',
    summary: 'Time and space complexity (Big-O); JavaScript basics (ES6, DOM); revision + mock test',
    dsaTargetCount: 8,
  },

  // Month 2
  {
    id: 'w5',
    index: 5,
    month: 2,
    title: 'Week 5: Linked Lists & Python Basics',
    theme: 'Pointer manipulation + Python syntax & core collections',
    summary: 'Linked List; Python basics (syntax, data structures)',
    dsaTargetCount: 8,
  },
  {
    id: 'w6',
    index: 6,
    month: 2,
    title: 'Week 6: Stacks, Queues & React Components',
    theme: 'Linear ADTs + declarative React UI fundamentals',
    summary: 'Stack, Queue; React components and props',
    dsaTargetCount: 9,
  },
  {
    id: 'w7',
    index: 7,
    month: 2,
    title: 'Week 7: Binary Search, Python OOP & React State',
    theme: 'Search space reduction + Python OOP + stateful React UI',
    summary: 'Binary Search; Python functions, OOP, file handling; React state',
    dsaTargetCount: 9,
  },
  {
    id: 'w8',
    index: 8,
    month: 2,
    title: 'Week 8: Trees, React Hooks & React Project',
    theme: 'Binary trees/BST + useEffect + shipping 1 React app',
    summary: 'Trees (traversals, BST); React hooks (useState, useEffect); build 1 React project',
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
    ['Java: study variables, primitive data types, and operators', 'study', 90],
    ['Java: master if-else, switch, for/while/do-while loops', 'study', 90],
    ['Java: write 5 programs on loops, primes, and number patterns', 'build', 120],
    ['DSA: solve 6 basic math & loop problems (Striver A2Z Step 1)', 'practice', 120],
    ['Java: dry-run 10 nested loop & condition tracing snippets', 'practice', 60],
    ['Sunday revision & 45-min Java syntax + loops mock quiz', 'revise', 90],
  ]),
  ...createTasks('w2', [
    ['Java: learn methods, pass-by-value, 1D/2D arrays & StringBuilder', 'study', 90],
    ['Java: write 5 programs on array traversal, matrix & string manipulation', 'build', 120],
    ['DSA: solve 8 easy array problems (two-sum, rotate, max subarray)', 'practice', 150],
    ['DSA: implement linear search, second-largest & prefix sum from scratch', 'practice', 90],
    ['Code review: refactor Week 1-2 solutions into clean helper methods', 'revise', 60],
    ['Sunday revision & timed 2-problem array mock test', 'revise', 90],
  ]),
  ...createTasks('w3', [
    ['Java OOP: study classes, objects, constructors & access modifiers', 'study', 90],
    ['Java OOP: learn inheritance, polymorphism, encapsulation & abstraction', 'study', 105],
    ['Java OOP: build 5 mini programs (BankAccount, Shape hierarchy, etc.)', 'build', 120],
    ['DSA: solve 8 string problems (palindrome, anagram, longest prefix)', 'practice', 150],
    ['DSA: revisit 3 missed array problems from Week 2 without hints', 'practice', 75],
    ['Sunday revision & OOP concepts + string coding mock test', 'revise', 90],
  ]),
  ...createTasks('w4', [
    ['DSA: master Big-O time & space complexity with recursion tree basics', 'study', 90],
    ['JavaScript: learn ES6 (let/const, arrow fns, destructuring, map/filter)', 'study', 105],
    ['JavaScript: build a small DOM interactive todo/counter script', 'build', 120],
    ['DSA: solve 8 mixed Arrays + Strings problems on LeetCode', 'practice', 150],
    ['Analyze time & space complexity of all Month 1 solved problems', 'revise', 75],
    ['Sunday Month 1 grand revision + 60-min timed DSA mock test', 'revise', 120],
  ]),

  // Month 2
  ...createTasks('w5', [
    ['DSA: study Singly & Doubly Linked Lists (pointers, fast/slow)', 'study', 90],
    ['Python: learn syntax, lists, tuples, dicts, sets & comprehensions', 'study', 105],
    ['DSA: solve 8 Linked List problems on LeetCode (reverse, cycle, merge)', 'practice', 150],
    ['Python: write 5 utility scripts using dicts & list comprehensions', 'build', 90],
    ['DSA: review 3 tricky Month 1 array/string questions', 'revise', 60],
    ['Sunday revision & Linked List timed mock test (2 mediums)', 'revise', 90],
  ]),
  ...createTasks('w6', [
    ['DSA: study Stack, Queue, Monotonic Stack & Circular Queue patterns', 'study', 90],
    ['React: study JSX, functional components, props & conditional rendering', 'study', 105],
    ['DSA: solve 9 Stack & Queue problems (valid parens, next greater element)', 'practice', 150],
    ['React: build reusable ProfileCard & BadgeList UI components', 'build', 120],
    ['Python: practice 5 stack/queue problems using collections.deque', 'practice', 75],
    ['Sunday revision & Stack/Queue + React props mini mock review', 'revise', 90],
  ]),
  ...createTasks('w7', [
    ['DSA: master Binary Search on arrays & Binary Search on answer space', 'study', 90],
    ['Python: learn functions, *args/**kwargs, OOP classes & file handling', 'study', 105],
    ['React: master useState, controlled forms & lifting state up', 'study', 90],
    ['DSA: solve 9 Binary Search problems (rotated array, koko bananas)', 'practice', 150],
    ['Python: build a CLI JSON/CSV expense tracker with file persistence', 'build', 105],
    ['Sunday revision & Binary Search timed 2-question mock test', 'revise', 90],
  ]),
  ...createTasks('w8', [
    ['DSA: study Binary Trees (DFS/BFS traversals) & BST operations', 'study', 105],
    ['React: master useEffect, custom hooks & API fetching states', 'study', 90],
    ['DSA: solve 9 Tree/BST problems on LeetCode (level order, LCA, depth)', 'practice', 150],
    ['Build 1 React project (API-driven multi-view app with clean state)', 'build', 180],
    ['Deploy React project preview & document features in README', 'build', 60],
    ['Sunday Month 2 revision + 60-min mixed DSA mock test', 'revise', 120],
  ]),

  // Month 3
  ...createTasks('w9', [
    ['NumPy: study ndarrays, indexing, slicing, shapes & broadcasting', 'study', 90],
    ['NumPy: practice vectorized math, dot products & linear algebra ops', 'practice', 90],
    ['NumPy: implement cosine similarity & normalization without Python loops', 'build', 90],
    ['DSA: solve 6 Recursion & Backtracking warm-up problems', 'practice', 120],
    ['Write a short NumPy cheat sheet comparing array vs list speed', 'revise', 60],
    ['Sunday revision & NumPy + DSA timed practice session', 'revise', 90],
  ]),
  ...createTasks('w10', [
    ['Pandas: learn Series, DataFrames, loc/iloc & reading CSV/JSON', 'study', 90],
    ['Pandas: master missing values, groupby, merge/join & pivot tables', 'study', 105],
    ['Pandas: clean & analyze a messy Kaggle dataset end-to-end', 'build', 120],
    ['DSA: solve 6 Hashing & Sliding Window problems on LeetCode', 'practice', 120],
    ['Review NumPy + Pandas indexing pitfalls and memory types', 'revise', 60],
    ['Sunday revision & EDA notebook check + DSA mock quiz', 'revise', 90],
  ]),
  ...createTasks('w11', [
    ['Stats: study mean, variance, std dev, correlation & covariance', 'study', 90],
    ['Stats: learn probability distributions, Bayes theorem & hypothesis testing', 'study', 90],
    ['ML Basics: understand bias-variance tradeoff, overfitting & CV splits', 'study', 90],
    ['DSA: solve 6 Heap / Priority Queue & Two-Pointer problems', 'practice', 120],
    ['Implement train-test split & MSE/accuracy metrics from scratch in NumPy', 'build', 90],
    ['Sunday revision & Statistics + ML fundamentals mock test', 'revise', 90],
  ]),
  ...createTasks('w12', [
    ['ML: compare Supervised vs Unsupervised learning & scikit-learn Pipeline', 'study', 90],
    ['Data Viz: build insightful EDA charts with Matplotlib & Seaborn', 'practice', 90],
    ['DSA: solve 6 Graph traversal (BFS/DFS) starter problems', 'practice', 120],
    ['Build 1 ML project: full EDA + baseline scikit-learn model on real data', 'build', 180],
    ['Document model metrics, plots & learnings in project README', 'build', 60],
    ['Sunday Month 3 revision + ML evaluation metrics & DSA mock test', 'revise', 105],
  ]),

  // Month 4
  ...createTasks('w13', [
    ['ML: study Linear, Polynomial Regression & Gradient Descent math', 'study', 90],
    ['ML: learn Ridge/Lasso regularization & RMSE/MAE/R² evaluation', 'study', 90],
    ['Build a housing/salary predictor notebook with feature engineering', 'build', 120],
    ['DSA: solve 8 Dynamic Programming (1D DP: climb stairs, house robber)', 'practice', 150],
    ['Compare feature scaling (StandardScaler vs MinMaxScaler) impact', 'practice', 60],
    ['Sunday revision & Regression + 1D DP timed mock test', 'revise', 90],
  ]),
  ...createTasks('w14', [
    ['ML: study Logistic Regression, precision/recall, F1 & ROC-AUC', 'study', 90],
    ['ML: learn Decision Trees (Gini impurity, entropy, pruning)', 'study', 90],
    ['Build a customer churn / credit risk classifier with confusion matrix', 'build', 120],
    ['DSA: solve 8 2D DP & Greedy problems on LeetCode', 'practice', 150],
    ['Handle class imbalance using class_weight & stratified K-fold', 'practice', 75],
    ['Sunday revision & Classification metrics + DP mock test', 'revise', 90],
  ]),
  ...createTasks('w15', [
    ['ML: study Random Forest, bagging vs boosting & feature importance', 'study', 90],
    ['ML: learn K-Means clustering (elbow method) & KNN distance scaling', 'study', 90],
    ['Experiment with GridSearchCV / RandomizedSearchCV model tuning', 'build', 105],
    ['DSA: solve 8 Graph & Shortest Path / Topological Sort problems', 'practice', 150],
    ['Revisit 4 medium DSA problems marked Revisit from Months 2-3', 'revise', 75],
    ['Sunday revision & Tree Ensembles + Graph DSA mock test', 'revise', 90],
  ]),
  ...createTasks('w16', [
    ['FastAPI: study Pydantic schemas, path/query params & async endpoints', 'study', 90],
    ['FastAPI: learn model serialization (joblib/pickle) & /predict validation', 'study', 90],
    ['Build 2nd ML project: train model & serve predictions via FastAPI + Swagger', 'build', 180],
    ['DSA: solve 8 mixed Medium problems targeting 120+ cumulative Qs', 'practice', 150],
    ['Write API tests with pytest/TestClient for prediction edge cases', 'practice', 75],
    ['Sunday Month 4 grand revision + 60-min timed DSA mock test', 'revise', 120],
  ]),

  // Month 5
  ...createTasks('w17', [
    ['GenAI: study Transformer architecture (self-attention, positional encoding)', 'study', 105],
    ['LLMs: learn tokenization, temperature, top-p & structured JSON outputs', 'study', 90],
    ['Hands-on: call an LLM API via Python/FastAPI with streaming responses', 'build', 105],
    ['DSA: solve 5 mixed Interview Medium problems (Trees/Graphs/DP)', 'practice', 120],
    ['Summarize Transformer attention flow in personal architecture notes', 'revise', 60],
    ['Sunday revision & LLM fundamentals + 2-problem DSA mock test', 'revise', 90],
  ]),
  ...createTasks('w18', [
    ['GenAI: study dense embeddings, chunking strategies & cosine similarity', 'study', 90],
    ['Vector DB: learn Chroma / FAISS / Pinecone indexing & metadata filters', 'study', 90],
    ['Build semantic search over 50+ PDF/Markdown notes with local/API embeddings', 'build', 120],
    ['DSA: solve 5 Trie / Sliding Window / Heap interview problems', 'practice', 120],
    ['Benchmark chunk sizes (300 vs 800 tokens) on retrieval relevance', 'practice', 60],
    ['Sunday revision & Embeddings/Vector DB check + DSA mock test', 'revise', 90],
  ]),
  ...createTasks('w19', [
    ['RAG: design end-to-end ingestion -> retrieval -> rerank -> synthesis flow', 'study', 90],
    ['RAG: handle citations, source grounding & "I don\'t know" guardrails', 'study', 90],
    ['Build core RAG backend endpoint with PDF upload & cited answers', 'build', 150],
    ['DSA: solve 5 Graph/DP LeetCode problems to stay sharp', 'practice', 120],
    ['Evaluate retrieval recall on 10 curated test questions', 'practice', 75],
    ['Sunday revision & RAG pipeline architecture walkthrough', 'revise', 90],
  ]),
  ...createTasks('w20', [
    ['Prompting: master few-shot, chain-of-thought & system prompt hardening', 'study', 90],
    ['RAG Project: build clean React + FastAPI frontend for AI Document Assistant', 'build', 180],
    ['Add prompt evaluation test cases & latency/token logging', 'build', 90],
    ['DSA: solve 5 timed LeetCode Medium problems (45 min cap)', 'practice', 120],
    ['Polish RAG project README with architecture diagram & demo screenshots', 'revise', 60],
    ['Sunday Month 5 revision & RAG project end-to-end demo check', 'revise', 90],
  ]),

  // Month 6
  ...createTasks('w21', [
    ['Agents: study ReAct loop, tool schemas & structured function calling', 'study', 90],
    ['Agents: implement short-term conversation memory & safe tool sandboxing', 'study', 90],
    ['Build a Python AI agent with 3 tools (web/doc search, calculator, DB query)', 'build', 150],
    ['DSA: solve 5 Company-tagged Medium/Hard revision problems', 'practice', 120],
    ['Trace & debug failure cases when LLM outputs malformed tool arguments', 'practice', 60],
    ['Sunday revision & Agent tool-calling design + DSA mock test', 'revise', 90],
  ]),
  ...createTasks('w22', [
    ['Workflows: study multi-step agent graphs (planner -> executor -> verifier)', 'study', 90],
    ['Workflows: add retries, fallback models & human-in-the-loop checkpoints', 'study', 90],
    ['Build a multi-step research/code-helper workflow with trace logging', 'build', 150],
    ['DSA: solve 5 blind-75 style mixed interview problems', 'practice', 120],
    ['Write automated eval checks for multi-step workflow completion accuracy', 'practice', 75],
    ['Sunday revision & System Design for AI Apps mock session', 'revise', 90],
  ]),
  ...createTasks('w23', [
    ['Docker: write multi-stage Dockerfile & docker-compose for React + FastAPI', 'study', 90],
    ['Deployment: configure env vars, CORS, healthchecks & cloud hosting', 'study', 90],
    ['Deploy your AI app publicly (Render/Railway/Fly + Vercel/Firebase Hosting)', 'build', 180],
    ['DSA: solve 5 timed interview problems focusing on clean optimal code', 'practice', 120],
    ['Verify production logs, error handling & cold-start latency on phone', 'practice', 60],
    ['Sunday revision & Deployment + CI/CD checklist review', 'revise', 90],
  ]),
  ...createTasks('w24', [
    ['Capstone: finalize UI polish, empty states & sample prompts on live AI app', 'build', 150],
    ['Portfolio: update GitHub profile, pinned repos, live links & resume bullets', 'build', 120],
    ['DSA: clear remaining Revisit queue questions & review top patterns', 'practice', 120],
    ['Record a 2-min walkthrough video/GIF for your flagship AI project', 'build', 60],
    ['Run full mock interview (1 DSA + 1 ML/RAG architecture deep-dive)', 'revise', 120],
    ['Sunday celebration review: reflect on 24-week journey & next career steps', 'revise', 60],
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
    category: 'Web Dev',
    title: 'MDN Web Docs',
    url: 'https://developer.mozilla.org/',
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
