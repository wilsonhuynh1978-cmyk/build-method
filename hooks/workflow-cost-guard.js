#!/usr/bin/env node
// PreToolUse hook for the Workflow tool (approved by the owner).
// Blocks a workflow if any agent() call doesn't set both `model` and `effort`, or sets effort to
// 'xhigh' or 'max'. Unset fields inherit the chat's Opus + xhigh. That inheritance can quietly use half
// of a weekly usage allowance.
// On a resume (resumeFromRunId) missing fields only warn, since changing opts throws away the cache.
// Fails open: an internal error allows the call and prints a warning on stderr.
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');

const BANNED_EFFORT = new Set(['xhigh', 'max']);
const OPEN = '([{';
const CLOSE = ')]}';

function finish(decision, note) {
  if (decision === 'deny') {
    process.stdout.write(JSON.stringify({
      hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: note },
    }));
  } else if (note) {
    process.stderr.write('workflow-cost-guard: ' + note + '\n');
  }
  process.exit(0);
}

// The Workflow tool runs scriptPath first, then script, then a saved workflow by name.
function loadSource(input) {
  const ti = input.tool_input || {};
  const cwd = input.cwd || process.cwd();
  if (typeof ti.scriptPath === 'string' && ti.scriptPath) {
    const p = path.resolve(cwd, ti.scriptPath);
    return { src: fs.readFileSync(p, 'utf8'), from: p };
  }
  if (typeof ti.script === 'string' && ti.script.trim()) return { src: ti.script, from: 'inline script' };
  if (typeof ti.name === 'string' && ti.name) {
    for (const dir of [path.join(cwd, '.claude', 'workflows'), path.join(os.homedir(), '.claude', 'workflows')]) {
      for (const ext of ['.js', '.mjs']) {
        const p = path.join(dir, ti.name + ext);
        if (fs.existsSync(p)) return { src: fs.readFileSync(p, 'utf8'), from: p };
      }
    }
    return { src: null, note: `saved workflow "${ti.name}" not found on disk, so it was not checked` };
  }
  return { src: null };
}

// Returns src with the insides of comments and strings blanked out. Length and newlines are kept,
// so offsets still line up and brackets or "agent(" inside prompts are ignored. Quote characters
// and template ${...} code are kept.
function mask(src) {
  const out = src.split('');
  const n = src.length;
  const blank = (i) => { if (i < n && out[i] !== '\n' && out[i] !== '\r') out[i] = ' '; };
  const tmplStack = [];
  let brace = 0;
  let i = 0;
  const tmpl = (j) => {
    while (j < n) {
      if (src[j] === '\\') { blank(j++); blank(j++); continue; }
      if (src[j] === '`') return j + 1;
      if (src[j] === '$' && src[j + 1] === '{') { tmplStack.push(brace); return j + 2; }
      blank(j++);
    }
    return j;
  };
  while (i < n) {
    const c = src[i];
    const d = src[i + 1];
    if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') blank(i++); continue; }
    if (c === '/' && d === '*') {
      const e = src.indexOf('*/', i + 2);
      const end = e < 0 ? n : e + 2;
      while (i < end) blank(i++);
      continue;
    }
    if (c === '"' || c === "'") {
      i++;
      while (i < n && src[i] !== c && src[i] !== '\n') { if (src[i] === '\\') blank(i++); blank(i++); }
      i++;
      continue;
    }
    if (c === '`') { i = tmpl(i + 1); continue; }
    if (c === '{') brace++;
    if (c === '}') {
      if (tmplStack.length && tmplStack[tmplStack.length - 1] === brace) { tmplStack.pop(); i = tmpl(i + 1); continue; }
      brace--;
    }
    i++;
  }
  return out.join('');
}

// Index of the bracket that closes the one opened just before i, or -1.
function matchClose(m, i) {
  let depth = 0;
  for (let j = i; j < m.length; j++) {
    if (OPEN.includes(m[j])) depth++;
    else if (CLOSE.includes(m[j])) { if (depth === 0) return j; depth--; }
  }
  return -1;
}

function splitTop(m, s, e) {
  const parts = [];
  let depth = 0;
  let from = s;
  for (let j = s; j < e; j++) {
    if (OPEN.includes(m[j])) depth++;
    else if (CLOSE.includes(m[j])) depth--;
    else if (m[j] === ',' && depth === 0) { parts.push([from, j]); from = j + 1; }
  }
  parts.push([from, e]);
  return parts;
}

function trimSpan(m, s, e) {
  while (s < e && /\s/.test(m[s])) s++;
  while (e > s && /\s/.test(m[e - 1])) e--;
  return [s, e];
}

const esc = (s) => s.replace(/[$]/g, '\\$');

