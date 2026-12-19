---
name: coding-standards
description: The engineering rules (rules.md) plus worked examples, the abstraction checklist, the pattern catalog and TypeScript / React conventions. Load before designing or writing a non-trivial change, before a refactor, or when deciding whether an abstraction is warranted.
---

# Coding standards — the detailed layer

**The rules live in `rules.md` beside this file. This file never restates one.** It carries the
things a rule can't: worked examples, catalogs, and per-stack conventions. Where this file
and `rules.md` appear to disagree, `rules.md` is correct and this file is stale — say so.
`docs/STANDARDS.md` holds this repo's own differences and wins over both.

Read the reference for the stack you're touching:

- `references/patterns.md` — the pattern catalog: which one, and when each is over-engineering
- `references/typescript.md` — types, module layout, results vs throws
- `references/react.md` — components, hooks, state, styling

---

## What §1 looks like in practice

Real before/after. The "before" is what an unconstrained model writes; every line of it
violates §1.

**A field.** Before — four lines of prose for one number:

```ts
  /** Fraction of the window already consumed, 0-1. The SDK sends a fraction
   *  here (0.05 = 5% used), NOT the 0-100 percentage its `/usage` control
   *  response uses for the same idea — confirmed against a real run. */
  readonly utilization: number;
```

After — the fact that would cause a bug, and nothing else:

```ts
  /** 0-1, not 0-100 — the SDK sends a fraction here, unlike its `/usage` response. */
  readonly utilization: number;
```

**A file header.** Before — a roadmap reference and a narration of the obvious:

```ts
// Pure duration formatting for countdowns (the budget gauge's "resets in", and
// the Gym's Bash timeout later). Text only — no clock, no locale.
```

After — delete it. `duration.ts` exporting `shortDuration` already says this. Keep a header
only for an invariant a reader would otherwise violate: `// The only module that imports Electron.`

**A doc reference.** Never write this:

```ts
// Core selectors take `now` as an argument (STANDARDS §7); this is the one
// place the renderer reads it.
```

The standards aren't in the reader's editor, section numbers go stale, and the rule belongs in
the rule file. If the constraint is real and local, state it without the citation:
`// The only clock read below the hook layer.`

**A function.** This one earns what it keeps:

```ts
/**
 * Two largest non-zero units of a duration, coarsest first.
 *
 * @param ms - negative reads as "now"
 * @returns "2d 4h", "1h 12m", "47m", or "now" under a minute
 */
export function shortDuration(ms: number): string {
```

`@param ms` earns its line (behavior at the boundary, not in the type). `@returns` earns its
line (the shape and the fallback). A `@param ms - The duration in milliseconds.` would not —
that is the name and the type.

**The four kinds §1 allows, as examples:**

| §1 kind | Looks like |
|---|---|
| Non-local constraint | `// Replayed in write order.` |
| Upstream quirk + link | `// Pixi v8 leaks the ticker on destroy — https://github.com/...` |
| Invariant types can't express | `// Every pending ask resolves exactly once.` |
| Why not the obvious thing | `// Polling, not a watcher: fsevents misses renames on APFS.` |

Note how short they are. Anything outside those four is deleted: section banners,
`// loop over items`, `// constructor`, commented-out code, TODOs with no owner.

---

## Is this abstraction warranted?

**Apply §4's gate first** — is the problem real today, and is it duplication, a boundary, or
a variation? If §4 says no, stop here.

If §4 says yes, these four questions decide *whether the abstraction you have in mind is the
right one*. They add to the gate; they don't restate it.

1. **Does it remove a decision, not just characters?** Deduplicating text that happens to
   match is not a reason. Deduplicating one rule expressed twice is.
2. **Can you name it with a noun from the domain** — without `Manager`, `Helper`, `Util`,
   `Handler`, `Base`, `Abstract`, `Wrapper`, or a bare `Service`? If not, the concept isn't
   real yet. Write the concrete code and wait for the name to appear.
3. **Is it removable?** One you can delete in a single commit is cheap. One that every module
   imports is not.
4. **Which existing pattern is it?** Check the project's own pattern map first
   (`docs/STANDARDS.md` §2) and reuse what's there. No precedent → `references/patterns.md`.

**Smells that mean you already over-abstracted:** an interface with one implementation *and*
no test double and no external boundary; a factory that returns the same class every time;
a config object with one shape; a generic parameter instantiated at exactly one type; a
lifecycle hook nobody implements.

---

## Coupling: additional tests

§5 gives the primary one (mocking infrastructure to test core logic). These catch the rest:

- Can you delete the UI and keep the logic compiling? If no, logic leaked into the view.
- Does changing a vendor type force edits beyond the adapter? If yes, the boundary is missing.
- Count the imports at the top of the file. More than ~10 in a non-entry file usually means
  it has more than one responsibility.
- Does the module expose its data or its decisions? Exposing data invites callers to
  reimplement the decision.

---

## Reviewing your own change before reporting it

Walk the diff against the rules, in this order:

1. Reread it as a stranger. Anything needing a comment to follow — rename or split it (§1).
2. New exported functions without a docblock (§1) — add them.
3. Comments that restate the line below (§1) — delete them.
4. Files or functions past the size in §2 — justify or split.
5. Near-duplicates of something that already exists (§3) — reuse instead.
6. New abstractions that fail §4's gate — inline them.
7. Anything §5 forbids in the core: a clock read, an env read, a vendor import, module-level
   mutable state.
8. `any`, untyped `catch`, swallowed errors, stray `console.log` (§6, §7).
9. Run `npm run check` and paste the real output (§9).
