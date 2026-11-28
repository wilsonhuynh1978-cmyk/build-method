'use strict';
// Shared helpers for the hook front-door tests. Paths are relative to this file, so the tests also
// pass when the hooks folder is copied elsewhere.
const { spawnSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { after } = require('node:test');

const HOOKS_DIR = path.resolve(__dirname, '..');

const madeTempDirs = [];

function tempDir(prefix) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'hooktest-' + prefix + '-'));
  madeTempDirs.push(d);
  return d;
}

// Removes every hooktest-* folder this test process made (runs once, after the last test of the file).
after(() => {
  for (const d of madeTempDirs) fs.rmSync(d, { recursive: true, force: true });
});

// Lists every file under dir with its sha1 (empty list when the folder is missing).
function listing(dir) {
  const out = [];
  const walk = (d) => {
    let names;
    try { names = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
    for (const n of names) {
      const p = path.join(d, n.name);
      if (n.isDirectory()) walk(p);
      else out.push(p + ' ' + crypto.createHash('sha1').update(fs.readFileSync(p)).digest('hex'));
    }
  };
  walk(dir);
  return out.sort();
}

function realStateSnapshot() {
  return { state: listing(path.join(HOOKS_DIR, 'state')), logs: listing(path.join(HOOKS_DIR, 'logs')) };
}

// Runs node <hook> with stdin (object is JSON-stringified, string is sent raw).
// extraEnv adds to a clean environment whose HOME and USERPROFILE point at a temp folder.
function runHook(hook, stdin, opts = {}) {
  const home = opts.home || tempDir('home');
  const cwd = opts.cwd || tempDir('cwd');
  const env = Object.assign({}, process.env, { HOME: home, USERPROFILE: home }, opts.env || {});
  delete env.ANTHROPIC_DEFAULT_SONNET_MODEL;
  if (opts.env && opts.env.ANTHROPIC_DEFAULT_SONNET_MODEL) env.ANTHROPIC_DEFAULT_SONNET_MODEL = opts.env.ANTHROPIC_DEFAULT_SONNET_MODEL;
  const r = spawnSync(process.execPath, [path.join(HOOKS_DIR, hook)], {
    input: typeof stdin === 'string' ? stdin : JSON.stringify(stdin),
    cwd, env, encoding: 'utf8', timeout: 20000,
  });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr, home, cwd };
}

module.exports = { HOOKS_DIR, tempDir, listing, realStateSnapshot, runHook };
