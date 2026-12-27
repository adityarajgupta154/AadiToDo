// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-3V33XMVDZY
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

export const JAVA_ADVANCED_QUESTIONS: QuizQuestion[] = [
  // ================= JAVA OOP BASICS (12) =================
  q(
    'j-oop-1',
    'java-oop-basics',
    'easy',
    'concept',
    'What is the difference between a class and an object in Java?',
    [
      'A class is an instance in memory; an object is a file',
      'A class is the blueprint; an object is a concrete instance allocated with `new`',
      'Objects cannot have methods',
      'Classes exist only at runtime',
    ],
    1,
    'A class defines fields and behaviors (blueprint); `new ClassName()` creates objects (instances) on the heap.'
  ),
  q(
    'j-oop-2',
    'java-oop-basics',
    'easy',
    'output',
    'What does `this.age` do inside a setter/method?',
    [
      'Refers to the static class age',
      'Disambiguates the current object field `age` from the parameter `age`',
      'Creates a new object',
      'Deletes the local parameter',
    ],
    1,
    '`this` refers to the invoking object, resolving shadowing when a parameter shares the field name.',
    'void setAge(int age) {\n  this.age = age;\n}'
  ),
  q(
    'j-oop-3',
    'java-oop-basics',
    'easy',
    'concept',
    'Which access modifier restricts a field so ONLY code inside the exact same class can access it?',
    ['public', 'protected', 'default (package-private)', 'private'],
    3,
    '`private` restricts visibility strictly to the declaring class.'
  ),
  q(
    'j-oop-4',
    'java-oop-basics',
    'easy',
    'output',
    'How many `static` copies of `count` exist across 5 `User` objects?',
    ['5', '1 shared copy on the class', '0', '2'],
    1,
    '`static` members belong to the class itself rather than individual objects, so all 5 objects share one `count`.',
    'class User {\n  static int count = 0;\n  User() { count++; }\n}'
  ),
  q(
    'j-oop-5',
    'java-oop-basics',
    'easy',
    'output',
    'What prints when creating two objects in this snippet?',
    ['10 10', '99 10', '99 99', '10 99'],
    1,
    'Because `b` is a separate `new Box()` instance, updating `a.val` leaves `b.val` untouched at `10`.',
    'class Box { int val = 10; }\nBox a = new Box();\nBox b = new Box();\na.val = 99;\nSystem.out.println(a.val + " " + b.val);'
  ),
  q(
    'j-oop-6',
    'java-oop-basics',
    'easy',
    'concept',
    'Which exception is thrown if you call a method on an object reference whose value is `null`?',
    [
      'IllegalArgumentException',
      'NullPointerException',
      'ClassNotFoundException',
      'ArrayIndexOutOfBoundsException',
    ],
    1,
    'Dereferencing `null` (e.g., `acct.deposit(10)` when `acct == null`) throws `NullPointerException`.'
  ),
  q(
    'j-oop-7',
    'java-oop-basics',
    'medium',
    'output',
    'What does `a.x` print because `b = a` copies the reference?',
    ['1', '5', '0', 'Compilation error'],
    1,
    '`a` and `b` point to the exact same `Node` instance on the heap, so `b.x = 5` changes `a.x` too.',
    'Node a = new Node(1);\nNode b = a;\nb.x = 5;\nSystem.out.println(a.x);'
  ),
  q(
    'j-oop-8',
    'java-oop-basics',
    'medium',
    'bug',
    'Why does `static void show() { System.out.println(name); }` fail to compile if `name` is an instance field?',
    [
      'Strings cannot be static',
      'A static method cannot access non-static field `name` without an object reference',
      'void methods cannot print fields',
      'private is required',
    ],
    1,
    '`static` methods have no `this` object, so accessing instance field `name` directly is illegal at compile time.'
  ),
  q(
    'j-oop-9',
    'java-oop-basics',
    'medium',
    'concept',
    'Which access modifier allows access inside the same package AND in subclasses across packages?',
    ['private', 'protected', 'package-private', 'final'],
    1,
    '`protected` grants visibility to same-package classes plus subclasses in other packages.'
  ),
  q(
    'j-oop-10',
    'java-oop-basics',
    'medium',
    'output',
    'What default value does an uninitialized instance field `String title;` hold on a new object?',
    ['"" (empty string)', '"null"', 'null', 'Compilation error'],
    2,
    'Uninitialized object reference fields automatically default to `null` (primitives default to 0 / false).'
  ),
  q(
    'j-oop-11',
    'java-oop-basics',
    'medium',
    'concept',
    'Why override `@Override public String toString()` in classes like `Student`?',
    [
      'To print readable field values instead of `ClassName@hexHash` when debugging/printing',
      'To enable garbage collection',
      'To convert private fields to public',
      'Java requires it on every class',
    ],
    0,
    '`Object.toString()` prints class name + hex hashCode; overriding it gives clean human-readable output.'
  ),
  q(
    'j-oop-12',
    'java-oop-basics',
    'medium',
    'concept',
    'What is the purpose of overriding `equals()` and `hashCode()` together on value classes?',
    [
      'To sort arrays faster',
      'So HashSet and HashMap compare objects by logical content instead of object address',
      'To prevent inheritance',
      'To allow static fields inside interfaces',
    ],
    1,
    '`HashMap`/`HashSet` use `hashCode()` to pick a bucket and `equals()` to match keys by logical value.'
  ),

  // ================= JAVA CONSTRUCTORS (8) =================
  q(
    'j-ctor-1',
    'java-constructors',
    'easy',
    'concept',
    'Which two rules define a valid constructor in Java?',
    [
      'Must return void and start with new',
      'Must match the exact class name and declare NO return type (not even void)',
      'Must be static and public',
      'Can only have zero parameters',
    ],
    1,
    'Constructors share the class name and have zero return type (adding `void` turns it into a normal method!).'
  ),
  q(
    'j-ctor-2',
    'java-constructors',
    'easy',
    'bug',
    'If you define `Student(String name)`, why does `new Student()` stop compiling?',
    [
      'Constructors cannot take Strings',
      'Java only generates the implicit no-arg constructor when NO constructors are explicitly defined',
      'You must mark new Student() static',
      'The heap is full',
    ],
    1,
    'Once you write any parameterized constructor, the compiler stops supplying the default no-arg constructor.'
  ),
  q(
    'j-ctor-3',
    'java-constructors',
    'easy',
    'concept',
    'How does a constructor delegate to another overloaded constructor in the SAME class?',
    ['self(...)', 'this(...)', 'super.this(...)', 'new(...)'],
    1,
    '`this(...)` calls an overloaded constructor in the same class and must be the very first statement.'
  ),
  q(
    'j-ctor-4',
    'java-constructors',
    'easy',
    'concept',
    'Where must `this(...)` or `super(...)` appear inside a constructor body?',
    ['Anywhere', 'As the first executable statement', 'Right before return', 'Only inside private constructors'],
    1,
    'Java requires explicit `this(...)` or `super(...)` delegation on line 1 of the constructor.'
  ),
  q(
    'j-ctor-5',
    'java-constructors',
    'medium',
    'output',
    'In inheritance, what order do constructors print when creating `new Dog()`?',
    ['Dog then Animal', 'Animal then Dog', 'Dog only', 'Compilation error'],
    1,
    'Subclass constructors implicitly invoke `super()` first, so the parent constructor finishes before the child body.',
    'class Animal { Animal() { System.out.print("A"); } }\nclass Dog extends Animal { Dog() { System.out.print("D"); } }\nnew Dog();'
  ),
  q(
    'j-ctor-6',
    'java-constructors',
    'medium',
    'concept',
    'What is a copy constructor in Java used for?',
    [
      'Printing stack traces',
      'Creating a new independent object initialized from another object of the same class',
      'Destroying old objects',
      'Compiling generics',
    ],
    1,
    '`Hero(Hero other)` copies field values into a fresh instance without aliasing the original object.'
  ),
  q(
    'j-ctor-7',
    'java-constructors',
    'medium',
    'bug',
    'Why does adding `void` before a constructor name (`void Item() {}`) cause a subtle bug?',
    [
      'Throws IllegalStateException',
      'Java treats it as a regular method named `Item`, not a constructor, so initialization never runs on `new Item()`',
      'It triggers infinite recursion',
      'It prevents creating arrays of Item',
    ],
    1,
    'A return type (`void`) makes `Item()` a regular method rather than a constructor.'
  ),
  q(
    'j-ctor-8',
    'java-constructors',
    'medium',
    'concept',
    'Why would a class declare a `private` constructor?',
    [
      'To cause a syntax error',
      'For Singleton pattern or static utility classes like `Math` to block external `new` calls',
      'So subclasses override it',
      'To bypass final fields',
    ],
    1,
    'Private constructors restrict instantiation to factory methods or prevent instantiation in utility classes.'
  ),

  // ================= JAVA INHERITANCE (8) =================
  q(
    'j-inh-1',
    'java-inheritance',
    'easy',
    'concept',
    'Which keyword declares class inheritance in Java?',
    ['implements', 'inherits', 'extends', 'super'],
    2,
    '`class Car extends Vehicle` establishes an IS-A inheritance relationship.'
  ),
  q(
    'j-inh-2',
    'java-inheritance',
    'easy',
    'concept',
    'How many direct parent classes can a Java class `extend`?',
    ['Any number', 'At most 2', 'At most 1 (single class inheritance)', 'Zero'],
    2,
    'Java supports single inheritance for classes (`extends` one parent) to avoid multiple-inheritance ambiguity, while allowing multiple interfaces.'
  ),
  q(
    'j-inh-3',
    'java-inheritance',
    'easy',
    'concept',
    'What is the implicit root superclass of every class in Java?',
    ['System', 'Base', 'java.lang.Object', 'Class'],
    2,
    'Every Java class without an explicit `extends` clause implicitly extends `java.lang.Object`.'
  ),
  q(
    'j-inh-4',
    'java-inheritance',
    'easy',
    'concept',
    'How does a subclass call a method defined in its immediate superclass?',
    ['parent.method()', 'super.method()', 'base.method()', 'this.parent.method()'],
    1,
    '`super.method()` explicitly dispatches to the parent class implementation.'
  ),
  q(
    'j-inh-5',
    'java-inheritance',
    'medium',
    'concept',
    'Are `private` fields of a superclass directly accessible by name in a subclass?',
    [
      'Yes, always',
      'No, subclasses inherit them inside objects but must access them via getters/protected methods',
      'Only inside static blocks',
      'Only if the subclass is in the same package',
    ],
    1,
    '`private` members stay encapsulated to the declaring class; subclasses use `protected` or `public` methods to read/update them.'
  ),
  q(
    'j-inh-6',
    'java-inheritance',
    'medium',
    'concept',
    'What does adding `final` to a class declaration (`public final class Config`) prevent?',
    ['Creating any instance', 'Extending / subclassing that class', 'Adding methods', 'Using fields'],
    1,
    '`final` on a class (like `java.lang.String`) prevents any class from inheriting from it.'
  ),
  q(
    'j-inh-7',
    'java-inheritance',
    'medium',
    'bug',
    'If parent `Shape` ONLY defines constructor `Shape(String color)`, why does `class Circle extends Shape {}` fail?',
    [
      'Circle needs abstract',
      'Implicit `super()` fails because `Shape` has no no-arg constructor; Circle must explicitly call `super(color)`',
      'Strings cannot be inherited',
      'Circle cannot have fields',
    ],
    1,
    'When a superclass has no no-arg constructor, subclasses must explicitly call a matching `super(...)` constructor.'
  ),
  q(
    'j-inh-8',
    'java-inheritance',
    'medium',
    'concept',
    'When should you prefer Composition (`has-a`) over Inheritance (`is-a`)?',
    [
      'Always use inheritance for every helper',
      'When a class merely uses behavior of another class (e.g., Car has an Engine) to avoid fragile hierarchies',
      'Inheritance is faster by 10x',
      'Composition cannot use private fields',
    ],
    1,
    'Composition avoids tight coupling when two concepts are not a true IS-A specialization.'
  ),

  // ================= JAVA POLYMORPHISM (8) =================
  q(
    'j-poly-1',
    'java-polymorphism',
    'easy',
    'concept',
    'What is the difference between compile-time and runtime polymorphism in Java?',
    [
      'Overloading is runtime; overriding is compile-time',
      'Method overloading resolves at compile time; method overriding resolves dynamically at runtime',
      'Both happen at compile time',
      'Both require static methods',
    ],
    1,
    'Compile time picks overloaded signatures from argument types; runtime dynamic dispatch runs the actual object overridden method.'
  ),
  q(
    'j-poly-2',
    'java-polymorphism',
    'easy',
    'output',
    'What does `Shape s = new Circle(); s.draw();` print if `Circle` overrides `draw()`?',
    ['Shape', 'Circle', 'Both Shape and Circle', 'Compilation error'],
    1,
    'Dynamic dispatch picks the runtime object type (`Circle`) implementation of overridden instance methods.',
    'class Shape { void draw() { System.out.println("Shape"); } }\nclass Circle extends Shape { @Override void draw() { System.out.println("Circle"); } }\nShape s = new Circle();\ns.draw();'
  ),
  q(
    'j-poly-3',
    'java-polymorphism',
    'easy',
    'concept',
    'Why should overridden methods always carry the `@Override` annotation?',
    [
      'Required for JVM execution',
      'Compiler catches signature typos immediately instead of silently creating a new unrelated method',
      'Doubles performance',
      'Makes the method static',
    ],
    1,
    '`@Override` guarantees compile-time checking that the parent actually has a matching method signature.'
  ),
  q(
    'j-poly-4',
    'java-polymorphism',
    'medium',
    'concept',
    'When overriding a parent method, can the subclass method reduce visibility (e.g., `public` -> `private`)?',
    [
      'Yes, any modifier is allowed',
      'No, overriding can maintain or widen access, never restrict it',
      'Only if abstract',
      'Only inside static classes',
    ],
    1,
    'Any caller holding a superclass reference expects at least parent-level visibility (Liskov principle).'
  ),
  q(
    'j-poly-5',
    'java-polymorphism',
    'medium',
    'output',
    'What happens when calling `p.ping()` on `Parent p = new Child();` when `ping` is `static`?',
    ['Prints Child', 'Prints Parent (static methods are hidden, not overridden)', 'Compilation error', 'Throws RuntimeException'],
    1,
    'Static methods bind at compile time to the reference type (`Parent`), not the runtime object (`Child`).',
    'class Parent { static void ping() { System.out.println("P"); } }\nclass Child extends Parent { static void ping() { System.out.println("C"); } }\nParent p = new Child();\np.ping();'
  ),
  q(
    'j-poly-6',
    'java-polymorphism',
    'medium',
    'concept',
    'Can a method marked `final` in a parent class be overridden in a subclass?',
    ['Yes with @Override', 'No, `final` methods cannot be overridden', 'Only if protected', 'Only in interfaces'],
    1,
    'Marking a method `final` locks its behavior cleanly so subclasses cannot alter it.'
  ),
  q(
    'j-poly-7',
    'java-polymorphism',
    'medium',
    'bug',
    'With `Animal a = new Dog();`, why does calling a Dog-only method `a.fetch()` fail compilation?',
    [
      'Dog cannot add methods',
      'Compile-time type checking uses the reference type (`Animal`), which does not declare `fetch()`',
      'Missing import',
      'Throws ClassCastException',
    ],
    1,
    'The compiler checks available methods against reference type `Animal`; downcast cleanly with `instanceof` first if needed.'
  ),
  q(
    'j-poly-8',
    'java-polymorphism',
    'medium',
    'concept',
    'Which pattern safely tests and downcasts an `Animal a` in Java 16+?',
    ['if (a is Dog) a.fetch();', 'if (a instanceof Dog d) { d.fetch(); }', 'Dog d = a;', 'cast<Dog>(a).fetch()'],
    1,
    'Pattern matching for `instanceof` checks type safety first and binds `d` cleanly without redundant casts.'
  ),

  // ================= JAVA ENCAPSULATION & ABSTRACTION (8) =================
  q(
    'j-enc-1',
    'java-encapsulation',
    'easy',
    'concept',
    'What is the core goal of Encapsulation in OOP?',
    [
      'Making every field public',
      'Bundling data with methods and guarding invariants using private fields + validated accessors',
      'Eliminating classes',
      'Using global static state',
    ],
    1,
    'Encapsulation hides internal representation (`private`) and enforces valid state changes via methods.'
  ),
  q(
    'j-enc-2',
    'java-encapsulation',
    'easy',
    'concept',
    'What is the core goal of Abstraction?',
    [
      'Exposing database tables directly',
      'Showing essential contracts ("what it does") while hiding complex implementation details ("how")',
      'Duplicating methods across subclasses',
      'Removing constructors',
    ],
    1,
    'Abstraction hides internal mechanics behind clean interfaces/abstract classes so callers stay decoupled.'
  ),
  q(
    'j-enc-3',
    'java-encapsulation',
    'easy',
    'concept',
    'In `BankAccount`, why expose `deposit(double amt)` instead of making `public double balance`?',
    [
      'Private doubles take less RAM',
      'Methods can validate invariants like rejecting negative amounts (`amt <= 0`) and keep audit history',
      'Public fields cannot be added',
      'Java disallows public doubles',
    ],
    1,
    'Public fields allow invalid mutations like `balance = -500`; encapsulating writes validates every transition.'
  ),
  q(
    'j-enc-4',
    'java-encapsulation',
    'medium',
    'bug',
    'Why does `public List<String> getTags() { return tags; }` leak encapsulation even when `tags` is private?',
    [
      'Lists cannot be returned',
      'Callers can call `obj.getTags().clear()` and mutate the internal list directly!',
      'It causes infinite recursion',
      'Getters must return arrays',
    ],
    1,
    'Returning a mutable internal collection reference exposes state; return `List.copyOf(tags)` or an unmodifiable view.'
  ),
  q(
    'j-enc-5',
    'java-encapsulation',
    'medium',
    'concept',
    'To make a Java class truly immutable, which combination is required?',
    [
      'Only private fields',
      '`final` class (or private constructors), `private final` fields, no setters, defensive copies for mutable fields',
      'Static methods only',
      'No constructors',
    ],
    1,
    'Defensive copying in constructor/getters + final fields + no subclassing guarantees true immutability.'
  ),
  q(
    'j-enc-6',
    'java-encapsulation',
    'medium',
    'concept',
    'What advantage do Java 17+ `record Point(int x, int y)` declarations provide?',
    [
      'Mutable global state',
      'Concise immutable data carriers with automatic constructor, accessors, equals, hashCode, and toString',
      'Multiple class inheritance',
      'Dynamic runtime typing',
    ],
    1,
    'Java `record` eliminates boilerplate for clean immutable value carriers.'
  ),
  q(
    'j-enc-7',
    'java-encapsulation',
    'medium',
    'concept',
    'Why keep helper steps `private` inside a service class instead of `public`?',
    [
      'Public methods cost money',
      'Private internals can be refactored anytime without breaking any external caller contract',
      'Private methods run asynchronously',
      'Public helpers cannot return strings',
    ],
    1,
    'Minimizing public surface area keeps modules deep and refactoring painless.'
  ),
  q(
    'j-enc-8',
    'java-encapsulation',
    'medium',
    'concept',
    'Why is returning an `interface` type (`List<String>` instead of `ArrayList<String>`) good abstraction?',
    [
      'List has no methods',
      'Callers depend on the general List contract so the implementation can switch later cleanly',
      'ArrayList is deprecated',
      'List avoids heap allocation',
    ],
    1,
    'Programming to an interface hides concrete container choices from consumers.'
  ),

  // ================= INTERFACES & ABSTRACT CLASSES (8) =================
  q(
    'j-intf-1',
    'java-interfaces',
    'easy',
    'concept',
    'Can you instantiate an `abstract class` or `interface` directly using `new AbstractClass()`?',
    [
      'Yes, always',
      'No, you must instantiate a concrete subclass implementing all abstract methods (or an anonymous class)',
      'Only for interfaces',
      'Only if it has zero constructors',
    ],
    1,
    'Abstract types represent incomplete contracts and cannot be instantiated directly without concrete implementation.'
  ),
  q(
    'j-intf-2',
    'java-interfaces',
    'easy',
    'concept',
    'Which keyword connects a concrete class to an `interface`?',
    ['extends', 'inherits', 'implements', 'uses'],
    2,
    'Classes `extend` at most one parent class and `implement` one or more interfaces.'
  ),
  q(
    'j-intf-3',
    'java-interfaces',
    'easy',
    'concept',
    'What is the visibility of fields declared inside a Java interface (e.g., `int MAX = 10;`)?',
    ['private', 'public static final (constants)', 'protected mutable', 'package-private'],
    1,
    'Every variable in a Java interface is implicitly `public static final`.'
  ),
  q(
    'j-intf-4',
    'java-interfaces',
    'easy',
    'concept',
    'When should you choose an `abstract class` over an `interface`?',
    [
      'Whenever you need multiple inheritance of types',
      'When subclasses share common instance state/fields and constructor initialization',
      'When there are no methods',
      'When writing lambdas',
    ],
    1,
    'Abstract classes hold instance fields/state and constructors; interfaces excel at capability contracts and multiple implementation.'
  ),
  q(
    'j-intf-5',
    'java-interfaces',
    'medium',
    'concept',
    'What did Java 8 `default` methods inside interfaces solve?',
    [
      'Eliminated classes altogether',
      'Allowed adding new helper methods (like `List.sort`) to interfaces without breaking existing implementations',
      'Made fields mutable in interfaces',
      'Replaced try/catch blocks',
    ],
    1,
    'Interface `default` methods supply backward-compatible implementations while `static` methods add utility helpers.'
  ),
  q(
    'j-intf-6',
    'java-interfaces',
    'medium',
    'concept',
    'What defines a `@FunctionalInterface` like `Runnable` or `Comparator`?',
    [
      'It has zero methods',
      'It has exactly one abstract method and can be implemented via lambda expressions',
      'It extends Thread',
      'It cannot have default methods',
    ],
    1,
    'A single abstract method lets Java bind concise lambdas `() -> ...` cleanly (any number of `default`/`static` methods is allowed).'
  ),
  q(
    'j-intf-7',
    'java-interfaces',
    'medium',
    'bug',
    'What happens if a class implements two interfaces that define identical `default void log()` methods without overriding it?',
    [
      'Picks the first interface silently',
      'Compilation error: unrelated defaults conflict; the class must override `log()` explicitly',
      'Runs both sequentially',
      'Throws AbstractMethodError at runtime',
    ],
    1,
    'Java resolves diamond conflicts explicitly at compile time by requiring an override in the implementing class.'
  ),
  q(
    'j-intf-8',
    'java-interfaces',
    'medium',
    'concept',
    'What happens if a concrete class omits implementing one method from an implemented interface?',
    [
      'Method returns null automatically',
      'Compilation error unless the class is declared `abstract`',
      'Only fails if called at runtime',
      'JVM fills in a stub',
    ],
    1,
    'Non-abstract classes must fulfill every abstract method in their implemented interfaces.'
  ),

  // ================= EXCEPTION HANDLING (8) =================
  q(
    'j-exc-1',
    'java-exceptions',
    'easy',
    'concept',
    'Which block ALWAYS runs after `try`/`catch` (whether an exception occurred or not, unless JVM exits)?',
    ['else', 'cleanup', 'finally', 'ensure'],
    2,
    '`finally` executes reliably after `try`/`catch` exits so resources or cleanup run cleanly.'
  ),
  q(
    'j-exc-2',
    'java-exceptions',
    'easy',
    'concept',
    'Which exception type MUST be either caught with `try/catch` or declared with `throws`?',
    [
      'Unchecked RuntimeException (like NullPointerException)',
      'Checked exceptions (like IOException)',
      'OutOfMemoryError',
      'StackOverflowError',
    ],
    1,
    'Checked exceptions subclass `Exception` (excluding `RuntimeException`) and are verified by the compiler.'
  ),
  q(
    'j-exc-3',
    'java-exceptions',
    'easy',
    'output',
    'What does this `try/catch/finally` block print?',
    ['T', 'T C', 'T C F', 'T F'],
    2,
    '`try` prints T and throws, `catch` catches ArithmeticException and prints C, then `finally` prints F.',
    'try {\n  System.out.print("T ");\n  int a = 1 / 0;\n} catch (ArithmeticException e) {\n  System.out.print("C ");\n} finally {\n  System.out.print("F");\n}'
  ),
  q(
    'j-exc-4',
    'java-exceptions',
    'easy',
    'concept',
    'What is the difference between `throw` and `throws`?',
    [
      'Identical keywords',
      '`throw` triggers an exception object right now; `throws` declares possible exceptions in a method signature',
      '`throws` catches exceptions',
      '`throw` works only inside finally',
    ],
    1,
    '`throw new IllegalArgumentException()` throws at runtime; `void read() throws IOException` declares propagation.'
  ),
  q(
    'j-exc-5',
    'java-exceptions',
    'medium',
    'bug',
    'Why does catching `Exception` BEFORE `NumberFormatException` fail to compile?',
    [
      'NumberFormatException is checked',
      'More general catch `(Exception e)` catches everything first, leaving the specific catch unreachable',
      'Try supports only one catch',
      'Catch blocks require finally',
    ],
    1,
    'Always order catch blocks from most specific subclass to most general parent (`Exception`).',
    'try { Integer.parseInt("abc"); }\ncatch (Exception e) {}\ncatch (NumberFormatException nfe) {}'
  ),
  q(
    'j-exc-6',
    'java-exceptions',
    'medium',
    'concept',
    'What does `try (Scanner sc = new Scanner(...))` (try-with-resources) guarantee?',
    [
      'Suppresses every RuntimeException silently',
      'Automatically closes `AutoCloseable` resources when the try block finishes or throws',
      'Retries file reads 3 times',
      'Prevents NullPointerException',
    ],
    1,
    'Try-with-resources eliminates manual `finally { sc.close(); }` boilerplate cleanly.'
  ),
  q(
    'j-exc-7',
    'java-exceptions',
    'medium',
    'concept',
    'Why is swallowing exceptions with an empty `catch (Exception e) {}` dangerous?',
    [
      'Fails compilation',
      'Hides real bugs/failures silently, making state corruption and debugging hard',
      'Causes stack overflow',
      'Memory doubles',
    ],
    1,
    'Silent catches mask root errors; log clearly, recover meaningfully, or rethrow.'
  ),
  q(
    'j-exc-8',
    'java-exceptions',
    'medium',
    'concept',
    'Which exception occurs on invalid string-to-int parsing like `Integer.parseInt("hello")`?',
    ['ArithmeticException', 'InputMismatchException', 'NumberFormatException', 'ParseError'],
    2,
    '`Integer.parseInt` throws `NumberFormatException` (an unchecked `IllegalArgumentException`) on non-numeric strings.'
  ),

  // ================= COLLECTIONS (8) =================
  q(
    'j-col-1',
    'java-collections',
    'easy',
    'concept',
    'What is the main difference between `ArrayList` and `HashSet`?',
    [
      'ArrayList disallows duplicates; HashSet is indexed',
      'ArrayList preserves insertion order & duplicates with index access; HashSet stores unique items without index order',
      'HashSet sorts elements automatically',
      'ArrayList cannot grow dynamically',
    ],
    1,
    'Use `ArrayList` for ordered lists (O(1) get by index); `HashSet` for O(1) uniqueness membership checks.'
  ),
  q(
    'j-col-2',
    'java-collections',
    'easy',
    'output',
    'What does `map.getOrDefault("js", 0)` return if `"js"` is absent from `HashMap`?',
    ['null', 'Throws KeyNotFoundException', '0', '-1'],
    2,
    '`getOrDefault` safely returns your fallback `0` instead of `null` when counting frequencies.',
    'Map<String, Integer> map = new HashMap<>();\nSystem.out.println(map.getOrDefault("js", 0));'
  ),
  q(
    'j-col-3',
    'java-collections',
    'easy',
    'output',
    'What does `set.size()` print after adding `"A"`, `"B"`, and `"A"` again to a `HashSet<String>`?',
    ['3', '2', '1', '0'],
    1,
    'Sets ignore duplicate elements, so `"A"` is stored only once and size is 2.',
    'Set<String> set = new HashSet<>();\nset.add("A");\nset.add("B");\nset.add("A");\nSystem.out.println(set.size());'
  ),
  q(
    'j-col-4',
    'java-collections',
    'easy',
    'concept',
    'Why must you write `ArrayList<Integer>` instead of `ArrayList<int>`?',
    [
      'Java generics work only with reference/wrapper types, not primitives',
      'int is deprecated',
      'Integer uses less memory',
      'ArrayList accepts only doubles',
    ],
    0,
    'Generic type parameters erase to `Object` and require wrapper classes (`Integer`, `Long`, `Character`).'
  ),
  q(
    'j-col-5',
    'java-collections',
    'medium',
    'bug',
    'What happens when you remove items directly using `list.remove(x)` inside a `for (Integer x : list)` loop?',
    [
      'Succeeds cleanly',
      'Throws ConcurrentModificationException',
      'Silently doubles items',
      'Deletes the whole list',
    ],
    1,
    'Structurally modifying a collection while iterating via `for-each` throws `ConcurrentModificationException`; use `list.removeIf(...)` or an `Iterator`.'
  ),
  q(
    'j-col-6',
    'java-collections',
    'medium',
    'bug',
    'What subtle bug occurs with `list.remove(2)` on an `ArrayList<Integer>` holding `[10, 20, 30]`?',
    [
      'Removes 10',
      'Calls `remove(int index)`, removing 30 at index 2 rather than Integer value 2!',
      'Throws ClassCastException',
      'Removes all elements',
    ],
    1,
    '`List` has both `remove(int index)` and `remove(Object o)`. Pass `Integer.valueOf(2)` to remove by value.'
  ),
  q(
    'j-col-7',
    'java-collections',
    'medium',
    'output',
    'What is printed by `list` after `map.merge(k, 1, Integer::sum)` twice on key `"a"`?',
    ['1', '2', 'null', 'Compilation error'],
    1,
    'First `merge` inserts 1; second `merge` combines old 1 + 1 via `Integer::sum`, storing `2`.',
    'Map<String, Integer> map = new HashMap<>();\nmap.merge("a", 1, Integer::sum);\nmap.merge("a", 1, Integer::sum);\nSystem.out.println(map.get("a"));'
  ),
  q(
    'j-col-8',
    'java-collections',
    'medium',
    'concept',
    'What is the average time complexity of `HashMap.get(key)` and `HashSet.contains(item)`?',
    ['O(n)', 'O(log n)', 'O(1)', 'O(n log n)'],
    2,
    'Hash tables achieve O(1) expected lookup via key hashing (compared to O(log n) in `TreeMap`/`TreeSet`).'
  ),

  // ================= RECURSION (8) =================
  q(
    'j-rec-1',
    'java-recursion',
    'easy',
    'concept',
    'What happens if a recursive method is missing a reachable base case?',
    [
      'Returns 0 automatically',
      'Recurses until the JVM call stack overflows (`StackOverflowError`)',
      'Converts into a while loop',
      'Compilation error',
    ],
    1,
    'Without a terminating base case, stack frames keep pushing until `StackOverflowError` crashes the thread.'
  ),
  q(
    'j-rec-2',
    'java-recursion',
    'easy',
    'output',
    'What does `countDown(3)` print?',
    ['1 2 3', '3 2 1', '3 2 1 0', '3'],
    1,
    'Prints `n` BEFORE the recursive call, so `3`, then `2`, then `1`, stopping at `n <= 0`.',
    'static void countDown(int n) {\n  if (n <= 0) return;\n  System.out.print(n + " ");\n  countDown(n - 1);\n}'
  ),
  q(
    'j-rec-3',
    'java-recursion',
    'easy',
    'output',
    'What does moving `print` AFTER the recursive call print for `countUp(3)`?',
    ['3 2 1', '1 2 3', '1', '0 1 2 3'],
    1,
    'Recursion unwinds after hitting `n == 0`, printing as stack frames return: `1 2 3`.',
    'static void countUp(int n) {\n  if (n <= 0) return;\n  countUp(n - 1);\n  System.out.print(n + " ");\n}'
  ),
  q(
    'j-rec-4',
    'java-recursion',
    'easy',
    'output',
    'What does `fact(4)` return?',
    ['10', '16', '24', '120'],
    2,
    '4 * fact(3) = 4 * 3 * 2 * 1 = 24.',
    'static int fact(int n) {\n  if (n <= 1) return 1;\n  return n * fact(n - 1);\n}'
  ),
  q(
    'j-rec-5',
    'java-recursion',
    'medium',
    'concept',
    'Why is naive recursive Fibonacci `fib(n-1) + fib(n-2)` slow (O(2^n))?',
    [
      'Addition takes O(n)',
      'It recomputes identical overlapping subproblems exponentially unless memoized',
      'int overflows at n = 5',
      'Java disallows two recursive calls',
    ],
    1,
    'The recursion tree branches twice per call and repeats `fib(k)` calls massively; memoization/DP cuts it to O(n).'
  ),
  q(
    'j-rec-6',
    'java-recursion',
    'medium',
    'concept',
    'What is the space complexity of recursive depth `h` (e.g., DFS on a binary tree of height `h`)?',
    ['O(1)', 'O(h) due to call stack frames', 'O(n^2)', 'O(log log n)'],
    1,
    'At most `h` active frames reside simultaneously on the call stack (O(log n) for balanced trees, O(n) skewed).'
  ),
  q(
    'j-rec-7',
    'java-recursion',
    'medium',
    'output',
    'What does `pow(2, 5)` return using fast divide-and-conquer recursion?',
    ['16', '25', '32', '64'],
    2,
    '`half = pow(2, 2) = 4`; since exponent 5 is odd, returns `2 * 4 * 4 = 32` in O(log n) steps.',
    'static int pow(int x, int n) {\n  if (n == 0) return 1;\n  int half = pow(x, n / 2);\n  return (n % 2 == 0) ? half * half : x * half * half;\n}'
  ),
  q(
    'j-rec-8',
    'java-recursion',
    'medium',
    'bug',
    'What happens when you write `fact(n--)` instead of `fact(n - 1)` in recursion?',
    [
      'Faster execution',
      'Passes original `n` before decrementing, causing infinite recursion / StackOverflowError!',
      'Prints negative numbers',
      'Compilation error',
    ],
    1,
    'Postfix `n--` passes the unchanged value `n` into every recursive frame, never approaching the base case.'
  ),

  // ================= TIME & SPACE COMPLEXITY (10) =================
  q(
    'j-cx-1',
    'java-complexity',
    'easy',
    'concept',
    'What is the Big-O time complexity of Binary Search on a sorted array of size `n`?',
    ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    1,
    'Each comparison cuts the remaining search range in half, finishing in at most log2(n) steps.'
  ),
  q(
    'j-cx-2',
    'java-complexity',
    'easy',
    'concept',
    'How does Big-O simplify `3n^2 + 50n + 100`?',
    ['O(n)', 'O(n^2)', 'O(n^3)', 'O(1)'],
    1,
    'Big-O drops constant multipliers (`3`) and lower-order terms (`50n + 100`), keeping the dominant `O(n^2)` term.'
  ),
  q(
    'j-cx-3',
    'java-complexity',
    'easy',
    'output',
    'What is the time complexity of two consecutive non-nested loops of length `n`?',
    ['O(n^2)', 'O(2^n)', 'O(n)', 'O(log n)'],
    2,
    'Running `n` steps followed by `n` steps gives `2n`, which simplifies cleanly to `O(n)`.'
  ),
  q(
    'j-cx-4',
    'java-complexity',
    'easy',
    'concept',
    'What is the time and auxiliary space complexity of sorting an array using Merge Sort?',
    ['Time O(n log n), Space O(n)', 'Time O(n^2), Space O(1)', 'Time O(n), Space O(1)', 'Time O(log n), Space O(log n)'],
    0,
    'Merge sort splits log n levels doing O(n) merging work per level, using O(n) temporary merge space.'
  ),
  q(
    'j-cx-5',
    'java-complexity',
    'easy',
    'concept',
    'When a DSA problem guarantees `n <= 10^5` and 1-second limit (~10^8 ops), which time complexity usually passes comfortably?',
    ['O(n^2)', 'O(2^n)', 'O(n log n) or O(n)', 'O(n!)'],
    2,
    '`10^5 log(10^5)` is roughly `1.7 x 10^6` operations (safe!), whereas `n^2 = 10^10` triggers TLE.'
  ),
  q(
    'j-cx-6',
    'java-complexity',
    'medium',
    'output',
    'What is the time complexity of this halving loop?',
    ['O(n)', 'O(log n)', 'O(n log n)', 'O(sqrt(n))'],
    1,
    '`i` doubles each iteration (`1, 2, 4, 8...`), reaching `n` in `O(log n)` steps.',
    'for (int i = 1; i < n; i *= 2) {\n  sum += i;\n}'
  ),
  q(
    'j-cx-7',
    'java-complexity',
    'medium',
    'concept',
    'If two nested loops run `i` from `0` to `n-1` and `j` from `i` to `n-1`, what is the time complexity?',
    ['O(n)', 'O(n log n)', 'O(n^2)', 'O(n^3)'],
    2,
    '`n + (n-1) + ... + 1 = n(n+1)/2`, which is quadratic `O(n^2)`.'
  ),
  q(
    'j-cx-8',
    'java-complexity',
    'medium',
    'concept',
    'What does "auxiliary space complexity" measure?',
    [
      'Input array size only',
      'Extra memory allocated by the algorithm beyond the input (data structures + call stack)',
      'Disk space of the JAR file',
      'CPU cache size',
    ],
    1,
    'Auxiliary space excludes input storage and counts extra arrays, hash maps, and recursion frames.'
  ),
  q(
    'j-cx-9',
    'java-complexity',
    'medium',
    'concept',
    'Why is Two Sum faster with a `HashMap` than nested loops?',
    [
      'Trades O(n) extra space to drop time complexity from O(n^2) down to O(n)',
      'HashMap uses O(1) space and O(n^2) time',
      'Nested loops fail on negative integers',
      'HashMap sorts inputs in O(1)',
    ],
    0,
    'Storing seen elements in a HashMap buys O(1) complement lookups per item, trading O(n) space for O(n) time.'
  ),
  q(
    'j-cx-10',
    'java-complexity',
    'medium',
    'concept',
    'For two independent inputs: `n` nodes in list A and `m` edges/items in list B, how do you express nested work across both?',
    ['O(n^2)', 'O(n + m)', 'O(n * m)', 'O(log n)'],
    2,
    'Keep separate variables `O(n * m)` whenever `m` does not depend on `n`.'
  ),
];
