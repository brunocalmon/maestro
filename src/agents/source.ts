import { basename, isAbsolute, join, relative, resolve, sep } from "node:path";
import type { AgentEnvironment } from "./read.js";

const ENVIRONMENT_FILE = /^\.env(\..*)?$/i;

/**
 * Why the text of an existing file may not go into an agent definition, or
 * `null`. It has to resolve, symlinks included, inside the project, and not be
 * an environment file, by the declared name or by the resolved one.
 */
export function refusedSource(root: string, path: string, env: AgentEnvironment): string | null {
  const real = (p: string) => env.realPath?.(p) ?? resolve(p);
  const target = real(join(root, path));
  const inside = relative(real(root), target);
  if (inside === ".." || inside.startsWith(`..${sep}`) || isAbsolute(inside)) return `file resolves outside the project: ${path}`;
  if ([join(root, path), target].some((p) => ENVIRONMENT_FILE.test(basename(p)))) return `file is an environment file: ${path}`;
  return null;
}

/** The trimmed text of a file that goes into an agent definition, or why it is not read. */
export function readSource(root: string, path: string, env: AgentEnvironment): { text: string } | { reason: string } {
  try {
    if (env.exists(join(root, path))) {
      const refused = refusedSource(root, path, env);
      return refused ? { reason: refused } : { text: env.read(join(root, path)).trim() };
    }
  } catch {
    // A directory or an unreadable file is reported the same way as a missing one.
  }
  return { reason: `file not found: ${path}` };
}
