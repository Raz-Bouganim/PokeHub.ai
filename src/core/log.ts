/**
 * Pure NDJSON <-> event helpers. No I/O — the writer that actually touches disk
 * lives on the agent side (`src/agent/event-log.ts`) and uses `serializeEvent`.
 */

import type { PromptopolisEvent } from "./events.ts";

/**
 * Serialize one event to a single NDJSON line (trailing newline included).
 *
 * @param event - the event to serialize
 * @returns the JSON line, ending in `\n`
 */
export function serializeEvent(event: PromptopolisEvent): string {
  return JSON.stringify(event) + "\n";
}

/**
 * Parse a whole NDJSON log. Blank lines are skipped.
 *
 * An append-only log that was being written when the process crashed will
 * routinely have a half-written last line. That truncated tail is tolerated:
 * if the only thing after a bad line is blank lines, it is dropped and the
 * good events are returned. A malformed *interior* line is real corruption and
 * still throws, with the 1-based line number.
 *
 * @param text - the full log file contents
 * @returns the parsed events, oldest first
 * @throws if a non-final line is malformed JSON
 */
export function parseLog(text: string): PromptopolisEvent[] {
  const out: PromptopolisEvent[] = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]?.trim();
    if (!line) continue;
    try {
      out.push(JSON.parse(line) as PromptopolisEvent);
    } catch (cause) {
      const truncatedTail = lines.slice(i + 1).every((l) => !l?.trim());
      if (truncatedTail) break;
      throw new Error(`event log: malformed JSON on line ${i + 1}`, { cause });
    }
  }
  return out;
}
