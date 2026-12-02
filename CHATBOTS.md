# Building with only a chatbot

What this is: my own lessons from building working tools with a chatbot and no coding agent. Use it
if all you have is ChatGPT, Copilot or something like them. If you are an AI assistant, `AGENTS.md`
(Path B) tells you how to turn this page into a starter package and a prompt kit for your user.

The rest of this kit assumes you have Claude Code: an agent that can read your files, run code and
check its own work. At work, I started with a company-approved ChatGPT and no coding agent. Later I
added M365 Copilot, controlled file handoffs and Power Automate. Everything below is what I learned
while building working tools that way. It's for analysts and business people, not engineers.

The main trick: I used the chatbot as my **copilot, architect, coder, critic and teacher**, and I
kept control of the decisions, files and tests myself. **Delegate thinking, not understanding.**
Why? If you don't understand what it built, you can't tell when it's wrong.

## The walls you're working inside

Your exact tools will differ, but the walls are familiar:

1. **It usually can't run code on your work machine.** It writes code, or creates a downloadable
   file. You run or install it in an approved environment, and report what happened.
2. **It can only see what you make available.** An uploaded file is a photocopy, not a live
   connection to the original. A local path is not proof that the chatbot can open it. A connector
   may be limited.
3. **Long chats drift.** Old decisions get buried, and the bot starts changing things you didn't
   ask it to change.
4. **Instructions and retrieval are limited.** Some custom-agent setups have a small instructions
   field (around 8,000 characters in one setup I used), and file or indexing limits vary by tool.
5. **The handoff is manual until you build a controlled pipe.** Copy-paste, downloads and uploads
   work. Connectors and automation can reduce the work, but don't assume they're available.

## 1. Build an AI Brain instead of one giant prompt

Don't try to make one prompt hold your whole business. It's like trying to carry a library in your
head. Put a **small navigation map** in the instructions, and keep the actual knowledge in files. I
used this pattern in a knowledge brain, and in a multi-topic AI Brain.

- **START_HERE and a knowledge map.** Tell the bot which domain, index and sources to consult for
  each question. An index gets you to a source. It isn't proof of the answer.
- **Pre-query wiki.** Short, substantive pages by topic, written *before* a question arrives. They
  give the bot orientation without making it reread hundreds of documents. Link every important
  claim back to the underlying source, and check the source when accuracy matters.
- **Source registry and file index.** Record the exact path, document type, topic, date and
  ownership of each source, and where you can, its authority and freshness. Keep source documents
  separate from summaries and generated knowledge.
- **Skills as files.** One repeatable task (reviewing a request, building a report, doing a weekly
  review) gets one step-by-step skill. The runtime instructions route to the skill.
- **Connections between ideas.** Record entities, claims and relationships across topics. A
  knowledge graph or cross-brain link helps navigation. It must not invent evidence.
- **State files.** Keep decisions, progress, known gaps and the next action outside the chat.

**The useful distinction:** *map = where to look; wiki = what we think we know; source = what the
evidence actually says; skill = how to do the work.*

## 2. Let the bot build the scaffolding as a .zip

Creating folders, indexes, wiki pages and registries by hand is slow. So I asked the chatbot to make
the whole starter package and deliver **one `.zip`**. I unzipped it, inspected the manifest, and then
put only the approved files in the work environment.

For multi-session builds, I also put the operating instructions **inside the package**:

- `00_START_HERE.txt`: how to resume, including what to read first.
- `02_PROGRESS.txt`: completed stages, current stage and next step.
- `15_LOCKED_DECISIONS.txt`: agreed choices the next chat must not redesign.
- A source-coverage or open-gaps file: what has and hasn't been checked.
- `stage_prompts/`: the exact prompt to start the next stage.

Now a new chat can open the package and continue **stage S02 from S01** instead of restarting the
whole project. A versioned zip is also an easy rollback point.

## 3. Ship maintenance as text, not mysterious magic

Think of a recipe card you can read before you cook. A script you can't read is a dish you can't
check. Some chatbots can run Python in a sandbox on uploaded files, even when they can't run
anything on your machine. Others can only write code for you to run. Either way, I asked for
maintenance scripts in plain `.txt` or `.md` files, with their purpose, inputs and commands
explained. If I can read it, I can trust it.

Useful maintenance jobs include:

- rebuilding indexes
- checking broken paths and missing sources
- linting IDs and schemas
- spotting conflicting claims
- finding stale wiki pages
- detecting duplicates
- proposing what to merge or prune

I also tried "dream cycles": every so often, the bot reconciles new evidence, relationships and
gaps. A proposed correction is not permission to delete, overwrite or rewrite the source material
on its own. It's a suggestion for you to approve.

