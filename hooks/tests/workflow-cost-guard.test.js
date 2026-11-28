'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { runHook, realStateSnapshot } = require('./helpers');

const HOOK = 'workflow-cost-guard.js';
const wf = (tool_input, extra) => Object.assign({ tool_name: 'Workflow', tool_input }, extra || {});
const denied = (r) => r.stdout && JSON.parse(r.stdout).hookSpecificOutput.permissionDecision === 'deny';

let before;
test.before(() => { before = realStateSnapshot(); });
test.after(() => { assert.deepStrictEqual(realStateSnapshot(), before, 'hooks state/logs changed'); });

test('agent() with no model is denied', () => {
  const r = runHook(HOOK, wf({ script: "agent('do it', { effort: 'medium', label: 'a' })" }));
  assert.strictEqual(r.code, 0);
  assert.ok(denied(r));
  assert.match(JSON.parse(r.stdout).hookSpecificOutput.permissionDecisionReason, /no model/);
});

test('agent() with no effort is denied', () => {
  const r = runHook(HOOK, wf({ script: "agent('do it', { model: 'claude-sonnet-5-5' })" }));
  assert.ok(denied(r));
  assert.match(r.stdout, /no effort/);
});

test('agent() with no options at all is denied', () => {
  assert.ok(denied(runHook(HOOK, wf({ script: "agent('do it')" }))));
});

test('agent() with model and effort is allowed, silent', () => {
  const r = runHook(HOOK, wf({ script: "agent('do it', { model: 'claude-sonnet-5-5', effort: 'medium' })" }));
  assert.strictEqual(r.code, 0);
  assert.strictEqual(r.stdout, '');
  assert.strictEqual(r.stderr, '');
});

test('effort xhigh is denied', () => {
  const r = runHook(HOOK, wf({ script: "agent('x', { model: 'claude-opus-5-5', effort: 'xhigh' })" }));
  assert.ok(denied(r));
  assert.match(r.stdout, /xhigh/);
});

test('effort max is denied', () => {
  assert.ok(denied(runHook(HOOK, wf({ script: "agent('x', { model: 'claude-opus-5-5', effort: 'max' })" }))));
});

test('shared preset spread counts as setting both', () => {
  const script = "const SONNET = { model: 'claude-sonnet-5-5', effort: 'medium' };\nagent('x', { ...SONNET, label: 'a' });";
  const r = runHook(HOOK, wf({ script }));
  assert.strictEqual(r.stdout, '');
});

test('resume with a missing field only warns, never denies', () => {
  const r = runHook(HOOK, wf({ script: "agent('x', { label: 'a' })", resumeFromRunId: 'run1' }));
  assert.strictEqual(r.code, 0);
  assert.ok(!denied(r));
  assert.match(JSON.parse(r.stdout).systemMessage, /resume allowed/);
});

test('resume still denies a banned effort', () => {
  const r = runHook(HOOK, wf({ script: "agent('x', { model: 'm', effort: 'max' })", resumeFromRunId: 'run1' }));
  assert.ok(denied(r));
});

test('agent( inside a string or a comment is ignored', () => {
  const script = "// agent('c')\n/* agent('d') */\nconst s = \"agent('e')\";\nconst t = `agent('f')`;";
  const r = runHook(HOOK, wf({ script }));
  assert.strictEqual(r.stdout, '');
});

test('non-Workflow tool is allowed', () => {
  const r = runHook(HOOK, { tool_name: 'Bash', tool_input: { command: 'ls' } });
  assert.strictEqual(r.code, 0);
  assert.strictEqual(r.stdout, '');
});

test('bad stdin JSON fails open with a stderr note', () => {
  const r = runHook(HOOK, 'not json {');
  assert.strictEqual(r.code, 0);
  assert.strictEqual(r.stdout, '');
  assert.match(r.stderr, /could not parse/);
});

test('scriptPath is read relative to cwd', () => {
  const fs = require('fs'); const path = require('path');
  const { tempDir } = require('./helpers');
  const cwd = tempDir('cwd');
  fs.writeFileSync(path.join(cwd, 'w.js'), "agent('x', {})");
  const r = runHook(HOOK, wf({ scriptPath: 'w.js' }), { cwd });
  assert.ok(denied(r));
});
