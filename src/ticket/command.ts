import type { Outcome } from "../task/shell.js";
import { isTicketId, loadContext, REFUSED_OUTSIDE_GIT, resolveTicket, type Context } from "./context.js";
import { checkTicket } from "./check.js";
import { CATEGORY_RE, PHASE_RE, STATUSES } from "./files.js";
import { adoptTicket } from "./adopt.js";
import { initTicket } from "./init.js";
import { setProgress } from "./progress.js";
import { ticketStatus } from "./status.js";

export const USAGE_TICKET_INIT =
  "usage: maestro ticket init --ticket <id> --mode full|local\n" +
  "       maestro ticket init --ticket <id> --adopt\n\n" +
  "Creates <docs-root>/tickets/<id>/ from <docs-root>/tickets/_template/ (without the ADR example) with PROGRESS.yaml and NEXT-SESSION.md,\n" +
  "steps I2-I7, stopping at the first FAIL. It never overwrites: an existing folder is refused. It does not touch git.\nIt links NEXT-SESSION.md in the new INDEX.md when the template does not; the template is not changed.\n\n" +
  "--adopt is for a ticket folder that predates this command: it reads the mode from INDEX.md (so --mode is refused)\n" +
  "and creates only what is missing, PROGRESS.yaml (empty) and NEXT-SESSION.md, or appends an empty delimited block to a\n" +
  "NEXT-SESSION.md that has none; steps A1-A5, stopping at the first FAIL, nothing written before every check passed.\n" +
  "It never overwrites, edits INDEX.md or touches git or LOGBOOK.md; with nothing missing it says so and exits 0.";
export const USAGE_TICKET_PROGRESS =
  "usage: maestro ticket progress set --phase <n> --category <name> --status <pending|in-progress|done> [--ticket <id>]\n\n" +
  "Sets one (phase, category) entry of PROGRESS.yaml, a cache of LOGBOOK.md, atomically; steps P2-P4, stopping at the first FAIL.";
export const USAGE_TICKET_STATUS =
  "usage: maestro ticket status [--ticket <id>]\n\n" +
  "Prints the Wayfinder of the ticket. Read only; a datum it cannot read is printed as unknown (<file>: <why>).";
export const USAGE_TICKET_CHECK =
  "usage: maestro ticket check [--ticket <id>]\n\n" +
  "Checks the ticket folder, git and the records. FAIL: structure (T1-T4), the pages, front matter, links, ADR index,\n" +
  "LOGBOOK.md history and listed pages (C1-C4, C7, C10), the finding fields (C5), the test lint (C8), the orchestration\n" +
  "plan and the agents' models (D1), verdict rounds, briefings, results and the plan's form (C6, C11-C14). WARN: git\n" +
  "(G1-G3), progress against LOGBOOK.md (L1-L3), the docs layout (S1; the old one is a FAIL), origins (K1-K3),\n" +
  "temporary paths (O1), files outside the declared scope (C9). checks_from in INDEX.md turns into WARN the FAIL of C5,\n" +
  "and of C6, C11-C14 and D1 for older delegations. Every step runs. Read only.";
export const USAGE_TICKET =
  "usage: maestro ticket <init|progress set|status|check> ...\n\n" +
  "  init --ticket <id> --mode full|local   Create the ticket folder from the template.\n" +
  "  init --ticket <id> --adopt             Add the missing files to a ticket folder that predates the tool.\n" +
  "  progress set --phase <n> --category <name> --status <s>   Set one progress entry.\n" +
  "  status                                 Print the Wayfinder.\n" +
  "  check                                  Check the ticket folder.\n\n" +
  "Run `maestro ticket <subcommand> --help` for a subcommand's full usage. The ticket is found from --ticket,\n" +
  "else the branch, else the single folder under the docs root.";

const isHelp = (a: string): boolean => a === "--help" || a === "-h";
/** True when `--help` or `-h` stands where a flag would; the value of a flag (every flag but --adopt takes one) is never help. */
function asksHelp(args: readonly string[]): boolean {
  for (let i = 0; i < args.length; i += 1) {
    if (isHelp(args[i]!)) return true;
    if (args[i]!.startsWith("--") && args[i] !== "--adopt") i += 1;
  }
  return false;
}
const usageError = (usage: string, why: string): Outcome => ({ output: `${usage}\n\n${why}`, exitCode: 2 });

/**
 * Strict `--flag value` pairs: each flag known and given once with a value; anything else is the reason it failed.
 * A flag named in `switches` takes no value and is recorded as "true"; it is just as strict (known, once).
 */
function parseFlags(args: readonly string[], allowed: readonly string[], switches: readonly string[] = []): Record<string, string> | string {
  const found: Record<string, string> = {};
  for (let i = 0; i < args.length; i += 1) {
    const flag = args[i]!;
    const name = flag.slice(2);
    if (!flag.startsWith("--") || !(allowed.includes(name) || switches.includes(name))) return `unrecognized: ${flag}`;
    if (name in found) return `${flag} was given twice`;
    if (switches.includes(name)) {
      found[name] = "true";
      continue;
    }
    i += 1;
    const value = args[i];
    if (value === undefined) return `missing value for ${flag}`;
    found[name] = value;
  }
  return found;
}

