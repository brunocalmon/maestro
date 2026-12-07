import { join } from "node:path";
import { AGENTS_DIR, defaultAgentDeclarations, SUBAGENT_ROLES, type SubagentRole } from "../config/schema.js";
import { readWorkflow } from "../config/workflow.js";
import { validateProfileShape, type ProfileProblem } from "./profile.js";
import type { AgentEnvironment } from "./read.js";
import { readSource } from "./source.js";

const NAME = /^[a-z0-9][a-z0-9-]*$/;
const MAX_NAME = 64;

/** What an antagonist can't list: it validates, so it neither edits nor delegates. */
const NOT_FOR_ANTAGONIST = ["Edit", "Write", "MultiEdit", "NotebookEdit", "Agent", "Task", "*"];

/** The tools in this list that an antagonist can't have. */
export function forbiddenForAntagonist(tools: readonly string[]): string[] {
  // One item may carry several names ("Read, Edit") or a restriction ("Agent(x)").
  const used = tools.flatMap((t) => t.split(/[\s,]+/)).map((t) => t.split("(")[0]!);
  return NOT_FOR_ANTAGONIST.filter((t) => used.includes(t));
}

/** One `maestro.subagents` entry with every default applied. */
export interface ResolvedSubagent {
  name: string;
  role: SubagentRole;
  description: string;
  model: string;
  tools: string[];
  /** The instruction texts, in the order they're written. */
  bodies: string[];
}

type Entry = Record<string, any>;

/**
 * Validates and resolves the `maestro.subagents` list. It is all or nothing:
 * with any problem, `agents` is empty. An absent or empty list has neither.
 */
export function resolveSubagents(
  root: string,
  declared: unknown,
  env: AgentEnvironment,
): { agents: ResolvedSubagent[]; problems: ProfileProblem[] } {
  const problems: ProfileProblem[] = [];
  const listProblem = (reason: string) => problems.push({ profile: "<config>", property: "maestro.subagents", reason });
  if (declared === undefined || declared === null) return { agents: [], problems };
  if (!Array.isArray(declared)) {
    listProblem("is not a list");
    return { agents: [], problems };
  }
  if (declared.length === 0) return { agents: [], problems };

  const factory = defaultAgentDeclarations();
  const seen = new Set<string>();
  const agents: ResolvedSubagent[] = [];

  declared.forEach((entry: Entry | null, index) => {
    const name: unknown = entry?.identity?.name?.value;
    const label = typeof name === "string" && name ? name : `subagents[${index}]`;
    const fail = (property: string, reason: string) => problems.push({ profile: label, property, reason });
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) return fail("<entry>", "is not a block of keys");

    const role = SUBAGENT_ROLES.find((r) => r === entry.role);
    if (!role) fail("role", "must be executor or antagonist");
    if (typeof name !== "string" || !NAME.test(name)) fail("identity.name", `is required and must match ${NAME.source}`);
    else if (name === "maestro") fail("identity.name", "maestro is reserved");
    else if (name.length > MAX_NAME) fail("identity.name", `is longer than ${MAX_NAME} characters`);
    else if (role && name !== role && SUBAGENT_ROLES.some((r) => r === name)) fail("identity.name", `is only for the ${name} role`);
    else if (seen.has(name)) fail("identity.name", "is repeated in the list");
    seen.add(String(name));

    const shape = validateProfileShape(entry);
    if (shape.length > 0) return problems.push(...shape.map((p) => ({ ...p, profile: label })));

    /** The text of the file a property points at; `fallback` is the path used when it is unset. */
    const textOf = (property: string, path: unknown, fallback?: string): string | undefined => {
      const target = path === undefined || path === "" ? fallback : path;
      if (target === undefined) return undefined;
      if (typeof target !== "string") return void fail(property, "must be a path to a file");
      const source = readSource(root, target, env);
      if ("reason" in source) return void fail(property, source.reason);
      return source.text || void fail(property, `file is empty: ${target}`);
    };

    const description = textOf("identity.description", entry.identity?.description?.value);
    const bodies = [
      textOf("instruction.behavior", entry.instruction?.behavior?.value, role && `${AGENTS_DIR}/${role}/behavior.md`),
      textOf("instruction.additional_behavior", entry.instruction?.additional_behavior?.value),
    ].filter((b) => b !== undefined);

    const model: unknown = entry.cognition?.model === undefined ? "" : entry.cognition.model.value;
    if (typeof model !== "string") fail("cognition.model", "must be a text");

    const tools: unknown = entry.capability?.tools === undefined ? (role && factory[role].tools) : entry.capability.tools.value;
    if (tools !== undefined && (!Array.isArray(tools) || !tools.every((t) => typeof t === "string"))) {
      fail("capability.tools", "must be a list of tool names");
    } else if (role === "antagonist") {
      const forbidden = forbiddenForAntagonist(tools as string[]);
      if (forbidden.length > 0) fail("capability.tools", `an antagonist cannot use ${forbidden.join(", ")}`);
    }

    const skills: unknown = entry.capability?.skills?.value;
    for (const skill of Array.isArray(skills) ? (skills as unknown[]) : []) {
      if (typeof skill !== "string") fail("capability.skills", "must be a list of paths");
      else if (!env.exists(join(root, skill))) fail("capability.skills", `path not found: ${skill}`);
    }

    if (role) {
      agents.push({
        name: name as string,
        role,
        description: description ?? factory[role].description,
        model: (model as string) || factory[role].model,
        tools: tools as string[],
        bodies,
      });
    }
  });

  const optional = readWorkflow(root, env).settings.antagonist.mandatory ? undefined : "antagonist";
  for (const role of SUBAGENT_ROLES.filter((r) => r !== optional)) {
    if (!declared.some((e: Entry | null) => e?.role === role)) listProblem(`has no ${role}`);
  }
  return { agents: problems.length > 0 ? [] : agents, problems };
}
