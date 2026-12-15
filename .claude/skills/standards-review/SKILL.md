---
name: standards-review
description: Audit the current change against the coding standards (global rules + docs/STANDARDS.md), then report, or fix with --fix. A standards review, not a bug hunt.
argument-hint: "[--fix] [path or branch, defaults to the uncommitted diff]"
allowed-tools: Bash(git diff:*), Bash(git status:*), Bash(git log:*), Bash(git merge-base:*), Read, Grep, Glob, Edit, Skill
disable-model-invocation: true
---

Audit the change described by `$ARGUMENTS` (default: the uncommitted working-tree diff,
staged and unstaged) against our coding standards. This is a **standards** review — style,
structure, documentation, coupling, abstraction. It is not a bug hunt; use `/code-review` for that.

## Steps

1. Load the `coding-standards` skill for the rules (`rules.md`), the detailed checklist, and the
   per-stack reference matching the files in the diff.
2. Read the project's own standards (`docs/STANDARDS.md`, `CLAUDE.md`).
   **Project rules win over global rules on any conflict** — say so explicitly if one applies.
3. Get the diff:
   - no argument → `git diff HEAD` plus untracked files
   - a path → that path's current contents
   - a branch → `git diff $(git merge-base HEAD <branch>)...HEAD`
4. Read each changed file in full — a diff hunk hides file-level problems (size, second
   responsibility, a duplicate of an existing helper).
5. Check against the rules in the `coding-standards` skill's `rules.md`, by section. Cite the
   section, don't restate its thresholds — the file is the authority:
   - **§1 Comments** — new exported functions missing a docblock; comments that restate code;
     history or dead code left behind; stale comments not updated.
   - **§2 Size & responsibility** — files or functions past the stated bar; a second exported
     concept sharing a file.
   - **§3 Reuse** — does an equivalent already exist here? Grep before concluding it doesn't.
   - **§4 Structure** — anything newly introduced that fails the gate, plus the four questions
     in the skill. Flag under-abstraction too: a third copy, or one `kind` switched on in
     several places.
   - **§5 Dependency direction** — framework or IO in the core, clock/env/randomness reads,
     vendor types past the adapter, module-level mutable state, reaching into a sibling's
     internals, new internal barrel files.
   - **§6 Types & naming** — `any`, missing return types on exports, boolean flags that want
     a union, names that need a comment.
   - **§7 Errors** — swallowed catches, throws used for expected failures, unvalidated
     boundary input.
   - Per-stack rules from the matching reference file.

## Output

Group findings by file, most important first. For each:

- `path:line` — one sentence naming the violation and the rule it breaks
- the concrete fix (the rename, the split, the deletion), not a lecture

Then a short verdict line: what's clean, and the single highest-value change if you make one.

Be strict but honest — do not invent findings to fill the report. If the change is clean, say
so in one line and stop. Never flag a deliberate, documented project exception as a violation.

If `$ARGUMENTS` contains `--fix`, apply the findings to the working tree afterwards (smallest
change that satisfies the rule, no opportunistic rewrites), then run `npm run check` and report
its real output.
