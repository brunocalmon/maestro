import { readFileSync, readSync } from "node:fs";
import type { ApprovalChannel } from "./context.js";
import { renderPlan, type PlannedItem } from "./render.js";
import type { DependencyCommandItem } from "./plan.js";
import { readTtyLine, realSyncReader } from "./tty-read.js";

/** Decision source, synchronous by design — see `TraceSource` for the same pattern. */
export interface DecisionSource {
  ask(hooks: PlannedItem[], commands: DependencyCommandItem[]): boolean;
}

/** Low level: gets the bytes the decision would come from. Replaceable without swapping the whole `DecisionSource`. */
export interface StdinReader {
  read(): string;
}

/**
 * Real, synchronous reader.
 *
 * A document arrives piped or redirected, where `readFileSync(0, ...)`
 * blocks until EOF exactly as intended. A real terminal is different:
 * `process.stdin.isTTY` is `true` there, and a synchronous read against a
 * TTY's usually-non-blocking descriptor throws `EAGAIN` instead of
 * blocking — confirmed by reproducing it under a real pseudo-terminal, not
 * just reasoned about. `readTtyLine` is the one that actually works on a
 * terminal — see its own comment for why.
 */
export const defaultStdinReader: StdinReader = {
  read: () =>
    process.stdin.isTTY
      ? readTtyLine(realSyncReader((fd, buffer) => readSync(fd, buffer, 0, buffer.length, null)))
      : readFileSync(0, "utf8"),
};

/**
 * Document channel: reads JSON from standard input and accepts only `approved: true`.
 *
 * Empty input, non-JSON text, and JSON in an unexpected shape all converge
 * to a refusal, never to an exception — the caller doesn't need to tell
 * the three apart.
 */
function documentSource(stdin: StdinReader): DecisionSource {
  return {
    ask: () => {
      const raw = stdin.read().trim();
      if (raw.length === 0) return false;
      let value: unknown;
      try {
        value = JSON.parse(raw);
      } catch {
        return false;
      }
      if (typeof value !== "object" || value === null) return false;
      return (value as { approved?: unknown }).approved === true;
    },
  };
}

/**
 * Interactive channel: presents the plan and reads the answer from standard input.
 *
 * Uses the same `StdinReader` as the document channel; reading a short
 * answer via `readFileSync(0)` is a deliberate simplification of this
 * fatia, with no new dependency for line-by-line reading.
 */
function interactiveSource(stdin: StdinReader): DecisionSource {
  return {
    ask: (hooks, commands) => {
      process.stdout.write(renderPlan(hooks, commands).text);
      process.stdout.write("\nApprove? [y/N] ");
      const answer = stdin.read().trim().toLowerCase();
      return answer === "y" || answer === "yes";
    },
  };
}

/** Builds the real source for the chosen channel. */
export function realSource(channel: ApprovalChannel, stdin: StdinReader = defaultStdinReader): DecisionSource {
  return channel === "interactive" ? interactiveSource(stdin) : documentSource(stdin);
}

export interface ApprovalResult {
  approved: boolean;
  reason?: string;
}

/**
 * The refusal rule itself, independent of what is being approved.
 *
 * No answer means refusal, never consent: a source that throws can't, by
 * an implementation accident, unlock the write. Extracted so a second gate
 * (the orchestration plan) reuses the rule instead of
 * reimplementing it — duplicating this try/catch is exactly where a silent
 * consent would eventually appear.
 */
export function interpretDecision(ask: () => boolean): ApprovalResult {
  try {
    return ask() ? { approved: true } : { approved: false, reason: "refused" };
  } catch {
    return { approved: false, reason: "the decision source failed" };
  }
}

/** Interprets a setup decision, over hooks and dependency commands. */
export function interpret(source: DecisionSource, hooks: PlannedItem[], commands: DependencyCommandItem[]): ApprovalResult {
  return interpretDecision(() => source.ask(hooks, commands));
}
