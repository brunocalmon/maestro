import { createHash, randomBytes } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, chmodSync, type Stats } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fail, git, isInside, realPath, type Outcome } from "./shell.js";

export const MARKER = ".maestro-tmp-root";

export const USAGE_TASK_TMP =
  "usage: maestro task tmp new [--label <name>]\n" +
  "       maestro task tmp clean [--path <dir>]\n\n" +
  "Run inside the project (any of its worktrees). The temporary root of a project is\n" +
  "<tmpdir>/maestro-<uid>/<8 hex of sha1 of the primary repository's realpath>, mode 0700, with a marker\n" +
  `file ${MARKER} holding the primary repository's path.\n` +
  "  new     Creates <root>/<label>-<random> (label in [a-z0-9-], default tmp) and prints its path last.\n" +
  "  clean   Removes what is inside the root (or only --path, which must resolve inside it) with Node's\n" +
  "          fs.rm; a symlink is removed as a link, never followed. Refuses a root that is a symlink, is\n" +
  "          not yours, has no marker or has another repository's marker, removing nothing.";

const uid = (): number => process.getuid?.() ?? 0;

/** The realpath of the primary repository of `cwd` (the parent of the git common dir), or null outside a repository. */
function primaryRepository(cwd: string): string | null {
  const r = git(cwd, "rev-parse", "--git-common-dir");
  if (r.status !== 0 || r.stdout === "") return null;
  const common = isAbsolute(r.stdout) ? r.stdout : resolve(cwd, r.stdout);
  return realPath(dirname(realPath(common)));
}

/** The temporary root of the project and its parent. */
function rootOf(primary: string): { parent: string; root: string } {
  const parent = join(tmpdir(), `maestro-${uid()}`);
  return { parent, root: join(parent, createHash("sha1").update(primary).digest("hex").slice(0, 8)) };
}

function lstatOrNull(path: string): Stats | null {
  try {
    return lstatSync(path);
  } catch {
    return null;
  }
}

/** Why `dir` is not a safe directory of ours, or null when it is a real directory owned by the current user. */
function unsafeDirectory(dir: string): string | null {
  const st = lstatOrNull(dir);
  if (st === null) return `${dir} does not exist`;
  if (st.isSymbolicLink()) return `${dir} is a symlink`;
  if (!st.isDirectory()) return `${dir} is not a directory`;
  if (st.uid !== uid()) return `${dir} is not owned by the current user`;
  return null;
}

/** Why the existing root can't be trusted, or null: a real directory of ours, with the marker of this repository. */
function rootProblem(parent: string, root: string, primary: string): string | null {
  const bad = unsafeDirectory(parent) ?? unsafeDirectory(root);
  if (bad !== null) return bad;
  const marker = join(root, MARKER);
  const ms = lstatOrNull(marker);
  if (ms === null || !ms.isFile()) return `${root} has no ${MARKER} marker`;
  let held: string;
  try {
    held = readFileSync(marker, "utf8").trim();
  } catch {
    return `${root} has an unreadable ${MARKER} marker`;
  }
  return held === primary ? null : `${root} belongs to another repository (marker says ${held})`;
}

/** `maestro task tmp new`: a directory inside the project's temporary root; its absolute path is the last line. */
export function tmpNew(cwd: string, label = "tmp"): Outcome {
  const refuse = (why: string): Outcome => ({ output: fail("tmp", `${why}; nothing was created`).line, exitCode: 1 });
  if (!/^[a-z0-9-]+$/.test(label)) return refuse(`label "${label}" must be made of [a-z0-9-]`);
  const primary = primaryRepository(cwd);
  if (primary === null) return refuse("not inside a git repository");
  const { parent, root } = rootOf(primary);
  try {
    if (lstatOrNull(parent) === null) mkdirSync(parent, { mode: 0o700, recursive: true });
    if (lstatOrNull(root) === null) {
      const bad = unsafeDirectory(parent);
      if (bad !== null) return refuse(bad);
      mkdirSync(root, { mode: 0o700 });
      chmodSync(root, 0o700);
      writeFileSync(join(root, MARKER), primary + "\n", { flag: "wx", mode: 0o600 });
    }
    const problem = rootProblem(parent, root, primary);
    if (problem !== null) return refuse(problem);
    const dir = join(root, `${label}-${randomBytes(4).toString("hex")}`);
    mkdirSync(dir, { mode: 0o700 });
    return { output: `OK tmp created\n${dir}`, exitCode: 0 };
  } catch (e) {
    return refuse(`cannot create the directory: ${(e as Error).message}`);
  }
}

export type CleanResult = { ok: true; count: number; missing?: boolean } | { ok: false; why: string };

/** Removes the entries of the project root (or only `path`), each with its own fs.rm; nothing is removed unless every precondition holds. */
function clean(cwd: string, path?: string): CleanResult {
  const primary = primaryRepository(cwd);
  if (primary === null) return { ok: false, why: "not inside a git repository; nothing was removed" };
  const { parent, root } = rootOf(primary);
  if (lstatOrNull(root) === null) return { ok: true, count: 0, missing: true };
  const problem = rootProblem(parent, root, primary);
  if (problem !== null) return { ok: false, why: `${problem}; nothing was removed` };
  const realRoot = realPath(root);
  let targets: string[];
  if (path === undefined) {
    targets = readdirSync(root).filter((e) => e !== MARKER).map((e) => join(root, e));
  } else {
    const target = realPath(resolve(cwd, path));
    const forbidden = [dirname(realRoot), "/", realPath(homedir())];
    if (forbidden.includes(target)) return { ok: false, why: `refusing ${target}; nothing was removed` };
    if (!isInside(target, realRoot)) return { ok: false, why: `${target} is outside the temporary root ${realRoot}; nothing was removed` };
    if (target === join(realRoot, MARKER)) return { ok: false, why: "refusing to remove the marker; nothing was removed" };
    if (target === realRoot) targets = readdirSync(root).filter((e) => e !== MARKER).map((e) => join(root, e));
    else if (lstatOrNull(target) === null) return { ok: false, why: `${target} does not exist; nothing was removed` };
    else targets = [target];
  }
  let removed = 0;
  for (const t of targets) {
    try {
      rmSync(t, { recursive: true, force: false });
      removed += 1;
    } catch (e) {
      return { ok: false, why: `cannot remove ${t} (${(e as Error).message}) after ${removed} entries; ${targets.length - removed} remain` };
    }
  }
  return { ok: true, count: removed };
}

/** `maestro task tmp clean [--path <dir>]`. */
export function tmpClean(cwd: string, path?: string): Outcome {
  const r = clean(cwd, path);
  if (!r.ok) return { output: fail("tmp", r.why).line, exitCode: 1 };
  if (r.missing === true) return { output: "OK nothing to clean", exitCode: 0 };
  return { output: `removed ${r.count} ${r.count === 1 ? "entry" : "entries"}\nOK single clean`, exitCode: 0 };
}

/** The cleanup of the project root for `maestro task close` (F6). */
export function cleanProjectRoot(cwd: string): CleanResult {
  return clean(cwd);
}
