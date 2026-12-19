# Promptopolis (PokeHub) — progress archive

Full session-by-session "Done" entries moved out of `PROGRESS.md` on 2026-12-15 so `/kickoff`
stays cheap. Read only when you need the detail behind a past change. Newest first.

- **2026-09-11** — **The encounter dialog — Phase 2's last item.** `npm run check` (184 tests,
  was 169) + `npm run build` green. Committed on `phase-2-subagent-tethering`.
  - New `core/text/tool-impact.ts`, pure and unit-tested (15 tests): `toolImpact(toolName,
    rawInput)` derives a real verb + target + optional count from the raw input alone, never an
    estimate — line counts for `Write`/`Edit` content, literal `rm`/`rmdir` argument counts
    (bailing to no count the moment any argument could be a glob, `$var`, or backtick
    substitution), a chained-command count for anything else, and a `hiddenWrite` flag off a
    reused `WRITE_SMELLS` hit. `describeImpact()` turns that into the dialog's sentence
    ("wants to delete 3 named targets"), pluralized, never fabricating a number.
  - `EncounterDialog.tsx`: the agent's name + quantified sentence, the bare real target (full
    command or path, not truncated), an optional caution line on a hidden-write hit, and an
    "inspect raw input" toggle replacing the old always-on `JSON.stringify(input)` dump.
  - Live-verified in Chrome via the throwaway stub (see PROGRESS.md Gotchas) across Bash (`rm -rf ./dist &&
    yarn build --force` → "delete 1 named target"), Edit (3-line replace), a hidden-write Bash
    command, Write (4-line create), the inspect toggle, and a refusal — all correct, console
    clean, stub deleted afterward.
  - A `/standards-review` pass caught and fixed two real issues in the new module before this
    was reported done: the file header cited "VISION" by name (CLAUDE.md §1 bans referencing
    project docs from comments) and `ToolImpact`'s fields weren't `readonly` (STANDARDS §4 —
    `core/` types must be deeply readonly).
  - The user asked for a further comment pass after that: several field/function comments
    restated what the name and type already said (`verb`, `count`, `describeImpact`'s whole
    body) and were cut; `toolImpact`'s two parameters were renamed `toolName` / `rawInput` so
    neither needs a `@param` line, leaving the docblock as a purpose sentence + `@returns`.

