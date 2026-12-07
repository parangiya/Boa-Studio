import type {
  BoaFunctionValue,
  BoaMap,
  BoaNativeFunction,
  BoaValue,
  FileHost,
  StdlibModuleDoc,
} from './types';

export type FunctionInvoker = (fn: BoaFunctionValue, args: BoaValue[]) => BoaValue;

export const STDLIB_DOCS: StdlibModuleDoc[] = [
  {
    name: 'math',
    summary: 'Mathematical constants, trigonometry, rounding, clamping, and powers.',
    capabilityRequired: 'none',
    constants: [
      { name: 'PI', type: 'number', value: '3.141592653589793', description: 'Ratio of circumference to diameter' },
      { name: 'E', type: 'number', value: '2.718281828459045', description: "Euler's constant" },
    ],
    functions: [
      { name: 'abs', signature: 'math.abs(x: number) -> number', description: 'Absolute value of x.', example: 'math.abs(-14)', returns: 'number', capability: 'none' },
      { name: 'sqrt', signature: 'math.sqrt(x: number) -> number', description: 'Square root of non-negative x.', example: 'math.sqrt(144)', returns: 'number', capability: 'none' },
      { name: 'pow', signature: 'math.pow(base: number, exp: number) -> number', description: 'Raises base to exp.', example: 'math.pow(2, 10)', returns: 'number', capability: 'none' },
      { name: 'floor', signature: 'math.floor(x: number) -> number', description: 'Rounds down to nearest integer.', example: 'math.floor(4.9)', returns: 'number', capability: 'none' },
      { name: 'ceil', signature: 'math.ceil(x: number) -> number', description: 'Rounds up to nearest integer.', example: 'math.ceil(4.1)', returns: 'number', capability: 'none' },
      { name: 'round', signature: 'math.round(x: number) -> number', description: 'Rounds to nearest integer.', example: 'math.round(3.6)', returns: 'number', capability: 'none' },
      { name: 'min', signature: 'math.min(a: number, b: number) -> number', description: 'Returns smaller of two numbers.', example: 'math.min(8, 3)', returns: 'number', capability: 'none' },
      { name: 'max', signature: 'math.max(a: number, b: number) -> number', description: 'Returns larger of two numbers.', example: 'math.max(8, 3)', returns: 'number', capability: 'none' },
      { name: 'clamp', signature: 'math.clamp(x: number, lo: number, hi: number) -> number', description: 'Clamps x between lo and hi.', example: 'math.clamp(120, 0, 100)', returns: 'number', capability: 'none' },
      { name: 'sin', signature: 'math.sin(rad: number) -> number', description: 'Sine of angle in radians.', example: 'math.sin(math.PI / 2)', returns: 'number', capability: 'none' },
      { name: 'cos', signature: 'math.cos(rad: number) -> number', description: 'Cosine of angle in radians.', example: 'math.cos(0)', returns: 'number', capability: 'none' },
      { name: 'log', signature: 'math.log(x: number) -> number', description: 'Natural logarithm of x.', example: 'math.log(math.E)', returns: 'number', capability: 'none' },
    ],
  },
  {
    name: 'strings',
    summary: 'Text transformations, splitting, joining, searching, and slicing.',
    capabilityRequired: 'none',
    functions: [
      { name: 'upper', signature: 'strings.upper(s: string) -> string', description: 'Converts text to uppercase.', example: 'strings.upper("boa")', returns: 'string', capability: 'none' },
      { name: 'lower', signature: 'strings.lower(s: string) -> string', description: 'Converts text to lowercase.', example: 'strings.lower("BOA")', returns: 'string', capability: 'none' },
      { name: 'trim', signature: 'strings.trim(s: string) -> string', description: 'Strips leading and trailing whitespace.', example: 'strings.trim("  hi  ")', returns: 'string', capability: 'none' },
      { name: 'split', signature: 'strings.split(s: string, sep: string) -> list<string>', description: 'Splits string by separator.', example: 'strings.split("a,b,c", ",")', returns: 'list', capability: 'none' },
      { name: 'join', signature: 'strings.join(items: list, sep: string) -> string', description: 'Joins list items with separator.', example: 'strings.join(["a", "b"], "-")', returns: 'string', capability: 'none' },
      { name: 'replace', signature: 'strings.replace(s: string, from: string, to: string) -> string', description: 'Replaces all occurrences of substring.', example: 'strings.replace("hello", "l", "x")', returns: 'string', capability: 'none' },
      { name: 'contains', signature: 'strings.contains(s: string, sub: string) -> bool', description: 'Checks if substring is present.', example: 'strings.contains("boa lang", "lang")', returns: 'bool', capability: 'none' },
      { name: 'starts_with', signature: 'strings.starts_with(s: string, prefix: string) -> bool', description: 'Checks string prefix.', example: 'strings.starts_with("main.boa", "main")', returns: 'bool', capability: 'none' },
      { name: 'ends_with', signature: 'strings.ends_with(s: string, suffix: string) -> bool', description: 'Checks string suffix.', example: 'strings.ends_with("main.boa", ".boa")', returns: 'bool', capability: 'none' },
      { name: 'slice', signature: 'strings.slice(s: string, start: number, end?: number) -> string', description: 'Extracts a substring slice.', example: 'strings.slice("BoaStudio", 0, 3)', returns: 'string', capability: 'none' },
    ],
  },
  {
    name: 'collections',
    summary: 'Functional list helpers, sorting, deduplication, and zipping.',
    capabilityRequired: 'none',
    functions: [
      { name: 'map', signature: 'collections.map(items: list, fn: function) -> list', description: 'Applies fn to every element in items.', example: 'collections.map([1, 2, 3], fn(x): return x * 2)', returns: 'list', capability: 'none' },
      { name: 'filter', signature: 'collections.filter(items: list, fn: function) -> list', description: 'Keeps items where fn returns true.', example: 'collections.filter([1, 2, 3, 4], fn(x): return x > 2)', returns: 'list', capability: 'none' },
      { name: 'reduce', signature: 'collections.reduce(items: list, fn: function, init: any) -> any', description: 'Reduces list from left to right.', example: 'collections.reduce([1, 2, 3], fn(a, b): return a + b, 0)', returns: 'any', capability: 'none' },
      { name: 'sort', signature: 'collections.sort(items: list) -> list', description: 'Returns sorted copy of list.', example: 'collections.sort([3, 1, 2])', returns: 'list', capability: 'none' },
      { name: 'reverse', signature: 'collections.reverse(items: list) -> list', description: 'Returns reversed copy of list.', example: 'collections.reverse([1, 2, 3])', returns: 'list', capability: 'none' },
      { name: 'unique', signature: 'collections.unique(items: list) -> list', description: 'Deduplicates primitive elements.', example: 'collections.unique([1, 1, 2, 3])', returns: 'list', capability: 'none' },
      { name: 'includes', signature: 'collections.includes(items: list, target: any) -> bool', description: 'Checks whether target exists in list.', example: 'collections.includes(["a", "b"], "b")', returns: 'bool', capability: 'none' },
      { name: 'zip', signature: 'collections.zip(a: list, b: list) -> list', description: 'Pairs elements from two lists.', example: 'collections.zip([1, 2], ["a", "b"])', returns: 'list', capability: 'none' },
    ],
  },
  {
    name: 'files',
    summary: 'Project-sandboxed file I/O constrained strictly to the active workspace.',
    capabilityRequired: 'fs.project_sandbox',
    functions: [
      { name: 'read_text', signature: 'files.read_text(path: string) -> string', description: 'Reads UTF-8 text from a file inside the project.', example: 'files.read_text("boa.toml")', returns: 'string', capability: 'fs.read' },
      { name: 'write_text', signature: 'files.write_text(path: string, content: string) -> bool', description: 'Writes UTF-8 text to a project file.', example: 'files.write_text("build/out.txt", "ok")', returns: 'bool', capability: 'fs.write' },
      { name: 'append_text', signature: 'files.append_text(path: string, content: string) -> bool', description: 'Appends UTF-8 text to a project file.', example: 'files.append_text("build/log.txt", "line\\n")', returns: 'bool', capability: 'fs.write' },
      { name: 'exists', signature: 'files.exists(path: string) -> bool', description: 'Checks if a project-relative path exists.', example: 'files.exists("src/main.boa")', returns: 'bool', capability: 'fs.read' },
      { name: 'list_dir', signature: 'files.list_dir(path: string) -> list<string>', description: 'Lists entries in a project directory.', example: 'files.list_dir("src")', returns: 'list', capability: 'fs.read' },
    ],
  },
  {
    name: 'time',
    summary: 'Clock timestamps and formatting utilities.',
    capabilityRequired: 'clock.read',
    functions: [
      { name: 'now_ms', signature: 'time.now_ms() -> number', description: 'Current Unix epoch time in milliseconds.', example: 'time.now_ms()', returns: 'number', capability: 'clock.read' },
      { name: 'now_iso', signature: 'time.now_iso() -> string', description: 'Current UTC timestamp in ISO-8601 format.', example: 'time.now_iso()', returns: 'string', capability: 'clock.read' },
      { name: 'format_utc', signature: 'time.format_utc(ms: number) -> string', description: 'Formats epoch milliseconds as UTC ISO string.', example: 'time.format_utc(1700000000000)', returns: 'string', capability: 'none' },
    ],
  },
  {
    name: 'random',
    summary: 'Pseudo-random floats, integer ranges, choices, and UUIDs.',
    capabilityRequired: 'entropy.read',
    functions: [
      { name: 'float', signature: 'random.float() -> number', description: 'Random float in [0, 1).', example: 'random.float()', returns: 'number', capability: 'entropy.read' },
      { name: 'int', signature: 'random.int(min: number, max: number) -> number', description: 'Random integer in [min, max] inclusive.', example: 'random.int(1, 6)', returns: 'number', capability: 'entropy.read' },
      { name: 'choice', signature: 'random.choice(items: list) -> any', description: 'Picks a random item from a non-empty list.', example: 'random.choice(["red", "blue"])', returns: 'any', capability: 'entropy.read' },
      { name: 'uuid', signature: 'random.uuid() -> string', description: 'Generates a random v4 UUID string.', example: 'random.uuid()', returns: 'string', capability: 'entropy.read' },
    ],
  },
  {
    name: 'json',
    summary: 'JSON serialization and parsing between Boa values and text.',
    capabilityRequired: 'none',
    functions: [
      { name: 'parse', signature: 'json.parse(text: string) -> any', description: 'Parses a JSON string into Boa data.', example: 'json.parse("{\\"ok\\":true}")', returns: 'any', capability: 'none' },
      { name: 'stringify', signature: 'json.stringify(value: any) -> string', description: 'Serializes a Boa value to compact JSON.', example: 'json.stringify({lang: "Boa"})', returns: 'string', capability: 'none' },
      { name: 'pretty', signature: 'json.pretty(value: any) -> string', description: 'Serializes a Boa value to indented JSON.', example: 'json.pretty({lang: "Boa"})', returns: 'string', capability: 'none' },
    ],
  },
  {
    name: 'system',
    summary: 'Boa runtime metadata and sandboxed system inspection.',
    capabilityRequired: 'system.info',
    functions: [
      { name: 'boa_version', signature: 'system.boa_version() -> string', description: 'Returns the active Boa runtime version.', example: 'system.boa_version()', returns: 'string', capability: 'none' },
      { name: 'arch', signature: 'system.arch() -> string', description: 'Host CPU architecture identifier.', example: 'system.arch()', returns: 'string', capability: 'system.info' },
      { name: 'platform', signature: 'system.platform() -> string', description: 'Host operating system platform.', example: 'system.platform()', returns: 'string', capability: 'system.info' },
    ],
  },
  {
    name: 'os',
    summary: 'Operating system path separators and line-ending constants.',
    capabilityRequired: 'system.info',
    functions: [
      { name: 'name', signature: 'os.name() -> string', description: 'Returns normalized OS name.', example: 'os.name()', returns: 'string', capability: 'system.info' },
      { name: 'path_sep', signature: 'os.path_sep() -> string', description: 'Returns path separator character.', example: 'os.path_sep()', returns: 'string', capability: 'none' },
      { name: 'eol', signature: 'os.eol() -> string', description: 'Returns line ending sequence.', example: 'os.eol()', returns: 'string', capability: 'none' },
    ],
  },
  {
    name: 'processes',
    summary: 'Controlled process resource policy and execution limits inspection.',
    capabilityRequired: 'process.inspect',
    functions: [
      { name: 'runtime_limits', signature: 'processes.runtime_limits() -> map', description: 'Returns active execution step and timeout limits.', example: 'processes.runtime_limits()', returns: 'map', capability: 'process.inspect' },
      { name: 'sandbox_policy', signature: 'processes.sandbox_policy() -> map', description: 'Reports active process isolation guarantees.', example: 'processes.sandbox_policy()', returns: 'map', capability: 'process.inspect' },
    ],
  },
  {
    name: 'networking',
    summary: 'URL parsing, query string encoding, and capability-checked validation.',
    capabilityRequired: 'net.inspect',
    functions: [
      { name: 'parse_url', signature: 'networking.parse_url(url: string) -> map', description: 'Parses protocol, host, port, and pathname safely.', example: 'networking.parse_url("https://boa-lang.org/docs")', returns: 'map', capability: 'none' },
      { name: 'build_query', signature: 'networking.build_query(params: map) -> string', description: 'Encodes a map into a URL query string.', example: 'networking.build_query({page: 1, q: "boa"})', returns: 'string', capability: 'none' },
      { name: 'is_public_host', signature: 'networking.is_public_host(host: string) -> bool', description: 'Validates host is not loopback or private IPv4.', example: 'networking.is_public_host("127.0.0.1")', returns: 'bool', capability: 'net.inspect' },
    ],
  },
];

