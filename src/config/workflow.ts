import { join } from "node:path";
import { defaultWorkflowSettings, SUBAGENT_ROLES, type WorkflowSection } from "./schema.js";
import { CONFIG_PATH } from "./write.js";
import { loadConfigFile, type ConfigFiles } from "./yaml.js";

type Check = (value: unknown) => boolean;

const isBoolean: Check = (v) => typeof v === "boolean";
const isPositiveInteger: Check = (v) => Number.isInteger(v) && (v as number) > 0;
const isFilled: Check = (v) => typeof v === "string" && v.trim() !== "";
const isListOf = (check: Check): Check => (v) => Array.isArray(v) && v.every(check);
const isRegExp: Check = (v) => {
  if (typeof v !== "string") return false;
  try {
    new RegExp(v);
    return true;
  } catch {
    return false;
  }
};

/** A ticket pattern that matches an empty or a blank text tells no ticket id apart. */
const isTicketPattern: Check = (v) => isRegExp(v) && isFilled(v) && !["", " "].some((text) => new RegExp(v as string).test(text));

/** Text that is safe as part of a branch name or of a path inside the project. */
const isPlain = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z0-9._/-]*$/.test(v) && !/^[-/]/.test(v);
/** git's rules for a branch name; the last segment is still open, as the ticket id completes it. */
const isPrefix: Check = (v) =>
  isPlain(v) &&
  !v.includes("..") &&
  v.split("/").every((part, i, parts) => !part.startsWith(".") && (i === parts.length - 1 || (part !== "" && !part.endsWith(".lock"))));
/** No `.git` in any letter case, as some file systems ignore case. */
const isFolder: Check = (v) => isPlain(v) && v !== "" && !v.split("/").some((part) => part === ".." || part.toLowerCase() === ".git");
const FOLDER = "a relative path of letters, digits, '.', '_', '/' and '-', with no '..' or '.git' segment, not starting with '-' or '/'";

/** What each `workflow` key accepts, by its path inside the block. */
const RULES: Record<string, [Check, string]> = {
  enabled: [isBoolean, "true or false"],
  mode: [(v) => v === "full" || v === "local", "full or local"],
  "ticket.pattern": [isTicketPattern, "a regular expression that compiles and matches neither an empty nor a blank text"],
  "ticket.branch_prefix": [
    isPrefix,
    "a start of a git branch name: letters, digits, '.', '_', '/' and '-', not starting with '-' or '/', with no '..' or '//', no segment starting with '.', none ending in '.lock' before a '/'",
  ],
  "ticket.split_prs": [isBoolean, "true or false"],
  "docs.root": [isFolder, FOLDER],
  "docs.adr": [isFolder, FOLDER],
  "docs.adr_origin_from": [isPositiveInteger, "a positive integer"],
  "antagonist.mandatory": [isBoolean, "true or false"],
  "test_lint.forbidden_patterns": [isListOf(isRegExp), "a list of regular expressions that compile"],
  "test_lint.paths": [isListOf(isFilled), "a list of globs"],
};

export interface InvalidValue {
  path: string;
  reason: string;
}

export interface Workflow {
  settings: WorkflowSection;
  /** Present values that were refused. A block that is not a mapping is an `InvalidBlock` instead. */
  problems: InvalidValue[];
}

type Block = Record<string, any>;

/** The config file as data, or `null` when it is absent or cannot be read. */
function readData(root: string, env?: ConfigFiles): Block | null {
  const loaded = loadConfigFile(join(root, CONFIG_PATH), env);
  return loaded && "data" in loaded ? loaded.data : null;
}

function resolve(declared: unknown): Workflow {
  const settings = defaultWorkflowSettings();
  const problems: InvalidValue[] = [];
  for (const [path, [accepts, expected]] of Object.entries(RULES)) {
    const keys = path.split(".");
    const last = keys.pop()!;
    const source = keys.reduce<any>((block, key) => block?.[key], declared);
    if (typeof source !== "object" || source === null || !Object.hasOwn(source, last)) continue;
    if (accepts(source[last])) keys.reduce<any>((block, key) => block[key], settings)[last] = source[last];
    else problems.push({ path: `workflow.${path}`, reason: `must be ${expected}` });
  }
  return { settings, problems };
}

/** The one reader of the `workflow` block: every absent or invalid key takes its default. Reads only. */
export function readWorkflow(root: string, env?: ConfigFiles): Workflow {
  return resolve(readData(root, env)?.workflow);
}

/**
 * The agent types the workflow delegates to: the names of a non-empty
 * `maestro.subagents` list, which replaces `executor` and `antagonist`. Reads only.
 */
export function workflowSubagents(root: string): string[] {
  const list: unknown = readData(root)?.maestro?.subagents;
  if (!Array.isArray(list) || list.length === 0) return [...SUBAGENT_ROLES];
  return list.flatMap((entry) => {
    const name: unknown = entry?.identity?.name?.value;
    return typeof name === "string" ? [name] : [];
  });
}

/** The lines `setup` and `doctor` print about the workflow settings. Reads only. */
export function diagnoseWorkflow(root: string): string[] {
  const data = readData(root);
  const { settings, problems } = resolve(data?.workflow);
  const lines = problems.map((p) => `${CONFIG_PATH}: ${p.path} ${p.reason}: using the default`);
  const list: unknown = data?.maestro?.subagents;
  const empty = list === undefined || list === null || (Array.isArray(list) && list.length === 0);
  if (empty && settings.antagonist.mandatory && data?.agents?.antagonist?.enabled === false) {
    lines.push(`${CONFIG_PATH}: workflow.antagonist.mandatory is true but agents.antagonist.enabled is false`);
  }
  return lines;
}
