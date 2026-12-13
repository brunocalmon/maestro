import { lstatSync, readdirSync, realpathSync, statSync } from "node:fs";
import { isAbsolute, join, relative, sep } from "node:path";

/** Where `setup` may write inside a project (ADR 0033 and ADR 0034). Paths are relative to the root. */

/** True for anything at the path, a dangling symbolic link included. */
export function present(path: string): boolean {
  try {
    lstatSync(path);
    return true;
  } catch {
    return false;
  }
}

export function linkInPath(root: string, rel: string): boolean {
  let current = root;
  for (const part of rel.split("/").filter((p) => p !== "")) {
    current = join(current, part);
    try {
      if (lstatSync(current).isSymbolicLink()) return true;
    } catch {
      return false;
    }
  }
  return false;
}

/** Whether an absent path would really be created inside the project: its nearest existing ancestor is a folder in it. */
export function createsInside(root: string, rel: string): boolean {
  const parts = rel.split("/").filter((p) => p !== "");
  let n = parts.length - 1;
  while (n > 0 && !present(join(root, ...parts.slice(0, n)))) n--;
  try {
    const real = realpathSync(join(root, ...parts.slice(0, n)));
    if (!statSync(real).isDirectory()) return false;
    const from = relative(realpathSync(root), real);
    return from !== ".." && !from.startsWith(`..${sep}`) && !isAbsolute(from);
  } catch {
    return false;
  }
}

export function sameRealFolder(a: string, b: string): boolean {
  try {
    return realpathSync(a) === realpathSync(b);
  } catch {
    return false;
  }
}

export function containsSymlink(dir: string): boolean {
  return readdirSync(dir, { withFileTypes: true }).some(
    (e) => e.isSymbolicLink() || (e.isDirectory() && containsSymlink(join(dir, e.name))),
  );
}