export const STDLIB_MODULE_NAMES = new Set(STDLIB_DOCS.map((m) => m.name));

export const CORE_BUILTIN_NAMES = new Set([
  'print',
  'len',
  'type',
  'str',
  'num',
  'int',
  'bool',
  'range',
  'push',
  'pop',
  'keys',
  'values',
  'assert',
]);

export function isBoaFunction(val: BoaValue): val is BoaFunctionValue {
  return Boolean(val && typeof val === 'object' && !Array.isArray(val) && (val as BoaFunctionValue).kind === 'boa-fn');
}

export function isNativeFunction(val: BoaValue): val is BoaNativeFunction {
  return Boolean(val && typeof val === 'object' && !Array.isArray(val) && (val as BoaNativeFunction).kind === 'native-fn');
}

export function formatBoaValue(val: BoaValue): string {
  if (val === null) return 'null';
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (Array.isArray(val)) {
    return `[${val.map((v) => (typeof v === 'string' ? JSON.stringify(v) : formatBoaValue(v))).join(', ')}]`;
  }
  if (isBoaFunction(val)) return `<fn ${val.name}(${val.params.join(', ')})>`;
  if (isNativeFunction(val)) return `<native fn ${val.name}>`;
  const entries = Object.entries(val as BoaMap).map(
    ([k, v]) => `${k}: ${typeof v === 'string' ? JSON.stringify(v) : formatBoaValue(v)}`
  );
  return `{${entries.join(', ')}}`;
}

