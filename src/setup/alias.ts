/**
 * The person's alias: local state (`.maestro/state/user.yaml`, never versioned) that `setup` writes once and
 * `docs new` records as author and participant. Never an e-mail.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { userInfo } from "node:os";
import { join } from "node:path";
import { parse, stringify } from "yaml";
import { git } from "../task/shell.js";

export const USER_FILE = ".maestro/state/user.yaml";
export const ALIAS_RULE = "lowercase letters, digits and hyphens";
export const isAlias = (value: string): boolean => /^[a-z0-9-]+$/.test(value);

const slugOf = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** A slug of the text, empty when it looks like an e-mail: a slug of an address still names it. */
const nameSlug = (text: string): string => (text.includes("@") ? "" : slugOf(text));

export interface Suggestion {
  alias: string;
  source: "git config user.name" | "the system login";
}

/** A slug of `git config user.name`, else of the system login; never the e-mail. */
export function suggestAlias(root: string): Suggestion | null {
  const name = nameSlug(git(root, "config", "user.name").stdout);
  if (name !== "") return { alias: name, source: "git config user.name" };
  try {
    const login = nameSlug(userInfo().username);
    return login === "" ? null : { alias: login, source: "the system login" };
  } catch {
    return null;
  }
}

/** The main working tree of the repository that holds `root`, or null outside git. */
function mainCheckout(root: string): string | null {
  const first = git(root, "worktree", "list", "--porcelain").stdout.split("\n")[0] ?? "";
  return first.startsWith("worktree ") ? first.slice("worktree ".length) : null;
}

export interface UserFile {
  path: string;
  /** Null when the file holds no valid alias. */
  alias: string | null;
}

/**
 * The user file that applies to `root`: its own, else the main checkout's, since a linked worktree does not
 * carry ignored files. Null when neither exists.
 */
export function findUserFile(root: string): UserFile | null {
  const own = join(root, USER_FILE);
  let path = own;
  if (!existsSync(own)) {
    const main = mainCheckout(root);
    if (main === null || !existsSync(join(main, USER_FILE))) return null;
    path = join(main, USER_FILE);
  }
  try {
    // failsafe: every scalar reads as text, so an alias of digits needs no quotes
    const alias = (parse(readFileSync(path, "utf8"), { schema: "failsafe" }) as { alias?: unknown } | null)?.alias;
    return { path, alias: typeof alias === "string" && isAlias(alias) ? alias : null };
  } catch {
    return { path, alias: null };
  }
}

export interface AliasOptions {
  /** The value the person gave; already validated by the caller. */
  alias?: string | undefined;
  /** Asks the person on a terminal; returns what was typed. Absent, the suggestion is taken. */
  askAlias?: ((suggestion: string | null) => string) | undefined;
}

export interface AliasPlan {
  /** What to write; null when nothing is to be written. */
  alias: string | null;
  note: string;
}

const ASK_ATTEMPTS = 3;

/** Decides the alias (asking when there is someone to ask) without writing anything. */
export function planAlias(root: string, opts: AliasOptions): AliasPlan {
  const found = findUserFile(root);
  if (found !== null) {
    if (found.alias === null)
      return { alias: null, note: `WARN alias: ${found.path} holds no valid alias (${ALIAS_RULE}); left as it is, so maestro docs new uses git config user.name or the system login; edit ${found.path}` };
    const ignored = opts.alias !== undefined && opts.alias !== found.alias ? `; ${opts.alias} not applied, the file is never overwritten` : "";
    return { alias: null, note: `alias ${found.alias} kept (to change it, edit ${found.path}${ignored})` };
  }

  const suggestion = suggestAlias(root);
  const suggested = (why: string): AliasPlan =>
    suggestion === null
      ? { alias: null, note: `no alias${why}: none could be suggested; run maestro setup --alias <name> or write \`alias: <name>\` in ${USER_FILE}` }
      : { alias: suggestion.alias, note: `alias ${suggestion.alias}${why}, suggested from ${suggestion.source} (to change it, edit ${USER_FILE})` };
  const chosen = (alias: string): AliasPlan => ({ alias, note: `alias ${alias} (to change it, edit ${USER_FILE})` });

  if (opts.alias !== undefined) return chosen(opts.alias);
  if (opts.askAlias === undefined) return suggested("");
  for (let attempt = 0; attempt < ASK_ATTEMPTS; attempt += 1) {
    const typed = opts.askAlias(suggestion?.alias ?? null).trim();
    if (typed === "") return suggested("");
    if (isAlias(typed)) return chosen(typed);
  }
  return suggested(` (the typed value is not a valid alias: ${ALIAS_RULE})`);
}

/** Writes a planned alias, never over an existing file. Returns the path written, if any, and the report line. */
export function writeAlias(root: string, plan: AliasPlan): { written: string[]; note: string } {
  if (plan.alias === null) return { written: [], note: plan.note };
  const path = join(root, USER_FILE);
  try {
    writeFileSync(path, stringify({ alias: plan.alias }), { flag: "wx" });
  } catch (error) {
    return { written: [], note: `WARN alias: ${USER_FILE} not written: ${(error as Error).message}` };
  }
  return { written: [USER_FILE], note: plan.note };
}
