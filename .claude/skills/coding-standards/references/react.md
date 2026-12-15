# React conventions

## The split
**Components render. Hooks and selectors decide.** A component body is JSX plus handlers that
call into a hook. No data shaping, no sorting, no formatting in the body.

- Derived from domain state → a pure selector function (testable without React).
- Stateful UI behavior (a queue, a composer, a filter) → a custom hook in `hooks/use-*.ts`.
- The page/shell component is thin wiring.

## Components
- One component per file, `PascalCase.tsx` named for the component. A private sub-component may
  share the file only if it will never be reused.
- Split when it exceeds ~80 lines, or the instant a piece of it is reused.
- Props: a named `interface FooProps`. No inline prop object types. No `React.FC`.
- **Reuse before re-rendering markup.** If two places render the same shape, it's a component.
  A named `<BuildingCard>` beats a fourth nested `<div>` another file also has.
- Keep the tree shallow: a wrapper that exists only to group for CSS usually wants to be a component.
- Composition (`children`, slots) over boolean prop explosions. Three `variant`-ish booleans → one union prop.

## State
- Server state belongs in a query library (TanStack Query / RTK Query), not `useState` + `useEffect`.
- Derive, don't duplicate: if it can be computed from existing state during render, compute it.
- `useEffect` is for synchronizing with something outside React. Not for deriving values, not
  for reacting to prop changes, not for fetching when a query lib is present. Every effect gets
  a cleanup if it subscribes.
- Lift state only to the lowest common ancestor. Context for genuinely global, rarely-changing
  things; not as a state manager.
- `useMemo`/`useCallback` only for a measured cost or a required stable identity — not by default.

## Styling
- CSS Modules (or the project's existing system), one `.module.css` co-located per component.
  No `style={{}}` for static styling.
- Values computed from state pass as CSS custom properties: `style={{ "--hue": hue }}`, consumed
  in the stylesheet.
- Global stylesheet holds resets, tokens, and true global layout only.

## Lists and keys
Stable domain ids as keys. Array index only for a list that is never reordered, filtered, or removed from.

## Accessibility
Semantic elements first; a `<div>` with `onClick` needs a role, tabIndex, and key handling — so
use a `<button>`. Every input has a label. Focus is managed on route change and modal open.