- **2026-09-11** — **Phase 2 Slice 4: the visible rate-limit / budget gauge.** VISION's PP/Money
  row, end to end. `npm run check` (169 tests, was 152) + `npm run build` green. Committed
  (`f74b639`) on `phase-2-subagent-tethering`.
  - **Shape confirmed against a real run first, and the plan in this file was half wrong.** The
    published `.d.ts` types `SDKRateLimitInfo` as flat (`status` / `utilization` / `resetsAt` /
    `rateLimitType`) with no `unifiedWindows` at all — but a real `rate_limit_event` frame DOES
    carry `rate_limit_info.unifiedWindows.{five_hour,seven_day}`, each `{ utilization, resetsAt }`.
    `utilization` is a FRACTION (0-1), and `resetsAt` is epoch SECONDS. (The `.d.ts`'s other
    rate-limit shape, `SDKControlGetUsageResponse.rate_limits`, is a different mechanism — an
    on-demand `get_usage` control request — and uses 0-100 percentages with `resets_at`. Don't
    mix them up.) `translate` narrows `rate_limit_info` by hand for exactly this reason and
    converts seconds to ms at the boundary, so nothing downstream knows.
  - **Pipe:** `translate.ts` `case "rate_limit_event"` → new `rate_limit.updated` event
    (`source: "system"`, `RateLimitStatus` / `RateLimitWindow` / `RateLimitReading` in
    `core/events.ts`) → `WorldState.rateLimit` (`RateLimitState`, world-level — the budget is
    the account's, not an agent's) → `rateLimitBudget(world, now)` in `core/selectors.ts`.
  - **First world-level event.** Every other event folds into one agent; this one folds into the
    world, and the reporting agent still gets its seq/ts bump (the event really is a line in its
    log). `freshestReading()` keeps the newer of held-vs-incoming by comparing the two events'
    own `ts` — every session reports the same account-wide number, so with N agents the readings
    interleave and on replay the older one can arrive last.
  - **Renderer:** `components/BudgetGauge.tsx` + `.module.css` — two bars (5h, 7d), percent left,
    `resets in …`, red under the 15% line (`BUDGET_LOW_FRACTION`, same line as the HP bar), and a
    `running low` / `rate limited` flag off `status`. Absent entirely when no session has reported
    a reading, rather than drawing zeros. It owns its own 30s clock tick (`hooks/use-now.ts`) so a
    minute-resolution countdown doesn't re-render the whole app. `core/text/duration.ts`
    `shortDuration()` formats the countdown (pure, unit-tested; the Gym's Bash-timeout timer wants
    the same helper later).
  - **Verified** three ways: 17 new unit tests (reducer + selectors + translate against the
    recorded payload); a real `npm run spike` run, where the frame arrived and landed in
    `world.rateLimit` as `{ utilization: 0.18, resetsAt: 1789129200000 }`; and the stub in a real
    Chrome tab, driven through all four states — no reading (no panel at all), `allowed` (78%/93%
    green, no flag), `allowed_warning` (5h 9% red + amber "running low", 7d still green), and
    `rejected` (0%, red "rate limited"). The live pass caught two things headless could not: the
    low colour is correctly per-row (only the 5h figure reddened), and a stale reading pushed
    from a second agent AFTER the rate-limited one did not overwrite it — `freshestReading()`
    holds in the running app, not just the unit test. Console clean.
  - **A standards-review pass ran before hand-off** and fixed four of its own findings: a docblock
    claiming the HP bar already used the 15% line (it is still a placeholder with no number), a
    `window` parameter shadowing the browser global, a `.low + .figure` CSS rule that coupled the
    figure's colour to DOM sibling order (now `.row.low .figure`), and a conditional spread in
    `reduce()` that read worse than a plain early return.