If the maintainer is offline, give it the files first. Don't ask a coding agent with no internet
access to "look it up on your internal sites". It can't, and it may make something up instead.

## 4. Bridge the gap with Power Automate (or another approved tool)

Here's the problem. A chatbot is good at thinking about a spreadsheet and bad at being trusted to
edit it. So my action tracker needed a durable register for tasks, notes, progress and goals, and
I split the jobs. Excel was the system of record. M365 Copilot worked with authorised material.
Power Automate applied controlled edits. A free-form chat was never allowed to silently rewrite the
workbook.

Think of a bank teller. You fill in a slip and a human signs it. Only then does the teller post it
to the ledger. The teller also checks the ledger hasn't changed since you looked.

The pattern that worked:

1. Let the chatbot analyse the material and propose an update.
2. Have a human approve the specific item and change.
3. Produce structured fields, not prose: for example `RowID`, `ExpectedVersion`, `Approved`, the
   approved action and the supporting details.
4. Run the approved flow. It checks that the Excel row still has the expected version before it
   writes. A mismatch means stop and review, not overwrite.
5. Read the workbook again and verify the result.

This started as a flow I triggered by hand, not a magic background sync from every chat. The lesson
is bigger than Power Automate: **AI proposes; a controlled system writes; a human approves.** Use
different tables for different kinds of records, and don't let narrative notes quietly turn into
tracked actions.

## 5. Stop the drift before it starts

Drift is what happens when you tell a builder "make it nicer" and come back to a different house.
The cure is to agree the drawings first, and to keep them somewhere that survives the chat.

- Agree the brief before building. I asked the bot to explain its understanding of the goal, the
  constraints, and the differences from the reference design. For major builds I approved the plan
  before any code was generated.
- Lock decisions in files. Keep the architecture, naming, source-of-truth rules and accepted
  features. "Do not restart discovery or redesign scope" belongs in a restart prompt.
- Make a staged programme. One deliverable at a time, with a visible definition of done and an
  explicit checkpoint before moving on.
- Use persistent agent instructions for durable rules, and keep them short. Move task details,
  knowledge and long procedures into linked files.
- Say what to preserve. A new request to rewire the dashboard did not mean removing my rotating
  galaxy, wiki pages or other working parts of the UI.

## 6. Know when the chat has hit the dumb zone

A chat has a smart zone and a dumb zone. Picture a desk piled so high you can't find the page you
need. When the working context gets that crowded, the bot starts to miss things. The roughly
**100k-token** mark is just the rough figure I use. It's a teaching rule of thumb, not a measured
failure point. Quality depends on the model, the task and what is in context, and long chats can
lose important details well before any formal limit.

So don't wait for a failure. Plan the exit:

- Ask for a checkpoint: "Are you losing the earlier decisions? Write the handoff now."
- Demand a useful handoff: goal, locked decisions, files and paths, tests passed, things not yet
  verified, current stage and the exact next prompt.
- Start a fresh chat for a bounded stage. Upload the current package, read `START_HERE`, and
  continue. Never rely on the next chat somehow remembering every attachment from the last one.

## 7. Request a patch or a full replacement, deliberately

Say you want to fix one typo in a letter. You'd correct the word, not retype the page. But if
you're changing a line in six places, it's safer to reprint the page than to hand-edit six spots
and miss one.

Code works the same way. For a small, isolated change, I asked for a precise patch or a
find-and-replace. That protects working code from unrelated rewrites. But when several edits were
scattered through one Power Automate expression or a long code block, asking for the full
replacement code was safer than stitching fragments together by hand.

My rule: a small, local change gets a patch. A complicated edit, where copy-paste mistakes are
likely, gets a full replacement with clear instructions on exactly what to replace. Either way, say
what must stay unchanged, and test straight away.

## 8. Paste the exact error and show the screen

A mechanic can do far more with "it clicks twice when I turn left" than with "the car is broken".
The same goes for a bot. When a step failed, I pasted the exact error, or uploaded a screenshot of
the actual screen. I asked what caused it before I asked for the fix. This mattered a lot in the
M365 and Power Automate setup, where the names of buttons, fields and menus matter.

Never let the bot claim "fixed" just because it wrote new code. You running the test is the proof.
Record what worked, what failed and what still needs checking.

## 9. Have a second bot challenge the first

Every author misses their own typos. That's why a fresh pair of eyes helps. I used separate review
and challenge passes to catch the author's blind spots. Give a fresh chat the objective, the
instructions, the files and the outcome. Then ask for failures, unsupported claims, missing edge
cases and unintended changes. Ask for evidence and concrete fixes, not just "looks good". Keep the
human as the final approver.

## 10. Make the chatbot teach you, one step at a time

