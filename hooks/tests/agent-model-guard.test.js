'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { runHook, tempDir, realStateSnapshot } = require('./helpers');

const HOOK = 'agent-model-guard.js';
const agent = (tool_input, extra) => Object.assign({ tool_name: 'Agent', tool_input }, extra || {});
const warning = (r) => JSON.parse(r.stdout).systemMessage;

let before;
test.before(() => { before = realStateSnapshot(); });
test.after(() => { assert.deepStrictEqual(realStateSnapshot(), before, 'hooks state/logs changed'); });

function agentsCwd(name, frontmatter) {
  const cwd = tempDir('cwd');
  fs.mkdirSync(path.join(cwd, '.claude', 'agents'), { recursive: true });
  fs.writeFileSync(path.join(cwd, '.claude', 'agents', name + '.md'), '---\n' + frontmatter + '\n---\nbody\n');
  return cwd;
}

test('no model and unknown type warns, exit 0', () => {
  const r = runHook(HOOK, agent({ subagent_type: 'mystery', prompt: 'x' }));
  assert.strictEqual(r.code, 0);
  assert.match(warning(r), /agent-model-guard: .*sets no model/);
});

test('no model and no type warns about the default type', () => {
  assert.match(warning(runHook(HOOK, agent({ prompt: 'x' }))), /default agent type/);
});

test('explicit model is silent', () => {
  const r = runHook(HOOK, agent({ model: 'opus', prompt: 'x' }));
  assert.strictEqual(r.stdout, '');
});

test('type whose definition names a model is silent', () => {
  const cwd = agentsCwd('fixture-builder', 'name: fixture-builder\nmodel: claude-sonnet-5-5');
  const r = runHook(HOOK, agent({ subagent_type: 'fixture-builder' }, { cwd }), { cwd });
  assert.strictEqual(r.stdout, '');
});

test('type whose definition says model: inherit still warns', () => {
  const cwd = agentsCwd('inh', 'name: inh\nmodel: inherit');
  assert.match(warning(runHook(HOOK, agent({ subagent_type: 'inh' }, { cwd }), { cwd })), /names none/);
});

test('user-level agents folder (temp HOME) is searched', () => {
  const home = tempDir('home');
  fs.mkdirSync(path.join(home, '.claude', 'agents'), { recursive: true });
  fs.writeFileSync(path.join(home, '.claude', 'agents', 'u.md'), '---\nname: u\nmodel: opus\n---\n');
  assert.strictEqual(runHook(HOOK, agent({ subagent_type: 'u' }), { home }).stdout, '');
});

test('effort max warns even with a model', () => {
  const r = runHook(HOOK, agent({ model: 'opus', effort: 'max' }));
  assert.match(warning(r), /effort "max"/);
  assert.strictEqual(r.code, 0);
});

test('effort xhigh warns', () => {
  assert.match(warning(runHook(HOOK, agent({ model: 'opus', effort: 'xhigh' }))), /xhigh/);
});

test('fork with no model is silent', () => {
  assert.strictEqual(runHook(HOOK, agent({ subagent_type: 'fork' })).stdout, '');
});

test('model "sonnet" with a broken alias override warns', () => {
  const r = runHook(HOOK, agent({ model: 'sonnet' }), { env: { ANTHROPIC_DEFAULT_SONNET_MODEL: 'other-model-x' } });
  assert.match(warning(r), /will fail/);
});

test('Task tool is checked like Agent', () => {
  assert.match(warning(runHook(HOOK, { tool_name: 'Task', tool_input: { prompt: 'x' } })), /sets no model/);
});

test('other tools are silent', () => {
  const r = runHook(HOOK, { tool_name: 'Bash', tool_input: { command: 'ls' } });
  assert.strictEqual(r.code, 0);
  assert.strictEqual(r.stdout, '');
});

test('garbage stdin exits 0 silently', () => {
  const r = runHook(HOOK, '%%% not json');
  assert.strictEqual(r.code, 0);
  assert.strictEqual(r.stdout, '');
  assert.strictEqual(r.stderr, '');
});
