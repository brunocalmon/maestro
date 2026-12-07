import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { defaultWorkflowSettings, type WorkflowSection } from "./schema.js";
import { CONFIG_PATH } from "./write.js";
import { parse } from "./yaml.js";

type Check = (value: unknown) => boolean;

const isBoolean: Check = (v) => typeof v === "boolean";
const isText: Check = (v) => typeof v === "string";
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

/** What each `workflow` key accepts, by its path inside the block. */
const RULES: Record<string, [Check, string]> = {
  enabled: [isBoolean, "true or false"],
  mode: [(v) => v === "full" || v === "local", "full or local"],
  "ticket.pattern": [isRegExp, "a regular expression that compiles"],
  "ticket.branch_prefix": [isText, "a text"],
  "ticket.split_prs": [isBoolean, "true or false"],
  "docs.root": [isFilled, "a non-empty text"],
  "docs.adr": [isFilled, "a non-empty text"],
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

type Files = { exists(path: string): boolean; read(path: string): string };

/** The config file as data, or `null` when it is absent or not valid YAML. */
function readData(root: string, env: Files): Block | null {
  const path = join(root, CONFIG_PATH);
  if (!env.exists(path)) return null;
  const document = parse(env.read(path));
  return document.errors.length > 0 ? null : (document.toJS() as Block | null);
}

const realFiles: Files = { exists: existsSync, read: (path: string) => readFileSync(path, "utf8") };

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
export function readWorkflow(root: string, env: Files = realFiles): Workflow {
  return resolve(readData(root, env)?.workflow);
}

/** The lines `setup` and `doctor` print about the workflow settings. Reads only. */
export function diagnoseWorkflow(root: string): string[] {
  const data = readData(root, realFiles);
  const { settings, problems } = resolve(data?.workflow);
  const lines = problems.map((p) => `${CONFIG_PATH}: ${p.path} ${p.reason}: using the default`);
  const list: unknown = data?.maestro?.subagents;
  const empty = list === undefined || list === null || (Array.isArray(list) && list.length === 0);
  if (empty && settings.antagonist.mandatory && data?.agents?.antagonist?.enabled === false) {
    lines.push(`${CONFIG_PATH}: workflow.antagonist.mandatory is true but agents.antagonist.enabled is false`);
  }
  return lines;
}