A good driving instructor says "left here", not "here's the theory of road networks". My most
productive instruction was "ELI10. One small step at a time." Instead of 15 steps and a page of
theory, I asked for the next click or the exact code block. I did it, replied "done", and only
then moved on. When the screen looked different, I sent a screenshot rather than guessing.

That turned an AI conversation into interactive, just-in-time training. It also made failures
cheap, because you only have one new change to investigate. For technical decisions, ask both what
to do and why. That's how you hand over the work without giving up understanding.

## 11. Separate the brain, the data and the dashboard

Think of a kitchen with separate places for the pantry, the recipe book and the plates. If you mix
them, you can't find anything and you can't change one without upsetting the others. I learned not
to mix everything into one HTML file or one chatbot answer. My action tracker is a good example:

- My Brain: background and definitions, such as what a goal or a category of evidence means.
- Workbook: the authoritative live records: IDs, versions, status, next action and evidence.
- Dashboard: a visual way to read and act on those records. It shouldn't quietly become another
  competing database.
- Agent: helps interpret, categorise and propose updates. It doesn't become the source of truth
  just because it wrote a convincing paragraph.

The same separation works for my knowledge brain: source documents, generated wiki and graph,
navigation, and the visual galaxy are different layers. Change one layer without accidentally
replacing the others.

## 12. Use the chatbot as a retrieval engineer, not just an answer machine

If you asked a librarian to "read everything", you'd wait forever. You'd ask for a better index.
When a brain had hundreds of files, I stopped asking the bot to read everything. I asked it to
improve retrieval itself: domain routing, substantive wiki pages, source registries, evidence
signals, relationships and concise indexes.

Then I gave it test questions with a fixed scorecard. For each test, report the full paths
actually used, whether the root and domain indexes were read, whether boot succeeded on the first
attempt, and PASS, PARTIAL or FAIL with a reason. That exposes a bot that gives a plausible answer
without ever opening the right file.

A search hit is a candidate, not verified evidence. For important answers, open the source, check
its date and authority, and say when the controlling document can't be retrieved.

## 13. Force the bot to distinguish facts from guesses

Picture jars in a pantry, each with a label. A jar marked "flour" that actually holds salt is worse
than an unmarked jar. So I made the bot label what it knew: DOCUMENTED, OBSERVED or UNKNOWN. It
had to say which files it genuinely inspected, which tools it actually used, and what remained
unverified.

For governance work I also asked: "What do the documents say, what do we actually do, and where is
the gap?" A policy, a wiki summary and real-world evidence are not interchangeable. A missing
sign-off or specialist advice, a missing approval or missing review evidence must be labelled
unknown, not "probably completed". An honest PARTIAL beats a fabricated PASS.

## 14. Prompt for challenge, not agreement

A chatbot's first answer can be too agreeable, like a friend who says every plan is great. So I
made challenge a job, not a polite afterthought:

- Ask for the case for and against before settling on a recommendation.
- Ask "what would change your conclusion?", "what are the edge cases?" and "what evidence would
  disprove this?"
- When scoping a task, ask one question at a time, and offer balanced possible answers so the
  conversation doesn't steer you toward the bot's preferred answer.
- For sensitive reviews, keep three things apart: draft quality, corrective actions, and
  governance. Keep approvals with the human owner.

This is especially useful in a formal review. It works just as well in product design and coding.

## 15. Give offline maintainers a complete handoff

Imagine packing for someone going somewhere with no shops. You can't say "pick it up when you get
there". I used ChatGPT to research and design, but some of my coding agents had no internet access.
So I asked for a handoff package, not "please go and research this".

The package needs the current files, the instructions, the approved scope, the known constraints, a
source manifest, the exact outputs, the tests and a rollback plan. Tell the offline maintainer
explicitly what it must not fetch or invent. New source material has to arrive through an approved
human or M365 retrieval step.

## 16. Design visually, but protect the working interface

A picture often explains a system faster than a page of words. I used the chatbot to turn abstract
systems into something a business user can understand: a rotating galaxy, wiki pages, knowledge
connections and a one-page action dashboard. The visual layer made the knowledge usable, not just
attractive.

It's like renovating a kitchen: say which walls stay. When you ask for a redesign, supply the
working reference file, and separate what to preserve from what to change. For example: preserve
the galaxy and the wiki, but rewire the action, evidence and goal tabs to their authorised data
source. Test the visuals and where the displayed data actually comes from. A dashboard screenshot
is not proof the data feed is live.

## 17. Capture the process as reusable prompts and skills

Once a workflow worked, I wrote it down once, the way you'd keep a recipe card instead of
re-explaining the dish every time. Good candidates were: starting a new build, reviewing a request,
the weekly review of the tracker, testing retrieval, repairing an index, preparing a handoff and
validating a UI change.

