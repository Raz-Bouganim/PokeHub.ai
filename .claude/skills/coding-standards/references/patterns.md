# Pattern catalog

`rules.md` §4 says *when* structure is earned. This says *which*, and — more useful —
when each one is the wrong answer.

**Before anything here: use what the project already uses.** A codebase with one consistent
mediocre pattern is easier to work in than one with five optimal ones. Check the project's
pattern map first (`docs/STANDARDS.md` §2).

---

## Creation

| Pattern | Right when | Over-engineered when |
|---|---|---|
| **Factory function** | The concrete type or wiring varies, and callers should get a handle with a small verb surface instead of internals | It returns the same class every time with no branching — just call the constructor |
| **Builder** | Construction takes many optional params and invalid combinations exist | Fewer than ~4 params, or an options object already reads fine |
| **Dependency injection** | The framework provides it (Nest, Angular), or a real second implementation/test double exists | You are hand-rolling a container. Pass the dependency as an argument instead |

## Variation in behavior

| Pattern | Right when | Over-engineered when |
|---|---|---|
| **Lookup table** | Behavior keyed by a finite `kind`. Adding a case becomes a data edit | The map has two entries and will never grow — an `if` is honest |
| **Strategy module** | Each case carries real logic, not just a value. One module per strategy against a shared type | The "strategies" are one-liners; that's a lookup table |
| **State machine** | Transitions are constrained and illegal ones are a real bug class (uploads, checkout, agent lifecycle) | Two states — that's a boolean |
| **Null object** | The absent case has sensible do-nothing behavior used in many places | It hides a genuine error the caller should handle |

## Boundaries

| Pattern | Right when | Over-engineered when |
|---|---|---|
| **Adapter** | An external shape (SDK, API, vendor type) enters your domain. **One caller is enough** — the value is isolation | You control both sides and neither will change |
| **Repository** | Isolating persistence so the domain doesn't import the ORM. One implementation is fine | It's a pass-through with one method per ORM call and no domain meaning — that's just indirection |
| **Facade** | A wide or awkward API you own the use of, reduced to a few verbs | The underlying API is already small |
| **Anti-corruption layer** | Integrating a legacy or badly-modelled system whose concepts don't match yours | A single field rename |

## Behavior wrapping — including decorators

Two unrelated things share the name; keep them straight.

**The decorator pattern** — wrap a thing to add behavior without changing it. In JS/TS it is
almost always a higher-order function, not a class:

- Wrapping a client with retry, caching, logging, timing, or rate-limiting
- Middleware / pipeline chains (Express, Nest interceptors, Redux middleware)
- React higher-order components (though a hook usually beats an HOC now)

Right when: the cross-cutting concern is genuinely orthogonal and applies to several subjects.
Over-engineered when: one subject, one concern — just write the code inline.

**Language/framework decorators** (`@Injectable()`, `@Component()`, `@Entity()`, `@Get()`) are
not a design choice; they're the framework's dialect. The rule is: **use the framework's own
seam rather than reimplementing it.** A custom decorator is worth it only when it removes
repetition; a decorator that wraps one call site is worse than the call.

## Flow of change

| Pattern | Right when | Over-engineered when |
|---|---|---|
| **Observer / event stream** | One-way propagation; the producer shouldn't know its consumers. Replaces polling | A direct call would do. Events for everything makes control flow unfollowable |
| **Pub/sub bus** | Genuinely decoupled producers and consumers across modules | Two modules that could just import each other — you've traded a clear dependency for a hidden one |
| **Command** | Actions need to be queued, logged, undone, or replayed | Calling the function is enough |
| **Pure reducer over an append-only log** | State must be rebuildable, replayable, or auditable | Ordinary CRUD state — this buys nothing and costs a lot |

## Modelling

| Pattern | Right when | Over-engineered when |
|---|---|---|
| **Value object** | A primitive carries rules (Money, EmailAddress, DateRange) and mixing them up is a real bug | A plain string with no invariant |
| **Result type** | Expected failure that the caller must handle | Genuinely exceptional conditions — throw |
| **Template method / inheritance** | Rarely. Prefer composition | Almost always. An abstract base with one subclass is a code smell, not a pattern |

---

The naming test for whether a concept is real yet is question 2 of the checklist in SKILL.md.
