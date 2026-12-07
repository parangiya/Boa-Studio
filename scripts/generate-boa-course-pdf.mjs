import fs from 'node:fs';
import path from 'node:path';

const emblemB64 = fs.readFileSync('public/assets/boa-emblem.png').toString('base64');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Programming in Boa v0.1 — Complete Official Course</title>
<style>
  @page {
    size: letter;
    margin: 0.75in 0.75in 0.85in 0.75in;
  }
  * { box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    color: #1C1C1E;
    line-height: 1.58;
    font-size: 10.5pt;
    margin: 0;
  }
  .cover {
    page-break-after: always;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    min-height: 9.2in;
    padding: 0.5in 0.25in;
    border: 1px solid #D1D1D6;
    border-radius: 16px;
    background: linear-gradient(180deg, #F8FAFF 0%, #FFFFFF 45%, #F2F2F7 100%);
  }
  .cover-top { text-align: center; padding-top: 0.6in; }
  .cover-logo { width: 140px; height: 140px; object-fit: contain; margin: 0 auto 24px; display: block; }
  .cover-kicker {
    font-size: 10pt;
    font-weight: 700;
    letter-spacing: 0.14em;
    color: #007AFF;
    text-transform: uppercase;
    margin-bottom: 10px;
  }
  .cover h1 {
    font-size: 28pt;
    line-height: 1.15;
    margin: 0 0 14px;
    color: #1C1C1E;
  }
  .cover-sub {
    font-size: 13pt;
    color: #636366;
    max-width: 5.2in;
    margin: 0 auto;
  }
  .cover-meta {
    border-top: 1px solid #D1D1D6;
    padding: 18px 24px 0;
    display: flex;
    justify-content: space-between;
    font-size: 9.5pt;
    color: #636366;
  }
  .toc-page { page-break-after: always; }
  h2.chapter-title {
    font-size: 18pt;
    color: #007AFF;
    border-bottom: 2px solid #E5E5EA;
    padding-bottom: 6px;
    margin: 0 0 14px;
    page-break-after: avoid;
  }
  .chapter { page-break-before: always; }
  .chapter:first-of-type { page-break-before: auto; }
  h3 {
    font-size: 12.5pt;
    color: #1C1C1E;
    margin: 18px 0 6px;
    page-break-after: avoid;
  }
  p { margin: 0 0 10px; }
  ul, ol { margin: 0 0 12px 20px; padding: 0; }
  li { margin-bottom: 4px; }
  code {
    font-family: "JetBrains Mono", "SFMono-Regular", Menlo, Consolas, monospace;
    font-size: 9.2pt;
    background: #F2F2F7;
    padding: 1px 4px;
    border-radius: 4px;
    color: #0F172A;
  }
  pre {
    font-family: "JetBrains Mono", "SFMono-Regular", Menlo, Consolas, monospace;
    font-size: 9pt;
    line-height: 1.48;
    background: #F8F8FA;
    border: 1px solid #D1D1D6;
    border-radius: 8px;
    padding: 10px 12px;
    margin: 8px 0 14px;
    white-space: pre-wrap;
    page-break-inside: avoid;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 10px 0 16px;
    font-size: 9.5pt;
    page-break-inside: avoid;
  }
  th, td {
    border: 1px solid #D1D1D6;
    padding: 6px 8px;
    text-align: left;
  }
  th { background: #F2F2F7; font-weight: 600; }
  .callout {
    background: #F0F7FF;
    border: 1px solid #B8DAFF;
    border-radius: 8px;
    padding: 10px 12px;
    margin: 10px 0 14px;
    font-size: 9.8pt;
    page-break-inside: avoid;
  }
  .exercise {
    background: #F8F8FA;
    border: 1px solid #D1D1D6;
    border-radius: 8px;
    padding: 10px 12px;
    margin: 14px 0;
    page-break-inside: avoid;
  }
  .toc-row {
    display: flex;
    justify-content: space-between;
    padding: 6px 0;
    border-bottom: 1px dotted #D1D1D6;
    font-size: 10.5pt;
  }
</style>
</head>
<body>

<section class="cover">
  <div class="cover-top">
    <img class="cover-logo" src="data:image/png;base64,${emblemB64}" alt="Boa Emblem" />
    <div class="cover-kicker">Official Language Curriculum · v0.1</div>
    <h1>Programming with Boa</h1>
    <p class="cover-sub">
      A complete hands-on course covering syntax, functions, collections, the Boa Standard Library,
      bytecode compilation (.boc), the Boa Virtual Machine, and testing in BOA Studio.
    </p>
  </div>
  <div class="cover-meta">
    <span>IDE: BOA Studio &amp; BOA IDLE</span>
    <span>Source: .boa · Bytecode: .boc</span>
    <span>Edition: v0.1</span>
  </div>
</section>

<section class="toc-page">
  <h2 class="chapter-title">Course Curriculum</h2>
  <div class="toc-row"><span><strong>Chapter 1.</strong> Getting Started with Boa &amp; BOA Studio</span><span>Workspace &amp; First Program</span></div>
  <div class="toc-row"><span><strong>Chapter 2.</strong> Lexical Rules, Variables &amp; Constants</span><span>let, const, Comments</span></div>
  <div class="toc-row"><span><strong>Chapter 3.</strong> Primitive Types, Strings &amp; Operators</span><span>Numbers, Booleans, Arithmetic</span></div>
  <div class="toc-row"><span><strong>Chapter 4.</strong> Control Flow &amp; Iteration</span><span>if/else, while, for ... in</span></div>
  <div class="toc-row"><span><strong>Chapter 5.</strong> Functions, Scope &amp; Closures</span><span>fn Declarations &amp; Lambdas</span></div>
  <div class="toc-row"><span><strong>Chapter 6.</strong> Lists, Maps &amp; Data Pipelines</span><span>Indexing &amp; collections Module</span></div>
  <div class="toc-row"><span><strong>Chapter 7.</strong> Mastering the Boa Standard Library</span><span>11 Built-in Modules</span></div>
  <div class="toc-row"><span><strong>Chapter 8.</strong> Diagnostics, Debugging &amp; Automated Tests</span><span>assert() &amp; Stack Traces</span></div>
  <div class="toc-row"><span><strong>Chapter 9.</strong> Bytecode (.boc), Disassembly &amp; Boa VM</span><span>Compilation Architecture</span></div>
  <div class="toc-row"><span><strong>Chapter 10.</strong> Capstone Project &amp; Exercise Solutions</span><span>Full Project Walkthrough</span></div>

  <div class="callout" style="margin-top: 24px;">
    <strong>How to follow this course in BOA Studio:</strong><br/>
    1. Open <strong>BOA Studio</strong> and create a new project from the <em>Basic Boa Application</em> template.<br/>
    2. Use <strong>BOA IDLE</strong> to test short expressions interactively.<br/>
    3. Use <strong>Run</strong> (Interpreter), <strong>Run in VM</strong>, <strong>Compile</strong>, and <strong>Run Tests</strong> as you complete each chapter.
  </div>
</section>

<section class="chapter">
  <h2 class="chapter-title">Chapter 1. Getting Started with Boa &amp; BOA Studio</h2>
  <p>
    <strong>Boa</strong> is a clean, expressive, Python-inspired programming language designed for clarity,
    predictable execution, and portable bytecode compilation. Every Boa source file ends with the
    <code>.boa</code> extension and compiles into binary <code>.boc</code> bytecode executed by the Boa Virtual Machine.
  </p>
  <h3>1.1 Project Structure &amp; boa.toml</h3>
  <p>A standard BOA Studio workspace follows a structured layout managed by a <code>boa.toml</code> manifest:</p>
  <pre>my-first-boa-project/
├── boa.toml          # Project name, version, entry point, capabilities
├── src/
│   └── main.boa      # Default program entry point
├── examples/         # Runnable reference scripts
├── tests/            # Automated assert()-based test suites
└── build/            # Generated .boc bytecode artifacts</pre>

  <pre># boa.toml
[package]
name = "my-first-boa-project"
version = "0.1.0"
entry = "src/main.boa"
description = "Starter Boa v0.1 workspace"
capabilities = ["fs.project_sandbox"]</pre>

  <h3>1.2 Your First Boa Program</h3>
  <pre># src/main.boa
print("Welcome to Boa v0.1!")
let year = 2026
print("Running inside BOA Studio in " + str(year))</pre>

  <h3>1.3 Two Execution Paths: Interpreter vs. Boa VM</h3>
  <ul>
    <li><strong>AST Interpreter</strong> (<code>boa run src/main.boa</code>): Parses and evaluates statements directly—ideal for fast iteration and BOA IDLE interactive sessions.</li>
    <li><strong>Boa Virtual Machine</strong> (<code>boa run --vm src/main.boa</code>): Compiles source into <code>.boc</code> instructions and executes them on the stack-based VM.</li>
  </ul>
</section>

<section class="chapter">
  <h2 class="chapter-title">Chapter 2. Lexical Rules, Variables &amp; Constants</h2>
  <p>Boa uses indentation (4 spaces recommended) after a colon <code>:</code> to delimit blocks, and also supports curly braces <code>{ ... }</code>.</p>
  <h3>2.1 Comments</h3>
  <pre># Hash line comment (Python-style)
// Slash line comment
/* Multi-line
   block comment */</pre>

  <h3>2.2 Mutable Bindings (<code>let</code>) vs. Immutable Constants (<code>const</code>)</h3>
  <p>All variables must be declared explicitly using <code>let</code> or <code>const</code>. Undeclared identifiers and reassigning a <code>const</code> are caught at compile time during semantic analysis.</p>
  <pre>let counter = 0
counter = counter + 1
counter += 5           # Compound assignment: +=, -=, *=, /=

const MAX_RETRIES = 3
# MAX_RETRIES = 4      # Semantic Error E0203: Cannot reassign immutable const</pre>

  <h3>2.3 Reserved Keywords</h3>
  <p><code>let</code>, <code>const</code>, <code>fn</code>, <code>return</code>, <code>if</code>, <code>else</code>, <code>for</code>, <code>in</code>, <code>while</code>, <code>import</code>, <code>true</code>, <code>false</code>, <code>null</code>, <code>break</code>, <code>continue</code>, <code>and</code>, <code>or</code>, <code>not</code>.</p>
</section>

<section class="chapter">
  <h2 class="chapter-title">Chapter 3. Primitive Types, Strings &amp; Operators</h2>
  <table>
    <thead><tr><th>Type</th><th>Examples</th><th>Checking with <code>type(x)</code></th></tr></thead>
    <tbody>
      <tr><td>Number</td><td><code>42</code>, <code>3.1415</code>, <code>1_000_000</code></td><td><code>"number"</code></td></tr>
      <tr><td>String</td><td><code>"Boa"</code>, <code>'hello\nworld'</code></td><td><code>"string"</code></td></tr>
      <tr><td>Boolean</td><td><code>true</code>, <code>false</code></td><td><code>"bool"</code></td></tr>
      <tr><td>Null</td><td><code>null</code></td><td><code>"null"</code></td></tr>
      <tr><td>List</td><td><code>[1, 2, 3]</code></td><td><code>"list"</code></td></tr>
      <tr><td>Map</td><td><code>{ name: "Boa", v: 1 }</code></td><td><code>"map"</code></td></tr>
    </tbody>
  </table>

  <h3>3.1 Operators &amp; Conversions</h3>
  <pre>let a = 17
let b = 5
print(a + b)       # 22
print(a - b)       # 12
print(a * b)       # 85
print(a / b)       # 3.4
print(a % b)       # 2
print("Hi " * 3)   # "Hi Hi Hi "

# Explicit type conversions
let n = int("42")
let f = num("3.5")
let s = str(n + f)
print(s)           # "45.5"</pre>

  <div class="exercise">
    <strong>Exercise 3.1:</strong> Write a script declaring constants <code>CELSIUS = 25</code> and printing the Fahrenheit conversion using <code>(CELSIUS * 9 / 5) + 32</code>.
  </div>
</section>

<section class="chapter">
  <h2 class="chapter-title">Chapter 4. Control Flow &amp; Iteration</h2>
  <h3>4.1 Conditionals (<code>if</code> / <code>else if</code> / <code>else</code>)</h3>
  <pre>let score = 88

if score >= 90:
    print("Grade: A")
else if score >= 80:
    print("Grade: B")
else:
    print("Grade: C or below")</pre>

  <h3>4.2 Logical Operators</h3>
  <p>Both keyword operators (<code>and</code>, <code>or</code>, <code>not</code>) and symbolic operators (<code>&amp;&amp;</code>, <code>||</code>, <code>!</code>) short-circuit left to right.</p>
  <pre>let ready = true
let items = 4
if ready and items > 0:
    print("Processing batch...")</pre>

  <h3>4.3 <code>while</code> Loops, <code>for ... in</code> Loops, <code>break</code> &amp; <code>continue</code></h3>
  <pre># Range-based for loop
let sum = 0
for i in range(1, 11):
    if i % 2 != 0:
        continue
    sum += i
print("Sum of even numbers 1..10: " + str(sum))

# While loop with break
let n = 10
while n > 0:
    if n == 6:
        break
    n -= 1
print("Stopped at n=" + str(n))</pre>
</section>

<section class="chapter">
  <h2 class="chapter-title">Chapter 5. Functions, Scope &amp; Closures</h2>
  <p>Functions are first-class values in Boa. Named functions are declared with <code>fn name(params):</code> and hoisted within their block so mutually recursive functions work seamlessly.</p>
  <h3>5.1 Named &amp; Recursive Functions</h3>
  <pre>fn fib(n):
    if n <= 1:
        return n
    return fib(n - 1) + fib(n - 2)

print("fib(10) = " + str(fib(10)))   # 55</pre>

  <h3>5.2 Anonymous Functions &amp; Lexical Closures</h3>
  <pre>fn make_adder(offset):
    return fn(x):
        return x + offset

let add10 = make_adder(10)
print(add10(32))   # 42</pre>

  <div class="exercise">
    <strong>Exercise 5.1:</strong> Implement <code>fn is_prime(n):</code> returning <code>true</code> if <code>n</code> has no divisors between <code>2</code> and <code>n - 1</code>. Test it for numbers 2 through 20.
  </div>
</section>

<section class="chapter">
  <h2 class="chapter-title">Chapter 6. Lists, Maps &amp; Data Pipelines</h2>
  <h3>6.1 Working with Lists</h3>
  <pre>let langs = ["Boa", "Rust", "C"]
push(langs, "Zig")
print("Length: " + str(len(langs)))
print("Last item: " + langs[-1])       # Negative indexing supported!
let popped = pop(langs)
print("Popped: " + popped)</pre>

  <h3>6.2 Working with Maps</h3>
  <pre>let user = {
    name: "Ada",
    role: "Compiler Engineer",
    active: true
}
print(user.name)
user["level"] = 5
print(keys(user))</pre>

  <h3>6.3 Functional Pipelines with <code>collections</code></h3>
  <pre>import collections

let scores = [55, 92, 74, 88, 61]
let passing = collections.filter(scores, fn(s): return s >= 70)
let curved = collections.map(passing, fn(s): return s + 5)
let total = collections.reduce(curved, fn(acc, s): return acc + s, 0)
print("Curved passing average: " + str(total / len(curved)))</pre>
</section>

<section class="chapter">
  <h2 class="chapter-title">Chapter 7. Mastering the Boa Standard Library</h2>
  <p>Import any of the 11 standard library modules with <code>import &lt;module&gt;</code>:</p>
  <table>
    <thead><tr><th>Module</th><th>Key Exports</th><th>Capability</th></tr></thead>
    <tbody>
      <tr><td><code>math</code></td><td><code>PI, E, abs, sqrt, pow, floor, ceil, round, min, max, clamp, sin, cos, log</code></td><td>none</td></tr>
      <tr><td><code>strings</code></td><td><code>upper, lower, trim, split, join, replace, contains, starts_with, ends_with, slice</code></td><td>none</td></tr>
      <tr><td><code>collections</code></td><td><code>map, filter, reduce, sort, reverse, unique, includes, zip</code></td><td>none</td></tr>
      <tr><td><code>files</code></td><td><code>read_text, write_text, append_text, exists, list_dir</code></td><td><code>fs.project_sandbox</code></td></tr>
      <tr><td><code>time</code></td><td><code>now_ms, now_iso, format_utc</code></td><td><code>clock.read</code></td></tr>
      <tr><td><code>random</code></td><td><code>float, int, choice, uuid</code></td><td><code>entropy.read</code></td></tr>
      <tr><td><code>json</code></td><td><code>parse, stringify, pretty</code></td><td>none</td></tr>
      <tr><td><code>system</code></td><td><code>boa_version, arch, platform</code></td><td><code>system.info</code></td></tr>
      <tr><td><code>os</code></td><td><code>name, path_sep, eol</code></td><td><code>system.info</code></td></tr>
      <tr><td><code>processes</code></td><td><code>runtime_limits, sandbox_policy</code></td><td><code>process.inspect</code></td></tr>
      <tr><td><code>networking</code></td><td><code>parse_url, build_query, is_public_host</code></td><td><code>net.inspect</code></td></tr>
    </tbody>
  </table>

  <pre>import json
import files
import time

let report = {
    generated_at: time.now_iso(),
    status: "nominal"
}
files.write_text("build/report.json", json.pretty(report))
print("Saved report: " + str(files.exists("build/report.json")))</pre>
</section>

<section class="chapter">
  <h2 class="chapter-title">Chapter 8. Diagnostics, Debugging &amp; Automated Tests</h2>
  <p>BOA Studio runs live lexer, parser, and semantic checks as you type, marking exact file, line, and column diagnostics in Monaco Editor and the Problems panel.</p>
  <h3>8.1 Common Diagnostic Codes</h3>
  <ul>
    <li><code>E0001–E0004</code>: Lexer errors (unterminated string, unexpected character, inconsistent indentation).</li>
    <li><code>E0100–E0124</code>: Parser syntax errors (missing <code>:</code>, missing <code>=</code>, unclosed brackets).</li>
    <li><code>E0201–E0207</code>: Semantic errors (redeclaration, undeclared variable, reassigning <code>const</code>, <code>return</code> outside <code>fn</code>).</li>
    <li><code>E0300 / E0400</code>: Runtime / VM errors with full call-stack frames and variable inspection.</li>
  </ul>

  <h3>8.2 Writing Tests in <code>tests/*.boa</code></h3>
  <pre># tests/strings_test.boa
import strings

assert(strings.upper("boa") == "BOA", "upper() converts to uppercase")
assert(strings.contains("boa-lang", "lang"), "contains() detects substring")
print("strings_test passed")</pre>
</section>

<section class="chapter">
  <h2 class="chapter-title">Chapter 9. Bytecode (.boc), Disassembly &amp; Boa VM</h2>
  <p>When you click <strong>Compile</strong> or <strong>Build</strong>, Boa compiles your AST into a binary <code>.boc</code> module beginning with the 4-byte magic header <code>BOA\x01</code>, followed by a deduplicated constant pool and function instruction chunks.</p>
  <pre>; Example Disassembly Snippet (.boc v1)
== CONSTANT POOL ==
  #0000  number  2
  #0001  string  "square"
== FN [1] square(x) ==
  0000  L4    LOAD_VAR             #2 ("x")
  0001  L4    LOAD_VAR             #2 ("x")
  0002  L4    MUL
  0003  L4    RETURN</pre>
  <p>Running via <strong>Run in VM</strong> executes these opcodes inside a sandboxed stack machine with a 500,000-step budget and 3-second timeout guard.</p>
</section>

<section class="chapter">
  <h2 class="chapter-title">Chapter 10. Capstone Project &amp; Exercise Solutions</h2>
  <h3>10.1 Capstone: Sandboxed Task Ledger in Boa</h3>
  <pre>import json
import files
import collections

const DB_PATH = "build/tasks.json"

fn load_tasks():
    if not files.exists(DB_PATH):
        return []
    return json.parse(files.read_text(DB_PATH))

fn add_task(tasks, title, priority):
    push(tasks, { title: title, priority: priority, done: false })
    files.write_text(DB_PATH, json.pretty(tasks))
    return tasks

let tasks = load_tasks()
tasks = add_task(tasks, "Compile main.boa to .boc", 1)
tasks = add_task(tasks, "Verify test suite passes", 2)

let high = collections.filter(tasks, fn(t): return t.priority == 1)
print("Total tasks: " + str(len(tasks)) + ", High priority: " + str(len(high)))</pre>

  <h3>10.2 Selected Exercise Solutions</h3>
  <pre># Solution 3.1
const CELSIUS = 25
print("Fahrenheit: " + str((CELSIUS * 9 / 5) + 32))

# Solution 5.1
fn is_prime(n):
    if n < 2:
        return false
    let d = 2
    while d * d <= n:
        if n % d == 0:
            return false
        d += 1
    return true

let primes = []
for k in range(2, 21):
    if is_prime(k):
        push(primes, k)
print("Primes <= 20: " + str(primes))</pre>
</section>

</body>
</html>`;

fs.writeFileSync('/tmp/boa-course.html', html, 'utf8');
console.log('Wrote /tmp/boa-course.html');