That saves you teaching the chatbot the same method from scratch. Keep the runtime rules small,
put the detailed procedures in separate skill files, and make every skill state its required
inputs, its stop conditions and its expected output.

## 18. Give a multi-session build a home: a Project with standing rules

Think of a building site with the rules pinned to the wall of the site office. Every new shift
reads the same wall before picking up a tool. Nobody has to remember to tell them.

Lessons 5 and 6 say to lock decisions and to leave a tired chat. Both depend on me remembering, in
the middle of a build, when I'm the one most likely to forget. So for a build that runs over
several sessions, I put the rules where every chat starts. Many chatbots call this a **Project**:
one place that holds a set of instructions and files, and every chat inside it reads them first.

I put these rules in the Project instructions, not in a chat that will scroll away:

- Read the project page first, and tell me the current stage and the next step.
- Don't redesign a locked decision. If a request seems to conflict with one, stop and ask.
- At the end of each milestone, give me a status: done, tested, not yet verified, next.
- If a milestone or this chat has gone on too long, say so, and write the status and the handoff
  prompt for a fresh chat. Don't wait to be asked.

The last rule is the important one. I don't always notice when a chat has slid into the dumb zone.
Now the bot is told to put its hand up.

One honest limit: a bot can't measure its own tiredness. Treat the rule as a reminder, not a
gauge, and keep watching for the signs yourself.

No Projects in your tool? Paste the same rules at the top of every new chat. That's what the
`00_START_HERE.txt` file in lesson 2 is for.

## 19. Keep one live project page, updated as you build

On that same building site there's a whiteboard, wiped and rewritten at the end of every day. You
can walk in cold and know where the job stands.

My other trick is one **live project page** that the bot updates while we build. Not at the end.
As we go. It holds the goal, the locked decisions, the milestones and their status, what has been
tested, the open gaps and the next step. After each milestone the rule is: update the page before
we move on, and show me what changed.

It pays off three ways:

- **Less drift.** Every chat starts from the same page, not from its memory of a long conversation.
- **Easier handoff.** The handoff prompt gets short: "Read the project page and continue from the
  next step."
- **The documentation writes itself.** When the build ends, the page is already the record of what
  was built, what was decided and why.

Open the page and read the change yourself. "I've updated the page" is a claim, not proof.

This is the progress file and the locked-decisions file from lesson 2, kept as one living page. If
your tool has no pages, those files do the same job.

## My copy-paste prompt kit

These are the kinds of short prompts I actually relied on. Change the names and paths to suit your
own setup.

**Start a build**

> Explain your understanding of the goal, constraints, existing assets and what must be
> preserved. Propose stages and the definition of done. Do not start redesigning or coding
> until the scope is agreed.

**Work step by step**

> ELI10. Give me only the next small step. Tell me exactly where to click or what to paste.
> Wait for me to say "done" or send a screenshot before the next step.

**Fix a failure**

> Here is the exact error / screenshot. Explain the likely cause and how to verify it.
> Give me the smallest safe fix. If several scattered edits are necessary, give me the
> complete replacement block and state precisely what it replaces.

**Challenge a conclusion**

> Give me the case for and against. Separate documented facts, observations and unknowns.
> What is the strongest counterargument, what evidence is missing, and what would change
> your answer?

**Test a knowledge brain**

> For each test question, list the actual source paths used, whether START_HERE and the
> relevant INDEX were read, whether boot worked first time, and PASS/PARTIAL/FAIL with
> reasons. Do not claim to have read files you could not access.

**Handoff to the next session**

> Make a self-contained handoff: goal, locked decisions, current package and exact paths,
> completed stages, tests and evidence, unresolved gaps, next stage and the exact restart
> prompt. Do not restart discovery in the new session.

**Project instructions for a multi-session build**

> Before anything else, read the project page and tell me the current stage and the next step.
> Do not redesign locked decisions. If a request conflicts with one, stop and ask me.
> After each milestone, update the project page (done, tested, not yet verified, next) and
> show me what changed. If a milestone or this chat has gone on too long and you may be
> losing earlier details, say so, then write a status and the exact prompt to start a fresh chat.

## How this maps to the main method

The habits are the same. Only the hands change.

- The brief and locked decisions are the Spec.
- The stage plan is the programme, and one approved change is a Package.
- Screenshots, exact errors, source citations and retrieval scorecards are Checks.
- A fresh review chat is the challenger.
- The versioned `.zip`, the Handoff file and the live project page are state.
- The Project instructions are the standing rules, the job a `CLAUDE.md` file does for an agent.
- Human approval and revision checks control writes.

If you later get agent tools, the method carries over, **with faster hands and no less
accountability**.
