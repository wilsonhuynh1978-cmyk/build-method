# Build method

What this is: a way to build with Claude Code agents without vibe coding, plus two small hooks that
stop a run from quietly burning your usage limit. Use it when you want agents to do the typing while
a person keeps the long view. If you are an AI assistant, read `AGENTS.md` next.

Author: Wilson Huynh.

The voice and the method here are inspired by Matt Pocock's teaching. The words are mine.

## What it solves

Agents are good at today's task and bad at the long run. Left alone, each one makes your code base a
little worse. That matters, because the code base is the room every later agent works in. A worse
room means worse work.

There's a second problem. An agent call with no model or effort set can quietly use half your weekly
allowance. This kit gives you a build order that keeps a person in charge of the shape of the code,
and hooks that catch the expensive mistakes.

## Who it's for

Anyone building real things with Claude Code agents who is not a full-time engineer, or who wants
agents to do the typing while a person keeps the long view.

Only have a chatbot at work, with no agent tools? Read `CHATBOTS.md`. It's the same habits done by
hand, plus the tricks that work within a chatbot's limits: an AI Brain instead of one giant prompt,
spotting the Dumb zone, a Handoff before every fresh chat, and a Project with a live page for
builds that run over several sessions.

## Give it to your AI

You don't have to do the setup yourself. Hand this repo to your AI assistant and paste this:

> Read AGENTS.md in this repo and set up the build method for me. Tell me what you will change and wait for my yes before you touch any settings.

`AGENTS.md` walks the AI through two paths: installing the method into Claude Code, or building an
AI Brain from `CHATBOTS.md` if all you have is a chatbot.

## Try it in five minutes

You need Node 22 or later. There's no install step and no dependencies.

```
git clone https://github.com/wilsonhuynh1978-cmyk/build-method.git build-method
cd build-method
npm test
```

You'll see the tests for both hooks pass. That proves the guards work on your machine.

To use the method, copy `skills/build/` and `agents/` into your `~/.claude/` folder. Then type
`/build <what you want>` in Claude Code.

To use the guards, copy `hooks/` there too. Then register the two hooks in your Claude Code settings
as PreToolUse hooks: `workflow-cost-guard.js` for the `Workflow` tool, and `agent-model-guard.js`
for `Agent|Task`. `AGENTS.md` has the exact settings.

## Evidence it works

Both hooks have tests that run them the way Claude Code does: a JSON message on stdin, a decision on
stdout. They run against temporary folders, never your real settings.

The tests cover a missing model, a missing effort, the two top effort levels, a shared preset of
settings, and a resumed run. Run `npm test` and read the output yourself.

The method is a set of habits, so its evidence is the order it forces. No code before a spec. No
"done" without a pasted result line.

## Words and shape

```mermaid
flowchart LR
    A[Grill] --> B[Spec]
    B --> C[Plan: one planner]
    C --> D[Build: one builder per package]
    D --> E{Risk tier}
    E -->|Low| G[Verify live]
    E -->|Ordinary| F1[One reviewer]
    E -->|High| F2[Two reviewers]
    F1 --> G
    F2 --> G
    G --> H[Retro]
```

The words are in `GLOSSARY.md`: Spec, Package, Check, Front door, Risk tier, Cost guard, AI Brain,
Smart zone, Dumb zone, Handoff and Retro.

- A Spec is the one-page agreement you make before any plan.
- A Package is one slice a builder can finish alone, and every Package has one Check.
- The Front doors of this repo are the two hooks, `hooks/workflow-cost-guard.js` and
  `hooks/agent-model-guard.js`.
- The Risk tier decides how many reviewers look at the work: none, one or two.
- The Cost guard is what those two hooks are.
- The Retro turns each mistake into something that stops it happening again.
- The AI Brain, the Dumb zone and the Handoff are the chatbot-only tools. They live in `CHATBOTS.md`.

What is inside:

- `AGENTS.md`: instructions for an AI assistant that sets all this up for you.
- `skills/build/SKILL.md`: the method, in order.
- `agents/`: a planner, a builder and a reviewer, each with its model and effort fixed.
- `hooks/`: the two cost guards and their tests.
- `CHATBOTS.md`: the same habits for people with only a chatbot.

## Limits and safety

The cost guards are about spend. They are not a security boundary.

- One blocks a workflow run whose `agent()` calls leave the model or effort unset, or use the top
  effort levels.
- The other only warns on a single agent call.
- They read a script as text, so a determined script can get around them.
- They fail open if they hit an error.

They do not stop an agent from doing something harmful. They are not a safety guard.

The builder agent mentions a stop hook that sends it back when it ends without a result line. That
hook is not in this repo. The rule still works as a habit in the brief.

The method assumes you can read a short plan and say yes or no. It doesn't replace testing the thing
yourself.

## What it does not reveal

Nothing private. The files in this repo were exported from a private setup through an allow-list,
then checked for keys, names, paths and hosts before publishing. The private setup's own safety
guard, the one that decides what its agents may do, is not in this repo.

## License and dependencies

MIT. No dependencies. The tests use Node's built-in test runner.

## Stands alone

Yes. A clean clone runs `npm test` with no network and no files from anywhere else. Nothing here
calls into another system.
