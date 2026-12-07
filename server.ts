import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  BoaReplSession,
  STDLIB_DOCS,
  checkBoaSource,
  compileBoaToBoc,
  disassembleBocBinary,
  runBoaInterpreter,
  runBoaVm,
} from './src/boa';
import {
  buildFileTree,
  collectBoaFiles,
  createProjectFileHost,
  createWorkspaceProject,
  ensureSeedWorkspace,
  listProjects,
  parseBoaToml,
  readProjectSummary,
  resolveSafeProjectDir,
  resolveSafeProjectPath,
  sanitizeProjectId,
} from './server/workspace';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Persistent BOA IDLE sessions stored in server memory
const idleSessions = new Map<string, { session: BoaReplSession; projectId: string; lastUsed: number }>();

function getOrCreateIdleSession(sessionId: string, projectId: string): BoaReplSession {
  const existing = idleSessions.get(sessionId);
  if (existing && existing.projectId === projectId) {
    existing.lastUsed = Date.now();
    return existing.session;
  }
  const projectDir = resolveSafeProjectDir(projectId);
  const session = new BoaReplSession(createProjectFileHost(projectDir));
  idleSessions.set(sessionId, { session, projectId, lastUsed: Date.now() });
  return session;
}

function detectNativeBoaCli(): { available: boolean; version: string | null } {
  try {
    const out = execFileSync('boa', ['--version'], { timeout: 1000, encoding: 'utf8' });
    return { available: true, version: out.trim() };
  } catch {
    return { available: false, version: null };
  }
}

function getGenAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  ensureSeedWorkspace();
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  // Serve extracted emblem assets and PDF course directly in both dev and prod
  const publicDir = path.resolve(process.cwd(), 'public');
  app.use(express.static(publicDir));

  const nativeCli = detectNativeBoaCli();

  // Environment & capability metadata
  app.get('/api/environment', (_req, res) => {
    res.json({
      product: 'BOA Studio',
      boaVersion: '0.1.0',
      engine: 'Boa Compiler & Stack VM v0.1',
      nativeCliAvailable: nativeCli.available,
      nativeCliVersion: nativeCli.version,
      tauriDesktopReady: true,
      sandboxedExecution: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // Standard library documentation catalog
  app.get('/api/stdlib', (_req, res) => {
    res.json({ modules: STDLIB_DOCS });
  });

  // Projects list, creation & import
  app.get('/api/projects', (_req, res) => {
    try {
      res.json({ projects: listProjects() });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/projects', (req, res) => {
    try {
      const { name, template = 'basic', description } = req.body ?? {};
      if (typeof name !== 'string' || !name.trim()) {
        res.status(400).json({ error: 'Project name is required' });
        return;
      }
      const project = createWorkspaceProject(name, template, description);
      res.status(201).json({ project });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/projects/import', (req, res) => {
    try {
      const { name, files } = req.body ?? {};
      if (typeof name !== 'string' || !name.trim() || !files || typeof files !== 'object') {
        res.status(400).json({ error: 'Project name and files map are required' });
        return;
      }
      const id = sanitizeProjectId(name);
      const projectDir = resolveSafeProjectDir(id);
      if (fs.existsSync(projectDir)) {
        res.status(400).json({ error: `Project '${id}' already exists` });
        return;
      }
      fs.mkdirSync(projectDir, { recursive: true });
      const entries = Object.entries(files as Record<string, unknown>);
      if (entries.length === 0) {
        fs.rmSync(projectDir, { recursive: true, force: true });
        res.status(400).json({ error: 'At least one file is required to import a project' });
        return;
      }
      for (const [relPath, content] of entries) {
        if (typeof content !== 'string') continue;
        const abs = resolveSafeProjectPath(projectDir, relPath);
        fs.mkdirSync(path.dirname(abs), { recursive: true });
        fs.writeFileSync(abs, content, 'utf8');
      }
      if (!fs.existsSync(path.join(projectDir, 'boa.toml'))) {
        const firstBoa = entries.find(([p]) => p.endsWith('.boa'))?.[0] ?? 'src/main.boa';
        fs.writeFileSync(
          path.join(projectDir, 'boa.toml'),
          `[package]\nname = "${name.trim()}"\nversion = "0.1.0"\nentry = "${firstBoa}"\ndescription = "Imported Boa project"\ncapabilities = ["fs.project_sandbox"]\n`,
          'utf8'
        );
      }
      const project = readProjectSummary(id);
      res.status(201).json({ project });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Project tree
  app.get('/api/projects/:id/tree', (req, res) => {
    try {
      const projectDir = resolveSafeProjectDir(req.params.id);
      if (!fs.existsSync(projectDir)) {
        res.status(404).json({ error: 'Project not found' });
        return;
      }
      const summary = readProjectSummary(req.params.id);
      const tree = buildFileTree(projectDir);
      res.json({ project: summary, tree });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Read file
  app.get('/api/projects/:id/file', (req, res) => {
    try {
      const relPath = String(req.query.path || '');
      if (!relPath) {
        res.status(400).json({ error: 'Query parameter "path" is required' });
        return;
      }
      const projectDir = resolveSafeProjectDir(req.params.id);
      const absPath = resolveSafeProjectPath(projectDir, relPath);
      if (!fs.existsSync(absPath) || fs.statSync(absPath).isDirectory()) {
        res.status(404).json({ error: 'File not found' });
        return;
      }
      if (relPath.endsWith('.boc')) {
        const bytes = new Uint8Array(fs.readFileSync(absPath));
        const disasm = disassembleBocBinary(bytes);
        res.json({
          path: relPath,
          isBinary: true,
          size: bytes.byteLength,
          content: disasm,
        });
        return;
      }
      const content = fs.readFileSync(absPath, 'utf8');
      res.json({ path: relPath, isBinary: false, content });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Write / create file
  app.put('/api/projects/:id/file', (req, res) => {
    try {
      const { path: relPath, content } = req.body ?? {};
      if (typeof relPath !== 'string' || !relPath.trim() || typeof content !== 'string') {
        res.status(400).json({ error: 'Valid "path" and "content" strings are required' });
        return;
      }
      if (relPath.endsWith('.boc')) {
        res.status(400).json({ error: 'Cannot overwrite binary .boc artifact directly; use Compile' });
        return;
      }
      const projectDir = resolveSafeProjectDir(req.params.id);
      const absPath = resolveSafeProjectPath(projectDir, relPath);
      fs.mkdirSync(path.dirname(absPath), { recursive: true });
      fs.writeFileSync(absPath, content, 'utf8');
      res.json({ ok: true, path: relPath });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Create directory
  app.post('/api/projects/:id/mkdir', (req, res) => {
    try {
      const { path: relPath } = req.body ?? {};
      if (typeof relPath !== 'string' || !relPath.trim()) {
        res.status(400).json({ error: 'Folder path is required' });
        return;
      }
      const projectDir = resolveSafeProjectDir(req.params.id);
      const absPath = resolveSafeProjectPath(projectDir, relPath);
      fs.mkdirSync(absPath, { recursive: true });
      res.json({ ok: true, path: relPath });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Rename file or folder
  app.post('/api/projects/:id/rename', (req, res) => {
    try {
      const { from, to } = req.body ?? {};
      if (typeof from !== 'string' || typeof to !== 'string' || !from.trim() || !to.trim()) {
        res.status(400).json({ error: '"from" and "to" paths are required' });
        return;
      }
      const projectDir = resolveSafeProjectDir(req.params.id);
      const absFrom = resolveSafeProjectPath(projectDir, from);
      const absTo = resolveSafeProjectPath(projectDir, to);
      if (!fs.existsSync(absFrom)) {
        res.status(404).json({ error: 'Source path does not exist' });
        return;
      }
      if (absFrom === projectDir || absTo === projectDir) {
        res.status(400).json({ error: 'Cannot rename project root' });
        return;
      }
      fs.mkdirSync(path.dirname(absTo), { recursive: true });
      fs.renameSync(absFrom, absTo);
      res.json({ ok: true, from, to });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Delete file or folder
  app.delete('/api/projects/:id/file', (req, res) => {
    try {
      const relPath = String(req.query.path || '');
      if (!relPath) {
        res.status(400).json({ error: 'Query parameter "path" is required' });
        return;
      }
      const projectDir = resolveSafeProjectDir(req.params.id);
      const absPath = resolveSafeProjectPath(projectDir, relPath);
      if (absPath === projectDir) {
        res.status(400).json({ error: 'Cannot delete project root' });
        return;
      }
      if (!fs.existsSync(absPath)) {
        res.status(404).json({ error: 'Path does not exist' });
        return;
      }
      fs.rmSync(absPath, { recursive: true, force: true });
      res.json({ ok: true, deleted: relPath });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Workspace checkpoints (Source Control snapshots)
  app.get('/api/projects/:id/snapshots', (req, res) => {
    try {
      const projectDir = resolveSafeProjectDir(req.params.id);
      const historyFile = path.join(projectDir, '.boa-snapshots.json');
      if (!fs.existsSync(historyFile)) {
        res.json({ snapshots: [] });
        return;
      }
      const parsed = JSON.parse(fs.readFileSync(historyFile, 'utf8'));
      res.json({ snapshots: Array.isArray(parsed) ? parsed : [] });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/projects/:id/snapshots', (req, res) => {
    try {
      const { message } = req.body ?? {};
      if (typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Commit message is required' });
        return;
      }
      const projectDir = resolveSafeProjectDir(req.params.id);
      const boaFiles = collectBoaFiles(projectDir);
      const snapshotFiles: Record<string, string> = {};
      for (const rel of boaFiles) {
        snapshotFiles[rel] = fs.readFileSync(resolveSafeProjectPath(projectDir, rel), 'utf8');
      }
      const tomlPath = resolveSafeProjectPath(projectDir, 'boa.toml');
      if (fs.existsSync(tomlPath)) {
        snapshotFiles['boa.toml'] = fs.readFileSync(tomlPath, 'utf8');
      }
      const historyFile = path.join(projectDir, '.boa-snapshots.json');
      const prev = fs.existsSync(historyFile) ? JSON.parse(fs.readFileSync(historyFile, 'utf8')) : [];
      const entry = {
        id: crypto.randomBytes(4).toString('hex'),
        message: message.trim(),
        createdAt: new Date().toISOString(),
        fileCount: Object.keys(snapshotFiles).length,
        files: snapshotFiles,
      };
      const next = [entry, ...(Array.isArray(prev) ? prev : [])].slice(0, 20);
      fs.writeFileSync(historyFile, JSON.stringify(next, null, 2), 'utf8');
      res.status(201).json({ snapshot: entry });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Search across project files
  app.get('/api/projects/:id/search', (req, res) => {
    try {
      const query = String(req.query.q || '').trim();
      if (!query) {
        res.json({ matches: [] });
        return;
      }
      const projectDir = resolveSafeProjectDir(req.params.id);
      const matches: Array<{ file: string; line: number; text: string }> = [];
      const qLower = query.toLowerCase();

      const walk = (dir: string, relBase = '') => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          if (entry.name.startsWith('.') || entry.name === 'build') continue;
          const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            walk(full, rel);
          } else if (!entry.name.endsWith('.boc')) {
            const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);
            lines.forEach((lineText, idx) => {
              if (lineText.toLowerCase().includes(qLower) && matches.length < 200) {
                matches.push({ file: rel, line: idx + 1, text: lineText.trim() });
              }
            });
          }
        }
      };
      walk(projectDir);
      res.json({ matches });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Boa Check
  app.post('/api/boa/check', (req, res) => {
    try {
      const { source, file = 'src/main.boa' } = req.body ?? {};
      if (typeof source !== 'string') {
        res.status(400).json({ error: 'Source string is required' });
        return;
      }
      const check = checkBoaSource(source, file);
      res.json(check);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Boa Run (Interpreter or VM)
  app.post('/api/boa/run', (req, res) => {
    try {
      const { projectId, file = 'src/main.boa', source, mode = 'interpreter' } = req.body ?? {};
      const projectDir = resolveSafeProjectDir(String(projectId || 'my-first-boa-project'));
      const fileHost = createProjectFileHost(projectDir);
      let code = typeof source === 'string' ? source : null;
      if (code === null) {
        const abs = resolveSafeProjectPath(projectDir, file);
        if (!fs.existsSync(abs)) {
          res.status(404).json({ error: `Source file '${file}' not found` });
          return;
        }
        code = fs.readFileSync(abs, 'utf8');
      }

      const result =
        mode === 'vm'
          ? runBoaVm(code, file, { fileHost, timeoutMs: 3000, maxSteps: 500_000 })
          : runBoaInterpreter(code, { file, fileHost, timeoutMs: 3000, maxSteps: 500_000 });

      res.json(result);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Boa Test Runner (runs tests/*.boa)
  app.post('/api/boa/test', (req, res) => {
    try {
      const { projectId, mode = 'interpreter' } = req.body ?? {};
      const projectDir = resolveSafeProjectDir(String(projectId || 'my-first-boa-project'));
      const fileHost = createProjectFileHost(projectDir);
      const allBoa = collectBoaFiles(projectDir).filter((f) => f.startsWith('tests/') || f.endsWith('_test.boa'));

      const started = Date.now();
      const results = allBoa.map((relFile) => {
        const code = fs.readFileSync(resolveSafeProjectPath(projectDir, relFile), 'utf8');
        const exec =
          mode === 'vm'
            ? runBoaVm(code, relFile, { fileHost, timeoutMs: 3000, maxSteps: 500_000 })
            : runBoaInterpreter(code, { file: relFile, fileHost, timeoutMs: 3000, maxSteps: 500_000 });
        return {
          file: relFile,
          ok: exec.ok,
          durationMs: exec.durationMs,
          stdout: exec.stdout,
          diagnostics: exec.diagnostics,
          stackTrace: exec.stackTrace,
        };
      });

      res.json({
        ok: results.every((r) => r.ok),
        total: results.length,
        passed: results.filter((r) => r.ok).length,
        failed: results.filter((r) => !r.ok).length,
        durationMs: Date.now() - started,
        results,
      });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Boa Compile (.boa -> .boc)
  app.post('/api/boa/compile', (req, res) => {
    try {
      const { projectId, file = 'src/main.boa', source } = req.body ?? {};
      const projectDir = resolveSafeProjectDir(String(projectId || 'my-first-boa-project'));
      let code = typeof source === 'string' ? source : null;
      if (code === null) {
        const abs = resolveSafeProjectPath(projectDir, file);
        if (!fs.existsSync(abs)) {
          res.status(404).json({ error: `Source file '${file}' not found` });
          return;
        }
        code = fs.readFileSync(abs, 'utf8');
      }

      const compiled = compileBoaToBoc(code, file);
      if (!compiled.ok || !compiled.binary || !compiled.module) {
        res.json({
          ok: false,
          diagnostics: compiled.diagnostics,
          outputPath: null,
          byteSize: 0,
          sha256: null,
          disassembly: null,
        });
        return;
      }

      const baseName = path.basename(file, '.boa');
      const relOut = `build/${baseName}.boc`;
      const absOut = resolveSafeProjectPath(projectDir, relOut);
      fs.mkdirSync(path.dirname(absOut), { recursive: true });
      fs.writeFileSync(absOut, compiled.binary);

      const sha256 = crypto.createHash('sha256').update(compiled.binary).digest('hex');
      const disassembly = disassembleBocBinary(compiled.binary);

      res.json({
        ok: true,
        diagnostics: compiled.diagnostics,
        outputPath: relOut,
        byteSize: compiled.binary.byteLength,
        sha256,
        constantCount: compiled.module.constants.length,
        functionCount: compiled.module.functions.length,
        disassembly,
      });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Boa Disassemble
  app.post('/api/boa/disassemble', (req, res) => {
    try {
      const { projectId, file = 'src/main.boa', source } = req.body ?? {};
      const projectDir = resolveSafeProjectDir(String(projectId || 'my-first-boa-project'));

      if (file.endsWith('.boc') && typeof source !== 'string') {
        const abs = resolveSafeProjectPath(projectDir, file);
        if (!fs.existsSync(abs)) {
          res.status(404).json({ error: `Bytecode file '${file}' not found` });
          return;
        }
        const bytes = new Uint8Array(fs.readFileSync(abs));
        res.json({
          ok: true,
          file,
          byteSize: bytes.byteLength,
          disassembly: disassembleBocBinary(bytes),
          diagnostics: [],
        });
        return;
      }

      let code = typeof source === 'string' ? source : null;
      if (code === null) {
        const abs = resolveSafeProjectPath(projectDir, file);
        code = fs.readFileSync(abs, 'utf8');
      }
      const compiled = compileBoaToBoc(code, file);
      if (!compiled.ok || !compiled.binary) {
        res.json({
          ok: false,
          file,
          byteSize: 0,
          disassembly: null,
          diagnostics: compiled.diagnostics,
        });
        return;
      }

      res.json({
        ok: true,
        file,
        byteSize: compiled.binary.byteLength,
        disassembly: disassembleBocBinary(compiled.binary),
        diagnostics: compiled.diagnostics,
      });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Boa Build
  app.post('/api/boa/build', (req, res) => {
    try {
      const { projectId } = req.body ?? {};
      const projectDir = resolveSafeProjectDir(String(projectId || 'my-first-boa-project'));
      const tomlPath = resolveSafeProjectPath(projectDir, 'boa.toml');
      const manifest = fs.existsSync(tomlPath)
        ? parseBoaToml(fs.readFileSync(tomlPath, 'utf8'))
        : { name: projectId, version: '0.1.0', entry: 'src/main.boa', description: '', capabilities: [] };

      const started = Date.now();
      const boaFiles = collectBoaFiles(projectDir);
      const allDiagnostics = [];
      const compiledArtifacts: Array<{ source: string; output: string; bytes: number }> = [];

      for (const relFile of boaFiles) {
        const content = fs.readFileSync(resolveSafeProjectPath(projectDir, relFile), 'utf8');
        const chk = checkBoaSource(content, relFile);
        allDiagnostics.push(...chk.diagnostics);
      }

      const hasErrors = allDiagnostics.some((d) => d.severity === 'error');
      let entryDisassembly: string | null = null;

      if (!hasErrors) {
        const entryAbs = resolveSafeProjectPath(projectDir, manifest.entry);
        if (!fs.existsSync(entryAbs)) {
          res.status(400).json({ error: `Entrypoint '${manifest.entry}' specified in boa.toml does not exist` });
          return;
        }
        const entryCode = fs.readFileSync(entryAbs, 'utf8');
        const compiled = compileBoaToBoc(entryCode, manifest.entry);
        if (compiled.ok && compiled.binary) {
          const outName = `${manifest.name.toLowerCase().replace(/[^a-z0-9_-]+/g, '-') || 'app'}.boc`;
          const relOut = `build/${outName}`;
          const absOut = resolveSafeProjectPath(projectDir, relOut);
          fs.mkdirSync(path.dirname(absOut), { recursive: true });
          fs.writeFileSync(absOut, compiled.binary);
          compiledArtifacts.push({
            source: manifest.entry,
            output: relOut,
            bytes: compiled.binary.byteLength,
          });
          entryDisassembly = disassembleBocBinary(compiled.binary);
        }
      }

      res.json({
        ok: !hasErrors,
        projectName: manifest.name,
        version: manifest.version,
        entry: manifest.entry,
        filesChecked: boaFiles.length,
        artifacts: compiledArtifacts,
        diagnostics: allDiagnostics,
        disassembly: entryDisassembly,
        durationMs: Date.now() - started,
      });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // BOA IDLE Interactive Shell
  app.post('/api/idle/eval', (req, res) => {
    try {
      const { sessionId = 'default', projectId = 'my-first-boa-project', code } = req.body ?? {};
      if (typeof code !== 'string') {
        res.status(400).json({ error: 'Code input is required' });
        return;
      }
      const session = getOrCreateIdleSession(String(sessionId), String(projectId));
      const result = session.eval(code);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/idle/reset', (req, res) => {
    try {
      const { sessionId = 'default', projectId = 'my-first-boa-project' } = req.body ?? {};
      const session = getOrCreateIdleSession(String(sessionId), String(projectId));
      session.reset();
      res.json({ ok: true, variables: [] });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Server-side Multi-Turn Gemini Assistant (Free-tier compatible: gemini-4-hydrogen & gemini-3.1-flash-lite)
  app.post('/api/ai/chat', async (req, res) => {
    try {
      const {
        messages,
        model = 'gemini-4-hydrogen',
        role = 'architect',
        activeFileContext,
      } = req.body ?? {};

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Conversation messages are required' });
        return;
      }

      const allowedModels = new Set(['gemini-4-hydrogen', 'gemini-3.1-flash-lite']);
      const selectedModel = allowedModels.has(String(model)) ? String(model) : 'gemini-4-hydrogen';

      const roleInstructions: Record<string, string> = {
        architect:
          'You are the Boa Language & IDE Architect inside BOA Studio. Help developers write valid Boa v0.1 code (`let`, `const`, `fn`, `return`, `if`/`else`, `for ... in`, `while`, `import`, `true`, `false`, `null`), explain compiler/VM diagnostics, and design modular `.boa` projects.',
        debugger:
          'You are the Boa Compiler & VM Debugger inside BOA Studio. Diagnose lexer, parser, semantic (`E0201–E0207`), and VM runtime errors, explain `.boc` bytecode disassemblies, and provide minimal corrected Boa code.',
        tutor:
          'You are the Boa Programming Tutor inside BOA Studio. Teach Boa step by step with clear explanations, practical `.boa` examples, and exercises grounded in Boa v0.1 syntax and its 11 stdlib modules.',
      };

      const systemInstruction = [
        roleInstructions[String(role)] ?? roleInstructions.architect,
        'Strict language facts: Boa v0.1 uses `let`, `const`, `fn name(args):`, `for x in list:`, `while cond:`, `import math/strings/collections/files/time/random/json/system/os/processes/networking`, and `print(...)` / `assert(...)`. Never invent Python-only syntax like `def`, `class`, `elif`, or `None`. Keep code examples fenced in ```boa blocks.',
        activeFileContext
          ? `Active Editor Context (${activeFileContext.path}):\n\`\`\`boa\n${String(activeFileContext.content).slice(0, 6000)}\n\`\`\``
          : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const ai = getGenAiClient();

      const history = messages.slice(0, -1).map((m: { role: string; text: string }) => ({
        role: m.role === 'model' ? 'model' : 'user',
        parts: [{ text: String(m.text ?? '') }],
      }));
      const latest = messages[messages.length - 1];

      const chat = ai.chats.create({
        model: selectedModel,
        history,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel:
              selectedModel === 'gemini-3.1-flash-lite'
                ? ThinkingLevel.MINIMAL
                : ThinkingLevel.HIGH,
          },
        },
      });

      const response = await chat.sendMessage({ message: String(latest?.text ?? '') });
      res.json({
        ok: true,
        model: selectedModel,
        text: response.text ?? '',
      });
    } catch (err) {
      const msg = (err as Error).message || 'Gemini request failed';
      res.status(502).json({ ok: false, error: msg });
    }
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BOA Studio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start BOA Studio server:', err);
  process.exit(1);
});
