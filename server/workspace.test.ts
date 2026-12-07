import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  WORKSPACES_ROOT,
  parseBoaToml,
  resolveSafeProjectDir,
  resolveSafeProjectPath,
  sanitizeProjectId,
} from './workspace';

test('workspace path confinement blocks directory traversal attempts', () => {
  const projDir = resolveSafeProjectDir('my-first-boa-project');
  assert.equal(projDir, path.join(WORKSPACES_ROOT, 'my-first-boa-project'));

  const valid = resolveSafeProjectPath(projDir, 'src/main.boa');
  assert.equal(valid, path.join(projDir, 'src', 'main.boa'));

  assert.throws(() => resolveSafeProjectPath(projDir, '../../etc/passwd'));
  assert.throws(() => resolveSafeProjectPath(projDir, '../other-project/boa.toml'));
  assert.throws(() => resolveSafeProjectDir('../escape'));
  assert.throws(() => resolveSafeProjectPath(projDir, 'bad\0file.boa'));
});

test('sanitizeProjectId normalizes project folder names safely', () => {
  assert.equal(sanitizeProjectId('My First Boa App!'), 'my-first-boa-app');
  assert.throws(() => sanitizeProjectId('   '));
});

test('parseBoaToml extracts package name, version, entry, and capabilities', () => {
  const manifest = parseBoaToml(`
[package]
name = "sensor-node"
version = "0.2.1"
entry = "src/app.boa"
capabilities = ["fs.project_sandbox", "clock.read"]
`);
  assert.equal(manifest.name, 'sensor-node');
  assert.equal(manifest.version, '0.2.1');
  assert.equal(manifest.entry, 'src/app.boa');
  assert.deepEqual(manifest.capabilities, ['fs.project_sandbox', 'clock.read']);
});
