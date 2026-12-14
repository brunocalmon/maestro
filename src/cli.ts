#!/usr/bin/env node
import { argv, exit, stderr, stdout } from "node:process";
import { fileURLToPath } from "node:url";
import { realpathSync, readFileSync } from "node:fs";
import { defaultEnvironment, inspectDependencies, type Report } from "./doctor.js";
import { formatAgentProblems } from "./agents/diagnose.js";
import { runSetup, TARGET_SETTINGS, loadHooks } from "./setup/run.js";
import { detectEnvironment } from "./setup/env.js";
import { ALIAS_RULE, isAlias } from "./setup/alias.js";
import { realTerminalContext } from "./approval/context.js";
import { defaultStdinReader } from "./approval/decide.js";
import { KNOWN_TARGETS } from "./hooks/detect.js";
import { readRecordFile } from "./setup/write.js";
import { RECORD_PATH } from "./setup/record.js";
import { realSkillsExecutor } from "./skills/executor.js";
import { realBridgeEnvironment } from "./setup/bridge.js";
import { readVersion } from "./version.js";
import { realChecksumEnvironment, readExtensionRegistry } from "./extensions/registry.js";
import { createExtension, realTargetFileEnvironment, resolveTargetPath, listPresentExtensionNames } from "./extensions/create.js";
import { diagnoseExtensions } from "./extensions/diagnose.js";
import { repairExtension, realQuarantineEnvironment } from "./extensions/repair.js";
import { formatTask } from "./task/command.js";
import { formatDocs } from "./docs/command.js";
import { formatTicket } from "./ticket/command.js";
import { formatConfig, formatContext } from "./config/command.js";
import { GUARDS, runGuard, type GuardName } from "./guards/run.js";

export interface CommandOutcome {
  output: string;
  exitCode: number;
}

/**
 * `--help`/`-h`, checked first by every command.
 *
 * Found missing entirely: nothing in this CLI documented its own flags,
 * and worse, an unrecognized flag like a stray `--help` wasn't refused —
 * `setup`'s own flag parsing silently drops anything it doesn't
 * recognize and falls through to running the real command anyway. That's
 * not just a discoverability gap, it's how a typo turns into an
 * unintended write; every command checks this before doing anything else,
 * and `setup` additionally refuses flags it doesn't recognize instead of
 * ignoring them (see `formatSetup`).
 */
const HELP_FLAGS = new Set(["--help", "-h"]);
const hasHelp = (args: readonly string[]): boolean => args.some((a) => HELP_FLAGS.has(a));

const USAGE_VERSION = "usage: maestro version\n\nPrints the installed version.";
const USAGE_DOCTOR =
  "usage: maestro doctor\n\n" +
  "Reports every dependency this project's layers need, whether each is present,\n" +
  "and its version. Exits non-zero when something required is missing.\n" +
  "With the workflow on, on a ticket branch whose ticket folder exists, it also\n" +
  "runs the ticket check: each FAIL of it is a FAIL here, and exits 1.";
const USAGE_SETUP =
  "usage: maestro setup [--target claude-code] [--alias <name>]\n\n" +
  "Installs the hooks that connect this project's subsystems to the agent's\n" +
  "cycle, plus the skills, then records the\n" +
  "installation so a later run is a no-op when nothing changed.\n\n" +
  "  --target <name>   Configure this editor explicitly, skipping filesystem-\n" +
  "                     evidence detection. Known targets: " +
  KNOWN_TARGETS.join(", ") +
  ".\n" +
  "                     Required on a project that has never been configured\n" +
  "                     for it yet — evidence-based detection can never find\n" +
  "                     .claude/ before this command has run once to create it.\n" +
  "  --alias <name>     Your alias (" + ALIAS_RULE + "), recorded as author by\n" +
  "                     `maestro docs new`. Written to .maestro/state/user.yaml (not\n" +
  "                     versioned) only when that file does not exist. Without it, a\n" +
  "                     terminal asks; otherwise a slug of git config user.name, else\n" +
  "                     of the system login, is taken. Never the e-mail.\n\n" +
  "Only Claude Code is supported. Without --target, detection looks for .claude/\n" +
  "and, when there is none, writes nothing and exits 1.\n\n" +
  "Prompts for approval on a real terminal; reads a JSON document\n" +
  '({"approved": true}) from standard input otherwise.';
const USAGE_EXTENSION_CREATE =
  "usage: maestro extension create --category <override|extension|new> --target <target> --name <name> --file <file-with-the-content>\n\n" +
  "Writes one extension artifact. The sole write path for this — never edit\n" +
  "target files by hand, since that's exactly what lets an install detect drift.";
