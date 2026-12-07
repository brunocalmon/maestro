import { join } from "node:path";
import { AGENTS_DIR, defaultAgentDeclarations, SUBAGENT_ROLES, type SubagentRole } from "../config/schema.js";
import { readWorkflow } from "../config/workflow.js";
import { validateProfileShape, type ProfileProblem } from "./profile.js";
import type { AgentEnvironment } from "./read.js";

const NAME = /^[a-z0-9][a-z0-9-]*$/;

/** What an antagonist can't list: it validates, so it neither edits nor delegates. */
const NOT_FOR_ANTAGONIST = ["Edit", "Write", "MultiEdit", "NotebookEdit", "Agent", "Task", "*"];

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
    else if (seen.has(name)) fail("identity.name", "is repeated in the list");
    seen.add(String(name));

    const shape = validateProfileShape(entry);
    if (shape.length > 0) return problems.push(...shape.map((p) => ({ ...p, profile: label })));

    /** The text of the file a property points at; `fallback` is the path used when it is unset. */
    const textOf = (property: string, path: unknown, fallback?: string): string | undefined => {
      const target = path === undefined || path === "" ? fallback : path;
      if (target === undefined) return undefined;
      if (typeof target !== "string") return void fail(property, "must be a path to a file");
      try {
        if (env.exists(join(root, target))) {
          const text = env.read(join(root, target)).trim();
          return text || void fail(property, `file is empty: ${target}`);
        }
      } catch {
        // A directory or an unreadable file is reported the same way as a missing one.
      }
      return void fail(property, `file not found: ${target}`);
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
      // One item may carry several names ("Read, Edit") or a restriction ("Agent(x)").
      const used = (tools as string[]).flatMap((t) => t.split(/[\s,]+/)).map((t) => t.split("(")[0]!);
      const forbidden = NOT_FOR_ANTAGONIST.filter((t) => used.includes(t));
      if (forbidden.length > 0) fail("capability.tools", `an antagonist cannot use ${forbidden.join(", ")}`);
    }

    const skills: unknown = entry.capability?.skills?.value;
    for (const skill of Array.isArray(skills) ? (skills as string[]) : []) {
      if (!env.exists(join(root, skill))) fail("capability.skills", `path not found: ${skill}`);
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
