import type { Outcome } from "../task/shell.js";
import { initDocs } from "./init.js";

export const USAGE_DOCS_INIT =
  "usage: maestro docs init\n\n" +
  "Creates what is missing of the docs layout under workflow.docs.root (default docs): tickets, findings (internal, external,\n" +
  "archived), adr (workflow.docs.adr), rfcs, prds, brainstorms, discussions, issues, workflow, agents, each with a 3-line\n" +
  "README, tickets/_template/ from the shipped ticket template and README.md as the index. Steps D1-D4. It never overwrites or\n" +
  "edits an existing file, creates no ticket and moves nothing. Exit codes: 0 every step OK; 1 a FAIL (nothing half-created); 2 usage.";
export const USAGE_DOCS =
  "usage: maestro docs <init> ...\n\n" +
  "  init   Create the missing folders of the docs layout, each with its README.\n\n" +
  "Run `maestro docs init --help` for the full usage.";

const isHelp = (a: string): boolean => a === "--help" || a === "-h";

/** `maestro docs`: strict, an unknown flag, a flag without a value or an unknown subcommand is a usage error. */
export function formatDocs(args: readonly string[]): Outcome {
  const [sub, ...rest] = args;
  if (sub === undefined) return { output: USAGE_DOCS, exitCode: 2 };
  if (isHelp(sub)) return { output: USAGE_DOCS, exitCode: 0 };
  if (sub !== "init") return { output: `${USAGE_DOCS}\n\nunrecognized subcommand: ${sub}`, exitCode: 2 };
  if (rest.some(isHelp)) return { output: USAGE_DOCS_INIT, exitCode: 0 };
  if (rest.length > 0) return { output: `${USAGE_DOCS_INIT}\n\nunrecognized: ${rest[0]}`, exitCode: 2 };
  return initDocs(process.cwd());
}