// Works out which keys an agent() options expression sets: object literals, spreads, consts
// (`const SONNET = {...}`) and preset factories (`const sonnet = (label) => ({...})`).
function makeResolver(src, m) {
  const show = (s, e) => src.slice(s, e).replace(/\s+/g, ' ').slice(0, 60);

  function defRhs(name) {
    const re = new RegExp('(?:^|[^\\w$.])(?:const|let|var)\\s+' + esc(name) + '\\s*=(?![=>])');
    const hit = re.exec(m);
    if (!hit) return null;
    let j = hit.index + hit[0].length;
    while (j < m.length && /\s/.test(m[j])) j++;
    const s = j;
    let depth = 0;
    for (; j < m.length; j++) {
      const c = m[j];
      if (OPEN.includes(c)) depth++;
      else if (CLOSE.includes(c)) { if (depth === 0) break; depth--; }
      else if (depth === 0 && (c === ';' || c === ',')) break;
      else if (depth === 0 && c === '\n') {
        const prev = m.slice(s, j).trimEnd().slice(-1);
        const next = (/\S/.exec(m.slice(j, j + 200)) || [''])[0];
        if (!/[=>(,?:&|+\-*/]/.test(prev) && !/[.?:&|+\-*/=]/.test(next)) break;
      }
    }
    return trimSpan(m, s, j);
  }

  function returnedObject(s, e) {
    const re = /(?:^|[^\w$.])return\s*\(?\s*\{/g;
    re.lastIndex = Math.max(0, s - 1);
    const hit = re.exec(m);
    if (!hit || hit.index >= e) return null;
    const b = hit.index + hit[0].length - 1;
    return [b, matchClose(m, b + 1) + 1];
  }

  function factoryObject(name) {
    const fn = new RegExp('(?:^|[^\\w$.])function\\s*\\*?\\s*' + esc(name) + '\\s*\\(').exec(m);
    if (fn) {
      const pClose = matchClose(m, fn.index + fn[0].length);
      let b = pClose + 1;
      while (/\s/.test(m[b])) b++;
      if (m[b] !== '{') return null;
      return returnedObject(b, matchClose(m, b + 1) + 1);
    }
    const rhs = defRhs(name);
    if (!rhs) return null;
    const arrow = /^(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>\s*/.exec(m.slice(rhs[0], rhs[1]));
    if (!arrow) return null;
    let b = rhs[0] + arrow[0].length;
    if (m[b] === '(') { b++; while (/\s/.test(m[b])) b++; if (m[b] === '{') return [b, matchClose(m, b + 1) + 1]; return null; }
    if (m[b] === '{') return returnedObject(b, matchClose(m, b + 1) + 1);
    return null;
  }

  function parseObject(s, e, depth) {
    const out = { keys: new Map(), unknown: [] };
    for (const part of splitTop(m, s + 1, e - 1)) {
      const [ps, pe] = trimSpan(m, part[0], part[1]);
      if (ps >= pe) continue;
      if (m.startsWith('...', ps)) {
        const r = resolve(ps + 3, pe, depth + 1);
        for (const [k, v] of r.keys) out.keys.set(k, v);
        out.unknown.push(...r.unknown);
        continue;
      }
      let key;
      let k = ps;
      if (m[k] === '"' || m[k] === "'") {
        const close = m.indexOf(m[k], k + 1);
        key = src.slice(k + 1, close);
        k = close + 1;
      } else {
        const id = /^[A-Za-z_$][\w$]*/.exec(m.slice(k, pe));
        if (!id) continue;
        key = id[0];
        k += key.length;
      }
      while (k < pe && /\s/.test(m[k])) k++;
      if (k >= pe) out.keys.set(key, [ps, pe]);
      else if (m[k] === ':') out.keys.set(key, trimSpan(m, k + 1, pe));
    }
    return out;
  }

  function resolve(s, e, depth) {
    [s, e] = trimSpan(m, s, e);
    const out = { keys: new Map(), unknown: [] };
    if (s >= e) return out;
    if (depth > 6) { out.unknown.push(show(s, e)); return out; }
    const t = m.slice(s, e);
    if (m[s] === '{' && matchClose(m, s + 1) === e - 1) return parseObject(s, e, depth);
    if (m[s] === '(' && matchClose(m, s + 1) === e - 1) return resolve(s + 1, e - 1, depth + 1);
    if (/^[A-Za-z_$][\w$]*$/.test(t)) {
      const rhs = defRhs(t);
      if (rhs) return resolve(rhs[0], rhs[1], depth + 1);
    } else {
      const call = /^([A-Za-z_$][\w$]*)\s*\(/.exec(t);
      if (call && matchClose(m, s + call[0].length) === e - 1) {
        const obj = factoryObject(call[1]);
        if (obj) return resolve(obj[0], obj[1], depth + 1);
      }
    }
    out.unknown.push(show(s, e));
    return out;
  }

  function literalValue(span, depth = 0) {
    const [s, e] = trimSpan(m, span[0], span[1]);
    const t = src.slice(s, e);
    const q = /^(['"`])([^'"`]*)\1$/.exec(t);
    if (q) return q[2];
    if (/^[A-Za-z_$][\w$]*$/.test(t) && depth < 4) {
      const rhs = defRhs(t);
      if (rhs) return literalValue(rhs, depth + 1);
    }
    return null;
  }

  return { resolve, literalValue };
}

function check(src) {
  const m = mask(src);
  const R = makeResolver(src, m);
  const problems = [];
  let calls = 0;
  const re = /(^|[^\w$.])agent\s*\(/g;
  let hit;
  while ((hit = re.exec(m))) {
    const open = hit.index + hit[0].length - 1;
    if (/function\s*\*?\s*$/.test(m.slice(Math.max(0, hit.index - 12), hit.index + hit[1].length))) continue;
    const close = matchClose(m, open + 1);
    if (close < 0) continue;
    calls++;
    const args = splitTop(m, open + 1, close).map(([a, b]) => trimSpan(m, a, b)).filter(([a, b]) => a < b);
    const r = args.length >= 2 ? R.resolve(args[1][0], args[1][1], 0) : { keys: new Map(), unknown: [] };
    const label = r.keys.has('label') ? R.literalValue(r.keys.get('label')) : null;
    const where = `line ${src.slice(0, open).split('\n').length}` + (label ? ` (label "${label}")` : '');
    const miss = ['model', 'effort'].filter((k) => !r.keys.has(k));
    if (miss.length) {
      let why = args.length < 2 ? 'no options, so no model or effort' : 'no ' + miss.join(' and no ');
      if (r.unknown.length) why += '; could not read ' + r.unknown.map((u) => '`' + u + '`').join(', ');
      problems.push({ text: `${where}: ${why}`, banned: false });
    } else {
      const effort = R.literalValue(r.keys.get('effort'));
      if (effort && BANNED_EFFORT.has(effort)) problems.push({ text: `${where}: effort '${effort}' is not allowed in workflows`, banned: true });
    }
  }
  return { calls, problems };
}

function reason(from, calls, problems) {
  const shown = problems.slice(0, 15);
  return [
    `Workflow blocked by the cost guard (${from}): ${problems.length} of ${calls} agent() calls break the usage rule (see the kit README, Limits and safety).`,
    ...shown.map((p) => '- ' + p.text),
    problems.length > shown.length ? `- ...and ${problems.length - shown.length} more` : null,
    'Every agent() must set model AND effort, and effort is never xhigh or max:',
    "- mechanical stages (replays, suites, fuzz, diffs, copies): { model: 'claude-sonnet-5-5', effort: 'low' or 'medium' }",
    "- builders and repairers, guard/security code included: { model: 'claude-sonnet-5-5', effort: 'medium' }",
    "- the safety lens, the critic, reviewers: { model: 'claude-opus-5-5', effort: 'high' }",
    "A shared preset works: const SONNET = { model: 'claude-sonnet-5-5', effort: 'medium' }; agent(p, { ...SONNET, label }).",
    'Rule: the usage rule in the kit README (Limits and safety). Guard: ~/.claude/hooks/workflow-cost-guard.js.',
  ].filter(Boolean).join('\n');
}

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => { raw += c; });
process.stdin.on('end', () => {
  let input;
  try { input = JSON.parse(raw.replace(/^﻿/, '')); } catch (e) { finish('allow', 'could not parse hook input, allowing: ' + e.message); }
  try {
    if (!input || input.tool_name !== 'Workflow') finish('allow');
    const { src, from, note } = loadSource(input);
    if (!src) finish('allow', note);
    const { calls, problems } = check(src);
    if (!problems.length) finish('allow');
    // A resume reuses finished agents only while their (prompt, opts) are unchanged, so making a
    // pre-guard script comply would re-run them and cost more. Missing fields only warn there;
    // xhigh/max is still blocked.
    if (input.tool_input.resumeFromRunId && !problems.some((p) => p.banned)) {
      const msg = `cost guard: resume allowed, but ${problems.length} of ${calls} agent() calls have no model or effort and inherit the session's.`;
      process.stdout.write(JSON.stringify({
        systemMessage: msg,
        hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: msg + ' New or edited agent() calls must set both.' },
      }));
      process.exit(0);
    }
    finish('deny', reason(from, calls, problems));
  } catch (e) {
    finish('allow', 'internal error, allowing: ' + ((e && e.stack) || e));
  }
});