- **2026-09-08** — **Phase 2: both Slice 2 loose ends + Slice 3 (town overview), then a
  readability/modularity refactor of the whole session's changed files.** `npm run check`
  (152 tests, was 141) + `npm run build` green, live-verified in Chrome via the stub.
  Committed 2026-09-09 on branch `phase-2-subagent-tethering` (not merged).
  - **Loose end #1 — subagent dispatch.** `builder.ts` `tools` includes `Task` + `Agent` (wire
    name); no other class does. `registry.test.ts` asserts it. A Builder is already
    unrestricted so it launders nothing; a restricted class + `Task` could route a write
    through an un-gated subagent.
  - **Loose end #2 — subagent permission attribution.** New `agent/tool-call-owners.ts`:
    `toolCallOwners(rootId, rootName)` indexes `translate`'s own `tool.started` / `agent.spawned`
    drafts as `session.ts` logs them and answers `resolve(toolUseId) → { id, name }`. Timing
    holds — the assistant `tool_use` message is fully processed before the SDK invokes
    `canUseTool` for it. `session.ts`'s `canUseTool` stamps the asker on
    `permission.requested` / `permission.resolved` (user path + bash-guard refuse path) + the
    `PermissionAsk`. `AgentSupervisor.PendingAsk` gained `sessionAgentId`; `handle.done.finally`
    → `resolveAsksForSession` fails a subagent's orphaned asks closed. `tool-call-owners` is
    unit-tested (4 tests); the `session.ts` wiring still wants a real spike run.
  - **Slice 3 — town overview.** `core/town.ts`: `townBuildings(world)` groups `agentList` by
    `cwd` (the only project signal), label = last path segment, tallies `needsAttention` /
    `busy` / `done`. 6 tests in `core/__tests__/town.test.ts`. `hooks/use-map-zoom.ts` holds
    only `focusedProject` and derives `view` + `focused`. DOM view (dashboard tier, not Pixi):
    `TownView` → `BuildingCard` → `StatusDot` (a new reusable status-coloured dot;
    `BuildingCard` is one card — head + dots + tally). `MapPanel` holds the breadcrumb
    (`Town` / `Town / <label>` + `← town`) and toggles both views with `hidden` so `WorldMap`
    never unmounts. Single-project worlds: header stays "Map", no town.
  - **Refactor pass (this session's ask).** STANDARDS §9 rewritten (readable code first, short
    comments only where needed, JSDoc only where the signature doesn't say it, one-line module
    headers) + §6 reuse rules + §3 "prefer many small exact files" — the convention now matches
    how the user wants it written. Applied to every changed file: long comment blocks trimmed;
    `WorldMap.tsx` (was ~420 lines) split into `components/world-map/` —
    `geometry.ts` (pure layout maths + room data, no Pixi), `sprite.ts` (one sprite: make +
    draw), `rooms.ts` (`drawRooms`), `render-agents.ts` (the layout loop + tethers), and the
    `.tsx` keeps only the Pixi lifecycle; `App.tsx` map panel extracted to `MapPanel.tsx` so
    the shell is thin again; town selector moved `core/selectors.ts` → `core/town.ts`; subagent
    attribution extracted `session.ts` → `agent/tool-call-owners.ts`.
  - **Verified live in Chrome** (stub reverted after) both before and after the refactor —
    identical behaviour: a 3-project / 6-agent scenario → town shows 3 cards, correct tallies,
    attention border on the blocked project; card click → filtered building view with the
    subagent tether intact; `← town` returns; dot click selects without zooming; a `sub-…`
    `permission.requested` + ask → encounter names the subagent, the child row goes `blocked`
    while the parent stays `working`; single-project reload → "Map" view, no regression. No
    console errors.

- **2026-09-08** — **Phase 2 Slice 2b: subagent tether in `WorldMap.tsx`.** Subagents
  (`AgentState.parentAgentId !== null`) render as a smaller sprite (`SUB_BODY_R` 6 vs `BODY_R`
  9) in their own room, with a thin line in the child's identity colour from the child to the
  parent sprite (+ a small dot at the parent end); the line fades (alpha 0.15) when the child
  or parent is exited/idle, and is skipped entirely when the parent has no sprite (unknown id —
  no crash). All ring radii (`identity`, `blocked`/`erroring`, `selection`) are now `r`-relative
  so they scale with the smaller body. Tethers are a single `Graphics` added to `layer` first
  so they draw beneath every sprite; redrawn each `renderAgents` after all positions are final.
  No position offset (the line carries the relationship) — noted as a possible refinement.
  Verified live in Chrome via the throwaway stub across: 2 children in different rooms, a child
  exiting (line fades), the parent moving rooms (lines follow), an orphan child (unknown
  parent → no line), a blocked child, selecting a subagent (selection ring scales), and a full
  replay of a real `npm run spike` subagent log. `npm run check` green, 141 tests (no new —
  Pixi render, not unit-tested; covered by live verification). `WorldMap.tsx` only.
  `scripts/_dump-task.mjs` deleted (throwaway from 2a).