export function isTruthy(val: BoaValue): boolean {
  if (val === null || val === false || val === 0 || val === '') return false;
  return true;
}

function nativeFn(name: string, call: (args: BoaValue[]) => BoaValue): BoaNativeFunction {
  return { kind: 'native-fn', name, call };
}

function assertNum(v: BoaValue, label: string): number {
  if (typeof v !== 'number' || Number.isNaN(v)) {
    throw new Error(`Expected number for ${label}, got ${typeof v}`);
  }
  return v;
}

function assertStr(v: BoaValue, label: string): string {
  if (typeof v !== 'string') {
    throw new Error(`Expected string for ${label}, got ${typeof v}`);
  }
  return v;
}

function assertArr(v: BoaValue, label: string): BoaValue[] {
  if (!Array.isArray(v)) {
    throw new Error(`Expected list for ${label}, got ${typeof v}`);
  }
  return v;
}

export function createCoreBuiltins(emitStdout: (line: string) => void): Record<string, BoaNativeFunction> {
  return {
    print: nativeFn('print', (args) => {
      emitStdout(args.map((a) => formatBoaValue(a)).join(' '));
      return null;
    }),
    len: nativeFn('len', ([v]) => {
      if (typeof v === 'string' || Array.isArray(v)) return v.length;
      if (v && typeof v === 'object' && !('kind' in v)) return Object.keys(v).length;
      throw new Error('len() requires string, list, or map');
    }),
    type: nativeFn('type', ([v]) => {
      if (v === null) return 'null';
      if (Array.isArray(v)) return 'list';
      if (typeof v === 'object' && 'kind' in v) return 'function';
      if (typeof v === 'object') return 'map';
      if (typeof v === 'boolean') return 'bool';
      return typeof v;
    }),
    str: nativeFn('str', ([v]) => formatBoaValue(v ?? null)),
    num: nativeFn('num', ([v]) => {
      const n = Number(v);
      if (Number.isNaN(n)) throw new Error(`Cannot convert '${formatBoaValue(v)}' to number`);
      return n;
    }),
    int: nativeFn('int', ([v]) => {
      const n = Math.trunc(Number(v));
      if (Number.isNaN(n)) throw new Error(`Cannot convert '${formatBoaValue(v)}' to int`);
      return n;
    }),
    bool: nativeFn('bool', ([v]) => isTruthy(v ?? null)),
    range: nativeFn('range', (args) => {
      if (args.length === 1) {
        const end = assertNum(args[0], 'end');
        const out: number[] = [];
        for (let i = 0; i < end && out.length < 100_000; i++) out.push(i);
        return out;
      }
      const start = assertNum(args[0], 'start');
      const end = assertNum(args[1], 'end');
      const step = args[2] !== undefined ? assertNum(args[2], 'step') : 1;
      if (step === 0) throw new Error('range() step cannot be 0');
      const out: number[] = [];
      if (step > 0) {
        for (let i = start; i < end && out.length < 100_000; i += step) out.push(i);
      } else {
        for (let i = start; i > end && out.length < 100_000; i += step) out.push(i);
      }
      return out;
    }),
    push: nativeFn('push', ([arr, val]) => {
      const list = assertArr(arr, 'list');
      list.push(val ?? null);
      return list.length;
    }),
    pop: nativeFn('pop', ([arr]) => {
      const list = assertArr(arr, 'list');
      return list.length > 0 ? (list.pop() ?? null) : null;
    }),
    keys: nativeFn('keys', ([map]) => {
      if (!map || typeof map !== 'object' || Array.isArray(map) || 'kind' in map) {
        throw new Error('keys() requires a map');
      }
      return Object.keys(map);
    }),
    values: nativeFn('values', ([map]) => {
      if (!map || typeof map !== 'object' || Array.isArray(map) || 'kind' in map) {
        throw new Error('values() requires a map');
      }
      return Object.values(map);
    }),
    assert: nativeFn('assert', ([cond, msg]) => {
      if (!isTruthy(cond ?? null)) {
        throw new Error(msg !== undefined ? `Assertion failed: ${formatBoaValue(msg)}` : 'Assertion failed');
      }
      return true;
    }),
  };
}

