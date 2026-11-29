---
name: build
description: A disciplined build workflow, from idea to checked result. Use when the owner types /build or asks for a new build that needs a spec (a new tool, page, script or feature). Not for small fixes or questions.
---

# /build: grill, spec, plan, implement, review, retro

What this is: the order to build things in, so an agent doesn't wander off. Use it for anything
bigger than a small fix. Read `GLOSSARY.md` first so you use the same words as everyone else.

## Why this exists

An agent is good at winning today's battle and bad at the war. Left alone, it solves the task in
front of it and leaves the code base a little worse each time.

Why does that matter? The code base is the room every later agent works in. A worse room means worse
work. So this workflow keeps a person in the copilot seat, the person who looks after the room.

They stay in that seat through four things. Every build shows them all four, in plain English,
without making them read code:

1. **The words.** The project's `GLOSSARY.md`. One name per thing, used in the chat, the spec, the
   code and the docs. Two names for one thing is how an agent starts guessing.
2. **The shape.** Which modules the build touches, and each module's front door (the few things the
   rest of the system may ask it). Tests go through the front door, like a visitor ringing the
   bell, not against the insides.
3. **The evidence.** A before and an after they can see: a screenshot, or real output from a real
   run. "The tests pass" from a builder is a claim, not evidence.
4. **The merge danger.** Is this a two-way door (easy to undo) or a one-way door (data lost, a
   message sent, money moved)? And the blast radius: if it goes wrong, who feels it?

Say why before what. Explain a new term once, with an everyday comparison. Push back, plainly, when
a choice will hurt the code base.

**Prompts are code.** A steering file (CLAUDE.md, AGENTS.md, a SKILL.md, a standing order) steers
agents the way code steers a program. So change one through this same workflow, at its risk tier.
Keep them short. They load into every session, so they hold pointers, plus rules that nothing else
can enforce. They are not manuals.

## Before you start

- Whatever the owner typed after `/build` is the goal. If there's nothing, ask what to build, in one line.
- If the job is small (one file, or under about an hour), skip the plan stage. Write a short spec in
  chat, get a yes, and have one builder do it. Review by the risk tier below.

## Stage 1: Grill

The aim is to close the gap between what the owner means and what an agent would guess, before any
code exists. Think of it as measuring twice before you cut.

1. Inspect first. Read the code, config and notes the build touches, the project's `GLOSSARY.md`
   and any decision records. Don't ask what a tool call can answer.
2. Interview with tap-to-answer questions: your recommended option first, up to 4 questions a round,
   3 rounds at most. Ask only what changes the build: what it is for, what done looks like, taste,
   what is out of scope, what needs approval. Give one line on why you ask each one.
3. When a new thing gets a name, write it into `GLOSSARY.md` then and there. When a choice is
   expensive to reverse, write a short decision record, so no later agent undoes it by accident.
4. Stop asking as soon as you can write the spec.

## Stage 2: Spec

One page, saved as a file (`SPEC.md` in the project folder). It holds:

- **Goal**, in plain English.
- **Words**: the glossary terms used, and any added.
- **Shape**: the modules touched or added, each with its front door, and where the tests go.
- **Reused and built**: a short table. What already exists, and what is written new.
- **What done looks like**: checks anyone can run and see pass, and the evidence to be shown.
- **Out of scope.**
- **Merge danger**: one-way or two-way door, and the blast radius.
- **Needs approval**: each destructive, external or irreversible step. Also what does not.
- **Risk tier**: Low (notes, docs), Ordinary (a tool, page, script or job) or High (safety, money,
  or anything that decides what other agents may do). A one-way door is never Low.

Show it as a decision brief. Start with the plain explanation, then the main points, then one named
action such as "Yes, build it". This is the only planned stop before the retro.

## Stages 3 to 5: after the yes, run to the end

No check-ins. Stop only for a destructive, external or irreversible step the spec did not approve.

**Stay in the smart zone.** A model decides worse as its chat fills up, like a desk piled so high
you can't find anything. So keep chats small, sessions fresh and jobs single. That is why the spec
is a file, and why each package is sized for one builder. Keep effort at medium. Spend your effort
on checking the work, not on more exploring.

**Keep the chat thin.** For a build of more than about three packages:

1. Keep a state file next to the spec: one line per event (time, what happened, result line, next
   step). After any compaction, read it first.
2. Use one checker agent to run the package checks one at a time and report one result line each.
3. Keep builder reports to 25 lines at most. The full check output goes in a file the report names.
4. Start a fresh session per phase (plan, build, rework, review), briefed with the spec path and
   the state file.

**Cost.** Every agent call sets its model, or uses an agent type that does. Why? A call that sets
nothing inherits whatever the chat is on, and that can be your most expensive setting. Mechanical
stages (replays, suites, diffs, copies) use a cheaper model at low or medium effort. Never use the
top effort levels. The hooks in `hooks/` warn about this or block it. Before a large run, say
roughly how many agents it needs, and check your plan's usage limits first.

**Plan.** One planner agent reads the spec and the real code, then writes `PLAN.md` next to the
spec. Packages must not share files. Each package carries exactly one pass/fail check. Where the
package has behaviour, the check is a test through the module's front door, written first (see it
fail, then make it pass). The planner copies the spec's risk tier into the plan header. It also
lists every step that is destructive, external or irreversible, for the main session and not a
builder.

**Implement.** One builder agent per package. Packages that don't depend on each other run side by
side. Each brief names the spec and plan paths, the package, the files it owns, the glossary, and
the package's check. The builder runs the check, saves the full output to a file and pastes the
real result line. No result line, not done.

**Review, by risk tier.** Never more than two reviewers.

- Low: no reviewer. Your own live check is the review.
- Ordinary: one reviewer covering both jobs below.
- High: two reviewers with different jobs, in one message. Then a final decision by the strongest
  model you use.

The two jobs are **Spec** (does it do what the spec says, no more and no less?) and **Standards and
safety** (does it follow the project's coding standards and glossary, and what could it break:
regressions, security surface, how to roll back?).

Give reviewers the spec, the plan and the list of changed files. Don't give them your opinion of the
build. If they find real problems, run one repair loop: a builder fixes, one reviewer rechecks.
Hand the repair builder the failure history (earlier attempts, each finding, any "no" from the
owner), so it doesn't repeat a rejected fix. Anything left over goes in the closeout as open.

**Verify live.** Before sign-off, exercise the real thing yourself. A reviewer's report is not proof.

## Closeout

In plain English, end with:

- **What changed**: the smallest picture that makes it clear, in the glossary's words.
- **Evidence**: before and after. Name the check that failed before and passes now.
- **Merge danger**: the door and the blast radius, and what that means for the owner.
- What is still open, and where it was logged.
- Which model and effort ran each stage, including any fallback.
- One named next action.

## Retro: make the next build better

After every piece of work, ask: "How do I never have to say this again?" Look at every reviewer
finding, every repair, every correction, and anything that took agents a long time to find. For
each one, pick the strongest fix that fits:

1. **An automated check**: a test, a lint rule, a hook. This is the first choice whenever the
   mistake has a fixed shape, because a machine never forgets.
2. **A line in `CODING_STANDARDS.md`**, for judgment calls no check can make. The reviewer holds
   this file, and builders may read it too.
3. **A glossary term or a decision record**, when a word meant two things or a settled choice was
   reopened.
4. **A steering file**, last, and as a pointer, not a paragraph.

Show the candidates in order of trouble saved, with one named action ("Yes, add 1 and 2"). New
glossary terms go in without asking. Everything else waits for a yes.
