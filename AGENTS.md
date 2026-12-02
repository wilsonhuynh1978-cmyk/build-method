# AGENTS.md: set up the build method for your user

What this is: instructions for you, an AI assistant, to set up this repo for the person who handed
it to you. Use it when the user says "set this up" or "use this repo". Read `GLOSSARY.md` first, so
you use the same eleven words this repo uses (Spec, Package, Check, Front door, Risk tier, Cost guard,
AI Brain, Smart zone, Dumb zone, Handoff, Retro).

Why these steps are so careful: you are about to change files in the user's home folder and their
settings. A bad edit there breaks their tools in ways they can't see. So you go slowly, you ask
first, and after every step you check that it worked.

## Ground rules

1. Ask for a yes before you change anything outside this repo. Say what you will change, then wait.
2. Make a copy of any file or folder you are about to overwrite, and tell the user where the copy is (step A4 says where).
3. Don't invent paths. Look at what exists first.
4. After every step, run the check named under it. If the check fails, stop and tell the user. Don't push on.
5. Don't read or print any key, token or password. You don't need one.

## First, pick the path

Ask the user one question: "Do you use Claude Code (a coding agent that runs in your terminal or
desktop app), or only a chatbot such as ChatGPT or Copilot?"

- Claude Code: go to Path A.
- Only a chatbot: go to Path B.
- Both: do Path A, then offer Path B.

## Path A: install the method into Claude Code

You'll copy the method's files into the user's `~/.claude/` folder, switch on two guards, and run the
tests. The guards are the two hooks in `hooks/`. They stop an agent call from quietly using the
user's whole usage allowance.

### A1. Check the tools

Run `node --version`.

What you should see: a version number of 22 or higher. If Node is missing or older, stop. Tell the
user to install Node 22 or later, then start again.

### A2. Run the tests in the repo

From the repo root, run `npm test`.

What you should see: the summary lines `tests 26` and `fail 0`. Zero tests run is a FAIL, not a pass:
if you see `tests 0`, the test files weren't found, so stop. If anything fails, stop. Show the user
the failing lines. Don't install anything on top of a failing test.

### A3. Show the plan and get a yes

Tell the user, in plain words, that you will:

- copy `skills/build/` into `~/.claude/skills/build/`
- copy the three files in `agents/` into `~/.claude/agents/`
- copy the two guards and the `tests/` folder in `hooks/` into `~/.claude/hooks/`
- add two PreToolUse entries to `~/.claude/settings.json`

Then ask: "Yes, install the build method?" Don't go further without a clear yes.

### A4. Back up what's there, then copy the files

Why back up first: the user may already have a skill, agent or hook with one of these names, and a
plain copy would overwrite it without a trace. So you list what exists, save each existing target
into one backup folder, and only then copy.

