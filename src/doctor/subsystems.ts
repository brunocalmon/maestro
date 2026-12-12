import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { resolveSkillsBin, stripAnsi } from "../skills/executor.js";

export type SubsystemStatus = "OK" | "FAIL" | "ABSENT";

export interface SubsystemResult {
  name: string;
  status: SubsystemStatus;
  detail?: string;
}

/**
 * Runs one subsystem's own diagnostic. Injected so tests never depend on
 * `skills` or `code-review-graph` actually being
 * on this machine's `PATH`.
 */
export type SubsystemExecutor = (bin: string, args: readonly string[], timeoutMs: number) => SpawnOutcome;

export interface SpawnOutcome {
  /** `null` bin not found; `"timeout"` process didn't exit in time; a number is the real exit code. */
  status: number | "timeout" | null;
  output: string;
}

/** `spawnSync`-backed executor — the one `maestro doctor` uses for real. */
export const realSubsystemExecutor: SubsystemExecutor = (bin, args, timeoutMs) => {
  const r = spawnSync(bin, args, { encoding: "utf8", timeout: timeoutMs });
  if (r.error && (r.error as NodeJS.ErrnoException).code === "ENOENT") return { status: null, output: "" };
  if (r.signal === "SIGTERM" && r.status === null) return { status: "timeout", output: (r.stderr || r.stdout || "").trim() };
  return { status: r.status, output: (r.stderr || r.stdout || "").trim() };
};

interface SubsystemSpec {
  name: string;
  /** `null` when there is nothing to run. */
  bin: string | null;
  args: readonly string[];
  /** What to report when `bin` is `null` or can't be run. */
  missing: string;
  /** Wraps the output of a successful run, when the output alone would mislead. */
  okDetail?: (output: string) => string;
}

/**
 * The sub-doctors this layer orchestrates. Each one is the real
 * diagnostic its own package ships; the maestro adds nothing to their
 * judgment, only surfaces it.
 *
 * `code-review-graph status` creates the graph it reports on, so a project
 * without one is only asked for the version: `doctor` writes nothing.
 *
 * `skills` is the copy bundled with the package, the one `setup` runs, so
 * it doesn't have to be on `PATH`.
 */
function subsystemSpecs(root: string, skillsBin: string | null): readonly SubsystemSpec[] {
  const graph = { name: "code-review-graph", bin: "code-review-graph", missing: "code-review-graph not found on PATH" };
  return [
    {
      name: "skills",
      bin: skillsBin,
      args: ["list"],
      missing:
        skillsBin === null
          ? "bundled copy not found in the maestro package (node_modules/skills/bin/cli.mjs)"
          : `bundled copy could not be run: ${skillsBin}`,
    },
    existsSync(join(root, ".code-review-graph", "graph.db"))
      ? { ...graph, args: ["status"] }
      : { ...graph, args: ["--version"], okDetail: (output) => `no graph yet (${output})` },
  ];
}

/** Default timeout per sub-doctor: long enough for a real subprocess, short enough to never hang `doctor`. */
export const SUBSYSTEM_TIMEOUT_MS = 20_000;

/**
 * Runs every sub-doctor and reports each one's own status — never lets one
 * subsystem's absence or failure keep the others from being checked.
 */
export function runSubsystemDoctors(
  root: string,
  executor: SubsystemExecutor,
  timeoutMs: number = SUBSYSTEM_TIMEOUT_MS,
  skillsBin: string | null = resolveSkillsBin(),
): SubsystemResult[] {
  return subsystemSpecs(root, skillsBin).map((spec) => {
    const absent = { name: spec.name, status: "ABSENT" as const, detail: spec.missing };
    if (spec.bin === null) return absent;
    const outcome = executor(spec.bin, spec.args, timeoutMs);
    const output = stripAnsi(outcome.output).trim();
    if (outcome.status === null) return absent;
    if (outcome.status === "timeout") return { name: spec.name, status: "FAIL" as const, detail: `timeout after ${timeoutMs}ms` };
    if (outcome.status === 0) return { name: spec.name, status: "OK" as const, detail: spec.okDetail?.(output) ?? (output || undefined) };
    return { name: spec.name, status: "FAIL" as const, detail: output || `exit ${outcome.status}` };
  });
}
