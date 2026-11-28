# Glossary

The words this kit uses. One meaning each.

- **Spec**: a one-page file that says the goal, what done looks like, what is out of scope, and the risk tier. Written before any plan.
- **Package**: one slice of the plan that one builder can finish alone. No two packages write the same file.
- **Check**: one pass/fail test for a package: a command plus the result that counts as a pass.
- **Front door**: the few things the rest of the system may ask a module to do. Tests go through it.
- **Risk tier**: Low, Ordinary or High. It decides how many reviewers look at the work (none, one or two).
- **Cost guard**: a hook that stops an agent call or a workflow run that leaves the model or effort unset, or asks for the top effort levels.
- **Retro**: the last step of a build. Each mistake becomes a check, a standards line or a glossary term.