The backup folder is `~/.claude/before-build-method/`. It keeps the same sub-folders as `~/.claude/`.
(It sits outside `skills/` on purpose, so Claude Code doesn't load a backed-up skill as a second skill.)

On macOS or Linux:

```
mkdir -p ~/.claude/skills ~/.claude/agents ~/.claude/hooks
B=~/.claude/before-build-method
if [ -d "$B" ]; then
  echo "kept the backup from the first run"
else
  mkdir -p "$B"
  for t in skills/build agents/opus-planner.md agents/opus-reviewer.md agents/sonnet-builder.md \
           hooks/workflow-cost-guard.js hooks/agent-model-guard.js hooks/tests; do
    if [ -e ~/.claude/$t ]; then
      mkdir -p "$B/$(dirname $t)" && cp -r ~/.claude/$t "$B/$t" && echo "saved existing $t"
    fi
  done
fi
cp -r skills/build ~/.claude/skills/
cp agents/*.md ~/.claude/agents/
cp -r hooks/* ~/.claude/hooks/
```

On Windows PowerShell:

```
New-Item -ItemType Directory -Force "$HOME\.claude\skills","$HOME\.claude\agents","$HOME\.claude\hooks" | Out-Null
$B = "$HOME\.claude\before-build-method"
if (Test-Path $B) {
  "kept the backup from the first run"
} else {
  New-Item -ItemType Directory -Force $B | Out-Null
  foreach ($t in 'skills\build','agents\opus-planner.md','agents\opus-reviewer.md','agents\sonnet-builder.md',
                  'hooks\workflow-cost-guard.js','hooks\agent-model-guard.js','hooks\tests') {
    $src = "$HOME\.claude\$t"
    if (Test-Path $src) {
      $dst = Join-Path $B $t
      New-Item -ItemType Directory -Force (Split-Path $dst) | Out-Null
      Copy-Item -Recurse -Force $src $dst
      "saved existing $t"
    }
  }
}
Copy-Item -Recurse -Force skills\build "$HOME\.claude\skills\"
Copy-Item -Force agents\*.md "$HOME\.claude\agents\"
Copy-Item -Recurse -Force hooks\* "$HOME\.claude\hooks\"
```

Tell the user which `saved existing ...` lines appeared. If none did, say so: nothing was
overwritten. On a second run you'll see `kept the backup from the first run` instead. Only the first
run saw the user's own files, so that backup is never replaced.

What you should see: `~/.claude/skills/build/SKILL.md`, three `.md` files in `~/.claude/agents/`
(`opus-planner.md`, `opus-reviewer.md`, `sonnet-builder.md`), and both `.js` guards in
`~/.claude/hooks/`. List the folders to prove it.

### A5. Register the two hooks

A hook is a small program Claude Code runs just before a tool call. Here it can say "no" to a
workflow that leaves the model or effort unset.

1. Read `~/.claude/settings.json`. If it doesn't exist, the starting content is `{}`, and there is
   nothing to back up.
2. Only if the file exists, copy it to `~/.claude/before-build-method/settings.json`.
3. Add the two entries below under `hooks.PreToolUse`. If `hooks` or `PreToolUse` already exist,
   append to the array. Never replace what is there. If an entry with the same command is already
   present, don't add it twice.

The entries to add (use the full path to the user's home folder if `~` doesn't expand in their setup):

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Workflow",
        "hooks": [
          { "type": "command", "command": "node ~/.claude/hooks/workflow-cost-guard.js" }
        ]
      },
      {
        "matcher": "Agent|Task",
        "hooks": [
          { "type": "command", "command": "node ~/.claude/hooks/agent-model-guard.js" }
        ]
      }
    ]
  }
}
```

Write the file with a JSON library (for example `node -e` with `JSON.parse` and
`JSON.stringify`), never by hand-editing text. That way the file stays valid.

What you should see: the file parses as JSON, and `hooks.PreToolUse` holds both matchers
(`Workflow` and `Agent|Task`). Prove it by parsing the file and printing the two matcher values.

### A6. Prove the guards run from their installed home

On macOS or Linux, run `node --test ~/.claude/hooks/tests/*.test.js`.

On Windows PowerShell, run `node --test "$HOME\.claude\hooks\tests\*.test.js"`. Don't use the `~`
form there: PowerShell doesn't expand it, so Node finds no files and runs 0 tests. That looks green
and proves nothing.

What you should see: the summary lines `tests 26` and `fail 0`. Zero tests run is a FAIL. (If the
user already had their own test files in that folder, the count is higher. Then check that
`agent-model-guard.test.js` and `workflow-cost-guard.test.js` both ran and nothing failed.) If the
tests can't find a helper file, check that `hooks/tests/helpers.js` was copied too.

### A7. Tell the user what to do next

Say: "Restart Claude Code, then type `/build <what you want to build>`." Remind them the guards are
a spending limit and not a safety lock (see the Limits section in `README.md`). If the user wants to
undo everything, the undo is: delete the files you copied, then copy anything in
`~/.claude/before-build-method/` back to the same place under `~/.claude/`. If there was no
`settings.json` backup, there was no settings file before you started, so remove the two hook entries
you added (and delete `settings.json` if nothing else is in it).

## Path B: set up a chatbot-only user

The user has no coding agent, so you can't copy files into their machine. Instead you build them an
**AI Brain** (a small knowledge map plus files, see `GLOSSARY.md`) as one `.zip`, and give them a
prompt kit. Read `CHATBOTS.md` before you start. It explains why each piece exists.

If you can't create files for download, say so, and print each file's content in a code block with
its file name above it. The user saves them by hand.

### B1. Ask three things

Ask, one at a time: (1) What is the project or area of work, in one line? (2) Which chatbot do you
use, and can it take file uploads? (3) Roughly how many source documents will it need?

What you should see: three short answers. Use them to fill in the package below: answer 1 goes in
`15_LOCKED_DECISIONS.txt`, answer 2 decides whether you can use a `.zip` (see B3 and B5), and answer
3 decides how many registry files you need (see B2).

### B2. Build the starter package

Create a folder called `ai-brain-v1` with these files. Keep each one short:

- `00_START_HERE.txt`: what this package is, what to read first, and how to resume work. Include
  the rule "Do not restart discovery or redesign scope."
- `01_KNOWLEDGE_MAP.txt`: for each kind of question, which file or folder to consult. A map says
  where to look. It is not proof of an answer.
- `02_PROGRESS.txt`: stages done, the current stage, the next step.
- `15_LOCKED_DECISIONS.txt`: choices already agreed, which the next chat must not redesign. Start
  with the user's answers from B1.
- `GAPS.txt`: what has and hasn't been checked yet.
- `sources/`: holds `sources/SOURCE_REGISTRY.txt` listing each source's path, type, topic and date,
  plus a one-line `sources/README.md` saying "put source documents here". If the user expects more
  than about 30 source documents (answer 3), also add one `sources/REGISTRY_<topic>.txt` per topic
  and point `01_KNOWLEDGE_MAP.txt` at them. Otherwise one registry is enough.
- `wiki/`: a one-line `wiki/README.md` saying "short pages by topic go here".
- `stage_prompts/`: one text file per stage (`S01_...txt`, `S02_...txt`), each holding the exact
  prompt that starts that stage in a fresh chat.

Why the `README.md` files: a `.zip` drops empty folders, so each folder needs one small file to
survive the zip.

Why a zip: a versioned zip is also a rollback point. If the next change goes wrong, the user goes
back to `ai-brain-v1`.

### B3. Zip it and check it

Make `ai-brain-v1.zip`. If you can run code, list the zip's contents. If you can't, list the file
names you created.

What you should see: all of the files above in the listing, with `00_START_HERE.txt` at the top
level. If one is missing, add it before you hand it over.

### B4. Give the user the prompt kit

Print the seven prompts from the "My copy-paste prompt kit" section of `CHATBOTS.md` (Start a build,
Work step by step, Fix a failure, Challenge a conclusion, Test a knowledge brain, Handoff to the next
session, Project instructions for a multi-session build) exactly as written there. Tell the user
which one to use when. The last one goes in the Project instructions if their chatbot has Projects,
or at the top of each new chat if it doesn't.

### B5. Explain how to use it, in four lines

1. Unzip the package and look at the files before you put them anywhere.
2. Upload it to a new chat and say: "Read 00_START_HERE.txt and continue from the current stage."
   If the chatbot can't take file uploads, skip the `.zip`. Paste the contents of `00_START_HERE.txt`
   and `02_PROGRESS.txt` at the start of each new chat, and paste other files only when a question
   needs them.
3. When the chat starts forgetting earlier decisions (the Dumb zone), ask it for a Handoff and start a fresh chat.
4. Ask for one small step at a time, and say "done" before the next.

What you should see: the user can say back, in their own words, what to do when a chat gets long.
If they can't, explain the Dumb zone again with the nurse shift-change comparison from
`GLOSSARY.md`.

## When something goes wrong

- A test fails in A2 or A6: stop, show the output, and ask the user. Don't edit the hooks or tests to make them pass.
- `settings.json` won't parse after your edit: put back `~/.claude/before-build-method/settings.json` (or, if there was none, remove the two hook entries) and tell the user.
- The user says no at any yes-gate: stop and leave their files as they were.