/** The subcommand's flags, then the context of the working tree; an Outcome when either is refused. */
function prepare(args: readonly string[], allowed: readonly string[], usage: string, cwd: string, switches: readonly string[] = []): { flags: Record<string, string>; ctx: Context } | Outcome {
  const flags = parseFlags(args, allowed, switches);
  if (typeof flags === "string") return usageError(usage, flags);
  const ctx = loadContext(cwd);
  return ctx === null ? usageError(usage, REFUSED_OUTSIDE_GIT) : { flags, ctx };
}

const isOutcome = (x: object): x is Outcome => "exitCode" in x;

function init(args: readonly string[], cwd: string): Outcome {
  const p = prepare(args, ["ticket", "mode"], USAGE_TICKET_INIT, cwd, ["adopt"]);
  if (isOutcome(p)) return p;
  const { ticket, mode, adopt } = p.flags;
  if (adopt !== undefined) {
    if (mode !== undefined) return usageError(USAGE_TICKET_INIT, "--adopt reads the mode from INDEX.md; do not give --mode");
    if (ticket === undefined) return usageError(USAGE_TICKET_INIT, "--ticket is required");
    if (!isTicketId(p.ctx, ticket)) return usageError(USAGE_TICKET_INIT, `"${ticket}" does not match the ticket pattern ${p.ctx.pattern.source}`);
    return adoptTicket(p.ctx, ticket);
  }
  if (ticket === undefined || mode === undefined) return usageError(USAGE_TICKET_INIT, "--ticket and --mode are required");
  if (!isTicketId(p.ctx, ticket)) return usageError(USAGE_TICKET_INIT, `"${ticket}" does not match the ticket pattern ${p.ctx.pattern.source}`);
  if (mode !== "full" && mode !== "local") return usageError(USAGE_TICKET_INIT, `--mode must be full or local, not "${mode}"`);
  return initTicket(p.ctx, ticket, mode);
}

function progressSet(args: readonly string[], cwd: string): Outcome {
  const p = prepare(args, ["phase", "category", "status", "ticket"], USAGE_TICKET_PROGRESS, cwd);
  if (isOutcome(p)) return p;
  const { phase, category, status, ticket } = p.flags;
  if (phase === undefined || category === undefined || status === undefined) return usageError(USAGE_TICKET_PROGRESS, "--phase, --category and --status are required");
  if (!PHASE_RE.test(phase)) return usageError(USAGE_TICKET_PROGRESS, `--phase must be an integer from 0 to 999999 without leading zeros, not "${phase}"`);
  if (!CATEGORY_RE.test(category)) return usageError(USAGE_TICKET_PROGRESS, `--category must match ${CATEGORY_RE.source}, not "${category}"`);
  if (!(STATUSES as readonly string[]).includes(status)) return usageError(USAGE_TICKET_PROGRESS, `--status must be ${STATUSES.join(", ")}, not "${status}"`);
  const id = resolveTicket(p.ctx, ticket, USAGE_TICKET_PROGRESS);
  return typeof id === "string" ? setProgress(p.ctx, id, { phase: Number(phase), category, status }) : id;
}

/** `status` and `check`: only `--ticket` is known. */
function readOnly(args: readonly string[], cwd: string, usage: string, run: (ctx: Context, id: string) => Outcome): Outcome {
  const p = prepare(args, ["ticket"], usage, cwd);
  if (isOutcome(p)) return p;
  const id = resolveTicket(p.ctx, p.flags.ticket, usage);
  return typeof id === "string" ? run(p.ctx, id) : id;
}

export function formatTicket(args: readonly string[], cwd: string = process.cwd()): Outcome {
  const [sub, ...rest] = args;
  const help = asksHelp(rest);
  if (sub === "progress") {
    if (rest[0] !== "set") return { output: USAGE_TICKET_PROGRESS, exitCode: rest.length > 0 && isHelp(rest[0]!) ? 0 : 2 };
    return asksHelp(rest.slice(1)) ? { output: USAGE_TICKET_PROGRESS, exitCode: 0 } : progressSet(rest.slice(1), cwd);
  }
  const subcommands: Record<string, [string, (rest: readonly string[]) => Outcome]> = {
    init: [USAGE_TICKET_INIT, (r) => init(r, cwd)],
    status: [USAGE_TICKET_STATUS, (r) => readOnly(r, cwd, USAGE_TICKET_STATUS, ticketStatus)],
    check: [USAGE_TICKET_CHECK, (r) => readOnly(r, cwd, USAGE_TICKET_CHECK, checkTicket)],
  };
  const entry = sub === undefined ? undefined : subcommands[sub];
  if (entry === undefined) return { output: USAGE_TICKET, exitCode: sub !== undefined && isHelp(sub) ? 0 : 2 };
  return help ? { output: entry[0], exitCode: 0 } : entry[1](rest);
}
