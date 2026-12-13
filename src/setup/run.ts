import { readFileSync, readdirSync, existsSync, cpSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { detectTarget, TARGET, type TargetEnvironment } from "../hooks/detect.js";
import { getTargetAdapter } from "../targets/registry.js";
import type { TargetAdapter } from "../targets/adapter.js";
import { claudeCodeAdapter } from "../targets/claude-code.js";
import { readHook } from "../hooks/source.js";
import { translateForClaudeCode, renderSettings, type Settings, type TranslatedHook } from "../hooks/claude-code.js";
import { resolveHookCommand, resolveDispatchCommand } from "../hooks/resolve.js";
import type { SkippedHook } from "../targets/adapter.js";
import { realSource, type TraceSource } from "../telemetry/trace.js";
import { installSkills, type Executor as SkillsExecutor, type InstallResult as SkillsInstallResult } from "../skills/install.js";
import { OFFICIAL_SOURCES } from "../skills/source.js";
import { readLock, toRecordEntries } from "../skills/record.js";
import { SKILLS_DIR } from "../skills/inventory.js";
import { projectSkills } from "../skills/project.js";
import { describeSkillsCommand } from "../skills/executor.js";
import { bridgePythonSubsystem, VENV_DIR, type BridgeEnvironment } from "./bridge.js";
import { buildDependencyResolution, codeReviewGraphWillBeLocal } from "./dependency-resolution.js";
import { matches, readRecord, RECORD_PATH, type InstallRecord, type SkillsRecordEntry, type RecordEntry, type TemplateRecordEntry, type AgentRecordEntry } from "./record.js";
import { readVersion } from "../version.js";
import { resolveChannel, type TerminalContext } from "../approval/context.js";
import { realSource as realApprovalSource, interpret, type DecisionSource, type StdinReader } from "../approval/decide.js";
import {
  assembleDependencyCommands,
  partitionByApproval,
  recordApproval,
  type CommandCandidate,
} from "../approval/plan.js";
import { readApprovalRegistry, writeApprovalRegistry, realRegistryEnvironment, type RegistryEnvironment } from "../approval/registry.js";
import { writeRecordFile, readRecordFile, writeSettings, writeHookScripts, hasUnreadableSettings, hookScriptPath, type WriteHookScriptsResult } from "./write.js";
import { realChecksumEnvironment } from "../extensions/registry.js";
import { readBundledSkill, deliverBundledSkill, realSkillWriteEnvironment } from "../skills/deliver.js";
import { ensureConfigFile, backfillConfigFile, describeInvalidBlock } from "../config/write.js";
import { diagnoseWorkflow, readWorkflow } from "../config/workflow.js";
import { AGENT_NAMES } from "../config/schema.js";
import { seedAgentDefaults } from "../agents/seed.js";
import { projectAgents, type ProjectAgentsResult } from "../agents/project.js";
import { ALIAS_RULE, isAlias, planAlias, writeAlias, type AliasPlan } from "./alias.js";
import { createLayout, oldLayoutBlock } from "../docs/init.js";
import { deliverTemplates } from "./templates.js";
import { assessConfiguration, nextStepsNote } from "./layout.js";

/** Where the target's file is written, relative to the project. */
export const TARGET_SETTINGS = ".claude/settings.json";

export interface SetupOptions {
  env: TargetEnvironment;
  /** Project root to write into. */
  root?: string;
  /** False only to inspect; nothing is written either way when `dryRun`. */
  write: boolean;
  dryRun?: boolean;
  /**
   * Forces detection to this target instead of reading filesystem evidence.
   * Absent, detection falls back to `env` — the only path that works on a
   * project where the target's own files don't exist yet, since that's
   * exactly what a first `setup` is for.
   */
  target?: string;
  previous?: InstallRecord | null;
  bridgeEnv?: BridgeEnvironment;
  /** Where the Python bridge creates `.venv-crg/`, when it runs. Absent, uses the `maestro` package's root (`bridgePythonSubsystem`'s own default) — exists so the suite doesn't pollute the repository itself. */
  bridgeCwd?: string;
  /** Source of the approved dependency-command registry. Absent, uses `.maestro/approved-commands.json` at the project root. */
  registryEnv?: RegistryEnvironment;
  /**
   * Executor for the skills installer. Absent, installation is skipped,
   * the same way the Python bridge only runs when its environment is given.
   *
   * `sources`, absent, installs both official sources (`OFFICIAL_SOURCES`);
   * given, installs only the listed ones — used by cases that exercise a
   * single source in isolation.
   */
  skills?: { execute: SkillsExecutor; sources?: readonly string[] };
  /**
   * Source of the instant and identifier. Absent, the real one is used.
   *
   * Exists to give test cases predictability without freezing the value
   * in production.
   */
  trace?: TraceSource;
  /**
   * How to get plan approval before writing. Absent from the library
   * call, the terminal command is what decides to pass a real value by
   * default — the same way `skills` stays out until it's provided.
   */
  approval?: { context?: TerminalContext; source?: DecisionSource; stdin?: StdinReader };
  /** The alias the person gave; written to `.maestro/state/user.yaml` only when no such file exists. */
  alias?: string | undefined;
  /** Asks the person for the alias, on a terminal only. Absent, the suggestion is taken and reported. */
  askAlias?: ((suggestion: string | null) => string) | undefined;
  /** Directory of canonical hooks. Absent, the package's `resources/hooks/` — exists for cases that need a synthetic hook. */
  hooksDir?: string;
}

export interface SetupResult {
  installed: TranslatedHook[];
  /** Hooks the target adapter refused, with the reason. */
  skipped: SkippedHook[];
  /** Files copied to `.maestro/quarantine/` this run: divergent scripts and an unparsable settings file. */
  quarantined: string[];
  planned: { name: string; target: string; event: string }[];
  written: string[];
  settings: Settings | null;
  record: InstallRecord | null;
  recordPath: string;
  report: string;
  bridged: boolean;
  exitCode: number;
}

/** Creates the docs skeleton; in the old layout it only warns (the migration comes first), and any failure becomes a note. */
function docsLayoutNote(root: string): string | null {
  const blocked = oldLayoutBlock(root);
  if (blocked !== null) return `WARN docs: skeleton not created; ${blocked}; setup leaves the docs tree untouched and changes only the maestro configuration, so commit what setup wrote before \`maestro docs migrate\` (it refuses a dirty tree); a findings/ at the repository root also counts as the old layout`;
  const layout = createLayout(root, readWorkflow(root).settings.docs);
  return layout.exitCode !== 0 ? layout.output : null;
}

/**
 * Ensures `.maestro/config.yaml` is present and complete — never overwrites a value the person already set.
 *
 * Also seeds each agent's factory files: the
 * `maestro:` section the schema declares points at real files, so those files
 * have to exist for the configuration to resolve. Seeding writes what's absent
 * and refreshes a delivered text the person never edited.
 *
 * Returns a report line for each block that could not be completed, each
 * refused workflow setting and each agent text refreshed or kept as different.
 */
function ensureConfigYaml(root: string): string[] {
  ensureConfigFile(root);
  const invalid = backfillConfigFile(root);
  const texts = AGENT_NAMES.map((name) => seedAgentDefaults(root, name)).flatMap((seed) => [
    ...seed.refreshed.map((path) => `${path} refreshed to the delivered text (it was never edited)`),
    ...seed.kept.map((path) => `${path} kept: it differs from the delivered text`),
  ]);
  return [...invalid.map(describeInvalidBlock), ...diagnoseWorkflow(root), ...texts];
}

/** Where hooks keep per-session state (graph hash, one-time hints). Never versioned. */
export const STATE_DIR = ".maestro/state";

/**
 * Creates `.maestro/state/` and keeps it out of git. The `.gitignore` line is
 * added once; a file that already has it is left alone, and a missing
 * `.gitignore` is created with just that line.
 */
function ensureStateDir(root: string): void {
  mkdirSync(join(root, STATE_DIR), { recursive: true });
  const ignore = join(root, ".gitignore");
  const line = `${STATE_DIR}/`;
  const current = existsSync(ignore) ? readFileSync(ignore, "utf8") : "";
  if (current.split(/\r?\n/).some((l) => l.trim() === line)) return;
  const prefix = current.length === 0 || current.endsWith("\n") ? current : `${current}\n`;
  writeFileSync(ignore, `${prefix}${line}\n`);
}

/** Locally-authored skills bundled with this package, delivered by `setup` itself — never fetched from a third-party source. */
const BUNDLED_SKILLS = ["maestro-extension-creator"];

/** Both directories the real installer observably populates for the supported targets. */
const SKILL_TARGET_DIRS = [".claude/skills", ".agents/skills"];

/**
 * Copies every bundled skill's files into the project's skill directories.
 *
 * Same-content overwrite every run — cheap, side-effect-free, and safe since
 * this is package-shipped content, never something a person edited by hand.
 */
function deliverLocalSkills(root: string, skillDirs: string[] = SKILL_TARGET_DIRS): void {
  const env = realSkillWriteEnvironment(root);
  for (const name of BUNDLED_SKILLS) {
    deliverBundledSkill(readBundledSkill(name), name, skillDirs, env);
  }
}

/**
 * Projects `.agents/skills` into the target's own directory when it has
 * one, carrying the previous checksums so an edited copy is never replaced.
 * Replaces the old one-way sync `.claude → .agents`.
 */
function projectSkillsForTarget(root: string, adapter: TargetAdapter, known: readonly { name: string; checksum: string }[]): ReturnType<typeof projectSkills> {
  if (!adapter.projectsSkillsTo) return { copied: [], updated: [], kept: [], skipped: [], records: [] };
  return projectSkills(root, SKILLS_DIR, adapter.projectsSkillsTo, known);
}

/**
 * The checksums of earlier projections are what tell our copy from an
 * edited one; a caller that didn't pass the previous record still has it on
 * disk — read before this run overwrites it.
 */
function knownProjections(root: string, previous: InstallRecord | null): { name: string; checksum: string }[] {
  return previous?.projections ?? readRecordFile(root, RECORD_PATH)?.projections ?? [];
}

/** Same reason as `knownProjections`: read before this run overwrites the record. */
function knownTemplates(root: string, previous: InstallRecord | null): TemplateRecordEntry[] {
  return previous?.templates ?? readRecordFile(root, RECORD_PATH)?.templates ?? [];
}

/** Same reason as `knownProjections`: read before this run overwrites the record. */
function knownAgents(root: string, previous: InstallRecord | null): AgentRecordEntry[] {
  return previous?.agents ?? readRecordFile(root, RECORD_PATH)?.agents ?? [];
}

/** Runs after `ensureConfigYaml`: the projection reads the config and the seeded behavior files. */
function projectAgentsForTarget(root: string, adapter: TargetAdapter, known: readonly AgentRecordEntry[]): ProjectAgentsResult {
  if (!adapter.projectsAgentsTo) return { written: [], updated: [], kept: [], skipped: [], refused: [], records: [], startable: false };
  return projectAgents(root, adapter.projectsAgentsTo, known);
}

function agentNotes(r: ProjectAgentsResult): string[] {
  const notes: string[] = [];
  if (r.written.length > 0) notes.push(`agents projected: ${r.written.join(", ")}`);
  if (r.updated.length > 0) notes.push(`projected agents updated: ${r.updated.join(", ")}`);
  for (const k of r.kept) notes.push(`${k.path} kept as it is (not what maestro last wrote): new projection in ${k.quarantinePath}`);
  for (const s of r.skipped) notes.push(`agent ${s.name} not projected: ${s.reason}`);
  for (const reason of r.refused) notes.push(`maestro.subagents refused, no agent file written: ${reason}`);
  if (r.startable) notes.push("start the session with `claude --agent maestro`");
  return notes;
}

function templateNotes(r: ReturnType<typeof deliverTemplates>): string[] {
  const notes: string[] = [];
  if (r.refreshed.length > 0) notes.push(`delivered files refreshed: ${r.refreshed.join(", ")}`);
  if (r.kept.length > 0) notes.push(`delivered files kept (not replaced by the delivered text): ${r.kept.join(", ")}`);
  return notes;
}

function projectionNotes(r: ReturnType<typeof projectSkills>): string[] {
  const notes: string[] = [];
  if (r.copied.length > 0) notes.push(`skills projected to the target: ${r.copied.join(", ")}`);
  if (r.updated.length > 0) notes.push(`projected skills refreshed: ${r.updated.join(", ")}`);
  if (r.kept.length > 0) notes.push(`projected skills kept (local copy diverged from the projection): ${r.kept.join(", ")}`);
  if (r.skipped.length > 0) notes.push(`skills not projected (symlink): ${r.skipped.join(", ")}`);
  return notes;
}

/** Report lines for what installing the instructions did. */
function instructionNotes(result: ReturnType<TargetAdapter["ensureInstructions"]>): string[] {
  if (!result) return [];
  const notes: string[] = [];
  if (result.importAlreadyPresent) notes.push("CLAUDE.md already imports AGENTS.md outside a maestro block: no import block added");
  const f = result.foreign;
  if (f.moved.length > 0) notes.push(`third-party sections moved from CLAUDE.md to AGENTS.md: ${f.moved.join(", ")}`);
  if (f.deduplicated.length > 0) notes.push(`duplicate third-party sections removed from CLAUDE.md: ${f.deduplicated.join(", ")}`);
  if (f.conflicting.length > 0) notes.push(`third-party sections differ between CLAUDE.md and AGENTS.md, left as they are: ${f.conflicting.join(", ")}`);
  if (f.drifted.length > 0) notes.push(`foreign content changed since it was registered (not the maestro's to rewrite): ${f.drifted.join(", ")}`);
  return notes;
}

const hooksDir = (): string => resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "resources", "hooks");