const USAGE_EXTENSION_REPAIR =
  "usage: maestro extension repair --name <name>\n\n" +
  "Quarantines a divergent extension's content and restores the original.\n" +
  "Never deletes: the divergent content moves aside, it doesn't disappear.";
const USAGE_EXTENSION =
  "usage: maestro extension <create|repair> ...\n\n" +
  "  create   " +
  USAGE_EXTENSION_CREATE.split("\n")[0]!.replace("usage: maestro extension create ", "") +
  "\n  repair   " +
  USAGE_EXTENSION_REPAIR.split("\n")[0]!.replace("usage: maestro extension repair ", "") +
  "\n\nRun `maestro extension <create|repair> --help` for either one's full usage.";
const USAGE_GUARD =
  "usage: maestro guard <" + GUARDS.join("|") + "> <project-dir>\n\n" +
  "Called by the installed hooks: reads the hook event on standard input and\n" +
  'prints "maestro-deny: <reason>" to refuse it, nothing to allow it; `push`\n' +
  'prints "maestro-ask: <reason>" when a person has to confirm it.';
const USAGE_TOP =
  "usage: maestro <command> [options]\n\n" +
  "Commands:\n" +
  "  version               Print the installed version.\n" +
  "  doctor                Report every dependency this project's layers need.\n" +
  "  setup [--target ...]  Configure this project: hooks and skills.\n" +
  "  extension <create|repair> ...   Manage one extension artifact.\n" +
  "  config sync           Fill the empty project values of .maestro/config.yaml.\n" +
  "  context               Report where .maestro/config.yaml drifted; writes nothing.\n" +
  "  guard <name> <dir>    Judge one hook event (called by the installed hooks).\n" +
  "  task <open|close|tmp> ... Start or finish a task; a temporary root per project.\n" +
  "  ticket <init|progress set|status|check> ... Start a ticket, keep its progress cache, print the Wayfinder.\n" +
  "  docs <init|migrate|new|status> ... Create or migrate the docs layout, add a record, count them.\n\n" +
  "Run `maestro <command> --help` for a command's full usage.";

/**
 * Formats one line per dependency, with layer, origin and version.
 *
 * Extracted from `formatReport()` to be exercisable with an injected
 * `Report` — the report's text can be proven without
 * depending on what's installed on the machine running the suite.
 */
export function renderReport(report: Report): string {
  const lines = report.results.map((d) => {
    const head = `${d.present ? "ok     " : "absent "} ${d.name}`;
    if (!d.present) return `${head}\n        ${d.hint ?? ""}`.trimEnd();
    return `${head} — layer ${d.layer}, origin ${d.origin}, version ${d.version}`;
  });
  const divergent = (report.divergentExtensions ?? []).map(
    (d) => `divergent extension "${d.name}" — target ${d.target}, ${d.reason}`,
  );
  // A divergência de perfil já entra no exitCode; sem esta linha o relatório
  // sairia silencioso sobre o motivo, e "sair com 1 sem dizer por quê" é
  // justamente a falha silenciosa que o projeto trata como cara.
  const agents = formatAgentProblems(report.divergentAgents ?? []);
  const subsystems = (report.subsystems ?? []).map((s) => {
    const status = s.status === "OK" ? "ok     " : s.status === "ABSENT" ? "absent " : "fail   ";
    return `${status} ${s.name}${s.detail ? ` — ${s.detail}` : ""}`;
  });
  const maestro = (report.maestro ?? []).map((f) => `${f.level.padEnd(6)} ${f.area} — ${f.message}`);
  return [...lines, ...divergent, ...agents, ...subsystems, ...maestro].join("\n");
}

function formatReport(args: readonly string[] = []): CommandOutcome {
  if (hasHelp(args)) return { output: USAGE_DOCTOR, exitCode: 0 };
  const report = inspectDependencies(defaultEnvironment(), process.cwd());
  return { output: renderReport(report), exitCode: report.exitCode };
}

/** Flags `setup` recognizes; anything else is refused, not silently dropped (see `HELP_FLAGS`'s comment for why). */
const SETUP_FLAGS = new Set(["target", "alias"]);

/**
 * Formats the setup result, without deciding anything about it.
 *
 * `--target`, given, forces detection to that value instead of reading
 * filesystem evidence — the only way to configure a brand-new project,
 * since evidence-based detection can never find `.claude/` before `setup`
 * has run once to create it (a bug found running this exact command
 * against a fresh project: `target claude-code ignored: no evidence...`
 * even though the caller was Claude Code itself). The MCP facade is
 * expected to pass this explicitly, from its own client handshake, rather
 * than a person needing to type it by hand every time.
 */
