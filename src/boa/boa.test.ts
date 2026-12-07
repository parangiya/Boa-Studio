import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BoaReplSession,
  checkBoaSource,
  compileBoaToBoc,
  decodeBocBinary,
  disassembleBocBinary,
  lexBoa,
  runBoaInterpreter,
  runBoaVm,
  runBocBinary,
} from './index';
import {
  extractBoaSymbols,
  findBoaIdentifierReferences,
  findBoaSymbolDefinition,
  formatBoaSource,
} from '../utils/boaSymbols';

test('lexer tokenizes Boa keywords, operators, strings, comments, and indented blocks', () => {
  const src = `
# comment line
let x = 42
fn greet(name):
    return "Hello, " + name
`;
  const { tokens, diagnostics } = lexBoa(src, 'test.boa');
  assert.equal(diagnostics.length, 0);
  const types = tokens.map((t) => t.type);
  assert.ok(types.includes('LET'));
  assert.ok(types.includes('FN'));
  assert.ok(types.includes('INDENT'));
  assert.ok(types.includes('RETURN'));
  assert.ok(types.includes('DEDENT'));
});

test('semantic check catches undeclared variables, const reassignment, and syntax errors with line numbers', () => {
  const bad = `const PI = 3.14
PI = 3
print(missing_var)
`;
  const res = checkBoaSource(bad, 'err.boa');
  assert.equal(res.ok, false);
  assert.ok(res.diagnostics.some((d) => d.line === 2 && d.code === 'E0203'));
  assert.ok(res.diagnostics.some((d) => d.line === 3 && d.code === 'E0202'));

  const syntaxErr = checkBoaSource('let = 123', 'syntax.boa');
  assert.equal(syntaxErr.ok, false);
  assert.equal(syntaxErr.diagnostics[0].stage, 'parser');
});

test('interpreter and Boa VM produce identical results on recursion, loops, closures, and stdlib', () => {
  const program = `
import math
import strings

fn fib(n):
    if n <= 1:
        return n
    return fib(n - 1) + fib(n - 2)

let items = [1, 2, 3, 4]
let sum = 0
for v in items:
    sum += v

print("fib10=" + str(fib(10)))
print("sum=" + str(sum))
print("upper=" + strings.upper("boa"))
print("sqrt=" + str(math.sqrt(144)))
`;

  const interp = runBoaInterpreter(program, { file: 'fib.boa' });
  assert.equal(interp.ok, true);
  assert.deepEqual(interp.stdout, ['fib10=55', 'sum=10', 'upper=BOA', 'sqrt=12']);

  const vm = runBoaVm(program, 'fib.boa');
  assert.equal(vm.ok, true);
  assert.deepEqual(vm.stdout, ['fib10=55', 'sum=10', 'upper=BOA', 'sqrt=12']);
});

test('compileBoaToBoc creates valid binary .boc file that decodes, disassembles, and executes on VM', () => {
  const src = `
fn square(x):
    return x * x

let ans = square(9)
print(ans)
`;
  const compiled = compileBoaToBoc(src, 'square.boa');
  assert.equal(compiled.ok, true);
  assert.ok(compiled.binary instanceof Uint8Array);
  assert.equal(compiled.binary[0], 0x42); // B
  assert.equal(compiled.binary[1], 0x4f); // O
  assert.equal(compiled.binary[2], 0x41); // A
  assert.equal(compiled.binary[3], 0x01); // v1

  const decoded = decodeBocBinary(compiled.binary);
  assert.equal(decoded.sourceFile, 'square.boa');

  const disasm = disassembleBocBinary(compiled.binary);
  assert.ok(disasm.includes('== CONSTANT POOL =='));
  assert.ok(disasm.includes('MAKE_CLOSURE'));
  assert.ok(disasm.includes('CALL'));

  const execRes = runBocBinary(compiled.binary);
  assert.equal(execRes.ok, true);
  assert.deepEqual(execRes.stdout, ['81']);
});

test('BOA IDLE persistent REPL session preserves variables and functions across commands', () => {
  const session = new BoaReplSession();

  const r1 = session.eval('let x = 20');
  assert.equal(r1.ok, true);
  assert.equal(r1.needsMoreInput, false);

  const r2 = session.eval('let y = 30');
  assert.equal(r2.ok, true);

  const r3 = session.eval('x + y');
  assert.equal(r3.ok, true);
  assert.equal(r3.value, '50');

  const r4 = session.eval('fn greet(name):');
  assert.equal(r4.needsMoreInput, true);

  const r5 = session.eval('fn greet(name):\n    return "Hello, " + name');
  assert.equal(r5.ok, true);

  const r6 = session.eval('greet("Boa")');
  assert.equal(r6.ok, true);
  assert.equal(r6.value, 'Hello, Boa');

  session.reset();
  const r7 = session.eval('x');
  assert.equal(r7.ok, false);
});

test('runtime and VM report accurate stack traces and handle division by zero / infinite loops safely', () => {
  const errProg = `
fn inner(a):
    return a / 0

fn outer():
    return inner(10)

outer()
`;
  const vmRes = runBoaVm(errProg, 'err.boa');
  assert.equal(vmRes.ok, false);
  assert.ok(vmRes.diagnostics[0].message.includes('Division by zero'));
  assert.ok(vmRes.stackTrace.some((f) => f.functionName === 'inner'));
  assert.ok(vmRes.stackTrace.some((f) => f.functionName === 'outer'));

  const infProg = `
let i = 0
while true:
    i += 1
`;
  const infRes = runBoaVm(infProg, 'loop.boa', { maxSteps: 5000 });
  assert.equal(infRes.ok, false);
  assert.ok(infRes.diagnostics[0].message.includes('limit exceeded'));
});

test('boaSymbols extracts AST outline, resolves definitions, finds references, and formats code', () => {
  const src = `import math
const SCALE = 2
fn double_area(r):
    let area = math.PI * r * r
    return area * SCALE
`;
  const syms = extractBoaSymbols(src, 'geom.boa');
  assert.equal(syms.length, 3);
  assert.equal(syms[2].kind, 'function');
  assert.equal(syms[2].name, 'double_area');
  assert.ok(syms[2].children?.some((c) => c.name === 'r' && c.kind === 'parameter'));
  assert.ok(syms[2].children?.some((c) => c.name === 'area' && c.kind === 'variable'));

  const def = findBoaSymbolDefinition(src, 'SCALE', 'geom.boa');
  assert.equal(def?.line, 2);

  const refs = findBoaIdentifierReferences(src, 'SCALE');
  assert.equal(refs.length, 2);

  const formatted = formatBoaSource('fn main():   \n\tprint("ok")   \n\n\n', 4);
  assert.equal(formatted, 'fn main():\n    print("ok")\n');
});
