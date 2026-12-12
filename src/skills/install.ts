import { resolveSource } from "./source.js";
import { inspectSkills } from "./inventory.js";
import type { SkillRecordEntry } from "./record.js";

/** This fatia's only target; fatia 1d opens the others. */
/**
 * `universal` lands in `.agents/skills`, the one canonical directory every
 * source (this installer, the source package) shares; targets that
 * don't read it get a projection.
 */
export const TARGET_AGENT = "universal";

/** Returns `null` when the executable doesn't exist. */
export type Executor = (args: string[], cwd: string) => { status: number; skills?: string[] } | null;

/**
 * `add`'s real argv, extracted so it can be reused by whoever needs to
 * know the command without running it — the approval plan from fatia 1i
 * (what's shown is what runs, never a parallel description).
 */
export function buildSkillsAddArgs(source: string, skills: readonly string[] = ["*"]): string[] {
  return ["add", source, "-a", TARGET_AGENT, "--skill", ...skills, "--copy", "-y"];
}

export interface InstallOptions {
  root: string;
  source: unknown;
  execute: Executor;
  previous?: SkillRecordEntry[] | null;
}

export interface InstallResult {
  installed: string[];
  report: string;
  isError: boolean;
  changed: boolean;
}

const failure = (report: string): InstallResult => ({ installed: [], report, isError: true, changed: false });

/** What an install of one source would run, or why it would run nothing. */
export type SkillsPlan =
  | { ok: false; report: string }
  | { ok: true; source: string; wanted: string[]; conflicts: string[]; args: string[] };

/**
 * Enumerates the source (`--list`, which writes nothing) and settles the `add` argv: a name already present that maestro did
 * not install is left out. The approval plan shows this argv when a clash is possible, and `installSkills` runs it.
 */
export function planSkillsInstall(opts: InstallOptions): SkillsPlan {
  const refused = (report: string): SkillsPlan => ({ ok: false, report });
  const source = resolveSource(opts.source);
  if (!source.ok) return refused(source.reason);

  const base = buildSkillsAddArgs(source.source).slice(1);

  // Enumerating before writing is what allows refusing a conflict without
  // having already overwritten it. Finding out afterward would be finding
  // out too late.
  const listing = opts.execute(["add", ...base, "--list"], opts.root);
  if (listing === null) {
    return refused(`the official installer isn't available: no set was installed from ${source.source}`);
  }
  if (listing.status !== 0) {
    return refused(`the installer exited with code ${listing.status} while enumerating: no set was installed`);
  }

  const candidates = listing.skills ?? [];
  const present = new Set(inspectSkills(opts.root).dirs);
  const previous = new Set((opts.previous ?? []).map((e) => e.name));
  const conflicts = candidates.filter((n) => present.has(n) && !previous.has(n));
  // A conflicting name is left out of the install; the others still go in.
  const wanted = candidates.filter((n) => !conflicts.includes(n));
  if (conflicts.length > 0 && wanted.length === 0) {
    return refused(`name conflict with content already present: ${conflicts.join(", ")}. Nothing was written`);
  }
  const args = conflicts.length > 0 ? buildSkillsAddArgs(source.source, wanted) : ["add", ...base];
  return { ok: true, source: source.source, wanted, conflicts, args };
}

/**
 * Installs the set at the given root, via the official path.
 *
 * The installer's global form is never built anywhere in this function,
 * so the rule against installing outside the project doesn't depend on
 * the caller's discipline.
 */
export function installSkills(opts: InstallOptions, plan: SkillsPlan = planSkillsInstall(opts)): InstallResult {
  if (!plan.ok) return failure(plan.report);
  const { source, wanted, conflicts, args } = plan;
  const previous = new Set((opts.previous ?? []).map((e) => e.name));
  const skipped =
    conflicts.length > 0 ? `; skipped ${conflicts.join(", ")} (already present and not installed by maestro: left untouched)` : "";

  const alreadyDone = wanted.length > 0 && wanted.every((n) => previous.has(n));

  const execution = opts.execute(args, opts.root);
  if (execution === null) {
    return failure(`the official installer isn't available: no set was installed from ${source}`);
  }
  if (execution.status !== 0) {
    return failure(`the installer exited with code ${execution.status}: the set wasn't installed`);
  }

  return {
    installed: wanted,
    report:
      (alreadyDone
        ? `already configured: ${wanted.length} skills unchanged from ${source}`
        : `${wanted.length} skills copied from ${source}`) + skipped,
    isError: false,
    changed: !alreadyDone,
  };
}
