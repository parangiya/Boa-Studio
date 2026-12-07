import fs from 'node:fs';
import path from 'node:path';
import type { FileHost } from '../src/boa';

export interface ProjectSummary {
  id: string;
  name: string;
  version: string;
  entry: string;
  description: string;
  updatedAt: string;
}

export interface FileTreeNode {
  name: string;
  path: string;
  type: 'file' | 'dir';
  size?: number;
  children?: FileTreeNode[];
}

export const WORKSPACES_ROOT = path.resolve(process.cwd(), 'boa-workspaces');

export function sanitizeProjectId(id: string): string {
  const cleaned = id.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  if (!cleaned || !/^[a-z0-9_-]{1,64}$/.test(cleaned)) {
    throw new Error('Invalid project identifier');
  }
  return cleaned;
}

export function resolveSafeProjectDir(projectId: string): string {
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(projectId)) {
    throw new Error('Invalid project identifier');
  }
  const resolved = path.resolve(WORKSPACES_ROOT, projectId);
  if (!resolved.startsWith(WORKSPACES_ROOT + path.sep)) {
    throw new Error('Access denied: path outside workspaces root');
  }
  return resolved;
}

export function resolveSafeProjectPath(projectDir: string, relPath: string): string {
  if (relPath.includes('\0')) {
    throw new Error('Invalid null byte in path');
  }
  const normalizedRel = relPath.replace(/\\/g, '/').replace(/^\/+/, '');
  const resolved = path.resolve(projectDir, normalizedRel);
  if (resolved !== projectDir && !resolved.startsWith(projectDir + path.sep)) {
    throw new Error('Access denied: path traversal blocked');
  }
  return resolved;
}

export function parseBoaToml(raw: string): {
  name: string;
  version: string;
  entry: string;
  description: string;
  capabilities: string[];
} {
  const result = {
    name: 'boa-project',
    version: '0.1.0',
    entry: 'src/main.boa',
    description: 'Boa v0.1 project',
    capabilities: ['fs.project_sandbox'] as string[],
  };
  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith('[')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key === 'name') result.name = val;
    else if (key === 'version') result.version = val;
    else if (key === 'entry') result.entry = val;
    else if (key === 'description') result.description = val;
    else if (key === 'capabilities' && val.startsWith('[') && val.endsWith(']')) {
      result.capabilities = val
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean);
    }
  }
  return result;
}

export function createProjectFileHost(projectDir: string): FileHost {
  return {
    readText: (relPath: string) => {
      const target = resolveSafeProjectPath(projectDir, relPath);
      return fs.readFileSync(target, 'utf8');
    },
    writeText: (relPath: string, content: string) => {
      const target = resolveSafeProjectPath(projectDir, relPath);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, content, 'utf8');
    },
    appendText: (relPath: string, content: string) => {
      const target = resolveSafeProjectPath(projectDir, relPath);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.appendFileSync(target, content, 'utf8');
    },
    exists: (relPath: string) => {
      try {
        const target = resolveSafeProjectPath(projectDir, relPath);
        return fs.existsSync(target);
      } catch {
        return false;
      }
    },
    listDir: (relPath: string) => {
      const target = resolveSafeProjectPath(projectDir, relPath || '.');
      if (!fs.existsSync(target)) return [];
      return fs.readdirSync(target);
    },
    makeDir: (relPath: string) => {
      const target = resolveSafeProjectPath(projectDir, relPath);
      fs.mkdirSync(target, { recursive: true });
    },
    remove: (relPath: string) => {
      const target = resolveSafeProjectPath(projectDir, relPath);
      if (target === projectDir) throw new Error('Cannot delete project root');
      if (!fs.existsSync(target)) return false;
      fs.rmSync(target, { recursive: true, force: true });
      return true;
    },
  };
}

const TEMPLATES: Record<string, { description: string; main: string; extraFiles?: Record<string, string> }> = {
  basic: {
    description: 'Starter Boa v0.1 application with functions, loops, and stdlib usage.',
    main: `# Welcome to BOA Studio
import math
import strings

const APP_NAME = "Boa Starter"

fn greet(target):
    return "Hello, " + strings.upper(target) + "!"

fn hypotenuse(a, b):
    return math.sqrt(a * a + b * b)

print(greet("Boa"))
print("3-4-5 triangle hypotenuse: " + str(hypotenuse(3, 4)))

let nums = [2, 4, 6, 8]
let total = 0
for n in nums:
    total += n

print("Sum of nums: " + str(total))
`,
  },
  algorithms: {
    description: 'Recursive Fibonacci, factorial, and collection pipelines in Boa.',
    main: `# Algorithms Template
import collections

fn fib(n):
    if n <= 1:
        return n
    return fib(n - 1) + fib(n - 2)

fn factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)

let seq = []
for i in range(0, 10):
    push(seq, fib(i))

print("Fibonacci(0..9): " + str(seq))
print("Factorial(7): " + str(factorial(7)))

let evens = collections.filter(seq, fn(x): return x % 2 == 0)
print("Even Fibonacci numbers: " + str(evens))
`,
  },
  'stdlib-demo': {
    description: 'Demonstrates math, json, time, random, and sandboxed file operations.',
    main: `# Boa Standard Library Showcase
import json
import time
import random
import files

let payload = {
    project: "stdlib-demo",
    timestamp: time.now_iso(),
    dice_roll: random.int(1, 6)
}

let encoded = json.pretty(payload)
print("Generated JSON payload:")
print(encoded)

files.write_text("build/last_run.json", encoded)
print("Saved build/last_run.json -> exists=" + str(files.exists("build/last_run.json")))
`,
  },
};

