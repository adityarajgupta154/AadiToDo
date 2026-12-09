import type { QuizQuestion } from './types';

function jq(
  id: string,
  topicId: string,
  difficulty: 'easy' | 'medium',
  kind: 'output' | 'concept' | 'bug',
  question: string,
  options: [string, string, string, string],
  correctIndex: 0 | 1 | 2 | 3,
  explanation: string,
  code?: string,
  expectedOutput?: string
): QuizQuestion {
  return {
    id,
    language: 'javascript',
    topicId,
    difficulty,
    kind,
    question,
    ...(code ? { code, codeLanguage: 'javascript' as const } : {}),
    ...(expectedOutput !== undefined ? { expectedOutput } : {}),
    options,
    correctIndex,
    explanation,
  };
}

export const JS_ADVANCED_QUESTIONS: QuizQuestion[] = [
  // ================= DESTRUCTURING & SPREAD/REST (12) =================
  jq(
    'js-des-1',
    'js-destructuring-spread',
    'easy',
    'output',
    'What does array destructuring assign to `second` here?',
    ['10', '20', '30', 'undefined'],
    1,
    'Positional destructuring skips or matches array indices left to right: `first=10, second=20`.',
    'const [first, second] = [10, 20, 30];\nconsole.log(second);',
    '20'
  ),
  jq(
    'js-des-2',
    'js-destructuring-spread',
    'easy',
    'output',
    'When renaming `{ title: taskName }` during destructuring, what does `console.log(taskName)` print?',
    ['Loops', 'title', 'taskName', 'undefined'],
    0,
    '`{ title: taskName }` extracts `item.title` ("Loops") into local variable `taskName`.',
    'const item = { title: "Loops" };\nconst { title: taskName } = item;\nconsole.log(taskName);',
    'Loops'
  ),
  jq(
    'js-des-3',
    'js-destructuring-spread',
    'easy',
    'output',
    'What does skipping an element `[a, , c]` assign?',
    ['1:2', '1:3', '1:undefined', 'SyntaxError'],
    1,
    'Leaving an empty slot between commas skips index 1 (`2`), binding `c = 3`.',
    'const [a, , c] = [1, 2, 3];\nconsole.log(a + ":" + c);',
    '1:3'
  ),
  jq(
    'js-des-4',
    'js-destructuring-spread',
    'easy',
    'output',
    'What does spreading `[...a, 3, ...b]` produce?',
    ['1,2,3,4', '[[1,2],3,[4]]', '4', 'TypeError'],
    0,
    'Spread `...` unpacks iterable elements cleanly into a new flat array without mutating `a` or `b`.',
    'const a = [1, 2], b = [4];\nconsole.log([...a, 3, ...b].join(","));',
    '1,2,3,4'
  ),
  jq(
    'js-des-5',
    'js-destructuring-spread',
    'easy',
    'output',
    'When merging `{ ...a, theme: "dark" }`, later properties override earlier ones. What does this print?',
    ['light:10', 'dark:10', 'dark:undefined', 'TypeError'],
    1,
    'Object spread copies left-to-right, so `theme: "dark"` overwrites `"light"` while keeping `xp: 10`.',
    'const a = { theme: "light", xp: 10 };\nconst merged = { ...a, theme: "dark" };\nconsole.log(merged.theme + ":" + merged.xp);',
    'dark:10'
  ),
  jq(
    'js-des-6',
    'js-destructuring-spread',
    'easy',
    'output',
    'How does destructuring swap two variables cleanly without a temporary variable?',
    ['1 2', '2 1', '1 1', 'SyntaxError'],
    1,
    'Array destructuring evaluates `[b, a]` before assigning back to `[a, b]`.',
    'let a = 1, b = 2;\n[a, b] = [b, a];\nconsole.log(a + " " + b);',
    '2 1'
  ),
  jq(
    'js-des-7',
    'js-destructuring-spread',
    'medium',
    'output',
    'Destructuring defaults (`= "mixed"`) only activate for `undefined`. What does `mode` equal when passed `{ mode: null }`?',
    ['null', 'mixed', 'undefined', 'TypeError'],
    0,
    'Default values in destructuring trigger strictly for `undefined`, leaving explicit `null` unchanged.',
    'const { mode = "mixed" } = { mode: null };\nconsole.log(mode);',
    'null'
  ),
  jq(
    'js-des-8',
    'js-destructuring-spread',
    'medium',
    'output',
    'What remaining keys stay in `rest` after `const { id, ...rest } = user`?',
    ['id,name,role', 'name,role', 'id', 'undefined'],
    1,
    'Object rest syntax extracts a shallow copy omitting `id`, leaving `name,role`.',
    'const user = { id: 1, name: "Adi", role: "dev" };\nconst { id, ...rest } = user;\nconsole.log(Object.keys(rest).join(","));',
    'name,role'
  ),
  jq(
    'js-des-9',
    'js-destructuring-spread',
    'medium',
    'bug',
    'What happens when calling `const { a } = obj;` if `obj` is `null` or `undefined`?',
    ['Sets a = undefined', 'Throws TypeError (use `{ a } = obj ?? {}`)', 'Sets a = null', 'SyntaxError'],
    1,
    'Destructuring null/undefined throws `TypeError`; fallback cleanly with `const { a } = obj ?? {};`.'
  ),
  jq(
    'js-des-10',
    'js-destructuring-spread',
    'medium',
    'output',
    'What does spreading a string `[..."abc"]` evaluate to?',
    ['3', '["abc"]', 'a-b-c', 'TypeError'],
    2,
    'Strings implement the iterable protocol, so spreading unpacks characters cleanly.',
    'console.log([..."abc"].join("-"));',
    'a-b-c'
  ),
  jq(
    'js-des-11',
    'js-destructuring-spread',
    'medium',
    'output',
    'What does nested destructuring extract cleanly here?',
    ['90', 'user', 'stats', 'undefined'],
    0,
    'Nested destructuring reaches directly into `stats.xp` while binding only `xp`.',
    'const data = { stats: { xp: 90 } };\nconst { stats: { xp } } = data;\nconsole.log(xp);',
    '90'
  ),
  jq(
    'js-des-12',
    'js-destructuring-spread',
    'medium',
    'bug',
    'Where must a rest element (`...rest`) appear inside array destructuring `[first, ...rest]`?',
    ['Anywhere', 'Always as the LAST element', 'Always first', 'Only with objects'],
    1,
    'Writing `[...head, last]` throws a SyntaxError because rest must be the final element.'
  ),

  // ================= CLOSURES (8) =================
  jq(
    'js-clo-1',
    'js-closures',
    'easy',
    'concept',
    'What is a closure in JavaScript?',
    [
      'Closing browser tabs',
      'A function bundled together with references to its enclosing lexical scope even after the outer function returns',
      'A try/finally block',
      'Deleting local variables',
    ],
    1,
    'Inner functions retain live access to outer variables from their creation scope long after the outer function completes.'
  ),
  jq(
    'js-clo-2',
    'js-closures',
    'easy',
    'output',
    'What does this counter closure print across two calls?',
    ['1 1', '1 2', '0 1', 'ReferenceError'],
    1,
    'Each call to `inc()` updates the private `n` preserved inside `makeCounter()`\'s lexical scope.',
    'function makeCounter() {\n  let n = 0;\n  return () => ++n;\n}\nconst inc = makeCounter();\nconsole.log(inc() + " " + inc());',
    '1 2'
  ),
  jq(
    'js-clo-3',
    'js-closures',
    'easy',
    'output',
    'When creating two independent counter closures `c1` and `c2`, what does `c1() + ":" + c2()` print?',
    ['1:2', '1:1', '0:0', '2:2'],
    1,
    'Calling `makeCounter()` twice allocates two separate lexical environments, so each starts cleanly at `1`.',
    'function makeCounter() { let n = 0; return () => ++n; }\nconst c1 = makeCounter(), c2 = makeCounter();\nconsole.log(c1() + ":" + c2());',
    '1:1'
  ),
  jq(
    'js-clo-4',
    'js-closures',
    'easy',
    'output',
    'What does a multiplier factory `mul(3)(5)` output?',
    ['8', '15', '35', 'undefined'],
    1,
    '`mul(3)` closes over `factor = 3`, returning a function that computes `5 * 3 = 15`.',
    'const mul = (factor) => (x) => x * factor;\nconsole.log(mul(3)(5));',
    '15'
  ),
  jq(
    'js-clo-5',
    'js-closures',
    'medium',
    'concept',
    'Which practical benefit do closures unlock for module/helper functions?',
    [
      'Private state encapsulation, function factories, debouncing/throttling, and memoization',
      'Making integers unsigned',
      'Skipping async/await',
      'Disabling garbage collection permanently',
    ],
    0,
    'Closures keep private caches, timers (debounce), or counters safe from external tampering.'
  ),
  jq(
    'js-clo-6',
    'js-closures',
    'medium',
    'bug',
    'What causes a "stale closure" bug inside React `useEffect` / `setInterval`?',
    [
      'Closure forgot return keyword',
      'Callback captured an older render value (like `count = 0`) and never updated when dependencies changed',
      'React blocks closures',
      'Closures work only with class components',
    ],
    1,
    'When an effect depends on state (`count`), either include `count` in deps or use functional updates `setCount(c => c + 1)`.'
  ),
  jq(
    'js-clo-7',
    'js-closures',
    'medium',
    'output',
    'Does a closure capture a variable VALUE snapshot at creation or a LIVE reference to the outer binding?',
    ['1', '99', 'undefined', 'ReferenceError'],
    1,
    'Closures bind to the live variable slot, so updating `val = 99` before calling `read()` prints `99`.',
    'let val = 1;\nconst read = () => val;\nval = 99;\nconsole.log(read());',
    '99'
  ),
  jq(
    'js-clo-8',
    'js-closures',
    'medium',
    'output',
    'Using closure flags inside `once(fn)`, what does `run() + ":" + run() + ":" + hits` output?',
    ['1:2:2', '1:1:1', '1:1:2', 'undefined'],
    1,
    'On the second `run()`, `done` is already true, returning cached `res = 1` cleanly while `hits` remains `1`.',
    'function once(fn) {\n  let done = false, res;\n  return () => done ? res : ((done = true), (res = fn()));\n}\nlet hits = 0;\nconst run = once(() => ++hits);\nconsole.log(run() + ":" + run() + ":" + hits);',
    '1:1:1'
  ),

  // ================= CLASSES (8) =================
  jq(
    'js-cls-1',
    'js-classes',
    'easy',
    'concept',
    'Under the hood in JavaScript, what are ES6 `class` declarations?',
    [
      'Java JVM bytecode',
      'Clean syntax over JavaScript prototype-based inheritance and constructor functions',
      'Immutable structs',
      'Macro definitions',
    ],
    1,
    'JS classes compile directly onto constructor functions and `.prototype` chains with nicer syntax.'
  ),
  jq(
    'js-cls-2',
    'js-classes',
    'easy',
    'output',
    'What does this `class Hero` snippet print?',
    ['Aadi:10', 'Hero:0', 'undefined:10', 'TypeError'],
    0,
    '`constructor` runs on `new Hero("Aadi")` and prototype method `info()` reads `this.name` and `this.xp`.',
    'class Hero {\n  constructor(name) { this.name = name; this.xp = 10; }\n  info() { return this.name + ":" + this.xp; }\n}\nconsole.log(new Hero("Aadi").info());',
    'Aadi:10'
  ),
  jq(
    'js-cls-3',
    'js-classes',
    'easy',
    'bug',
    'In a subclass `class Car extends Vehicle`, what MUST run inside `Car`\'s constructor before using `this`?',
    ['this.init()', 'super(...)', 'return this', 'Object.create(this)'],
    1,
    'Subclasses must invoke `super(...)` before reading or assigning `this`, otherwise ReferenceError is thrown.'
  ),
  jq(
    'js-cls-4',
    'js-classes',
    'easy',
    'output',
    'Static methods live directly on the class constructor rather than instances. What does `MathUtil.double(6)` log?',
    ['6', '12', 'undefined', 'TypeError'],
    1,
    'Static helpers like `MathUtil.double(6)` execute cleanly on the class without instantiating `new MathUtil()`.',
    'class MathUtil {\n  static double(n) { return n * 2; }\n}\nconsole.log(MathUtil.double(6));',
    '12'
  ),
  jq(
    'js-cls-5',
    'js-classes',
    'medium',
    'concept',
    'How do modern ES2022+ JS classes declare truly private fields inaccessible outside the class?',
    ['Using `private x` keyword like Java', 'Prefixing field names with `#` (e.g., `#balance = 0`)', 'Prefixing with `_balance`', 'Using `const` inside class'],
    1,
    '`#balance` enforces real language-level privacy (`SyntaxError` if accessed outside), whereas `_balance` is only a naming convention.'
  ),
  jq(
    'js-cls-6',
    'js-classes',
    'medium',
    'concept',
    'Unlike Java methods where you can define multiple overloaded methods (`add(int)`, `add(int, int)`), how does JS handle two methods with the same name in a class?',
    [
      'Supports overloading automatically',
      'No method overloading: the later definition overwrites the earlier one; handle options/defaults inside one method',
      'Throws Compilation error',
      'Calls both sequentially',
    ],
    1,
    'In JS, same-named methods overwrite each other cleanly — use default/optional parameters or rest syntax instead.'
  ),
  jq(
    'js-cls-7',
    'js-classes',
    'medium',
    'output',
    'Using class getter syntax `get area()`, what does `new Rect(4, 5).area` evaluate to?',
    ['20', '9', 'Function', 'undefined'],
    0,
    'Getters (`get area()`) compute properties dynamically via clean property read syntax (`20`), with no `()` call.',
    'class Rect {\n  constructor(w, h) { this.w = w; this.h = h; }\n  get area() { return this.w * this.h; }\n}\nconsole.log(new Rect(4, 5).area);',
    '20'
  ),
  jq(
    'js-cls-8',
    'js-classes',
    'medium',
    'output',
    'What does `instanceof` log for both `(d instanceof Dog)` and `(d instanceof Animal)`?',
    ['true false', 'true true', 'false true', 'false false'],
    1,
    '`d instanceof Animal` walks `Dog.prototype -> Animal.prototype`, so both checks print `true true`.',
    'class Animal {}\nclass Dog extends Animal {}\nconst d = new Dog();\nconsole.log((d instanceof Dog) + " " + (d instanceof Animal));',
    'true true'
  ),

  // ================= THIS KEYWORD (8) =================
  jq(
    'js-this-1',
    'js-this',
    'easy',
    'output',
    'When invoked via method syntax `bot.say()`, what does `this.tag` print?',
    ['undefined', 'Byte', 'bot', 'Window'],
    1,
    'Implicit binding sets `this` to the receiver left of the dot (`bot`), outputting `"Byte"`.',
    'const bot = { tag: "Byte", say() { return this.tag; } };\nconsole.log(bot.say());',
    'Byte'
  ),
  jq(
    'js-this-2',
    'js-this',
    'easy',
    'output',
    'In strict mode, what prints after detaching `const fn = bot.say;` and invoking `fn()` standalone?',
    ['Byte', 'lost', 'undefined', 'SyntaxError'],
    1,
    'Detaching a method loses its receiver (`this` becomes `undefined` in strict mode), so optional chaining falls back to `"lost"`.',
    '"use strict";\nconst bot = { tag: "Byte", say() { return this?.tag ?? "lost"; } };\nconst fn = bot.say;\nconsole.log(fn());',
    'lost'
  ),
  jq(
    'js-this-3',
    'js-this',
    'easy',
    'concept',
    'How does `fn.bind(obj)` differ from `fn.call(obj, a, b)` and `fn.apply(obj, [a, b])`?',
    [
      'All three return new bound functions',
      '`call`/`apply` invoke `fn` IMMEDIATELY (`apply` takes an args array); `bind` returns a new permanently bound function to call later',
      '`bind` takes only arrays',
      '`call` fails on objects',
    ],
    1,
    'Remember: **C**all = Comma-separated immediate, **A**pply = Array immediate, **B**ind = returns a Bound reusable function.'
  ),
  jq(
    'js-this-4',
    'js-this',
    'easy',
    'output',
    'What does `fn.call({ name: "Adi" }, "Hi")` print?',
    ['undefined', 'Hi Adi', 'Hi { name: "Adi" }', 'TypeError'],
    1,
    '`.call(ctx, arg)` immediately calls `fn` with `this` explicitly bound to `{ name: "Adi" }`.',
    'function greet(prefix) { return prefix + " " + this.name; }\nconsole.log(greet.call({ name: "Adi" }, "Hi"));',
    'Hi Adi'
  ),
  jq(
    'js-this-5',
    'js-this',
    'medium',
    'output',
    'An arrow function returned inside `getPrinter()` inherits lexical `this`. What does `fn()` log even when called standalone?',
    ['undefined', 'Window', 'AI', 'TypeError'],
    2,
    'Arrow functions capture `this` lexically from `getPrinter()` (`team`), so standalone `fn()` still returns `"AI"`.',
    'const team = {\n  name: "AI",\n  getPrinter() {\n    return () => this.name;\n  }\n};\nconst fn = team.getPrinter();\nconsole.log(fn());',
    'AI'
  ),
  jq(
    'js-this-6',
    'js-this',
    'medium',
    'bug',
    'Why is defining an object method directly as an arrow function `const user = { id: 7, getId: () => this.id };` usually a bug?',
    [
      'Arrow functions cannot live inside objects',
      'The arrow captures enclosing outer `this` (global/undefined), NOT `user`, so `user.getId()` returns `undefined`',
      'Throws SyntaxError',
      'It doubles id',
    ],
    1,
    'Object literals `{}` do not create a `this` scope, so object methods should use shorthand `getId() { return this.id; }`.'
  ),
  jq(
    'js-this-7',
    'js-this',
    'medium',
    'output',
    'When invoking `bound.call({ n: "second" })` on an already `.bind()`-bound function, what logs?',
    ['second', 'first', 'undefined', 'TypeError'],
    1,
    'Once hard-bound via `.bind(a)`, subsequent `.call` or `.apply` calls cannot override `this` — `"first"` wins.',
    'function who() { return this.n; }\nconst bound = who.bind({ n: "first" });\nconsole.log(bound.call({ n: "second" }));',
    'first'
  ),
  jq(
    'js-this-8',
    'js-this',
    'medium',
    'concept',
    'What does `new` bind `this` to inside a constructor function `new Person("A")`?',
    ['Global window', 'A brand-new empty object linked to `Person.prototype`', 'undefined', 'The arguments array'],
    1,
    '`new` allocates a fresh object, sets its prototype, binds it as `this`, runs the body, and implicitly returns `this`.'
  ),

  // ================= DOM & EVENTS (12) =================
  jq(
    'js-dom-1',
    'js-dom-events',
    'easy',
    'concept',
    'What is the difference between `document.querySelector(".btn")` and `document.querySelectorAll(".btn")`?',
    [
      'Identical results',
      '`querySelector` returns the FIRST matching Element (or `null`); `querySelectorAll` returns a static `NodeList` of all matches',
      '`querySelectorAll` returns null if empty',
      '`querySelector` matches only IDs',
    ],
    1,
    '`querySelector` grabs a single element (`null` if missing); `querySelectorAll` returns an iterable `NodeList` (empty if missing).'
  ),
  jq(
    'js-dom-2',
    'js-dom-events',
    'easy',
    'concept',
    'Why prefer `element.textContent = userText` instead of `element.innerHTML = userText` for untrusted text?',
    [
      'textContent renders bold tags automatically',
      'textContent escapes text safely and prevents XSS script injection while avoiding HTML reparsing',
      'innerHTML cannot read text',
      'textContent works only on buttons',
    ],
    1,
    'Inserting user-supplied strings with `innerHTML` risks XSS vulnerabilities; `textContent` treats input purely as safe plain text.'
  ),
  jq(
    'js-dom-3',
    'js-dom-events',
    'easy',
    'concept',
    'In a `<form>` `submit` event handler, what does `event.preventDefault()` stop?',
    [
      'Stops JavaScript execution',
      'Prevents the browser\'s default full-page reload / form navigation so JS can handle submission smoothly',
      'Clears all inputs',
      'Disables submit button',
    ],
    1,
    'Without `e.preventDefault()`, submitting an HTML form refreshes or navigates the page.'
  ),
  jq(
    'js-dom-4',
    'js-dom-events',
    'easy',
    'concept',
    'What is the clean difference between `event.target` and `event.currentTarget`?',
    [
      '`target` is the element originally clicked/triggered; `currentTarget` is the element whose listener is currently running',
      'Both are always the window',
      '`currentTarget` is only for forms',
      '`target` ignores child elements',
    ],
    0,
    'If a `<button>` contains an `<svg>`, clicking the icon makes `e.target` the SVG while `e.currentTarget` stays the `<button>`.'
  ),
  jq(
    'js-dom-5',
    'js-dom-events',
    'easy',
    'concept',
    'What does "event delegation" attach on a parent `<ul>` instead of 100 individual `<li>` listeners?',
    [
      'Deletes child nodes',
      'Attaches ONE click listener on `<ul>` and checks `e.target.closest("li")` as clicks bubble up',
      'Uses polling setInterval',
      'Disables event bubbling',
    ],
    1,
    'Event delegation uses bubbling to handle dynamic/added list items cleanly with O(1) event listeners.'
  ),
  jq(
    'js-dom-6',
    'js-dom-events',
    'easy',
    'concept',
    'How do you toggle a CSS class `"active"` cleanly on a DOM element `el`?',
    ['el.style.class = "active"', 'el.classList.toggle("active")', 'el.setAttribute("toggle", "active")', 'el.className += " active"'],
    1,
    '`el.classList` provides clean `.add()`, `.remove()`, `.toggle()`, and `.contains()` helpers.'
  ),
  jq(
    'js-dom-7',
    'js-dom-events',
    'medium',
    'concept',
    'In standard DOM propagation, what order do phases run when clicking a nested button?',
    [
      'Bubbling -> Target -> Capturing',
      'Capturing (top down) -> Target -> Bubbling (bottom up)',
      'Target only',
      'Parallel random order',
    ],
    1,
    'Events travel down from `document` to the target (capturing), fire at target, then bubble back up (default listener phase).'
  ),
  jq(
    'js-dom-8',
    'js-dom-events',
    'medium',
    'concept',
    'When building a Vanilla JS To-Do app with `localStorage`, why wrap `localStorage.setItem` with `JSON.stringify(todos)`?',
    [
      'Makes keys expire in 5 minutes',
      '`localStorage` stores strings only; arrays/objects turn into `"[object Object]"` unless JSON-serialized',
      'Encrypts data automatically',
      'Allows storing DOM nodes directly',
    ],
    1,
    '`localStorage` coerces all stored values to strings; always pair `JSON.stringify` on write with `JSON.parse` on read.'
  ),
  jq(
    'js-dom-9',
    'js-dom-events',
    'medium',
    'bug',
    'What happens when `<script src="app.js">` sits inside `<head>` WITHOUT `defer` and calls `document.getElementById("root")`?',
    [
      'Waits automatically for HTML',
      'Returns `null` because the `<body>` elements have not been parsed yet; add `defer` or place script at end of body',
      'Duplicates #root',
      'Runs after images load',
    ],
    1,
    '`<script defer>` downloads in parallel and executes strictly after the DOM is parsed in document order.'
  ),
  jq(
    'js-dom-10',
    'js-dom-events',
    'medium',
    'concept',
    'What does `event.stopPropagation()` do inside a child button click handler?',
    [
      'Prevents form submission too',
      'Stops the event from bubbling upward to parent/ancestor listeners',
      'Removes the listener permanently',
      'Clears event.target',
    ],
    1,
    '`stopPropagation()` halts parent listeners while `preventDefault()` cancels browser default actions.'
  ),
  jq(
    'js-dom-11',
    'js-dom-events',
    'medium',
    'concept',
    'How do you access HTML `data-task-id="42"` attribute cleanly from a DOM element `el`?',
    ['el.data("taskId")', 'el.dataset.taskId', 'el.props.taskId', 'el.meta.taskId'],
    1,
    'Kebab-case `data-*` attributes automatically map to camelCase strings on `el.dataset`.'
  ),
  jq(
    'js-dom-12',
    'js-dom-events',
    'medium',
    'concept',
    'Why use `document.createDocumentFragment()` or build elements before attaching when inserting 200 DOM rows?',
    [
      'Minimizes repeated browser layout reflows/repaints by committing to the live DOM once',
      'Enables CSS Grid',
      'Creates separate shadow roots',
      'Automatically saves to localStorage',
    ],
    0,
    'Batching offscreen nodes in a `DocumentFragment` commits all children in a single layout pass.'
  ),

  // ================= CALLBACKS & PROMISES (12) =================
  jq(
    'js-prom-1',
    'js-promises',
    'easy',
    'concept',
    'What are the three possible states of a JavaScript `Promise`?',
    [
      'waiting, running, done',
      'pending, fulfilled (resolved), rejected',
      'open, closed, paused',
      'loading, success, deleted',
    ],
    1,
    'A Promise starts `pending` and settles once forever into either `fulfilled` (with a value) or `rejected` (with a reason).'
  ),
  jq(
    'js-prom-2',
    'js-promises',
    'easy',
    'concept',
    'Once a Promise settles (resolves or rejects), can a subsequent `resolve()` or `reject()` call change its state?',
    [
      'Yes, the latest call wins',
      'No, a settled Promise is immutable — subsequent resolve/reject calls are ignored',
      'Only reject can override resolve',
      'Throws SyntaxError',
    ],
    1,
    'Promises lock their settled outcome once so `.then()` handlers stay deterministic.'
  ),
  jq(
    'js-prom-3',
    'js-promises',
    'easy',
    'concept',
    'What does `.finally(() => setLoading(false))` guarantee on a Promise chain?',
    [
      'Runs ONLY on success',
      'Runs ONLY on rejection',
      'Runs after settlement whether the Promise fulfilled or rejected',
      'Skips `.catch()`',
    ],
    2,
    '`.finally()` cleans up spinners/loading flags cleanly regardless of outcome.'
  ),
  jq(
    'js-prom-4',
    'js-promises',
    'easy',
    'concept',
    'Which Promise combinator waits for ALL promises to succeed, failing immediately if ANY one rejects?',
    ['Promise.race()', 'Promise.all()', 'Promise.allSettled()', 'Promise.any()'],
    1,
    '`Promise.all([p1, p2])` resolves with an ordered results array or short-circuits immediately on the first rejection.'
  ),
  jq(
    'js-prom-5',
    'js-promises',
    'easy',
    'concept',
    'Why does `.then(x => x + 1)` return another Promise cleanly?',
    [
      'Enables flat promise chaining instead of nested "callback hell"',
      'Makes the result synchronous',
      'Freezes the browser thread',
      'Deletes the previous error',
    ],
    0,
    'Returning a plain value or Promise from `.then()` wraps/chains seamlessly into the next `.then()`.'
  ),
  jq(
    'js-prom-6',
    'js-promises',
    'easy',
    'concept',
    'Which method catches rejections anywhere upstream in a `.then()` chain?',
    ['.finally()', '.catch()', '.error()', '.reject()'],
    1,
    '`.catch(err => ...)` handles errors thrown synchronously inside `.then` or rejected promises upstream.'
  ),
  jq(
    'js-prom-7',
    'js-promises',
    'medium',
    'concept',
    'How does `Promise.allSettled(list)` differ from `Promise.all(list)`?',
    [
      'Rejects on first error too',
      'Waits for every promise to finish and returns `{ status: "fulfilled" | "rejected", ... }` objects for each without aborting',
      'Runs promises sequentially one by one',
      'Returns the fastest result only',
    ],
    1,
    'Use `Promise.allSettled` when independent requests can fail partially without discarding successful items.'
  ),
  jq(
    'js-prom-8',
    'js-promises',
    'medium',
    'bug',
    'What common bug happens if you write `.then(fn => { doAsyncThing(fn); })` WITHOUT `return` before `doAsyncThing`?',
    [
      'Throws TypeError',
      'The next `.then()` receives `undefined` immediately instead of waiting for `doAsyncThing` to resolve',
      'Infinite loop',
      'Automatically awaits inner calls',
    ],
    1,
    'Always `return` nested promises inside `.then(...)` (or use `async/await`) so the chain waits properly.'
  ),
  jq(
    'js-prom-9',
    'js-promises',
    'medium',
    'concept',
    'When does the executor callback `(resolve, reject) => { ... }` passed to `new Promise(...)` run?',
    [
      'Only when `.then()` is called',
      'Synchronously right when `new Promise(...)` is constructed!',
      'Inside the next macrotask',
      'Only inside async functions',
    ],
    1,
    'The executor runs immediately during `new Promise()`, while `.then()` callbacks are always queued asynchronously as microtasks.'
  ),
  jq(
    'js-prom-10',
    'js-promises',
    'medium',
    'concept',
    'How does `Promise.any(list)` behave compared to `Promise.race(list)`?',
    [
      'Identical behavior',
      '`Promise.any` resolves with the FIRST FULFILLED promise (ignoring early rejections unless all reject); `Promise.race` settles on first fulfilled OR rejected',
      '`Promise.any` waits for all',
      '`Promise.race` ignores errors',
    ],
    1,
    'Use `Promise.race` for timeouts (`fetch` vs timeout promise) and `Promise.any` for fastest successful mirror.'
  ),
  jq(
    'js-prom-11',
    'js-promises',
    'medium',
    'concept',
    'After `.catch(err => fallbackValue)`, does a subsequent `.then(val => ...)` still run?',
    [
      'No, chain terminates forever',
      'Yes! `.catch()` recovers the chain by resolving with `fallbackValue` for downstream `.then()` steps',
      'Re-throws automatically',
      'Runs only `.finally()`',
    ],
    1,
    'Returning a value from `.catch()` cleanly recovers the Promise chain unless you re-throw the error.'
  ),
  jq(
    'js-prom-12',
    'js-promises',
    'medium',
    'output',
    'How do you create an immediately resolved Promise in one line?',
    ['Promise.done(5)', 'Promise.resolve(5)', 'new Promise(5)', 'await 5'],
    1,
    '`Promise.resolve(value)` creates a fulfilled Promise cleanly for tests and normalization.'
  ),

  // ================= ASYNC/AWAIT & FETCH (8) =================
  jq(
    'js-async-1',
    'js-async-fetch',
    'easy',
    'concept',
    'What does an `async` function ALWAYS return?',
    [
      'The literal return type synchronously',
      'A `Promise` wrapping its returned value (or rejected if it throws)',
      'undefined',
      'An EventEmitter',
    ],
    1,
    'Declaring `async function f()` guarantees the caller receives a `Promise` cleanly.'
  ),
  jq(
    'js-async-2',
    'js-async-fetch',
    'easy',
    'bug',
    'In `fetch(url)`, why do HTTP 404 or 500 responses NOT jump into your `catch (err)` block automatically?',
    [
      '`fetch` throws on all HTTP errors',
      '`fetch` only rejects on network/CORS failures; check `if (!res.ok) throw new Error(...)` before `await res.json()`!',
      'JSON parsing catches 404',
      '404 is treated as 200',
    ],
    1,
    'Always inspect `res.ok` (status 200–299) explicitly when working with `fetch()`.'
  ),
  jq(
    'js-async-3',
    'js-async-fetch',
    'easy',
    'concept',
    'How should errors from `await fetchData()` be caught cleanly inside an `async` function?',
    ['Wrap awaits in `try { ... } catch (err) { ... }`', 'Check `err` globally', 'Use `if (await failed)`', 'Async skips errors'],
    0,
    '`try / catch / finally` works seamlessly with rejected `await` expressions.'
  ),
  jq(
    'js-async-4',
    'js-async-fetch',
    'medium',
    'concept',
    'If `getUser()` and `getPosts()` are independent requests, why is `await Promise.all([getUser(), getPosts()])` better than two sequential `await` lines?',
    [
      'Avoids needing try/catch',
      'Runs both requests concurrently instead of making the second wait unnecessarily for the first to finish',
      'Makes HTTP cache infinite',
      'Retires failed calls automatically',
    ],
    1,
    'Sequential `await` turns parallel I/O into serial waterfalls; `Promise.all` launches independent awaits simultaneously.'
  ),
  jq(
    'js-async-5',
    'js-async-fetch',
    'medium',
    'bug',
    'What happens when you do `[1, 2, 3].forEach(async (id) => { await save(id); })` expecting sequential completion before the next line?',
    [
      'Waits for all 3 saves before continuing',
      '`.forEach` ignores returned Promises and continues immediately! Use `for...of` (sequential) or `Promise.all(arr.map(...))` (parallel)',
      'Throws SyntaxError',
      'Saves only index 0',
    ],
    1,
    'Never expect `.forEach(async ...)` to wait; use `for...of` for serial awaits or `Promise.all(ids.map(...))` for concurrent awaits.'
  ),
  jq(
    'js-async-6',
    'js-async-fetch',
    'medium',
    'concept',
    'How do you cancel an in-flight `fetch` request (e.g., when a React component unmounts or search query changes)?',
    [
      'Set `fetch = null`',
      'Pass `signal: controller.signal` from `new AbortController()` and call `controller.abort()`',
      'Call `res.stop()`',
      'Use `return false` inside catch',
    ],
    1,
    '`AbortController` cleanly aborts stale requests to save bandwidth and prevent race-condition stale overwrites.'
  ),
  jq(
    'js-async-7',
    'js-async-fetch',
    'medium',
    'bug',
    'What mistake happens if you write `const data = fetch(url).json();` forgetting `await`?',
    [
      'Automatically waits synchronously',
      'TypeError: `fetch()` returns a `Promise<Response>`, which has no `.json()` method until awaited',
      'Returns raw string',
      'Caches old response',
    ],
    1,
    'You need two awaits with fetch: `const res = await fetch(url); const data = await res.json();`.'
  ),
  jq(
    'js-async-8',
    'js-async-fetch',
    'medium',
    'concept',
    'Why do `return await promise` inside a `try { ... } catch` block differ from bare `return promise`?',
    [
      'Identical always',
      'Without `await`, rejections escape the function BEFORE the local `catch` block can intercept them!',
      '`return await` blocks the UI thread',
      'Forbidden in strict JS',
    ],
    1,
    'Inside `try/catch`, `return await` ensures rejected promises are caught locally rather than bypassing `catch`.'
  ),

  // ================= JSON (12) =================
  jq(
    'js-json-1',
    'js-json',
    'easy',
    'output',
    'What do `JSON.stringify({ a: 1 })` and `JSON.parse(\'{"a":1}\').a` demonstrate?',
    ['1', '"1"', 'undefined', 'SyntaxError'],
    0,
    '`JSON.stringify` serializes objects to JSON text; `JSON.parse` restores them into live JS values (`1`).',
    'const txt = JSON.stringify({ a: 1 });\nconsole.log(JSON.parse(txt).a);',
    '1'
  ),
  jq(
    'js-json-2',
    'js-json',
    'easy',
    'concept',
    'Which syntax is valid inside a standard JSON file?',
    [
      "{ 'name': 'Aadi', // comment }",
      '{"name": "Aadi", "done": false, "tags": ["js"]}',
      '{ name: "Aadi", }',
      '{"fn": () => 1}',
    ],
    1,
    'Strict JSON requires double-quoted keys/strings, NO trailing commas, NO comments, and NO functions or `undefined`.'
  ),
  jq(
    'js-json-3',
    'js-json',
    'easy',
    'output',
    'What JSON string does `JSON.stringify` output when an object contains `undefined` and function properties?',
    ['{"a":1,"b":null}', '{"a":1}', '{"a":1,"b":"undefined","fn":"() => {}"}', 'TypeError'],
    1,
    '`JSON.stringify` strips object properties with `undefined`, `Function`, or `Symbol` values cleanly.',
    'console.log(JSON.stringify({ a: 1, b: undefined, fn: () => {} }));',
    '{"a":1}'
  ),
  jq(
    'js-json-4',
    'js-json',
    'easy',
    'concept',
    'What does passing `, 2` as the third argument `JSON.stringify(obj, null, 2)` do?',
    [
      'Limits depth to 2',
      'Pretty-prints the JSON string with 2-space indentation',
      'Parses 2 keys only',
      'Rounds decimals to 2 places',
    ],
    1,
    'The optional third space argument formats readable indented JSON (used for exporting backups!).'
  ),
  jq(
    'js-json-5',
    'js-json',
    'easy',
    'bug',
    'What happens when `JSON.parse("not valid json")` executes without `try/catch`?',
    ['Returns null', 'Throws `SyntaxError` and crashes the calling function', 'Returns empty object {}', 'Logs warning quietly'],
    1,
    'Always wrap `JSON.parse()` on external/localStorage/user input inside `try / catch`.'
  ),
  jq(
    'js-json-6',
    'js-json',
    'easy',
    'output',
    'Unlike object keys, how does `JSON.stringify([1, undefined, 3])` serialize `undefined` inside an array?',
    ['[1,3]', '[1,null,3]', '[1,"undefined",3]', 'TypeError'],
    1,
    'To preserve array indices, `JSON.stringify` converts array slots with `undefined`, functions, or `NaN` into `null`.',
    'console.log(JSON.stringify([1, undefined, 3]));',
    '[1,null,3]'
  ),
  jq(
    'js-json-7',
    'js-json',
    'medium',
    'output',
    'What JSON string does `JSON.stringify({ score: NaN })` emit?',
    ['{"score":NaN}', '{"score":null}', '{}', 'TypeError'],
    1,
    'JSON has no `NaN` or `Infinity` literal, so `JSON.stringify` serializes them as `null`.',
    'console.log(JSON.stringify({ score: NaN }));',
    '{"score":null}'
  ),
  jq(
    'js-json-8',
    'js-json',
    'medium',
    'concept',
    'How do `Date` objects survive `JSON.stringify` -> `JSON.parse` round-trip?',
    [
      'Returns live Date object automatically',
      'Serializes to an ISO-8601 string and parses back as a string (not a `Date` instance unless revived)',
      'Turns into null',
      'Throws Error',
    ],
    1,
    'Dates become ISO strings via `.toJSON()`; pass a reviver or `new Date(iso)` when restoring.'
  ),
  jq(
    'js-json-9',
    'js-json',
    'medium',
    'output',
    'Passing key whitelist `["id"]` as the 2nd arg of `JSON.stringify`, what string does this log?',
    ['{"id":1,"secret":"x"}', '{"id":1}', '{"secret":"x"}', '[]'],
    1,
    'Passing a `replacer` array includes ONLY the whitelisted keys (`{"id":1}`).',
    'console.log(JSON.stringify({ id: 1, secret: "x" }, ["id"]));',
    '{"id":1}'
  ),
  jq(
    'js-json-10',
    'js-json',
    'medium',
    'bug',
    'What happens when you call `JSON.stringify(obj)` on an object with a circular reference (`obj.self = obj`)?',
    ['Prints "[Circular]"', 'Throws `TypeError: Converting circular structure to JSON`', 'Stops after 10 levels', 'Returns "{}"'],
    1,
    'JSON is strictly a tree format; cyclic references throw a `TypeError`.'
  ),
  jq(
    'js-json-11',
    'js-json',
    'medium',
    'concept',
    'When validating parsed backup JSON from a user file, what should happen right after `JSON.parse`?',
    [
      'Trust TypeScript `as Backup` blindly at runtime',
      'Run explicit runtime type/bounds checks (plain object, arrays, enums, string length) before writing data',
      'Use eval()',
      'Mutate window directly',
    ],
    1,
    'TypeScript types vanish at runtime; schema guards like `validateRoadmapBackup` prevent malformed/oversized data.'
  ),
  jq(
    'js-json-12',
    'js-json',
    'medium',
    'output',
    'What does `JSON.parse(\'{"ok":true,"n":4}\').ok` evaluate to?',
    ['"true"', 'true', '1', 'undefined'],
    1,
    'JSON booleans parse back into native JS boolean primitives (`true`).',
    'console.log(JSON.parse(\'{"ok":true,"n":4}\').ok);',
    'true'
  ),

  // ================= ES MODULES (8) =================
  jq(
    'js-mod-1',
    'js-modules',
    'easy',
    'concept',
    'How do named exports differ from a default export when importing?',
    [
      'Named imports require exact `{ name }` braces matching exported names; default imports pick any local name without braces',
      'Default exports allow 10 per file',
      'Named exports cannot be renamed',
      'No difference',
    ],
    0,
    'Use `import { sum, avg } from "./math"` (or `as`) for named exports, and `import App from "./App"` for the single default export.'
  ),
  jq(
    'js-mod-2',
    'js-modules',
    'easy',
    'concept',
    'How many `export default` statements can a single ES module file contain?',
    ['Unlimited', 'At most 1', 'At least 1 required', 'Zero in strict mode'],
    1,
    'A module can export many named bindings cleanly, plus at most one `export default`.'
  ),
  jq(
    'js-mod-3',
    'js-modules',
    'easy',
    'concept',
    'How do you alias a named import to avoid a naming collision?',
    ['import { helper -> cleanHelper }', 'import { helper as cleanHelper } from "./utils"', 'import helper = cleanHelper', 'rename { helper }'],
    1,
    'Use `as` cleanly (`import { helper as cleanHelper } ...`).'
  ),
  jq(
    'js-mod-4',
    'js-modules',
    'easy',
    'concept',
    'Are ES modules in `"use strict"` mode automatically?',
    ['Only if `"use strict"` is typed on line 1', 'Yes, every ES module runs in strict mode automatically', 'No, never', 'Only in Node.js'],
    1,
    'All ES module code runs strictly scoped and in strict mode automatically.'
  ),
  jq(
    'js-mod-5',
    'js-modules',
    'medium',
    'concept',
    'If two files import the same `./config.js` module, how many times does `./config.js` top-level code execute?',
    ['Twice (once per import)', 'Once — module evaluation is cached and the exported instance is shared', 'Once per function call', 'Every 5 seconds'],
    1,
    'ES module loaders evaluate each module once and share live read-only bindings across importers.'
  ),
  jq(
    'js-mod-6',
    'js-modules',
    'medium',
    'concept',
    'What does dynamic `import("./heavyModal")` return and why is it useful in Vite/React?',
    [
      'Imports synchronously blocking main thread',
      'Returns a Promise resolving to the module on demand, enabling code-splitting & smaller initial JS bundles',
      'Only works in Node CommonJS',
      'Deletes unused CSS',
    ],
    1,
    'Dynamic `import()` splits heavy modules (like Three.js scenes or Focus Mode) out of the startup bundle cleanly.'
  ),
  jq(
    'js-mod-7',
    'js-modules',
    'medium',
    'bug',
    'Why does writing `if (flag) { import { x } from "./a.js"; }` fail to compile?',
    [
      'Braces are optional',
      'Static `import` declarations must live at top-level so bundlers can analyze dependencies/tree-shake; use `await import("./a.js")` conditionally',
      'Named imports cannot be conditional',
      'File extension .js is banned',
    ],
    1,
    'Static `import` is hoisted and statically analyzed; conditional/lazy loading uses function-like `import(...)`.'
  ),
  jq(
    'js-mod-8',
    'js-modules',
    'medium',
    'concept',
    'Why do named exports generally help tree-shaking and AI/IDE refactoring more than `export default { ... }` giant objects?',
    [
      'Default exports cannot run in browsers',
      'Bundlers cleanly eliminate unused named exports while default objects bundle all keys together; names stay uniform across files',
      'Named exports skip minification',
      'Default exports break React',
    ],
    1,
    'Named exports enforce consistent symbol names across imports and maximize dead-code elimination.'
  ),

  // ================= EVENT LOOP (8) =================
  jq(
    'js-ev-1',
    'js-event-loop',
    'easy',
    'concept',
    'Where do `.then()` Promise callbacks wait compared to `setTimeout(fn, 0)`?',
    [
      'Both go to the exact same FIFO queue',
      'Promises queue in the higher-priority Microtask Queue; `setTimeout` goes to the Macrotask (Task) Queue',
      '`setTimeout(fn, 0)` always runs BEFORE Promises',
      'Both run synchronously inside the call stack',
    ],
    1,
    'After every synchronous script/task finishes, JS drains ALL queued microtasks before running the next macrotask (`setTimeout`).'
  ),
  jq(
    'js-ev-2',
    'js-event-loop',
    'easy',
    'concept',
    'What happens to the UI/rendering when a synchronous `while` loop takes 3 seconds on the main JS thread?',
    [
      'Browser spawns another thread silently',
      'Call stack stays blocked, freezing clicks, scrolling, timers, and animations until the loop finishes',
      'Only Promises pause',
      'Only setTimeout stops',
    ],
    1,
    'JS executes on a single main thread per browsing context; keep tasks short (<50ms) or offload heavy work.'
  ),
  jq(
    'js-ev-3',
    'js-event-loop',
    'easy',
    'concept',
    'In `console.log("1"); setTimeout(() => console.log("2"), 0); Promise.resolve().then(() => console.log("3")); console.log("4");`, what prints?',
    ['1, 2, 3, 4', '1, 4, 2, 3', '1, 4, 3, 2', '1, 3, 4, 2'],
    2,
    'Sync `1` and `4` finish first -> microtask queue runs `3` -> next macrotask prints `2`: `1, 4, 3, 2`.'
  ),
  jq(
    'js-ev-4',
    'js-event-loop',
    'easy',
    'concept',
    'In what order do `new Promise(() => console.log("A"))`, `console.log("B")`, and `.then(() => console.log("C"))` print?',
    ['B, A, C', 'A, B, C', 'A, C, B', 'C, A, B'],
    1,
    'The `new Promise` executor runs SYNCHRONOUSLY (`A`), then `B`, and finally the `.then()` microtask prints `C`.'
  ),
  jq(
    'js-ev-5',
    'js-event-loop',
    'medium',
    'concept',
    'What triggers "Microtask Starvation" in the event loop?',
    [
      'Running too many setTimeouts',
      'A microtask recursively scheduling more microtasks (`queueMicrotask`/`.then`) forever, starving rendering and macrotasks',
      'Awaiting fetch once',
      'Using requestAnimationFrame',
    ],
    1,
    'Because JS drains the entire microtask queue before painting or running timers, infinite microtasks freeze the page!'
  ),
  jq(
    'js-ev-6',
    'js-event-loop',
    'medium',
    'concept',
    'When does `requestAnimationFrame` callback generally execute relative to browser painting?',
    [
      'Right before the browser repaints the next display frame (synced to screen refresh rate)',
      'Every 10ms fixed',
      'Before Promise microtasks',
      'Only when the tab is hidden',
    ],
    0,
    '`rAF` aligns DOM/canvas animations cleanly with display vsync and pauses automatically in hidden background tabs.'
  ),
  jq(
    'js-ev-7',
    'js-event-loop',
    'medium',
    'concept',
    'Inside an `async function`, what becomes a microtask continuation when `await expr` runs?',
    [
      'Code BEFORE the first `await`',
      'The lines AFTER `await` execute asynchronously once the awaited Promise settles',
      'Only `catch` blocks',
      'The function caller runs inside a Worker',
    ],
    1,
    'Code before `await` executes synchronously; everything after `await` resumes cleanly as a microtask continuation.'
  ),
  jq(
    'js-ev-8',
    'js-event-loop',
    'medium',
    'concept',
    'Does `setTimeout(fn, 100)` guarantee `fn` runs after *exactly* 100ms?',
    [
      'Yes, hardware real-time precision',
      'No — 100ms is the MINIMUM wait before entering the task queue; busy call stacks or nested clamps delay it further',
      'Runs after 50ms',
      'Always runs faster than microtasks',
    ],
    1,
    'Timer delay guarantees minimum wait before queueing, never exact preemption over busy synchronous JS work.'
  ),
];