function formatSetup(args: readonly string[] = []): CommandOutcome {
  if (hasHelp(args)) return { output: USAGE_SETUP, exitCode: 0 };

  const flags = parseFlags(args);
  const unknown = Object.keys(flags).filter((f) => !SETUP_FLAGS.has(f));
  if (unknown.length > 0) {
    // The incident this guards: --help alone, with nothing recognizable
    // after it, used to fall through parseFlags unnoticed and run the real
    // command — an unrecognized flag is a mistake to report, never a
    // reason to proceed as if nothing was asked for.
    return {
      output: `${USAGE_SETUP}\n\nunrecognized: --${unknown.join(", --")}`,
      exitCode: 2,
    };
  }

  const { target } = flags;
  if (target !== undefined && !KNOWN_TARGETS.includes(target)) {
    return { output: `${USAGE_SETUP}\n\nknown targets: ${KNOWN_TARGETS.join(", ")}`, exitCode: 2 };
  }

  const { alias } = flags;
  // A trailing `--alias` has no value, and `--alias --target` would read a flag as the name.
  if (args.includes("--alias") && (alias === undefined || alias.startsWith("--") || !isAlias(alias))) {
    return { output: `${USAGE_SETUP}\n\n--alias needs a name of ${ALIAS_RULE}`, exitCode: 2 };
  }

  // Reading the previous record is what makes idempotency hold in
  // practice: without it the command reinstalls and reports an
  // installation on every run, even though the result on disk is the same.
  const root = process.cwd();
  const previous = readRecordFile(root, RECORD_PATH);
  const r = runSetup({
    env: detectEnvironment(root),
    root,
    write: true,
    previous,
    target,
    alias,
    askAlias: realTerminalContext().hasTerminal() ? askAlias : undefined,
    skills: { execute: realSkillsExecutor() },
    bridgeEnv: realBridgeEnvironment(),
    approval: {},
  });
  if (r.installed.length === 0) return { output: r.report, exitCode: r.exitCode };
  const lines = r.installed.map((h) => `  ${h.name} — event ${h.event}, in ${TARGET_SETTINGS}`);
  return { output: [r.report, ...lines].join("\n"), exitCode: r.exitCode };
}

/** The terminal prompt for the alias; an empty answer keeps the suggestion. */
function askAlias(suggestion: string | null): string {
  const hint = suggestion === null ? "" : ` [${suggestion}]`;
  stdout.write(`Your alias, recorded as author of your documents (${ALIAS_RULE})${hint}: `);
  return defaultStdinReader.read();
}

/** Reads `--flag value` from the command line; flags with no following value are ignored. */
function parseFlags(args: readonly string[]): Record<string, string> {
  const flags: Record<string, string> = {};
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    const value = args[i + 1];
    if (flag?.startsWith("--") && value !== undefined) {
      flags[flag.slice(2)] = value;
      i++;
    }
  }
  return flags;
}

/** `maestro extension create` — sole write path for an extension artifact. */
function formatExtensionCreate(args: readonly string[]): CommandOutcome {
  if (hasHelp(args)) return { output: USAGE_EXTENSION_CREATE, exitCode: 0 };

  const { category, target, name, file } = parseFlags(args);
  if (category !== "override" && category !== "extension" && category !== "new") {
    return { output: USAGE_EXTENSION_CREATE, exitCode: 2 };
  }
  if (!target || !name || !file) {
    return { output: USAGE_EXTENSION_CREATE, exitCode: 2 };
  }
  const root = process.cwd();
  const content = readFileSync(file, "utf8");
  const managedHooks = loadHooks().map((h) => h.name);
  const result = createExtension({
    category,
    name,
    target,
    content,
    registryEnv: realChecksumEnvironment(root),
    targetEnv: realTargetFileEnvironment(root),
    managedHooks,
  });
  if (!result.ok) return { output: result.reason ?? "refused", exitCode: 1 };
  return { output: `extension "${name}" created at ${resolveTargetPath(target)}`, exitCode: 0 };
}

