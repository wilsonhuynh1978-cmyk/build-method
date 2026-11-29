# Glossary

What this is: the eleven words this kit uses, and what each one means. Read it before the other files,
whether you are a person or an AI. Every word here has exactly one meaning, so if two files seem to
use a word differently, one of them is wrong.

Why bother? When you and an agent call the same thing by two different names, the agent guesses.
Guesses are where bugs come from. One word per thing is the cheapest bug fix there is.

- **Spec**: a one-page file that says the goal, what done looks like, what is out of scope, and the risk tier. You write it before any plan, the way you'd agree the drawings before anyone buys bricks.
- **Package**: one slice of the plan that one builder can finish alone. No two packages write the same file. Think of one lane on a road.
- **Check**: one pass/fail test for a package: a command, plus the result that counts as a pass. If you can't say what a pass looks like, you don't have a check yet.
- **Front door**: the few things the rest of the system may ask a module to do. Tests go through it, like a visitor ringing the bell instead of climbing in a window.
- **Risk tier**: Low, Ordinary or High. It decides how many reviewers look at the work: none, one or two. The more damage a mistake could do, the more eyes you want.
- **Cost guard**: a hook that stops an agent call or a workflow run that leaves the model or effort unset, or asks for the top effort levels. It works like a spending limit on a card.
- **AI Brain**: for chatbot-only work, a small knowledge map in the instructions, plus the knowledge itself in files (wiki pages, skills, a memory file). It's a library with a good index, not one giant book. See `CHATBOTS.md`.
- **Smart zone**: the early part of a chat, while it is short and focused and the model still holds everything you told it. Keep chats and jobs small to stay in it. Think of a clear desk before the pile builds up.
- **Dumb zone**: the stretch of a long chat where the model starts forgetting and making things up. Don't fight your way out with more messages. It's what is left once the Smart zone's desk is piled too high. Leave with a handoff.
- **Handoff**: the note one chat writes for the next one: goal, decisions, what's done, what's next, files involved. It's the shift-change note a nurse leaves for the next nurse.
- **Retro**: the last step of a build. Each mistake becomes a check, a standards line or a glossary term, so you never have to say the same correction twice.
