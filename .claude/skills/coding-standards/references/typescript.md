# TypeScript conventions

## Compiler
`strict` plus `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`,
`verbatimModuleSyntax`, `isolatedModules`. Turning one off needs a recorded reason.

## Types
- `interface` for object / props / state / event shapes. `type` for unions, aliases, utilities.
- No `enum` — union of string literals. They're structural, debuggable, and tree-shake.
- Discriminated unions for anything with a `kind`/`type` tag. Exhaustive `switch` with a
  `default` that is type-safe (`assertNever(x)` or return unchanged state) — never a silent fallthrough.
- §6's no-`any` rule in TS: take `unknown` at the boundary and narrow it with a type guard or
  a schema parse (zod/valibot).
- §6's explicit-return-type rule also covers hooks and class methods, not just functions.
- Domain types in the pure core are deeply `readonly` (`readonly T[]`, `readonly` fields). The
  compiler then enforces "nothing mutates state"; build fresh objects (`[...xs, x]`, never `.push`).
- Brand primitives that must not be interchanged: `type AgentId = string & { __brand: "AgentId" }`.

## Modules
- §5's barrel ban in TS means no `index.ts` re-export files: `import { reduce } from "../core/reducer.ts"`.
  A registry module that imports siblings to build a lookup table is code, not a barrel — fine.
- Relative imports. No path aliases unless the build already requires them project-wide.
- `import type { ... }` for type-only imports (required under `verbatimModuleSyntax`).

## Results vs throws
```ts
type Result<T> = { ok: true; value: T } | { ok: false; reason: string };
```
Expected failure → `Result`. Impossible state → `throw new Error(...)` with context in the message.
Never `catch (e) {}`. Never `catch (e) { console.log(e) }` and continue as if nothing happened.

## Async
- `async` functions return `Promise<T>` explicitly. Don't mark a function `async` purely for
  style — except deliberately, to pin the return shape (note it if so).
- No floating promises: `await`, `return`, or `void` them explicitly.
- Cancellation: pass an `AbortSignal` rather than inventing a `cancelled` flag.
