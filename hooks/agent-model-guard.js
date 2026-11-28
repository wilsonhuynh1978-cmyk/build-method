#!/usr/bin/env node
// PreToolUse hook for the Agent tool. Warn-only: it never blocks a call.
//
// Rule it backs (global CLAUDE.md, "Build pattern"): every Agent call sets `model`, or uses an
// agent type whose definition sets it. An Agent call that does neither inherits the chat's model,
// which is how one task used half the weekly Max limit on 2026-11-04.
//
// Warns when:
//   - no `model` is passed and the agent type's definition names none
//   - `model` is the `sonnet` alias while this process carries a broken alias override
//   - `effort` is xhigh or max
// Fails open: any internal error allows the call silently.

const fs = require('fs');
const os = require('os');
const path = require('path');

function allow() {
  process.exit(0);
}

function warn(lines) {
  const msg = 'agent-model-guard: ' + lines.join(' ');
  process.stdout.write(JSON.stringify({
    systemMessage: msg,
    hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: msg },
  }));
  process.exit(0);
}

// Returns the `model:` value from an agent definition's frontmatter, or null.
function frontmatterField(text, field) {
  const m = /^﻿?---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!m) return null;
  const re = new RegExp('^' + field + ':\\s*(.+?)\\s*$', 'm');
  const f = re.exec(m[1]);
  return f ? f[1].replace(/^["']|["']$/g, '') : null;
}

// Looks for the agent type in the project's and the user's agents folders.
// Returns { found, model }.
function lookUpAgentType(type, cwd) {
  const dirs = [];
  if (cwd) dirs.push(path.join(cwd, '.claude', 'agents'));
  dirs.push(path.join(os.homedir(), '.claude', 'agents'));
  for (const dir of dirs) {
    let files;
    try {
      files = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.md'));
    } catch (e) {
      continue;
    }
    for (const file of files) {
      let text;
      try {
        text = fs.readFileSync(path.join(dir, file), 'utf8');
      } catch (e) {
        continue;
      }
      const name = frontmatterField(text, 'name') || path.basename(file, '.md');
      if (name === type) return { found: true, model: frontmatterField(text, 'model') };
    }
  }
  return { found: false, model: null };
}

function check(input) {
  const tool = input.tool_name;
  if (tool !== 'Agent' && tool !== 'Task') return allow();
  const ti = input.tool_input || {};
  const type = typeof ti.subagent_type === 'string' ? ti.subagent_type : '';
  const model = typeof ti.model === 'string' ? ti.model.trim() : '';
  const effort = typeof ti.effort === 'string' ? ti.effort.trim().toLowerCase() : '';
  const notes = [];

  if (effort === 'xhigh' || effort === 'max') {
    notes.push('This Agent call asks for effort "' + effort + '". The Max guardrails say never xhigh or max; use high at most.');
  }

  // A fork always runs on the chat's own model; a model override is ignored.
  if (type !== 'fork') {
    if (model) {
      const alias = process.env.ANTHROPIC_DEFAULT_SONNET_MODEL || '';
      if (model.toLowerCase() === 'sonnet' && alias && !/^claude-/i.test(alias)) {
        notes.push('model "sonnet" resolves to "' + alias + '" in this session and will fail. Use subagent_type "sonnet-builder" with no model.');
      }
    } else {
      const def = type ? lookUpAgentType(type, input.cwd) : { found: false, model: null };
      const defModel = def.model && def.model.toLowerCase() !== 'inherit' ? def.model : '';
      if (!defModel) {
        const label = type ? 'agent type "' + type + '"' : 'the default agent type';
        notes.push('This Agent call sets no model and ' + label + ' names none, so it runs on the chat\'s model.'
          + ' Set model, or use sonnet-builder, opus-planner or opus-reviewer (global CLAUDE.md, Build pattern).');
      }
    }
  }

  if (notes.length) return warn(notes);
  return allow();
}

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => { raw += c; });
process.stdin.on('end', () => {
  try {
    check(JSON.parse(raw.replace(/^﻿/, '')));
  } catch (e) {
    allow();
  }
});
process.stdin.on('error', allow);
