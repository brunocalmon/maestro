import { reportDrift } from "./context.js";
import { syncConfig } from "./sync.js";

export const USAGE_CONFIG =
  "usage: maestro config sync\n\n" +
  "Fills the empty prog_lang, runtime, package_manager and test_framework of the\n" +
  "project block of .maestro/config.yaml from the files of the current directory.\n" +
  "A filled value is never changed.";

export const USAGE_CONTEXT =
  "usage: maestro context\n\n" +
  "Prints one line per drift between .maestro/config.yaml and the files of the\n" +
  "current directory, and a line with the fix. Prints nothing when there is no\n" +
  "drift. Writes nothing.";

type Outcome = { output: string; exitCode: number };

const hasHelp = (args: readonly string[]) => args.some((a) => a === "--help" || a === "-h");

export function formatContext(args: readonly string[]): Outcome {
  if (hasHelp(args)) return { output: USAGE_CONTEXT, exitCode: 0 };
  if (args.length > 0) return { output: USAGE_CONTEXT, exitCode: 2 };
  return { output: reportDrift(process.cwd()), exitCode: 0 };
}

export function formatConfig(args: readonly string[]): Outcome {
  if (hasHelp(args)) return { output: USAGE_CONFIG, exitCode: 0 };
  if (args.length !== 1 || args[0] !== "sync") return { output: USAGE_CONFIG, exitCode: 2 };
  return syncConfig(process.cwd());
}