/** Reads the bundled hooks. They live in `resources/hooks/`. */
export function loadHooks(dir: string = hooksDir()): ReturnType<typeof readHook>[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => readHook(readFileSync(resolve(dir, f), "utf8")));
}

/**
 * Chains detection, translation, writing and recording.
 *
 * Doesn't write when target evidence is missing, which is a failure (exit 1),
 * and doesn't write on a dry run, which returns what it would do, because
 * reporting without acting is what lets someone check before touching a machine.
 */
export function runSetup(opts: SetupOptions): SetupResult {
  const version = readVersion();
  const detection = detectTarget(opts.env, opts.target);
  const empty: SetupResult = {
    installed: [], skipped: [], quarantined: [], planned: [], written: [], settings: null, record: null,
    recordPath: RECORD_PATH, report: "", bridged: false, exitCode: 0,
  };

  if (!detection.found) {
    const why = opts.target === undefined
      ? `looked for a .claude/ directory in ${opts.root ?? process.cwd()} and found none`
      : detection.reason;
    return {
      ...empty, exitCode: 1,
      report: `maestro setup: only Claude Code is supported; ${why}; nothing was written. To configure this project for Claude Code anyway, run \`maestro setup --target ${TARGET}\``,
    };
  }
  if (opts.alias !== undefined && !isAlias(opts.alias)) {
    return { ...empty, exitCode: 1, report: `not written: an alias has ${ALIAS_RULE} only` };
  }

  const adapter = getTargetAdapter(detection.target) ?? claudeCodeAdapter;
  const targetSettings = adapter.settingsPath ?? ".claude/settings.json";

  // Computed before translation, not after: a hook's embedded command needs
  // to know whether a local code-review-graph copy exists — or is about to,
  // this same run — before it's written, not after. Read-only, no
  // subprocess, so doing it this early costs nothing extra.
  const bridgePreview = opts.bridgeEnv ? bridgePythonSubsystem({ env: opts.bridgeEnv, execute: false }) : { wouldInstall: null };
  const bridgePending = bridgePreview.wouldInstall !== null;
  const dependencyResolution = buildDependencyResolution({
    codeReviewGraphLocal: codeReviewGraphWillBeLocal(opts.bridgeEnv, bridgePending),
  });

  // Canonical hooks. A script hook's fragment passes
  // through `resolveHookCommand` unchanged; a dispatch hook gets the
  // runtime shim.
  const hooks = loadHooks(opts.hooksDir).map((h) => ({
    ...h,
    script: h.kind === "dispatch" ? resolveDispatchCommand(h.script, dependencyResolution) : resolveHookCommand(h.script, dependencyResolution),
  }));
  const { settings, installed: translated, skipped } = adapter.formatHooks(hooks, dependencyResolution);
  const planned = translated.map((h) => ({ name: h.name, target: targetSettings, event: h.event }));
  const hookNames = translated.map((h) => h.name);
  const skippedNote = skipped.length > 0 ? `skipped: ${skipped.map((s) => `${s.name} (${s.reason})`).join(", ")}` : null;

  if (opts.dryRun === true) {
    return {
      ...empty, planned, settings, skipped,
      report: [`dry run: ${planned.length} hooks would be installed in ${targetSettings}`, skippedNote].filter(Boolean).join("; "),
    };
  }

  const root = opts.root ?? process.cwd();
  const checksumEnv = realChecksumEnvironment(root);

  // Scripts are managed content: written once, compared by checksum after,
  // divergence quarantined. Runs on every write, including
  // the "already configured" path, because drift is exactly what that path
  // would otherwise miss.
  const writeScripts = (): WriteHookScriptsResult =>
    adapter.settingsPath ? writeHookScripts(root, translated, { registryEnv: checksumEnv }) : { written: [], unchanged: [], quarantined: [] };
  const missingScripts = (): boolean =>
    adapter.settingsPath !== null && translated.some((h) => h.kind === "script" && !existsSync(join(root, hookScriptPath(h.name))));

  // Already configured with the same set and version: nothing to do — but
  // matching hooks isn't enough. Skills and the Maestro-owned setup may have
  // been deleted outside `setup`, and "already configured" needs to be a
  // claim about the disk, not just about the record. The two extra checks
  // are cheap — filesystem, no subprocess — because calling the real
  // installers on every run just to find out whether there's anything to
  // do would pay an unnecessary cost in the common case, where nothing changed.
  // Matching names and version isn't enough when the settings don't parse
  // or a script file is gone: both mean the disk doesn't reflect the record.
  const hooksAlreadyDone =
    matches(opts.previous ?? null, hookNames, version) &&
    !(adapter.settingsPath && hasUnreadableSettings(root, adapter.settingsPath)) &&
    !missingScripts();

  // Hooks matching is the only fast path. The skills installer runs on
  // every call where configured — it is
  // idempotent by construction, and a filesystem check
  // here can't tell "nothing to do" from "deleted outside setup and needs
  // reconciling" without literally reinstalling to find out. What used to
  // gate on that check now only gates asking for approval again, via the
  // approval registry below: a command already approved once, with the
  // same binary and argv, is skipped there regardless of this shortcut.
  const alreadyDone = hooksAlreadyDone && !opts.skills && !bridgePending;
  if (alreadyDone) {
    // The router is idempotent via `createExtension` itself (refuses on a
    // name conflict) and isn't a third-party command, so it neither
    // blocks on nor depends on the rest already being pending.
    let scripts: WriteHookScriptsResult = { written: [], unchanged: [], quarantined: [] };
    let instructions: string[] = [];
    let projection: ReturnType<typeof projectSkills> = { copied: [], updated: [], kept: [], skipped: [], records: [] };
    let nextNote: string | null = null;
    let agents: string[] = [];
    let delivered: string[] = [];
    let configNotes: string[] = [];
    let aliasNote: string | null = null;
    if (opts.write) {
      const aliasPlan = planAlias(root, opts);
      adapter.ensureDirectoryStructure(root);
      ensureStateDir(root);
      aliasNote = writeAlias(root, aliasPlan).note;
      scripts = writeScripts();
      instructions = instructionNotes(adapter.ensureInstructions(root));
      deliverLocalSkills(root, adapter.skillDirs);
      projection = projectSkillsForTarget(root, adapter, knownProjections(root, opts.previous ?? null));
      const delivery = deliverTemplates(root, knownTemplates(root, opts.previous ?? null));
      delivered = templateNotes(delivery);
      const templates = delivery.records;
      const layoutNote = docsLayoutNote(root);
      nextNote = nextStepsNote(assessConfiguration(root));
      configNotes = ensureConfigYaml(root);
      if (layoutNote !== null) configNotes.push(layoutNote);
      const agentProjection = projectAgentsForTarget(root, adapter, knownAgents(root, opts.previous ?? null));
      agents = agentNotes(agentProjection);
      const stored = readRecordFile(root, RECORD_PATH) ?? readRecord(opts.previous ?? null);
      const next: InstallRecord = {
        ...stored,
        templates,
        ...(projection.records.length > 0 || (stored.projections?.length ?? 0) > 0 ? { projections: projection.records } : {}),
        ...(agentProjection.records.length > 0 ? { agents: agentProjection.records } : {}),
      };
      if (JSON.stringify(next) !== JSON.stringify(stored)) writeRecordFile(root, RECORD_PATH, next);
    }
    const quarantined = scripts.quarantined.map((q) => q.quarantinePath);
    return {
      ...empty, installed: translated, settings, skipped, quarantined,
      record: readRecord(opts.previous ?? null),
      report: [
        `already configured: ${translated.length} hooks unchanged in ${targetSettings}`,
        ...scripts.quarantined.map((q) => `hook ${q.name} diverged: moved to .maestro/quarantine/${q.quarantinePath} and restored`),
        ...instructions,
        ...delivered,
        ...projectionNotes(projection),
        ...configNotes,
        ...agents,
        aliasNote,
        skippedNote,
        nextNote,
      ].filter(Boolean).join("; "),
    };
  }

  // Dependency candidates: bin/args resolved without running anything
  // — this is what makes the approval plan show the
  // real command, not a parallel description of what skills/the
  // bridge would do. One exception: a skill whose name clashes with a folder
  // the person already has is skipped, so the install then names the other
  // skills instead of `*`. Knowing the names means fetching the source, which
  // nothing does before the approval; the label says it instead.
  //
  // Skills enter as candidates whenever configured — the same
  // pattern as `installSkills` below, which runs
  // unconditionally whenever they're configured,
  // leaving real idempotency inside each installer. What decides whether
  // THIS specific command was already approved before is the registry,
  // via `partitionByApproval` — not the hooks shortcut above.
  const candidates: CommandCandidate[] = [];
  if (opts.skills) {
    for (const source of opts.skills.sources ?? OFFICIAL_SOURCES) {
      candidates.push({
        kind: "skills",
        label: `install skills from ${source} (a skill whose name clashes with a folder you already have is skipped)`,
        command: describeSkillsCommand(source),
        pending: true,
      });
    }
  }
  if (bridgePending && bridgePreview.wouldInstall) {
    candidates.push({
      kind: "bridge",
      label: "install code-review-graph via uv",
      command: { bin: "uv", args: ["pip", "install", "--python", VENV_DIR, bridgePreview.wouldInstall] },
      pending: true,
    });
  }
  const plannedCommands = assembleDependencyCommands(candidates);

  const registryEnv = opts.registryEnv ?? realRegistryEnvironment(root);
  const registry = readApprovalRegistry(registryEnv);
  const { pending: pendingCommands } = partitionByApproval(registry, plannedCommands);

  // Approval precedes every write, including skill installation, and is
  // only consulted after the two early returns above — which write
  // nothing — so nothing gets asked for nothing. A command
  // already approved before, with the exact same binary and argv, doesn't
  // enter this question again — and when hooks
  // already match and no dependency command is new, the whole question is
  // skipped: asking for approval again over what's already
  // been approved isn't what "batch" means.
  const needsApproval = !hooksAlreadyDone || pendingCommands.length > 0;
  if (opts.approval && needsApproval) {
    const channel = resolveChannel(opts.approval.context);
    const source = opts.approval.source ?? realApprovalSource(channel, opts.approval.stdin);
    const decision = interpret(source, planned, pendingCommands);
    if (!decision.approved) {
      return { ...empty, planned, settings, report: `not written: ${decision.reason ?? "refused"}`, exitCode: 1 };
    }
  }

  // Asked right after the approval, before the slow installers; written with the rest.
  const aliasPlan: AliasPlan | null = opts.write ? planAlias(root, opts) : null;

  // Consumed once per run, not per entry: an identifier that changes
  // within the same run wouldn't correlate anything.
  const source = opts.trace ?? realSource();
  const now = source.now();
  const trace = source.id();
  const entries: RecordEntry[] = translated.map((h) => ({
    name: h.name, target: targetSettings, version, installedAt: now, event: h.event,
    kind: h.kind, canonicalEvent: h.canonicalEvent, path: h.kind === "script" ? hookScriptPath(h.name) : h.command,
  }));
  // Installation precedes recording: it's the lockfile it produces that
  // supplies the provenance recorded here. Assembling the record first
  // would leave the list empty.
  //
  // One `installSkills` call per source, rereading the lockfile between
  // one and the next: the first real call rewrites `skills-lock.json`
  // (accumulating, not overwriting — confirmed on reopening), and the
  // second needs to see that updated state to compute conflict and
  // idempotency against what's already there, not against what was there
  // before the first.
  const setsBySource: SkillsInstallResult[] = [];
  if (opts.skills) {
    for (const src of opts.skills.sources ?? OFFICIAL_SOURCES) {
      setsBySource.push(
        installSkills({
          root,
          source: src,
          execute: opts.skills.execute,
          previous: toRecordEntries(readLock(root)),
        }),
      );
    }
  }
  const someSetOk = setsBySource.some((c) => !c.isError);

  const skills: SkillsRecordEntry[] | undefined = someSetOk
    ? toRecordEntries(readLock(root)).map((e) => ({ ...e, installedAt: now }))
    : undefined;



  // The field is omitted when the identifier comes back empty, instead of
  // written with no content: a record with an empty field claims an
  // identification that never happened.
  //
  // Fields this run doesn't produce are carried over from the previous
  // record; `trace` is not, because it identifies the run that wrote it.
  const { trace: _earlierRun, ...carried }: Partial<InstallRecord> =
    readRecordFile(root, RECORD_PATH) ?? opts.previous ?? {};
  const record: InstallRecord = {
    ...carried,
    target: adapter.name, version,
    ...(trace ? { trace } : {}),
    hooks: entries,
    ...(skills ? { skills } : {}),
  };
  // Actually writes. Before this line the command reported an
  // installation without producing any file, and no test caught it
  // because all of them checked the function's return value, not the
  // disk. The regression on a clean clone caught it.
  const written: string[] = [];
  const previousProjections = knownProjections(root, opts.previous ?? null);
  const previousAgents = knownAgents(root, opts.previous ?? null);
  const quarantined: string[] = [];
  const notes: string[] = [];
  let nextNote: string | null = null;
  if (opts.write) {
    adapter.ensureDirectoryStructure(root);
    ensureStateDir(root);
    if (aliasPlan !== null) {
      const alias = writeAlias(root, aliasPlan);
      written.push(...alias.written);
      notes.push(alias.note);
    }
    const scripts = writeScripts();
    written.push(...scripts.written);
    for (const q of scripts.quarantined) {
      quarantined.push(q.quarantinePath);
      notes.push(`hook ${q.name} diverged: moved to .maestro/quarantine/${q.quarantinePath} and restored`);
    }
    if (adapter.settingsPath && settings !== null) {
      const result = writeSettings(root, adapter.settingsPath, settings);
      written.push(result.path);
      if (result.quarantined) {
        quarantined.push(result.quarantined);
        notes.push(`${adapter.settingsPath} was unreadable (invalid JSON): original kept in .maestro/quarantine/${result.quarantined}`);
      }
    }
    const templates = deliverTemplates(root, knownTemplates(root, opts.previous ?? null));
    written.push(...templates.written, ...templates.refreshed);
    notes.push(...templateNotes(templates));
    record.templates = templates.records;
    const layoutNote = docsLayoutNote(root);
    if (layoutNote !== null) notes.push(layoutNote);
    written.push(writeRecordFile(root, RECORD_PATH, record));
    // Same hook-plan approval already decided above — the router doesn't
    // go through the third-party batch dependency-approval registry,
    // because it isn't an external command (T018).
    notes.push(...instructionNotes(adapter.ensureInstructions(root)));
    deliverLocalSkills(root, adapter.skillDirs);
    const projection = projectSkillsForTarget(root, adapter, previousProjections);
    notes.push(...projectionNotes(projection));
    // For a target that projects skills, this result replaces the carried list, even when empty.
    if (adapter.projectsSkillsTo && (projection.records.length > 0 || record.projections)) {
      record.projections = projection.records;
      writeRecordFile(root, RECORD_PATH, record);
    }
    nextNote = nextStepsNote(assessConfiguration(root));
    notes.push(...ensureConfigYaml(root));
    const agentProjection = projectAgentsForTarget(root, adapter, previousAgents);
    notes.push(...agentNotes(agentProjection));
    written.push(...agentProjection.records.filter((a) => agentProjection.written.includes(a.name)).map((a) => a.path));
    if (agentProjection.records.length > 0) {
      record.agents = agentProjection.records;
      writeRecordFile(root, RECORD_PATH, record);
    }
  }

  // Approved (or with no `approval` required), the bridge actually runs
  // when it's pending — replaces the fixed `execute: false` that never
  // let it run in production (fatia 1i).
  const bridge = opts.bridgeEnv
    ? bridgePythonSubsystem({ env: opts.bridgeEnv, execute: bridgePending, cwd: opts.bridgeCwd })
    : { wouldInstall: null, executed: false, refused: null };

  // Recorded after the real write, never before a refusal (which already
  // returned early above) — the registry only grows with what was
  // actually approved.
  if (opts.write && plannedCommands.length > 0) {
    writeApprovalRegistry(recordApproval(registry, plannedCommands), registryEnv);
  }

  return {
    installed: translated, skipped, quarantined, planned, written, settings, record, recordPath: RECORD_PATH,
    report: [
      `${translated.length} hooks installed in ${targetSettings}`,
      ...notes,
      skippedNote,
      ...setsBySource.map((c) => c.report),
      bridge.refused ? `Python bridge: ${bridge.refused}` : null,
      nextNote,
      `run ${trace}`,
    ].filter(Boolean).join("; "),
    bridged: bridge.executed,
    exitCode: 0,
  };
}