export function createStdlibRegistry(
  invokeFn: FunctionInvoker,
  fileHost?: FileHost
): Record<string, BoaMap> {
  const safeFileHost: FileHost = fileHost ?? {
    readText: () => {
      throw new Error('Capability denied: files.read_text requires an active project sandbox');
    },
    writeText: () => {
      throw new Error('Capability denied: files.write_text requires an active project sandbox');
    },
    appendText: () => {
      throw new Error('Capability denied: files.append_text requires an active project sandbox');
    },
    exists: () => false,
    listDir: () => {
      throw new Error('Capability denied: files.list_dir requires an active project sandbox');
    },
    makeDir: () => {
      throw new Error('Capability denied: files.make_dir requires an active project sandbox');
    },
    remove: () => {
      throw new Error('Capability denied: files.remove requires an active project sandbox');
    },
  };

  return {
    math: {
      PI: Math.PI,
      E: Math.E,
      abs: nativeFn('math.abs', ([x]) => Math.abs(assertNum(x, 'x'))),
      sqrt: nativeFn('math.sqrt', ([x]) => {
        const n = assertNum(x, 'x');
        if (n < 0) throw new Error('math.sqrt() domain error for negative input');
        return Math.sqrt(n);
      }),
      pow: nativeFn('math.pow', ([a, b]) => Math.pow(assertNum(a, 'base'), assertNum(b, 'exp'))),
      floor: nativeFn('math.floor', ([x]) => Math.floor(assertNum(x, 'x'))),
      ceil: nativeFn('math.ceil', ([x]) => Math.ceil(assertNum(x, 'x'))),
      round: nativeFn('math.round', ([x]) => Math.round(assertNum(x, 'x'))),
      min: nativeFn('math.min', ([a, b]) => Math.min(assertNum(a, 'a'), assertNum(b, 'b'))),
      max: nativeFn('math.max', ([a, b]) => Math.max(assertNum(a, 'a'), assertNum(b, 'b'))),
      clamp: nativeFn('math.clamp', ([x, lo, hi]) =>
        Math.min(assertNum(hi, 'hi'), Math.max(assertNum(lo, 'lo'), assertNum(x, 'x')))
      ),
      sin: nativeFn('math.sin', ([x]) => Math.sin(assertNum(x, 'rad'))),
      cos: nativeFn('math.cos', ([x]) => Math.cos(assertNum(x, 'rad'))),
      tan: nativeFn('math.tan', ([x]) => Math.tan(assertNum(x, 'rad'))),
      log: nativeFn('math.log', ([x]) => Math.log(assertNum(x, 'x'))),
    },
    strings: {
      upper: nativeFn('strings.upper', ([s]) => assertStr(s, 's').toUpperCase()),
      lower: nativeFn('strings.lower', ([s]) => assertStr(s, 's').toLowerCase()),
      trim: nativeFn('strings.trim', ([s]) => assertStr(s, 's').trim()),
      split: nativeFn('strings.split', ([s, sep]) => assertStr(s, 's').split(assertStr(sep, 'sep'))),
      join: nativeFn('strings.join', ([arr, sep]) =>
        assertArr(arr, 'items').map((v) => formatBoaValue(v)).join(assertStr(sep, 'sep'))
      ),
      replace: nativeFn('strings.replace', ([s, from, to]) =>
        assertStr(s, 's').split(assertStr(from, 'from')).join(assertStr(to, 'to'))
      ),
      contains: nativeFn('strings.contains', ([s, sub]) => assertStr(s, 's').includes(assertStr(sub, 'sub'))),
      starts_with: nativeFn('strings.starts_with', ([s, p]) => assertStr(s, 's').startsWith(assertStr(p, 'prefix'))),
      ends_with: nativeFn('strings.ends_with', ([s, p]) => assertStr(s, 's').endsWith(assertStr(p, 'suffix'))),
      slice: nativeFn('strings.slice', ([s, start, end]) =>
        assertStr(s, 's').slice(assertNum(start, 'start'), end !== undefined ? assertNum(end, 'end') : undefined)
      ),
      pad_left: nativeFn('strings.pad_left', ([s, len, ch]) =>
        assertStr(s, 's').padStart(assertNum(len, 'len'), ch !== undefined ? assertStr(ch, 'ch') : ' ')
      ),
      repeat: nativeFn('strings.repeat', ([s, n]) => assertStr(s, 's').repeat(Math.max(0, assertNum(n, 'n')))),
    },
    collections: {
      map: nativeFn('collections.map', ([arr, fnVal]) => {
        const list = assertArr(arr, 'items');
        if (!isNativeFunction(fnVal) && !isBoaFunction(fnVal)) {
          throw new Error('collections.map() requires a function');
        }
        return list.map((item, idx) =>
          isNativeFunction(fnVal) ? fnVal.call([item, idx]) : invokeFn(fnVal, [item, idx])
        );
      }),
      filter: nativeFn('collections.filter', ([arr, fnVal]) => {
        const list = assertArr(arr, 'items');
        if (!isNativeFunction(fnVal) && !isBoaFunction(fnVal)) {
          throw new Error('collections.filter() requires a function');
        }
        return list.filter((item, idx) =>
          isTruthy(isNativeFunction(fnVal) ? fnVal.call([item, idx]) : invokeFn(fnVal, [item, idx]))
        );
      }),
      reduce: nativeFn('collections.reduce', ([arr, fnVal, init]) => {
        const list = assertArr(arr, 'items');
        if (!isNativeFunction(fnVal) && !isBoaFunction(fnVal)) {
          throw new Error('collections.reduce() requires a function');
        }
        let acc = init ?? null;
        for (let i = 0; i < list.length; i++) {
          acc = isNativeFunction(fnVal) ? fnVal.call([acc, list[i], i]) : invokeFn(fnVal, [acc, list[i], i]);
        }
        return acc;
      }),
      sort: nativeFn('collections.sort', ([arr]) => {
        const copy = [...assertArr(arr, 'items')];
        copy.sort((a, b) => {
          if (typeof a === 'number' && typeof b === 'number') return a - b;
          return formatBoaValue(a).localeCompare(formatBoaValue(b));
        });
        return copy;
      }),
      reverse: nativeFn('collections.reverse', ([arr]) => [...assertArr(arr, 'items')].reverse()),
      unique: nativeFn('collections.unique', ([arr]) => Array.from(new Set(assertArr(arr, 'items')))),
      includes: nativeFn('collections.includes', ([arr, target]) => assertArr(arr, 'items').includes(target)),
      zip: nativeFn('collections.zip', ([a, b]) => {
        const la = assertArr(a, 'a');
        const lb = assertArr(b, 'b');
        const len = Math.min(la.length, lb.length);
        const out: BoaValue[] = [];
        for (let i = 0; i < len; i++) out.push([la[i], lb[i]]);
        return out;
      }),
    },
    files: {
      read_text: nativeFn('files.read_text', ([p]) => safeFileHost.readText(assertStr(p, 'path'))),
      write_text: nativeFn('files.write_text', ([p, c]) => {
        safeFileHost.writeText(assertStr(p, 'path'), assertStr(c, 'content'));
        return true;
      }),
      append_text: nativeFn('files.append_text', ([p, c]) => {
        safeFileHost.appendText(assertStr(p, 'path'), assertStr(c, 'content'));
        return true;
      }),
      exists: nativeFn('files.exists', ([p]) => safeFileHost.exists(assertStr(p, 'path'))),
      list_dir: nativeFn('files.list_dir', ([p]) => safeFileHost.listDir(p !== undefined ? assertStr(p, 'path') : '')),
    },
    time: {
      now_ms: nativeFn('time.now_ms', () => Date.now()),
      now_iso: nativeFn('time.now_iso', () => new Date().toISOString()),
      format_utc: nativeFn('time.format_utc', ([ms]) => new Date(assertNum(ms, 'ms')).toISOString()),
    },
    random: {
      float: nativeFn('random.float', () => Math.random()),
      int: nativeFn('random.int', ([min, max]) => {
        const lo = Math.ceil(assertNum(min, 'min'));
        const hi = Math.floor(assertNum(max, 'max'));
        if (hi < lo) throw new Error('random.int() requires min <= max');
        return Math.floor(Math.random() * (hi - lo + 1)) + lo;
      }),
      choice: nativeFn('random.choice', ([arr]) => {
        const list = assertArr(arr, 'items');
        if (list.length === 0) throw new Error('random.choice() cannot pick from an empty list');
        return list[Math.floor(Math.random() * list.length)];
      }),
      uuid: nativeFn('random.uuid', () =>
        'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
          const r = (Math.random() * 16) | 0;
          const v = c === 'x' ? r : (r & 0x3) | 0x8;
          return v.toString(16);
        })
      ),
    },
    json: {
      parse: nativeFn('json.parse', ([s]) => JSON.parse(assertStr(s, 'text')) as BoaValue),
      stringify: nativeFn('json.stringify', ([v]) => JSON.stringify(v ?? null)),
      pretty: nativeFn('json.pretty', ([v]) => JSON.stringify(v ?? null, null, 2)),
    },
    system: {
      boa_version: nativeFn('system.boa_version', () => '0.1.0'),
      arch: nativeFn('system.arch', () => (typeof process !== 'undefined' ? process.arch : 'wasm32')),
      platform: nativeFn('system.platform', () => (typeof process !== 'undefined' ? process.platform : 'web')),
    },
    os: {
      name: nativeFn('os.name', () => (typeof process !== 'undefined' ? process.platform : 'boa-web')),
      path_sep: nativeFn('os.path_sep', () => '/'),
      eol: nativeFn('os.eol', () => '\n'),
    },
    processes: {
      runtime_limits: nativeFn('processes.runtime_limits', () => ({
        max_steps: 500000,
        timeout_ms: 3000,
        sandboxed: true,
      })),
      sandbox_policy: nativeFn('processes.sandbox_policy', () => ({
        shell_exec: false,
        project_fs_confined: true,
        network_egress: 'restricted',
      })),
    },
    networking: {
      parse_url: nativeFn('networking.parse_url', ([raw]) => {
        const parsed = new URL(assertStr(raw, 'url'));
        return {
          protocol: parsed.protocol.replace(':', ''),
          host: parsed.hostname,
          port: parsed.port || null,
          pathname: parsed.pathname,
          search: parsed.search,
        };
      }),
      build_query: nativeFn('networking.build_query', ([map]) => {
        if (!map || typeof map !== 'object' || Array.isArray(map) || 'kind' in map) {
          throw new Error('networking.build_query() requires a map');
        }
        const sp = new URLSearchParams();
        for (const [k, v] of Object.entries(map)) {
          sp.set(k, formatBoaValue(v));
        }
        return sp.toString();
      }),
      is_public_host: nativeFn('networking.is_public_host', ([h]) => {
        const host = assertStr(h, 'host').toLowerCase();
        if (
          host === 'localhost' ||
          host === '127.0.0.1' ||
          host === '0.0.0.0' ||
          host === '::1' ||
          host.startsWith('10.') ||
          host.startsWith('192.168.') ||
          host.startsWith('169.254.') ||
          /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
        ) {
          return false;
        }
        return host.length > 0 && !host.includes(' ');
      }),
    },
  };
}