/** `maestro extension repair` — quarantines the divergent one and restores the original, never deletes. */
function formatExtensionRepair(args: readonly string[]): CommandOutcome {
  if (hasHelp(args)) return { output: USAGE_EXTENSION_REPAIR, exitCode: 0 };

  const { name } = parseFlags(args);
  if (!name) return { output: USAGE_EXTENSION_REPAIR, exitCode: 2 };

  const root = process.cwd();
  const registryEnv = realChecksumEnvironment(root);
  const targetEnv = realTargetFileEnvironment(root);
  const registry = readExtensionRegistry(registryEnv);
  const divergent = diagnoseExtensions(registry, targetEnv, listPresentExtensionNames(root));
  const item = divergent.find((d) => d.name === name);
  if (!item) return { output: `"${name}" isn't divergent; nothing to repair`, exitCode: 1 };

  const result = repairExtension(item, {
    registry,
    targetEnv,
    quarantineEnv: realQuarantineEnvironment(root),
  });
  if (!result.ok) return { output: result.reason ?? "repair refused", exitCode: 1 };
  return { output: `"${name}" repaired; divergent content moved to ${result.quarantinePath}`, exitCode: 0 };
}

function formatExtension(args: readonly string[]): CommandOutcome {
  const sub = args[0];
  if (sub === "create") return formatExtensionCreate(args.slice(1));
  if (sub === "repair") return formatExtensionRepair(args.slice(1));
  return { output: USAGE_EXTENSION, exitCode: hasHelp(args) ? 0 : 2 };
}

/** `maestro guard` — a refusal is printed, not an exit code: any failure must read as "could not judge". */
function formatGuard(args: readonly string[]): CommandOutcome {
  if (hasHelp(args)) return { output: USAGE_GUARD, exitCode: 0 };
  const [name, projectDir] = args;
  if (!GUARDS.includes(name as GuardName) || !projectDir) return { output: USAGE_GUARD, exitCode: 2 };
  const reason = runGuard(name as GuardName, readFileSync(0, "utf8"), projectDir);
  const answer = name === "push" ? "maestro-ask" : "maestro-deny";
  return { output: reason === null ? "" : `${answer}: ${reason}`, exitCode: 0 };
}

export const COMMANDS: Record<string, (args: readonly string[]) => CommandOutcome> = {
  version: (args) => (hasHelp(args) ? { output: USAGE_VERSION, exitCode: 0 } : { output: readVersion(), exitCode: 0 }),
  doctor: formatReport,
  setup: formatSetup,
  extension: formatExtension,
  guard: formatGuard,
  task: formatTask,
  ticket: formatTicket,
  docs: formatDocs,
  config: formatConfig,
  context: formatContext,
};

const ALIASES: Record<string, string> = {
  "--version": "version",
  "-v": "version",
  version: "version",
  doctor: "doctor",
  setup: "setup",
  extension: "extension",
  guard: "guard",
  task: "task",
  ticket: "ticket",
  docs: "docs",
  config: "config",
  context: "context",
};

/** Resolves the received argument to a known command, or null. */
export function resolveCommand(args: readonly string[]): string | null {
  const first = args[0];
  if (first === undefined) return null;
  return ALIASES[first] ?? null;
}

export function run(args: readonly string[]): CommandOutcome {
  // Checked before command resolution, not added as a "help" entry to
  // COMMANDS: a no-args invocation and a top-level --help both want the
  // same full listing, and neither is a command with a return value of its
  // own to fold in there.
  if (args.length === 0 || HELP_FLAGS.has(args[0]!)) {
    return { output: USAGE_TOP, exitCode: args.length === 0 ? 2 : 0 };
  }

  const name = resolveCommand(args);
  if (name === null) {
    const known = Object.keys(COMMANDS).join(", ");
    return { output: `unrecognized command "${args[0]}". Available: ${known}.\n\n${USAGE_TOP}`, exitCode: 2 };
  }
  const command = COMMANDS[name];
  if (command === undefined) return { output: `command ${name} has no implementation`, exitCode: 2 };
  return command(args.slice(1));
}

/**
 * Resolves `argv[1]` to its real path before comparing.
 *
 * Every global npm install — `npm link` or `npm install -g` of a
 * published package — delivers the binary as a symlink. `argv[1]`
 * preserves the link's path, and `fileURLToPath(import.meta.url)` is
 * always the real path; comparing the two directly never matches outside
 * this checkout. Returns `undefined` instead of throwing when the path
 * doesn't exist, so the guard simply doesn't fire instead of crashing the process.
 */
function realEntryPath(path: string | undefined): string | undefined {
  if (path === undefined) return undefined;
  try {
    return realpathSync(path);
  } catch {
    return undefined;
  }
}

// Only runs when invoked as a binary; importing the module prints
// nothing, which is what lets surface.test.ts inspect COMMANDS with no
// side effect.
if (fileURLToPath(import.meta.url) === realEntryPath(argv[1])) {
  const { output, exitCode } = run(argv.slice(2));
  // An empty output is no output: `context` with no drift writes zero bytes.
  if (output !== "") (exitCode === 0 ? stdout : stderr).write(`${output}\n`);
  exit(exitCode);
}