export function createWorkspaceProject(
  name: string,
  templateId = 'basic',
  description?: string
): ProjectSummary {
  fs.mkdirSync(WORKSPACES_ROOT, { recursive: true });
  const id = sanitizeProjectId(name);
  const projectDir = resolveSafeProjectDir(id);
  if (fs.existsSync(projectDir)) {
    throw new Error(`Project '${id}' already exists`);
  }

  const tpl = TEMPLATES[templateId] ?? TEMPLATES.basic;
  const desc = (description ?? tpl.description).trim();

  fs.mkdirSync(path.join(projectDir, 'src'), { recursive: true });
  fs.mkdirSync(path.join(projectDir, 'examples'), { recursive: true });
  fs.mkdirSync(path.join(projectDir, 'tests'), { recursive: true });
  fs.mkdirSync(path.join(projectDir, 'build'), { recursive: true });

  const toml = `# Boa Project Manifest
[package]
name = "${name.trim()}"
version = "0.1.0"
entry = "src/main.boa"
description = "${desc.replace(/"/g, '\\"')}"
capabilities = ["fs.project_sandbox"]
`;

  fs.writeFileSync(path.join(projectDir, 'boa.toml'), toml, 'utf8');
  fs.writeFileSync(path.join(projectDir, 'src/main.boa'), tpl.main, 'utf8');
  fs.writeFileSync(
    path.join(projectDir, 'examples/fibonacci.boa'),
    `# Fibonacci benchmark in Boa
fn fib(n):
    if n <= 1:
        return n
    return fib(n - 1) + fib(n - 2)

for k in range(0, 11):
    print("fib(" + str(k) + ") = " + str(fib(k)))
`,
    'utf8'
  );
  fs.writeFileSync(
    path.join(projectDir, 'examples/stdlib_showcase.boa'),
    `# Exploring Boa Standard Library
import math
import strings
import json

let data = {
    language: strings.upper("boa"),
    pi_approx: math.round(math.PI * 100) / 100
}
print(json.pretty(data))
`,
    'utf8'
  );
  fs.writeFileSync(
    path.join(projectDir, 'tests/math_test.boa'),
    `# Unit assertions in Boa
import math

assert(math.sqrt(81) == 9, "sqrt(81) must equal 9")
assert(math.clamp(150, 0, 100) == 100, "clamp upper bound")
print("All assertions passed.")
`,
    'utf8'
  );

  return readProjectSummary(id);
}

export function ensureSeedWorkspace() {
  fs.mkdirSync(WORKSPACES_ROOT, { recursive: true });
  const entries = fs.readdirSync(WORKSPACES_ROOT);
  if (entries.length === 0) {
    createProjectSafe('my-first-boa-project', 'basic', 'Official starter workspace for BOA Studio v0.1');
  }
}

function createProjectSafe(name: string, templateId: string, description: string) {
  try {
    createWorkspaceProject(name, templateId, description);
  } catch {
    // already exists
  }
}

export function readProjectSummary(projectId: string): ProjectSummary {
  const projectDir = resolveSafeProjectDir(projectId);
  const tomlPath = path.join(projectDir, 'boa.toml');
  const stats = fs.statSync(projectDir);
  if (fs.existsSync(tomlPath)) {
    const parsed = parseBoaToml(fs.readFileSync(tomlPath, 'utf8'));
    return {
      id: projectId,
      name: parsed.name || projectId,
      version: parsed.version,
      entry: parsed.entry,
      description: parsed.description,
      updatedAt: stats.mtime.toISOString(),
    };
  }
  return {
    id: projectId,
    name: projectId,
    version: '0.1.0',
    entry: 'src/main.boa',
    description: 'Boa project',
    updatedAt: stats.mtime.toISOString(),
  };
}

export function listProjects(): ProjectSummary[] {
  ensureSeedWorkspace();
  const entries = fs.readdirSync(WORKSPACES_ROOT, { withFileTypes: true });
  const projects: ProjectSummary[] = [];
  for (const e of entries) {
    if (e.isDirectory()) {
      try {
        projects.push(readProjectSummary(e.name));
      } catch {
        // skip invalid folders
      }
    }
  }
  return projects.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function buildFileTree(projectDir: string, relBase = ''): FileTreeNode[] {
  const absDir = resolveSafeProjectPath(projectDir, relBase || '.');
  const entries = fs.readdirSync(absDir, { withFileTypes: true });
  const nodes: FileTreeNode[] = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const relPath = relBase ? `${relBase}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      nodes.push({
        name: entry.name,
        path: relPath,
        type: 'dir',
        children: buildFileTree(projectDir, relPath),
      });
    } else {
      const st = fs.statSync(path.join(absDir, entry.name));
      nodes.push({
        name: entry.name,
        path: relPath,
        type: 'file',
        size: st.size,
      });
    }
  }
  return nodes.sort((a, b) => {
    if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

export function collectBoaFiles(projectDir: string, relBase = ''): string[] {
  const absDir = resolveSafeProjectPath(projectDir, relBase || '.');
  const entries = fs.readdirSync(absDir, { withFileTypes: true });
  let files: string[] = [];
  for (const e of entries) {
    if (e.name.startsWith('.') || e.name === 'build') continue;
    const rel = relBase ? `${relBase}/${e.name}` : e.name;
    if (e.isDirectory()) {
      files = files.concat(collectBoaFiles(projectDir, rel));
    } else if (e.name.endsWith('.boa')) {
      files.push(rel);
    }
  }
  return files;
}
