import { createHash, randomBytes } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, chmodSync, type Stats } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, resolve } from "node:path";
import { fail, git, isInside, realPath, type Outcome } from "./shell.js";

export const MARKER = ".maestro-tmp-root";

export const USAGE_TASK_TMP =
  "usage: maestro task tmp new [--label <name> | --branch <name>]\n" +
  "       maestro task tmp clean [--path <dir>]\n\n" +
  "Run inside the project (any of its worktrees). The temporary root of a project is\n" +
  "<tmpdir>/maestro-<uid>/<8 hex of sha1 of the realpath of the git common dir>, mode 0700, with a marker\n" +
  `file ${MARKER} holding that path. <tmpdir> is TMPDIR (absolute, else refused) or /tmp, symlinks resolved.\n` +
  "  new     Creates <root>/<label>-<random> (label in [a-z0-9-], default tmp) and prints its path last.\n" +
  "          --branch <name> computes the task label of that exact branch (the simplified name plus 6 hex of the\n" +
  "          sha1 of the branch); `task close` removes only the directories carrying it. Use --branch for a task's\n" +
  "          files, never build the label by hand; --label stays for any other directory, which close never removes.\n" +
  "  clean   Removes everything inside the root (or only --path, which must resolve inside it) with Node's\n" +
  "          fs.rm; a symlink is removed as a link, never followed. Refuses a root or parent that is a symlink,\n" +
  "          is not yours, is open to group or others, has no marker or has another repository's marker,\n" +
  "          removing nothing.";

const uid = (): number => process.getuid?.() ?? 0;

/** The realpath of the git common dir of `cwd`: one per repository, shared by its worktrees, even for bare repositories in one parent; null outside a repository. */
function projectId(cwd: string): string | null {
  const r = git(cwd, "rev-parse", "--git-common-dir");
  if (r.status !== 0 || r.stdout === "") return null;
  return realPath(isAbsolute(r.stdout) ? r.stdout : resolve(cwd, r.stdout));
}

/** The temporary root of the project and its parent, or why there is none (a relative TMPDIR). */
function rootOf(id: string): { parent: string; root: string } | string {
  const wanted = process.env.TMPDIR;
  if (wanted !== undefined && wanted !== "" && !isAbsolute(wanted)) return `TMPDIR "${wanted}" is relative; set it to an absolute path`;
  const parent = join(realPath(tmpdir()), `maestro-${uid()}`);
  return { parent, root: join(parent, createHash("sha1").update(id).digest("hex").slice(0, 8)) };
}

function lstatOrNull(path: string): Stats | null {
  try {
    return lstatSync(path);
  } catch {
    return null;
  }
}

/** Why `dir` is not a safe directory of ours, or null when it is a real directory owned by the current user, closed to group and others. */
function unsafeDirectory(dir: string): string | null {
  const st = lstatOrNull(dir);
  if (st === null) return `${dir} does not exist`;
  if (st.isSymbolicLink()) return `${dir} is a symlink`;
  if (!st.isDirectory()) return `${dir} is not a directory`;
  if (st.uid !== uid()) return `${dir} is not owned by the current user`;
  if ((st.mode & 0o077) !== 0) return `${dir} has mode ${(st.mode & 0o777).toString(8)}, open to group or others; run \`chmod 700 ${dir}\``;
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
  const primary = projectId(cwd);
  if (primary === null) return refuse("not inside a git repository");
  const where = rootOf(primary);
  if (typeof where === "string") return refuse(where);
  const { parent, root } = where;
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
function clean(cwd: string, path?: string, label?: string): CleanResult {
  const primary = projectId(cwd);
  if (primary === null) return { ok: false, why: "not inside a git repository; nothing was removed" };
  const where = rootOf(primary);
  if (typeof where === "string") return { ok: false, why: `${where}; nothing was removed` };
  const { parent, root } = where;
  if (lstatOrNull(root) === null) return { ok: true, count: 0, missing: true };
  const problem = rootProblem(parent, root, primary);
  if (problem !== null) return { ok: false, why: `${problem}; nothing was removed` };
  const realRoot = realPath(root);
  let targets: string[];
  const entries = (): string[] =>
    readdirSync(root)
      .filter((e) => e !== MARKER && (label === undefined || new RegExp(`^${label}-[0-9a-f]{8}$`).test(e)))
      .map((e) => join(root, e));
  if (path === undefined) {
    targets = entries();
  } else {
    const given = resolve(cwd, path);
    const target = join(realPath(dirname(given)), basename(given)); // the last segment is not followed: a symlink is removed as a link
    const forbidden = [dirname(realRoot), "/", realPath(homedir())];
    if (forbidden.includes(target)) return { ok: false, why: `refusing ${target}; nothing was removed` };
    if (!isInside(target, realRoot)) return { ok: false, why: `${target} is outside the temporary root ${realRoot}; nothing was removed` };
    if (target === join(realRoot, MARKER)) return { ok: false, why: "refusing to remove the marker; nothing was removed" };
    if (target === realRoot) targets = entries();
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

/** The label of a task's directories: the branch simplified (lowercase, every character outside [a-z0-9-] turned into -) plus 6 hex of the sha1 of the exact branch name, so `Feat_X`, `feat-x` and `feat/x` never share one. */
export function taskLabel(branch: string): string {
  return `${branch.toLowerCase().replace(/[^a-z0-9-]/g, "-")}-${createHash("sha1").update(branch).digest("hex").slice(0, 6)}`;
}

/** The cleanup of the temporary directories of one task for `maestro task close` (F6); other tasks' directories stay. */
export function cleanTaskDirectories(cwd: string, branch: string): CleanResult {
  return clean(cwd, undefined, taskLabel(branch));
}
