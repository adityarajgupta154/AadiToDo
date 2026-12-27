// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-IYZSN4XCOU
import type { QuizQuestion } from './types';

function q(
  id: string,
  topicId: string,
  difficulty: 'easy' | 'medium',
  kind: 'output' | 'concept' | 'bug',
  question: string,
  options: [string, string, string, string],
  correctIndex: 0 | 1 | 2 | 3,
  explanation: string,
  code?: string
): QuizQuestion {
  return {
    id,
    language: 'java',
    topicId,
    difficulty,
    kind,
    question,
    ...(code ? { code, codeLanguage: 'java' as const } : {}),
    options,
    correctIndex,
    explanation,
  };
}

export const JAVA_CORE_QUESTIONS: QuizQuestion[] = [
  // ================= JAVA VARIABLES & DATA TYPES (12) =================
  q(
    'j-var-1',
    'java-variables',
    'easy',
    'output',
    'What does this Java snippet print?',
    ['3', '3.5', '3.0', 'Compilation error'],
    0,
    '7 and 2 are both ints, so integer division computes 3 and discards the decimal remainder.',
    'int result = 7 / 2;\nSystem.out.println(result);'
  ),
  q(
    'j-var-2',
    'java-variables',
    'easy',
    'concept',
    'Which primitive type in Java stores true or false values?',
    ['bool', 'boolean', 'BooleanBit', 'tinyint'],
    1,
    'Java uses the lowercase keyword boolean for true/false primitives (Boolean is the wrapper class).'
  ),
  q(
    'j-var-3',
    'java-variables',
    'easy',
    'output',
    'What is printed by this casting snippet?',
    ['9.8', '10', '9', 'Compilation error'],
    2,
    'Narrowing cast (int) truncates the fractional part of 9.8 directly to 9 without rounding.',
    'double price = 9.8;\nint whole = (int) price;\nSystem.out.println(whole);'
  ),
  q(
    'j-var-4',
    'java-variables',
    'easy',
    'bug',
    'Why does this Java code fail to compile?',
    [
      'float needs quotes around 3.14',
      'Decimal literals default to double; write 3.14f',
      'Float cannot store decimals',
      'Variable name pi is reserved',
    ],
    1,
    'In Java, floating-point literals like 3.14 are double by default and need an f suffix for float.',
    'float pi = 3.14;'
  ),
  q(
    'j-var-5',
    'java-variables',
    'easy',
    'concept',
    'Which literal syntax is valid for a char variable in Java?',
    ['char grade = "A";', "char grade = 'A';", "char grade = 'AB';", 'char grade = (char) "A";'],
    1,
    'Single characters use single quotes (e.g., \'A\'). Double quotes create a String object.'
  ),
  q(
    'j-var-6',
    'java-variables',
    'easy',
    'concept',
    'Which keyword prevents a variable from being reassigned after initialization?',
    ['const', 'static', 'final', 'immutable'],
    2,
    'Java reserves const but uses final to declare constants whose value/reference cannot be reassigned.'
  ),
  q(
    'j-var-7',
    'java-variables',
    'medium',
    'output',
    'What does this widening + arithmetic snippet output?',
    ['2.0', '2.5', '2', 'Compilation error'],
    0,
    '5 / 2 runs integer division first (producing 2), then widens that 2 to double 2.0 on assignment.',
    'double ans = 5 / 2;\nSystem.out.println(ans);'
  ),
  q(
    'j-var-8',
    'java-variables',
    'medium',
    'output',
    'What does this char casting snippet print?',
    ['A1', 'B', '66', 'Compilation error'],
    1,
    '\'A\' (Unicode 65) + 1 becomes 66 (int), and casting (char) 66 turns it back into \'B\'.',
    "char ch = 'A';\nSystem.out.println((char) (ch + 1));"
  ),
  q(
    'j-var-9',
    'java-variables',
    'medium',
    'bug',
    'What happens when you compile a method containing an uninitialized local int?',
    [
      'It defaults to 0 automatically',
      'It prints null',
      'Compilation error: variable might not have been initialized',
      'Throws NullPointerException at runtime',
    ],
    2,
    'Unlike class fields, local variables inside Java methods have no default value and must be assigned before reading.',
    'void demo() {\n  int count;\n  System.out.println(count);\n}'
  ),
  q(
    'j-var-10',
    'java-variables',
    'medium',
    'concept',
    'How do you declare a 64-bit integer literal larger than int max in Java?',
    ['long n = 3000000000;', 'long n = 3000000000L;', 'int64 n = 3000000000;', 'big n = 3000000000;'],
    1,
    'Whole numbers default to 32-bit int; appending L (e.g., 3000000000L) makes it a 64-bit long literal.'
  ),
  q(
    'j-var-11',
    'java-variables',
    'medium',
    'output',
    'What does System.out.println print for this String + int expression?',
    ['Sum: 7', 'Sum: 34', '7Sum:', 'Compilation error'],
    1,
    'Evaluation runs left to right: "Sum: " + 3 produces "Sum: 3", then + 4 concatenates "Sum: 34".',
    'System.out.println("Sum: " + 3 + 4);'
  ),
  q(
    'j-var-12',
    'java-variables',
    'medium',
    'concept',
    'Which conversion in Java does NOT require an explicit cast?',
    ['double to int', 'long to int', 'int to double', 'int to byte'],
    2,
    'Widening conversions from smaller types (int) to larger types (double) happen automatically without data loss.'
  ),

  // ================= JAVA OPERATORS (12) =================
  q(
    'j-op-1',
    'java-operators',
    'easy',
    'output',
    'What does this modulo expression print?',
    ['3', '2', '5', '1'],
    1,
    '17 divided by 5 gives quotient 3 and remainder 2, so 17 % 5 evaluates to 2.',
    'System.out.println(17 % 5);'
  ),
  q(
    'j-op-2',
    'java-operators',
    'easy',
    'output',
    'What are the printed values of a and b?',
    ['5 5', '5 6', '6 6', '6 5'],
    2,
    'Prefix ++a increments a first to 6, then returns the new value 6 to assign to b.',
    'int a = 5;\nint b = ++a;\nSystem.out.println(a + " " + b);'
  ),
  q(
    'j-op-3',
    'java-operators',
    'easy',
    'output',
    'What are the printed values of a and b?',
    ['6 5', '6 6', '5 5', '5 6'],
    0,
    'Postfix a++ assigns the original value 5 to b first, then increments a to 6.',
    'int a = 5;\nint b = a++;\nSystem.out.println(a + " " + b);'
  ),
  q(
    'j-op-4',
    'java-operators',
    'easy',
    'output',
    'What does this arithmetic precedence snippet print?',
    ['20', '14', '24', '11'],
    1,
    'Multiplication * has higher precedence than +, so 3 * 4 = 12 runs first, then 2 + 12 = 14.',
    'System.out.println(2 + 3 * 4);'
  ),
  q(
    'j-op-5',
    'java-operators',
    'easy',
    'output',
    'What does the ternary operator evaluate to here?',
    ['10', '20', 'true', 'false'],
    1,
    'Since score (75) >= 60 is true, the ternary returns the first expression: 20.',
    'int score = 75;\nint bonus = (score >= 60) ? 20 : 10;\nSystem.out.println(bonus);'
  ),
  q(
    'j-op-6',
    'java-operators',
    'easy',
    'concept',
    'Which operator tests whether an integer n is even?',
    ['n / 2 == 0', 'n % 2 == 0', 'n && 2 == 0', 'n ^ 2 == 0'],
    1,
    'An even integer leaves a remainder of 0 when divided by 2 (n % 2 == 0).'
  ),
  q(
    'j-op-7',
    'java-operators',
    'medium',
    'output',
    'What value of x is printed after short-circuit evaluation?',
    ['1', '0', 'Compilation error', 'Throws exception'],
    1,
    'In (flag && x++ > 0), flag is false so Java short-circuits && and never runs x++.',
    'boolean flag = false;\nint x = 0;\nif (flag && x++ > 0) {\n  x = 99;\n}\nSystem.out.println(x);'
  ),
  q(
    'j-op-8',
    'java-operators',
    'medium',
    'output',
    'What does this compound assignment snippet print?',
    ['15', '12', '10', '9'],
    2,
    'x *= 2 + 3 evaluates the full RHS (2 + 3 = 5) first, so x = 2 * 5 = 10.',
    'int x = 2;\nx *= 2 + 3;\nSystem.out.println(x);'
  ),
  q(
    'j-op-9',
    'java-operators',
    'medium',
    'output',
    'What is the result of bitwise AND: 5 & 3?',
    ['7', '6', '1', '0'],
    2,
    'In binary, 5 is 101 and 3 is 011; only the rightmost bit is 1 in both (001 = 1).',
    'System.out.println(5 & 3);'
  ),
  q(
    'j-op-10',
    'java-operators',
    'medium',
    'output',
    'What does bitwise XOR x ^ x always evaluate to?',
    ['1', '2 * x', '0', '-1'],
    2,
    'XOR compares matching bits and returns 0 when both bits are identical, so x ^ x is always 0.',
    'int x = 42;\nSystem.out.println(x ^ x);'
  ),
  q(
    'j-op-11',
    'java-operators',
    'medium',
    'bug',
    'Why is (a & b) != (a && b) important for null guards like (s != null && s.length() > 0)?',
    [
      '& also shifts bits right',
      '&& short-circuits when s is null; & evaluates both sides and throws NullPointerException',
      '& only works on Strings',
      'Both behave identically for null checks',
    ],
    1,
    'Single & evaluates both boolean operands eagerly, crashing on s.length() when s is null; && stops early.'
  ),
  q(
    'j-op-12',
    'java-operators',
    'medium',
    'output',
    'What does the right shift 12 >> 2 print?',
    ['3', '6', '48', '2'],
    0,
    'Right-shifting a positive integer by 2 divides by 2^2 = 4, turning 12 into 3.',
    'System.out.println(12 >> 2);'
  ),

  // ================= JAVA CONDITIONALS (12) =================
  q(
    'j-cond-1',
    'java-conditionals',
    'easy',
    'output',
    'What does this if / else-if chain print?',
    ['A', 'B', 'C', 'A and B'],
    1,
    '85 >= 90 is false, so it checks else if (85 >= 80), which is true and prints B then skips remaining branches.',
    'int marks = 85;\nif (marks >= 90) System.out.println("A");\nelse if (marks >= 80) System.out.println("B");\nelse System.out.println("C");'
  ),
  q(
    'j-cond-2',
    'java-conditionals',
    'easy',
    'bug',
    'Why does this code fail to compile in Java?',
    [
      'Missing parentheses',
      'if requires a boolean, and x = 5 returns int',
      'x cannot be changed inside if',
      'switch must be used for numbers',
    ],
    1,
    'Unlike C, Java rejects assignment `x = 5` inside `if (...)` when x is int because an int is not a boolean.',
    'int x = 1;\nif (x = 5) {\n  System.out.println("yes");\n}'
  ),
  q(
    'j-cond-3',
    'java-conditionals',
    'easy',
    'output',
    'What does this switch statement print when break is omitted in case 2?',
    ['Two', 'Three', 'TwoThree', 'TwoThreeOther'],
    2,
    'Without a break in case 2, execution matches case 2 ("Two") and falls through into case 3 ("Three") until break.',
    'int n = 2;\nswitch (n) {\n  case 1: System.out.print("One"); break;\n  case 2: System.out.print("Two");\n  case 3: System.out.print("Three"); break;\n  default: System.out.print("Other");\n}'
  ),
  q(
    'j-cond-4',
    'java-conditionals',
    'easy',
    'concept',
    'Which data types are allowed in a traditional Java switch statement?',
    ['double and boolean', 'int, char, String, and enum', 'any Object', 'float and double'],
    1,
    'Java switch supports byte, short, char, int, their wrappers, enums, and String (not boolean or float/double).'
  ),
  q(
    'j-cond-5',
    'java-conditionals',
    'easy',
    'output',
    'What does this default branch print?',
    ['Mon', 'Other', 'Nothing is printed', 'Compilation error'],
    1,
    'None of the cases match "Fri", so the default branch runs and prints Other.',
    'String day = "Fri";\nswitch (day) {\n  case "Mon": System.out.println("Mon"); break;\n  default: System.out.println("Other");\n}'
  ),
  q(
    'j-cond-6',
    'java-conditionals',
    'easy',
    'bug',
    'What is the bug in checking whether score is outside 0..100?',
    [
      'Needs double instead of int',
      'AND (&&) should be OR (||); a number cannot be < 0 AND > 100 at once',
      'Parentheses are required around 100',
      'score == 0 is missed',
    ],
    1,
    'No number can simultaneously be less than 0 and greater than 100; use || for outside-range checks.',
    'if (score < 0 && score > 100) {\n  System.out.println("Invalid");\n}'
  ),
  q(
    'j-cond-7',
    'java-conditionals',
    'medium',
    'output',
    'With braces omitted, which if does the else bind to?',
    ['Nothing is printed', 'B', 'AB', 'Compilation error'],
    0,
    'In Java, else binds to the nearest unmatched if (the inner `if (b)`). Because `a` is false, the outer block never runs.',
    'boolean a = false, b = true;\nif (a)\n  if (b) System.out.println("A");\n  else System.out.println("B");'
  ),
  q(
    'j-cond-8',
    'java-conditionals',
    'medium',
    'bug',
    'What subtle bug occurs because of a trailing semicolon after `if`?',
    [
      'Compilation error',
      '"Adult" always prints regardless of age',
      '"Adult" never prints',
      'age resets to 0',
    ],
    1,
    'The semicolon terminates the `if` statement with an empty body, so the block `{ ... }` runs unconditionally.',
    'int age = 12;\nif (age >= 18);\n{\n  System.out.println("Adult");\n}'
  ),
  q(
    'j-cond-9',
    'java-conditionals',
    'medium',
    'output',
    'What does this Java switch expression (Java 14+) assign to label?',
    ['Weekend', 'Weekday', 'Invalid', 'Compilation error'],
    0,
    'Arrow case labels (->) in switch expressions automatically yield values without needing break or fallthrough.',
    'int d = 6;\nString label = switch (d) {\n  case 6, 7 -> "Weekend";\n  default -> "Weekday";\n};\nSystem.out.println(label);'
  ),
  q(
    'j-cond-10',
    'java-conditionals',
    'medium',
    'concept',
    'Why should you prefer `if ("ok".equals(status))` over `if (status.equals("ok"))`?',
    [
      'It runs 10x faster',
      'It safely returns false instead of throwing NullPointerException if status is null',
      'status.equals modifies status',
      'String literals cannot be on the right side',
    ],
    1,
    'Calling `.equals` on a non-null literal guarantees no NullPointerException when `status` happens to be null.'
  ),
  q(
    'j-cond-11',
    'java-conditionals',
    'medium',
    'output',
    'What prints when x = 15?',
    ['Fizz', 'Buzz', 'FizzBuzz', '15'],
    0,
    'Because `x % 3 == 0` appears first and matches 15, only "Fizz" runs! Put `x % 15 == 0` first for FizzBuzz.',
    'int x = 15;\nif (x % 3 == 0) System.out.println("Fizz");\nelse if (x % 5 == 0) System.out.println("Buzz");\nelse if (x % 15 == 0) System.out.println("FizzBuzz");'
  ),
  q(
    'j-cond-12',
    'java-conditionals',
    'medium',
    'concept',
    'In a guard clause pattern inside a method, why write `if (n <= 0) return;` early?',
    [
      'Java forbids else blocks inside methods',
      'It avoids deep nesting and handles invalid edge cases upfront cleanly',
      'return pauses the loop instead of exiting',
      'It allocates variables on the heap',
    ],
    1,
    'Early return guard clauses keep the main happy path unindented and handle base/invalid inputs right away.'
  ),

  // ================= JAVA LOOPS (12) =================
  q(
    'j-loop-1',
    'java-loops',
    'easy',
    'output',
    'How many times does this for loop print "*"?',
    ['4', '5', '6', 'Infinite loop'],
    1,
    'i takes values 0, 1, 2, 3, and 4 (5 iterations total) before i < 5 becomes false.',
    'for (int i = 0; i < 5; i++) {\n  System.out.print("*");\n}'
  ),
  q(
    'j-loop-2',
    'java-loops',
    'easy',
    'output',
    'What does this do-while loop output even though `n < 0` is false?',
    ['Nothing', '0', '1', 'Infinite loop'],
    1,
    'A do-while loop checks its condition after running the body once, so it prints 0 then stops.',
    'int n = 0;\ndo {\n  System.out.println(n);\n} while (n < 0);'
  ),
  q(
    'j-loop-3',
    'java-loops',
    'easy',
    'output',
    'What is printed when `continue` runs?',
    ['01234', '0134', '01', '012'],
    1,
    'When i == 2, continue skips `print(i)` and jumps to the `i++` update, printing 0134.',
    'for (int i = 0; i < 5; i++) {\n  if (i == 2) continue;\n  System.out.print(i);\n}'
  ),
  q(
    'j-loop-4',
    'java-loops',
    'easy',
    'output',
    'What is printed when `break` runs?',
    ['01234', '0134', '01', '012'],
    2,
    'When i == 2, break exits the loop immediately before printing 2, leaving 01.',
    'for (int i = 0; i < 5; i++) {\n  if (i == 2) break;\n  System.out.print(i);\n}'
  ),
  q(
    'j-loop-5',
    'java-loops',
    'easy',
    'output',
    'How many "#" characters does this nested loop print?',
    ['5', '6', '9', '3'],
    1,
    'Outer loop runs 3 times and inner loop runs 2 times per outer pass, printing 3 x 2 = 6 times.',
    'for (int r = 0; r < 3; r++) {\n  for (int c = 0; c < 2; c++) {\n    System.out.print("#");\n  }\n}'
  ),
  q(
    'j-loop-6',
    'java-loops',
    'easy',
    'concept',
    'Which loop is best when you do NOT know the exact number of iterations beforehand (e.g., reading until sentinel)?',
    ['for', 'while', 'switch', 'enhanced for-each'],
    1,
    'A while loop expresses an open-ended condition ("keep going while condition holds") cleanly.'
  ),
  q(
    'j-loop-7',
    'java-loops',
    'medium',
    'bug',
    'What happens when this while loop executes?',
    ['Prints 0134', 'Prints 012', 'Infinite loop stuck at i == 2', 'Prints 01'],
    2,
    'In a while loop, `continue` skips `i++` at the bottom, leaving i == 2 forever.',
    'int i = 0;\nwhile (i < 5) {\n  if (i == 2) continue;\n  System.out.print(i);\n  i++;\n}'
  ),
  q(
    'j-loop-8',
    'java-loops',
    'medium',
    'output',
    'What does `nums[0]` equal after this enhanced for-each loop?',
    ['10', '20', '1', '0'],
    2,
    'The enhanced for-each variable `v` is a copy of each primitive element; assigning `v = v * 2` does not mutate `nums`.',
    'int[] nums = {1, 2, 3};\nfor (int v : nums) {\n  v = v * 2;\n}\nSystem.out.println(nums[0]);'
  ),
  q(
    'j-loop-9',
    'java-loops',
    'medium',
    'output',
    'What is the final value of `sum` after this triangular nested loop?',
    ['3', '6', '9', '4'],
    1,
    'Inner loop runs 1 time (i=1), then 2 (i=2), then 3 (i=3), summing 1 + 2 + 3 = 6 iterations.',
    'int sum = 0;\nfor (int i = 1; i <= 3; i++) {\n  for (int j = 0; j < i; j++) sum++;\n}\nSystem.out.println(sum);'
  ),
  q(
    'j-loop-10',
    'java-loops',
    'medium',
    'output',
    'What does `sum` become with the classic digit-extraction while loop on `n = 123`?',
    ['3', '6', '123', '321'],
    1,
    'Each iteration extracts `n % 10` (3, then 2, then 1) and chops the last digit via `n /= 10`, summing to 6.',
    'int n = 123, sum = 0;\nwhile (n > 0) {\n  sum += n % 10;\n  n /= 10;\n}\nSystem.out.println(sum);'
  ),
  q(
    'j-loop-11',
    'java-loops',
    'medium',
    'output',
    'When `break` executes in the inner loop, what does this print?',
    ['000', '012', '0', 'Compilation error'],
    0,
    '`break` without a label exits only the inner loop (`j`). The outer loop runs 3 times and prints `0` once each time.',
    'for (int i = 0; i < 3; i++) {\n  for (int j = 0; j < 3; j++) {\n    if (j == 1) break;\n    System.out.print(j);\n  }\n}'
  ),
  q(
    'j-loop-12',
    'java-loops',
    'medium',
    'bug',
    'Why does checking `i <= 5` vs `i < 5` cause a prime loop bug or infinite error?',
    [
      'Primality only checks divisors from 2 up to i <= n / i (or Math.sqrt(n))',
      'Wait: in `for (int i = 2; i < 1; i++)` n=2 fails to check 1',
      'Checking `n % i == 0` up to `i * i <= n` misses composite numbers',
      'Setting `i = 0` throws ArithmeticException (/ by zero) on `n % i`',
    ],
    3,
    'Starting divisor loop at `i = 0` computes `n % 0`, which throws ArithmeticException: / by zero.',
    'for (int i = 0; i * i <= n; i++) {\n  if (n % i == 0) return false;\n}'
  ),

  // ================= JAVA METHODS (12) =================
  q(
    'j-meth-1',
    'java-methods',
    'easy',
    'output',
    'What does `x` print after calling `inc(x)`?',
    ['6', '5', '0', 'Compilation error'],
    1,
    'Java passes primitive arguments by value, so modifying parameter `n` inside `inc` never changes caller `x`.',
    'static void inc(int n) { n++; }\n// Inside main:\nint x = 5;\ninc(x);\nSystem.out.println(x);'
  ),
  q(
    'j-meth-2',
    'java-methods',
    'easy',
    'concept',
    'Which return type indicates that a Java method returns no value?',
    ['null', 'none', 'void', 'empty'],
    2,
    'Methods that perform an action without returning a result declare `void` as their return type.'
  ),
  q(
    'j-meth-3',
    'java-methods',
    'easy',
    'concept',
    'What makes method overloading valid in Java?',
    [
      'Changing only the return type',
      'Using the same method name with different parameter counts or types',
      'Using different local variable names',
      'Declaring the method private',
    ],
    1,
    'Overloaded methods share a name within the same class and differ in parameter list (count, types, or order).'
  ),
  q(
    'j-meth-4',
    'java-methods',
    'easy',
    'output',
    'What does this method print?',
    ['Hello\nBye', 'Hello', 'Bye', 'Compilation error'],
    1,
    'If flag is true, `return;` exits the `void` method immediately before reaching the second print.',
    'static void greet(boolean early) {\n  System.out.println("Hello");\n  if (early) return;\n  System.out.println("Bye");\n}\n// greet(true);'
  ),
  q(
    'j-meth-5',
    'java-methods',
    'easy',
    'bug',
    'Why does this non-void method fail to compile?',
    [
      'int max must be static',
      'When a <= b, no return statement is guaranteed on all paths',
      'Two return statements are illegal',
      'Missing break keyword',
    ],
    1,
    'A method returning `int` must return a value along every possible execution branch.',
    'int max(int a, int b) {\n  if (a > b) return a;\n}'
  ),
  q(
    'j-meth-6',
    'java-methods',
    'easy',
    'concept',
    'From inside `public static void main`, how can you invoke a non-static helper method `helper()` in the same class?',
    [
      'Call helper() directly',
      'Create an instance first (`new App().helper()`) or make `helper` static',
      'Prefix with this.helper()',
      'Non-static methods cannot be called at all',
    ],
    1,
    'Static contexts lack a `this` instance, so non-static methods require an object instance or the `static` modifier.'
  ),
  q(
    'j-meth-7',
    'java-methods',
    'medium',
    'output',
    'What does `nums[0]` print after calling `change(nums)`?',
    ['1', '99', '0', 'Compilation error'],
    1,
    'Java passes the object reference by value: `a` points to the same array, so `a[0] = 99` mutates the caller array.',
    'static void change(int[] a) { a[0] = 99; }\n// main:\nint[] nums = {1, 2};\nchange(nums);\nSystem.out.println(nums[0]);'
  ),
  q(
    'j-meth-8',
    'java-methods',
    'medium',
    'output',
    'What does `nums[0]` print after `reassign(nums)`?',
    ['99', '1', '0', 'NullPointerException'],
    1,
    'Reassigning parameter `a = new int[]{99, 2}` only repoints the local parameter copy; caller `nums` still sees `{1, 2}`.',
    'static void reassign(int[] a) { a = new int[]{99, 2}; }\n// main:\nint[] nums = {1, 2};\nreassign(nums);\nSystem.out.println(nums[0]);'
  ),
  q(
    'j-meth-9',
    'java-methods',
    'medium',
    'bug',
    'Why do these two overloaded methods fail to compile together?',
    [
      'Method names must start with uppercase',
      'Return type alone cannot distinguish overloaded methods with identical parameter lists',
      'double cannot be returned by calc',
      'Parameters must be final',
    ],
    1,
    'Java overload resolution inspects method name + parameter signature only, not return type.',
    'int calc(int x) { return x; }\ndouble calc(int x) { return x * 1.0; }'
  ),
  q(
    'j-meth-10',
    'java-methods',
    'medium',
    'output',
    'What does this varargs helper print when called as `sum(2, 4, 6)`?',
    ['2', '6', '12', 'Compilation error'],
    2,
    '`int... nums` packs the variable arguments into an `int[]` array `{2, 4, 6}`, summing to 12.',
    'static int sum(int... nums) {\n  int t = 0;\n  for (int v : nums) t += v;\n  return t;\n}\nSystem.out.println(sum(2, 4, 6));'
  ),
  q(
    'j-meth-11',
    'java-methods',
    'medium',
    'output',
    'Which overloaded method is invoked for `printVal(5)`?',
    ['printVal(long)', 'printVal(double)', 'printVal(int)', 'Compilation error'],
    2,
    'Exact parameter match `int` always wins over widening matches like `long` or `double`.',
    'static void printVal(int a) { System.out.println("int"); }\nstatic void printVal(double a) { System.out.println("double"); }'
  ),
  q(
    'j-meth-12',
    'java-methods',
    'medium',
    'concept',
    'In Java memory, where do local primitive variables and method call frames live?',
    ['Heap', 'Call Stack (thread stack)', 'Method Area string pool', 'Disk swap'],
    1,
    'Each method call pushes a stack frame holding local primitives/references onto the thread Stack and pops it on return.'
  ),

  // ================= JAVA ARRAYS (12) =================
  q(
    'j-arr-1',
    'java-arrays',
    'easy',
    'output',
    'What does `new int[3]` initialize its elements to by default?',
    ['null', 'garbage values', '0', '-1'],
    2,
    'Numeric primitive arrays in Java automatically default all elements to 0 (false for boolean, null for objects).',
    'int[] arr = new int[3];\nSystem.out.println(arr[1]);'
  ),
  q(
    'j-arr-2',
    'java-arrays',
    'easy',
    'concept',
    'How do you get the length of a Java array `nums`?',
    ['nums.length()', 'nums.size()', 'nums.length', 'len(nums)'],
    2,
    'Arrays use the `.length` property (no parentheses), whereas Strings use `.length()` and Lists use `.size()`.'
  ),
  q(
    'j-arr-3',
    'java-arrays',
    'easy',
    'bug',
    'What error occurs when accessing `nums[nums.length]`?',
    [
      'Returns 0',
      'ArrayIndexOutOfBoundsException',
      'NullPointerException',
      'Returns last element',
    ],
    1,
    'Valid indices span 0 to `nums.length - 1`, so index `nums.length` throws `ArrayIndexOutOfBoundsException`.'
  ),
  q(
    'j-arr-4',
    'java-arrays',
    'easy',
    'output',
    'What is printed when this prefix-sum loop builds `pref` for `{2, 3, 5}`?',
    ['5', '8', '10', '2'],
    2,
    'pref becomes `[2, 5, 10]`, so `pref[2]` holds the total sum `2 + 3 + 5 = 10`.',
    'int[] a = {2, 3, 5};\nint[] pref = new int[a.length];\npref[0] = a[0];\nfor (int i = 1; i < a.length; i++) pref[i] = pref[i - 1] + a[i];\nSystem.out.println(pref[2]);'
  ),
  q(
    'j-arr-5',
    'java-arrays',
    'easy',
    'concept',
    'Which utility method formats an `int[]` array nicely like `[1, 2, 3]`?',
    ['arr.toString()', 'Arrays.toString(arr)', 'String.valueOf(arr)', 'System.out.printArray(arr)'],
    1,
    'Calling `arr.toString()` prints class/hash like `[I@1b6d3586`; `Arrays.toString(arr)` prints element values cleanly.'
  ),
  q(
    'j-arr-6',
    'java-arrays',
    'easy',
    'output',
    'What does `a[0]` print after copying `b = a` and setting `b[0] = 99`?',
    ['10', '99', '0', 'Compilation error'],
    1,
    '`int[] b = a;` copies the reference, not the array data. Both variables point to the same heap array.',
    'int[] a = {10, 20};\nint[] b = a;\nb[0] = 99;\nSystem.out.println(a[0]);'
  ),
  q(
    'j-arr-7',
    'java-arrays',
    'medium',
    'output',
    'What is the loop condition to reverse an array `a` of length `n` in-place using index `i` and `n - 1 - i`?',
    ['i < n', 'i <= n', 'i < n / 2', 'i < n - 1'],
    2,
    'Stopping at `i < n / 2` swaps the first half with the second half once; going all the way to `n` swaps back to original!'
  ),
  q(
    'j-arr-8',
    'java-arrays',
    'medium',
    'output',
    'If all numbers in `arr` are negative (e.g., `{-9, -3, -5}`), what bug occurs if `int max = 0;` is used?',
    [
      'Correctly finds -3',
      'Returns 0 even though 0 is not in the array',
      'Throws IndexOutOfBoundsException',
      'Returns -9',
    ],
    1,
    'Initializing `max = 0` fails on all-negative inputs; initialize `max = arr[0]` or `Integer.MIN_VALUE` instead.'
  ),
  q(
    'j-arr-9',
    'java-arrays',
    'medium',
    'concept',
    'What is the time complexity of `Arrays.sort(int[] a)` in Java and indexing `a[k]`?',
    ['Sort O(n), Read O(n)', 'Sort O(n log n), Read O(1)', 'Sort O(n^2), Read O(1)', 'Sort O(log n), Read O(1)'],
    1,
    'Dual-pivot Quicksort sorts primitive arrays in average O(n log n) time, and random access by index is O(1).'
  ),
  q(
    'j-arr-10',
    'java-arrays',
    'medium',
    'output',
    'How do you compute subarray sum from index `l` to `r` (inclusive) using 0-indexed prefix sum `pref`?',
    [
      'pref[r] - pref[l]',
      'l == 0 ? pref[r] : pref[r] - pref[l - 1]',
      'pref[r - l]',
      'pref[r] + pref[l]',
    ],
    1,
    'Subtracting `pref[l - 1]` removes elements before index `l`; when `l == 0`, no subtraction is needed.'
  ),
  q(
    'j-arr-11',
    'java-arrays',
    'medium',
    'concept',
    'Which statement creates an independent shallow copy of `int[] src` of the same length?',
    ['int[] dst = src;', 'int[] dst = Arrays.copyOf(src, src.length);', 'int[] dst = new int[src];', 'src.slice()'],
    1,
    '`Arrays.copyOf(src, src.length)` or `src.clone()` allocates a brand-new array with copied elements.'
  ),
  q(
    'j-arr-12',
    'java-arrays',
    'medium',
    'bug',
    'Why can a binary search midpoint `int mid = (low + high) / 2;` fail on huge arrays?',
    [
      'Division by 2 rounds up',
      '`low + high` can overflow `Integer.MAX_VALUE` into negative; use `low + (high - low) / 2`',
      'Arrays require double indices',
      'It skips index 0',
    ],
    1,
    'If `low + high > Integer.MAX_VALUE`, integer overflow yields a negative index! `low + (high - low) / 2` avoids overflow.'
  ),

  // ================= JAVA STRINGS (12) =================
  q(
    'j-str-1',
    'java-strings',
    'easy',
    'output',
    'What does `s` print after calling `s.toUpperCase()` without assigning the result?',
    ['HELLO', 'hello', 'Hello', 'Compilation error'],
    1,
    'Strings in Java are immutable: `s.toUpperCase()` returns a new String and leaves `s` unchanged.',
    'String s = "hello";\ns.toUpperCase();\nSystem.out.println(s);'
  ),
  q(
    'j-str-2',
    'java-strings',
    'easy',
    'output',
    'What does `s == t` vs `s.equals(t)` print?',
    ['true true', 'false true', 'true false', 'false false'],
    1,
    '`new String("java")` creates a distinct heap object so `==` (reference equality) is false, while `.equals()` checks content (true).',
    'String s = "java";\nString t = new String("java");\nSystem.out.println((s == t) + " " + s.equals(t));'
  ),
  q(
    'j-str-3',
    'java-strings',
    'easy',
    'output',
    'What does `"coding".substring(1, 4)` return?',
    ['codi', 'odi', 'odin', 'od'],
    1,
    '`substring(start, end)` includes `start` (index 1 = \'o\') and excludes `end` (index 4 = \'n\'), returning `"odi"`.',
    'System.out.println("coding".substring(1, 4));'
  ),
  q(
    'j-str-4',
    'java-strings',
    'easy',
    'concept',
    'What does `s.charAt(2)` return for `String s = "Java"`?',
    ['J', 'a', 'v', 'StringIndexOutOfBoundsException'],
    2,
    '0-based indices are 0:\'J\', 1:\'a\', 2:\'v\', 3:\'a\', so `charAt(2)` is `\'v\'`.'
  ),
  q(
    'j-str-5',
    'java-strings',
    'easy',
    'output',
    'What does `"apple".indexOf("z")` return?',
    ['0', 'null', '-1', 'Throws NoSuchElementException'],
    2,
    '`indexOf` returns `-1` whenever the target character or substring is absent.'
  ),
  q(
    'j-str-6',
    'java-strings',
    'easy',
    'concept',
    'Why is `StringBuilder` preferred over `+=` when building strings inside a loop?',
    [
      'StringBuilder supports null characters only',
      '`+=` allocates a new String copy each iteration (O(n^2)), whereas StringBuilder appends in amortized O(1)',
      '`+=` fails to compile in loops',
      'StringBuilder is immutable',
    ],
    1,
    'Concatenating Strings in a loop copies all prior characters on every step (O(n^2)); StringBuilder builds in O(n).'
  ),
  q(
    'j-str-7',
    'java-strings',
    'medium',
    'output',
    'What does this `StringBuilder` snippet print?',
    ['dcba', 'abc', 'cba', 'abdc'],
    2,
    'Appends `a`, `b`, `cd`, deletes char at index 3 (`d`), leaving `"abc"`, then `.reverse()` yields `"cba"`.',
    'StringBuilder sb = new StringBuilder("a");\nsb.append("b").append("cd");\nsb.deleteCharAt(3);\nSystem.out.println(sb.reverse().toString());'
  ),
  q(
    'j-str-8',
    'java-strings',
    'medium',
    'output',
    'What does `" a,b ,c ".trim().split(",").length` evaluate to?',
    ['1', '2', '3', '4'],
    2,
    '`.trim()` strips outer whitespace -> `"a,b ,c"`, and `.split(",")` yields 3 tokens: `["a", "b ", "c"]`.',
    'String[] parts = " a,b ,c ".trim().split(",");\nSystem.out.println(parts.length);'
  ),
  q(
    'j-str-9',
    'java-strings',
    'medium',
    'bug',
    'What happens when you split by a dot using `"1.2.3".split(".")`?',
    [
      'Returns ["1", "2", "3"]',
      '`.` is a regex wildcard matching every character, returning an empty array!',
      'Throws SyntaxException',
      'Returns ["1.2.3"]',
    ],
    1,
    '`String.split` takes a regex where `.` matches any character; escape it as `split("\\\\.")`.'
  ),
  q(
    'j-str-10',
    'java-strings',
    'medium',
    'output',
    'What does this palindrome check return for `"racecar"`?',
    ['true', 'false', 'Throws StringIndexOutOfBoundsException', 'Compilation error'],
    0,
    'Two pointers move inward (`l++`, `r--`), comparing matching chars `r==r`, `a==a`, `c==c` and return `true`.' ,
    'String s = "racecar";\nint l = 0, r = s.length() - 1;\nboolean ok = true;\nwhile (l < r) {\n  if (s.charAt(l++) != s.charAt(r--)) ok = false;\n}\nSystem.out.println(ok);'
  ),
  q(
    'j-str-11',
    'java-strings',
    'medium',
    'concept',
    'How do you convert a `String` `s = "123"` to a primitive `int`?',
    ['(int) s', 'Integer.parseInt(s)', 's.toInt()', 'Int.fromString(s)'],
    1,
    '`Integer.parseInt(s)` parses digits into a primitive `int` (throwing `NumberFormatException` if invalid).'
  ),
  q(
    'j-str-12',
    'java-strings',
    'medium',
    'output',
    'In Java String Pool optimization, what does `a == b` evaluate to when both use string literals?',
    ['false', 'true', 'Depends on GC', 'Compilation error'],
    1,
    'Compile-time string literals with identical content share the same pooled String instance, so `a == b` is true.',
    'String a = "hero";\nString b = "hero";\nSystem.out.println(a == b);'
  ),

  // ================= JAVA 2D ARRAYS (12) =================
  q(
    'j-2d-1',
    'java-2d-arrays',
    'easy',
    'output',
    'Given `int[][] m = new int[3][4];`, what do `m.length` and `m[0].length` print?',
    ['4 3', '3 4', '12 4', '3 12'],
    1,
    '`m.length` gives the number of rows (3) and `m[0].length` gives the number of columns in row 0 (4).',
    'int[][] m = new int[3][4];\nSystem.out.println(m.length + " " + m[0].length);'
  ),
  q(
    'j-2d-2',
    'java-2d-arrays',
    'easy',
    'output',
    'What value does `grid[1][0]` print?',
    ['2', '3', '1', '4'],
    1,
    'Row index 1 is `{3, 4}`, and column index 0 within that row is `3`.',
    'int[][] grid = {{1, 2}, {3, 4}};\nSystem.out.println(grid[1][0]);'
  ),
  q(
    'j-2d-3',
    'java-2d-arrays',
    'easy',
    'concept',
    'Are jagged arrays (rows with different column lengths) valid in Java?',
    [
      'No, every row must have equal length',
      'Yes, because a 2D array is an array of independent 1D array references',
      'Only if initialized with final',
      'Only for String[][]',
    ],
    1,
    'In Java, `int[][]` is an array of `int[]` references, so each row can be allocated with its own size.'
  ),
  q(
    'j-2d-4',
    'java-2d-arrays',
    'easy',
    'concept',
    'Which condition selects elements on the main (top-left to bottom-right) diagonal of an `n x n` square matrix?',
    ['r + c == n', 'r == c', 'r == 0 || c == n - 1', 'r > c'],
    1,
    'Main diagonal cells always have identical row and column indices: `r == c`.'
  ),
  q(
    'j-2d-5',
    'java-2d-arrays',
    'easy',
    'concept',
    'Which condition identifies the anti-diagonal (top-right to bottom-left) in an `n x n` matrix?',
    ['r + c == n - 1', 'r - c == n', 'r == c + 1', 'r * c == n'],
    0,
    'From `(0, n-1)` down to `(n-1, 0)`, row + column always sums to `n - 1`.'
  ),
  q(
    'j-2d-6',
    'java-2d-arrays',
    'easy',
    'output',
    'What does this row-major loop print?',
    ['1 4 2 5 3 6', '1 2 3 4 5 6', '6 5 4 3 2 1', '1 3 5 2 4 6'],
    1,
    'The outer loop iterates row by row (`r`) and the inner loop prints columns (`c`) left to right: 1 2 3 4 5 6.',
    'int[][] mat = {{1, 2, 3}, {4, 5, 6}};\nfor (int[] row : mat) {\n  for (int v : row) System.out.print(v + " ");\n}'
  ),
  q(
    'j-2d-7',
    'java-2d-arrays',
    'medium',
    'bug',
    'Why does iterating columns using `c < mat[0].length` fail on a jagged array?',
    [
      'Columns start at 1',
      'Row `r` might have a different length than `mat[0]`, causing ArrayIndexOutOfBoundsException or missed elements; use `mat[r].length`',
      'Enhanced loops cannot iterate 2D arrays',
      'Java stores matrices column-major only',
    ],
    1,
    'Always use `c < mat[r].length` so each row uses its own actual length.'
  ),
  q(
    'j-2d-8',
    'java-2d-arrays',
    'medium',
    'bug',
    'What bug occurs if you transpose an `n x n` matrix in-place with `for (int i=0; i<n; i++) for (int j=0; j<n; j++)` swapping `m[i][j]` and `m[j][i]`?',
    [
      'Compilation error',
      'Every non-diagonal pair gets swapped twice, returning the matrix unchanged!',
      'Diagonal elements turn into zeros',
      'Rows get reversed',
    ],
    1,
    'To transpose in-place, only iterate the upper triangle (`for (int j = i + 1; j < n; j++)`) so each pair swaps once.'
  ),
  q(
    'j-2d-9',
    'java-2d-arrays',
    'medium',
    'output',
    'What does this column-sum calculation print for column `1`?',
    ['3', '6', '5', '9'],
    1,
    'Column 1 elements are `m[0][1] = 2` and `m[1][1] = 4`, so `sum` prints `2 + 4 = 6`.',
    'int[][] m = {{1, 2}, {3, 4}};\nint sum = 0;\nfor (int r = 0; r < m.length; r++) sum += m[r][1];\nSystem.out.println(sum);'
  ),
  q(
    'j-2d-10',
    'java-2d-arrays',
    'medium',
    'concept',
    'In a `rows x cols` grid, what is the standard `Arrays` method to print the full 2D matrix cleanly?',
    ['Arrays.toString(mat)', 'Arrays.deepToString(mat)', 'mat.toString()', 'System.out.println(mat)'],
    1,
    '`Arrays.deepToString(mat)` recursively formats nested arrays like `[[1, 2], [3, 4]]`.'
  ),
  q(
    'j-2d-11',
    'java-2d-arrays',
    'medium',
    'concept',
    'To rotate an `n x n` square matrix 90 degrees clockwise in-place, which two steps work cleanly?',
    [
      'Reverse each column, then double values',
      'Transpose across main diagonal, then reverse each row',
      'Swap row 0 and row 1 only',
      'Sort each row ascending',
    ],
    1,
    'Transposing `(i,j) <-> (j,i)` and then reversing every row rotates any square matrix 90 degrees clockwise in O(1) extra space.'
  ),
  q(
    'j-2d-12',
    'java-2d-arrays',
    'medium',
    'bug',
    'If a method accepts `int[][] mat`, what must you check BEFORE reading `mat[0].length`?',
    [
      'mat.length > 0',
      'mat[0][0] != 0',
      'mat.length % 2 == 0',
      'No check is needed',
    ],
    0,
    'If `mat` is empty (`mat.length == 0`), accessing `mat[0].length` immediately throws `ArrayIndexOutOfBoundsException`.'
  ),
];
