# Engineering rules

The general rules for this repo. Vendored from Raz's global `~/.claude/CLAUDE.md` so cloud
sessions and contributors get them too. `docs/STANDARDS.md` records only where this repo
differs, and wins on any conflict; `CLAUDE.md`'s working agreements win over both. Don't edit
anyone's `~/.claude/CLAUDE.md` — if a rule here changes, tell Raz so he can sync his global copy.

## 1. Code explains itself; comments explain why

- Prefer a better name, a smaller function, or a clearer type over a comment. If a comment
  explains *what* the code does, the code is wrong — fix the code.
- **Only for what code cannot say:** a non-local constraint, an upstream quirk (link it), an
  invariant the types can't express, or why the obvious approach was rejected.
- **Write fragments, not prose.** No lead-in ("This function..."), no parenthetical asides, no
  second sentence restating the first. If you need a paragraph, the name or the type is wrong.
- **Budget, and it is tight:**
  - A field or property — **one line.** `/** 0-1, fraction of the window used. */`
  - A function docblock — purpose line, the params that earn one, the return. Four lines is
    normal, ten is a rewrite.
  - A file header — **one line**, only when the filename and exports don't already tell you,
    and only to state an invariant.
- **A `@param` or `@returns` line must add what the signature can't:** a unit, range, format,
  default, failure case, or constraint. Delete `@param id - The id.` Delete a `@returns` that
  repeats the return type.
- **Never point at anything outside the code.** No references to CLAUDE.md, STANDARDS, or any
  project doc; no phase, milestone, or ticket names; no "later", "for now", "will be", "Phase 2".
  A link to an upstream bug is fine — a link to our own docs is not. To point at other code,
  name the symbol and stop.
- Never leave history ("added for X", "was broken before"). That belongs in commits.
- A stale comment is worse than none: update or delete it when you touch the code.

## 2. One responsibility, small units

- A file does one thing. ~200 lines is a smell; over 300 needs a reason.
- A function does one thing at one level of abstraction. If you need "and" to describe it, split it.
- One primary export per file; private helpers may share it. A second exported concept is a second file.
- Prefer many small exact files over one long one — the import list then documents the design.
- Delete dead code rather than commenting it out.

## 3. Reuse before rewrite

- Before writing a helper, component, type, or constant, look for the existing one. Extend it
  rather than forking a near-duplicate.
- Two identical shapes are a coincidence; the third is a shared abstraction. Extract at the
  third occurrence, or at the second when the duplication is semantic (same rule, not same text).
- Shared code lives at the lowest common ancestor of its consumers, never copied sideways.

## 4. Structure only when earned

- Solve today's problem. Don't build for the imagined next one.
- Earned when: duplication is real (third occurrence, or second if changing one always
  means changing the other) / a boundary is real (external system, process, or team edge —
  one caller is enough there) / two variations exist in the code today.
- Never: interface with one implementation (except at an external boundary — see 5), base
  class with one subclass, registry/plugin indirection with one entry, config flag no caller
  sets differently, hand-rolled DI.
- Don't invent novel machinery. If you can't describe the shape in a few words, it's too clever.
- Match the patterns already here. If the existing one doesn't fit, use a better one and say
  why in one line — don't silently start a second convention. One prior example is a data
  point, not a convention.
- When the same kind is switched on in several places, move to a lookup table.
- Test: adding the next case should be a data edit, not a refactor.

## 5. Dependency direction

- Services import the core. The core imports nothing from services, framework, or UI.
  Never the reverse.
- Pure core = no framework, no I/O, no clock, no randomness, no env or config reads, no
  globals. Pass time, randomness, and IDs in as arguments. Module-level constants are fine;
  mutable state is not.
- Check: if testing core logic needs a mock of infrastructure, the dependency is pointing
  the wrong way.
- Go through a module's public surface. Reaching into a sibling's internals means that
  sibling is missing an export.
- An external boundary is the one place a single implementation is enough (see 4) — a port
  with one adapter is earned, not speculative.
- No internal barrel/index files; import the real file. A package's single public entry
  point is fine.
- Applies where there's domain logic worth protecting. A script or a thin CRUD endpoint can
  be one file.

## 6. Types and naming

- Strictest type settings the language offers, on. No `any` / untyped escapes — use `unknown`
  and narrow at the boundary. Explicit return types on exported functions.
- Discriminated unions over enums and boolean flags; exhaustive handling with a type-safe default.
- Names: types `PascalCase`; functions a verb phrase; pure helpers named for what they return;
  booleans `is`/`has`/`should`/`can`/`was`; constants `SCREAMING_SNAKE_CASE`. No abbreviations
  that aren't already domain language. A name that needs a comment is the wrong name.

## 7. Errors

- Validate at boundaries only (IO, IPC, HTTP, user input, parsing). Inside the validated core,
  trust your types.
- Expected failures return a typed result (`{ ok: false, reason }` or equivalent), not an
  exception. Reserve `throw` for "this should never happen".
- Never swallow an error silently. Never `catch` without either handling or re-throwing with context.
- Fail loudly in development, degrade gracefully in production.

## 8. Testing

- Pure logic is cheap to test, so test it. Test behavior through the public surface, not internals.
- Never mock the thing under test or the types it owns — a mock that drifts is a test that lies.
- Render/UI/IO glue gets verified by running it, not by ceremonial unit tests.
- Coverage is a judgment call: write the test that would catch a real regression, skip the rest.

## 9. Working with me

- Propose the approach first; wait for my go before writing code. (Elsewhere this allows
  skipping for one-line changes; in this repo `CLAUDE.md` says always wait for an explicit go.)
- Don't commit, push, or open a PR unless asked.
- Don't restructure code you weren't asked to change. Note it instead.
- Match local conventions — naming, formatting, error handling — over these rules. But don't
  propagate architecture you'd flag in review; if the file conflicts with a rule structurally,
  say so.
- Run the project's check command before saying done. Paste the real output; don't paraphrase
  or summarize away a failure. Nothing is done with a failing check.
- Ask when two readings would produce materially different work. Otherwise pick the sensible
  reading, say which one you picked, and continue.
- Say when you're unsure or haven't verified something.