- **2026-09-08** — **Phase 2 Slice 2a: subagent tethering — data layer.** The SDK surfaces a
  subagent inside the *parent's* `query()` stream (one session id), tagging every message with
  a top-level `parent_tool_use_id`; dedicated `system/task_started` + `task_notification` frames
  bookend it. `translate.ts` now: mints a stateless child id `sub-<Agent-tool-use-id>` (the same
  id appears on all three frame types), emits `agent.spawned` (+`agent.prompt`) for the child
  from `task_started` (gated `task_type === "local_agent"`), attributes any
  `parent_tool_use_id`-tagged message's events to the child, and exits the child on
  `task_notification`. `AgentSpawnedEvent.parentAgentId?` (optional — old logs replay);
  `AgentState.parentAgentId`; `subagentsOf()` selector; `session.ts` passes
  `forwardSubagentText: true` (so a child gets a thought bubble) and threads `cwd` into
  `translate`. Reducer: `agent.spawned` no longer force-resets an already-progressed agent
  (out-of-order tolerance), and drops `agent.exited` for an id never spawned (filters phantom
  backgrounded-Bash `task_notification`s). `npm run check` green, **141 tests (was 129)**.
  Verified end-to-end against a real `claude` stream via `npm run spike` (parent dispatches a
  general-purpose subagent that runs Bash and reports back; child spawns tethered, works, exits
  0; parent's Agent tool.finished → turn_finished → idle). Rendered in Slice 2b.

- **2026-09-05** — **Phase 1.5 — coding standards + refactor. MERGED to `main`** (PR #1, merge
  `91a8bd1`). Branch `phase-1.5-coding-standards`, 11 commits, one reviewable slice each,
  `npm run check` + `npm run build` green throughout, 129 tests (was 120), a real-`claude`
  spike verifying the pipeline end-to-end, full live-in-Chrome renderer verification via the
  stub, plus a `/code-review` pass (clean) and two agent-run QA passes. What landed:
  - **Tooling** — Prettier (printWidth 100) + flat-config ESLint
    (`typescript-eslint` recommended-type-checked + stylistic, `eslint-plugin-react-hooks`,
    architectural import-boundary rules as `no-restricted-imports`, `eslint-config-prettier`).
    `npm run check` = typecheck + lint (`--max-warnings 0`) + format:check + test.
  - **`docs/STANDARDS.md`** — the code-conventions doc (architecture boundaries, the six
    sanctioned design patterns, file org, TypeScript, naming, React, purity, error handling,
    comment/JSDoc format, testing, tooling). Referenced from `CLAUDE.md`.
  - **Structure** — tests → `__tests__/`; `core/text.ts` → `core/text/` (4 modules);
    `core/classes.ts` → `core/agent-class/` (`AgentClassPolicy` per class + shared
    `bash-guard.ts` + `registry.ts`); `main/index.ts` → `AgentSupervisor` class + pure
    `spawn-id.ts`; renderer → `App.tsx` shell (75 lines, was 306) + `components/` + `hooks/`;
    CSS Modules per component + `styles/global.css` tokens (was one 594-line `index.css`).
  - **Types** — `core/` types deeply `readonly` (the compiler now enforces "the reducer never
    mutates"); explicit return types on every non-trivial function; JSDoc `@param`/`@returns`
    on exports.
  - **Legibility fix + verify cycle** (last 3 commits) — a QA agent found the per-agent
    identity colour (`agentColor(id)`, `hsl(h,65%,65%)`) was too faint as text tint and absent
    from the focus panel. New `<AgentDot>` solid swatch beside every agent name (raw log, agent
    list, focus header); focus panel gets an `--agent-color` left-border; selected agent-list
    row keeps its identity stripe; the 4 missing `.status-*` colours added, matched to the map
    sprite tints. A verification agent then caught that `main.tsx` imported components before
    `global.css` so the focus stripe was dead code — fixed by importing `global.css` first.
  - Deviations from the plan, both in STANDARDS.md: Prettier printWidth **100** not 80 (the
    source was already ~100); ESLint base is **recommended**-type-checked not strict (strict
    flagged 220 mostly-stylistic issues). A few rules tuned — see `eslint.config.js` comments.
- **2026-09-05** — **Phase 2 Slice 1: multi-agent map legibility** — `WorldMap.tsx` now tiles
  each room's interior into one non-overlapping cell per agent (`tileRoom()`: columns sized from
  room width, rows capped so each keeps ~50px vertical; past the cap, columns narrow instead of
  rows compressing) and truncates every label to its own cell width (`fitMono()`, replacing the
  fixed 36-char cut). N agents sharing a location — the Route especially — no longer overprint
  each other's name/bubble labels. Verified live in Chrome (stub technique) across 3 scenarios:
  3 on the Route, a mixed 9-agent crowd, and 8 forced into one room (4×2 grid). tsc clean, 120
  tests pass (no new tests — Pixi render logic, not unit-testable reducer code; covered by live
  verification). Only `WorldMap.tsx` changed.
- **2026-09-05** — **Phase 1 end-to-end verification — Phase 1 declared done, moving to
  Phase 2.** Two-part check. (1) Real pipeline, headless: `npm run spike` ran a real Builder
  (`claude` 2.1.261) against a throwaway repo — walked Library→Forge→Gym, raised real
  `canUseTool` asks, wrote correct code, `npm test` passed, ended `turn_finished`→`idle`→clean
  stop. Journal captured `+2 / -1` diffs, Read line-counts, verbatim transcript; reducer output
  matched. (2) Renderer, live in Chrome via the throwaway `pokehub-stub.js` technique (see
  Gotchas) driven with real-shaped replayed events: map (4 rooms + Route, sprite room placement,
  status tint, per-agent accent ring, selection ring), encounter dialog (command shown, Always
  gated on `canRemember`), AgentFocus (conversation + `journal (N)` tabs, turn grouping,
  kind-coloured borders, diffs, ✓/✕ marks, recent-tools trail), raw log (per-agent colour +
  `only <agent>` filter), composer (follow-up mode on select, `followUpAgent` clears the prompt,
  exited-agent → spawn-mode + yellow notice), erroring/exited sprite states — all correct.
  tsc clean, 120 tests pass. **Could not** drive a real agent through the actual Electron window
  (claude-in-chrome can't touch the `BrowserWindow`); the two halves are each verified and the
  main↔renderer IPC glue is unchanged since prior live verification. **One rough spot, not a
  Phase 1 blocker, now the first Phase 2 target:** two agents parked on the Route overlap their
  name/bubble labels — `clampCenteredX()` handles edge-clipping, not inter-sprite collision.
  No code changed this session (stub file + its `index.html` script tag added then reverted).
- **2026-09-05** — **Room-set/encounter-dialog audit + two map legibility fixes** (Phase 1).
  Drove the renderer live through Chrome using a synthetic `window.pokehub` stub (see
  Gotchas) rather than asking the user to eyeball it. Found the room set (Library/Forge/
  Gym/Center + Route) and the encounter dialog already functionally complete — multi-agent
  layout, status tinting, per-agent accent rings, selection highlight, queued asks, and
  `canRemember`-gated buttons all work correctly. Fixed two real bugs in `WorldMap.tsx`: (1)
  the `⏸` pending-permission glyph rendered as a tofu box in Pixi's canvas-drawn monospace
  font — replaced with plain text (`wait: <tool>`); (2) a long agent name or thought bubble
  centered on a sprite near the canvas edge rendered partly or fully off-screen — new
  `clampCenteredX()` keeps both labels' absolute screen position inside the canvas margins.
  Also investigated and **ruled out** a third apparent bug (an exited agent's name label not
  rendering at all) — isolation testing showed it only occurs when many agents are pushed in
  a single synchronous batch (a test-harness artifact), not under normal one-event-at-a-time
  usage; not fixed, since there was nothing real to fix. tsc clean, 120 tests pass (no new
  tests — this was a rendering/visual fix, covered by live verification, not unit-testable
  reducer logic).
- **2026-09-05** — **cwd field normalization** (Phase 1, prior session's "start here"). New
  `normalizeCwd()` in `main/index.ts`: `.trim()`s the composer's folder input and expands a
  leading `~`/`~/` to `os.homedir()` before it reaches `spawnAgent`/`query()`. tsc clean, 120
  tests still pass (no new tests — `src/main` has no test coverage at all, since importing it
  drags in `electron`; consistent with existing practice, not a gap introduced here).
- **2026-09-05** — **Journal with diffs** (Phase 1, the prior session's "start here"). New
  `JournalEntry` (`AgentState.journal`, uncapped) extends `Pick<RecentTool, "toolCallId" |
  "tool" | "target" | "ok">` and adds `kind` (read/write/other), `summary`, and `turn`
  (`promptCount` at call time). New `toolKind()` and `summarizeToolOutput()` in `core/text.ts`;
  the latter duck-types the SDK's `tool_use_result` (`structuredPatch`+`gitDiff` for
  Edit/Write, match/file counts for Grep/Glob, `file.content` for Read) into the `+N / -M` /
  line / match summary, wired into `translate.ts`'s `tool.finished` draft. New `AgentFocus.tsx`
  tab (conversation / journal) rendering turn-grouped entries with a kind-coloured left border
  plus a shared ok/fail/in-flight mark. Verified live via `npm run dev` across four manual
  scenarios (grouping + diffs, refusal handling, Grep/Read line counts, abandoned-entry-on-exit)
  — two of which surfaced real SDK-shape bugs mid-verification (see PROGRESS.md Gotchas). A `/code-review`
  fork found 9 issues on the diff; fixed the 5 real ones (refusal recorded as a failure in the
  journal/`recentTools` trail; a brand-new file's Write always summarizing "+0 / -0"; a message
  batching >1 `tool_result` able to misattribute its summary; a journal entry stuck "in flight"
  forever once its owning agent exits; duplicated mark/class helpers) and consciously skipped 3
  (see PROGRESS.md Decisions). 120 tests (was 99).
- **2026-09-05** — **Per-agent raw-log filter + stable agent colour** (Phase 1, the prior
  session's "start here"). New `agentHue(agentId)` in `src/core/text.ts` (pure hash → hue
  0-359, tested). `App.tsx`'s raw-log panel gained an "only `<name>`" checkbox that appears once
  an agent is selected (default stays the interleaved "all" view); every log row now shows a
  coloured agent-name tag + matching left-border accent, and the agent-list rows in the left
  panel got the same colour treatment. `WorldMap.tsx` sprites gained a thin per-agent accent
  ring (`hsl(...)` string, Pixi's `Color` parses CSS colour strings directly) independent of
  the status-tint fill, so the same agent reads the same colour in the map, the agent list, and
  the raw log. 99 tests (was 96). Verified live via `npm run dev`.
- **2026-08-30** — **Full assistant-text capture + agent-focus view** (Phase 1, finding #2
  from the pass test). Verified live with a Scout on the PokeHub repo across 4 turns. New
  `agent.message` event carries the verbatim reply; `translate` emits **one** per prose block
  (no more paired `agent.thinking` prose — the reducer derives the bubble via `bubbleLine`).
  `AgentState` gained `transcript` (`TranscriptEntry[]`, cap 100 + `transcriptDropped`
  counter), `recentTools` (`RecentTool[]`, cap 8, survives `tool.finished`). New
  `AgentFocus.tsx` panel: conversation (user turns rendered verbatim, assistant turns through
  a new dependency-free `Markdown.tsx`), recent-tools trail with ◌/✓/✕, HP-bar placeholder.
  Sprites are clickable (`pointertap` → select) with a selection ring. New shared
  `src/core/text.ts` (`bubbleLine`, `toolTarget`). 96 tests (was 68). Two review passes: 3
  cleanup findings then 5 more (one real bug — a Markdown infinite loop), all fixed.
- **2026-08-30** — **Follow-up interaction — resume a spawned agent with another turn.**
  Verified live: ran two agents via `npm run dev` and re-prompted each one. New events
  `agent.prompt` (source `user`, carries turn text) and `agent.turn_finished`; `translate`
  emits `turn_finished` for a clean SDK `result` (only error subtypes / stops still
  `agent.exited`). New `AgentStatus` `"idle"` (turn done, session resumable) + `promptCount`.
  `session.ts` keeps the NDJSON log open across turns via a lifecycle loop; new
  `handle.followUp(text)` runs `query({ resume: sessionId, prompt })`, chained after any
  in-flight turn. New `agent:followup` IPC + `followUpAgent` bridge method. Composer targets a
  selected agent (follow-up) vs spawning, auto-selects a freshly spawned agent, `+ new` clears.
  68 tests (was 61). Review found 5 issues, all fixed (see PROGRESS.md Decisions + Gotchas).
- **2026-08-30** — **Ran the Phase 0 pass test and it passes on both bars.** Spawned two
  agents (Rowan/Scout + Mavric/Reviewer) against a real repo via `npm run dev`: reading both
  at a glance beat two terminals, and the encounter screen made real commands worth reading.
  Phase 0 spike complete; moving to Phase 1. Four findings logged for Phase 1 (see "Next up").
- **2026-08-30** — Fixed the blank map: Pixi v8's WebGL renderer needs `unsafe-eval`, which
  the renderer CSP forbids — added a side-effect `import "pixi.js/unsafe-eval"` before
  `Application.init()`. The failure was invisible because a missing `window.pokehub` also
  crashed the whole React tree; `useWorld`/`App` now no-op without the bridge. `.map-host`
  got a fixed aspect-ratio box and WorldMap shows init failures as text. Verified the rooms
  render. Committed + pushed (`a4210f4`, `1301625`).
- **2026-08-29** — Reviewed the map + spine changes (fork) and verified the pipeline
  end-to-end against a live `claude` session on a throwaway demo repo (subagent) — spine
  PASS. Fixed all 7 review findings: Pixi async-init cleanup + no dropped world updates;
  refusal is no longer rendered as `erroring` (`refusedToolCallIds` on `AgentState`); an
  exited agent can't be revived by a late frame; raw-log React key; a dead/crashed renderer
  can no longer hang a `canUseTool` ask forever (renderer ack + 15s deliverability timeout +
  `render-process-gone`). 61 tests (was 52).
- **2026-08-29** — Real Bash enforcement for Runner / Keeper classes (`bashCommandAllowed`
  in `core/classes.ts`, wired through `session.ts` `canUseTool`). Started as a denylist, a
  live Runner-class agent beat it three times, so it's now a **default-deny first-token
  allow-list**. `spike-session.ts` gained `--class`.
- **2026-08-29** — Built the Phase 0 map: `src/renderer/src/WorldMap.tsx`, a self-contained
  PixiJS v8 canvas — four rooms + the Route as coloured blocks, one sprite per agent snapped
  to its `location` on every world change, status-tinted, with a thought bubble. Mounted in
  `App.tsx` as a panel beside the text world view. `pixi.js` added.
- **2026-08-29** — Reviewed the scaffold (subagent) and fixed all 10 findings across two
  parallel forks: per-agent `seq` de-dup (a global counter silently dropped every second
  agent), permission-ask queue + guaranteed resolution, class→tool enforcement via `query()`,
  parallel tool-call modelling, tolerant log parsing, on-mount log replay, stop path. 52 tests
  pass (was 24).
- **2026-08-29** — Built the Phase 0 scaffold: framework-free core (`events` schema, pure
  `reducer`, `rooms` lookup table, `selectors`, `classes`), agent side (`translate` SDK-stream
  → events, append-only NDJSON `EventLog`, `session` running one `claude` via the Agent SDK
  with `canUseTool`), and an Electron + React shell with a working (unstyled) encounter modal.
- **2026-08-29** — Researched Tauri v2 vs Electron (subagent); chose **Electron** for Phase 0.
- **2026-08-29** — Vision and architecture fully specified across four rounds of design.
  Fifteen decisions settled; see "Decided" in VISION.md.
