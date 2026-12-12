import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync, type Stats } from "node:fs";
import { dirname, join } from "node:path";
import { stringify } from "yaml";
import { AGENT_NAMES, AGENTS_DIR, SUBAGENT_ROLES, type AgentName } from "../config/schema.js";
import { CONFIG_PATH } from "../config/write.js";
import { readWorkflow } from "../config/workflow.js";
import { loadConfigFile } from "../config/yaml.js";
import { computeChecksum } from "../extensions/anchor.js";
import { QUARANTINE_DIR } from "../extensions/repair.js";
import { RECORD_PATH, type AgentRecordEntry } from "../setup/record.js";
import { readRecordFile } from "../setup/write.js";
import { claudeCodeAdapter } from "../targets/claude-code.js";
import { describeProblem } from "./profile.js";
import { realAgentEnvironment } from "./read.js";
import { readSource } from "./source.js";
import { forbiddenForAntagonist, resolveSubagents, type ResolvedSubagent } from "./subagents.js";

/** What the config asks for one agent: a definition to write, nothing (disabled), or a reason it can't be built. */
type Rendered =
  | { name: string; content: string }
  | { name: string; disabled: true }
  | { name: string; problem: string };

type ConfigData = {
  agents?: Record<string, Record<string, unknown> | null>;
  maestro?: {
    subagents?: unknown;
    instruction?: { behavior?: { value?: unknown }; additional_behavior?: { value?: unknown } };
  };
};

function readConfig(root: string): ConfigData | null {
  const loaded = loadConfigFile(join(root, CONFIG_PATH));
  return loaded && "data" in loaded ? (loaded.data as ConfigData) : null;
}

/**
 * The files whose text is the agent's instructions. The maestro keeps using
 * the pointers its own config block already declares.
 */
function behaviorPaths(config: ConfigData, name: AgentName): string[] {
  const fallback = `${AGENTS_DIR}/${name}/behavior.md`;
  if (name !== "maestro") return [fallback];
  const instruction = config.maestro?.instruction;
  const behavior = instruction?.behavior?.value;
  const additional = instruction?.additional_behavior?.value;
  return [
    typeof behavior === "string" && behavior ? behavior : fallback,
    ...(typeof additional === "string" && additional ? [additional] : []),
  ];
}

/**
 * The definition file. Every agent but the maestro is a subagent, which takes
 * what it needs from the delegation prompt: part of the role, not configurable.
 */
function definition(name: string, description: string, tools: readonly string[], model: string, bodies: readonly string[]): string {
  // An empty `tools` text means no tool; leaving the field out would mean every tool.
  const frontmatter = stringify(
    { name, description, tools: tools.join(", "), model, ...(name === "maestro" ? {} : { omitClaudeMd: true }) },
    { lineWidth: 0 },
  );
  return `---\n${frontmatter}---\n\n${bodies.join("\n\n")}\n`;
}

const NO_ANTAGONIST =
  "There is no antagonist: delegate none. Where these instructions call for one, the human's approval alone closes the gate; record the skip, with its reason, under \"Skips and overrides\" in `AUDIT.md`.";

/** Closes the maestro's definition when a `maestro.subagents` list replaces the two default subagents. */
function subagentSection(subagents: readonly ResolvedSubagent[]): string {
  const roles = SUBAGENT_ROLES.filter((role) => subagents.some((s) => s.role === role)).map(
    (role) => `- ${role} role: ${subagents.filter((s) => s.role === role).map((s) => `\`${s.name}\``).join(", ")}`,
  );
  const audited = subagents.some((s) => s.role === "antagonist");
  return [
    "## Subagents",
    "",
    `The subagents below replace \`executor\` and \`antagonist\`: where these instructions name ${audited ? "one of those" : "the executor"}, delegate to one listed for that role.`,
    "",
    ...roles,
    ...(audited ? [] : ["", NO_ANTAGONIST]),
  ].join("\n");
}

/** What the maestro's definition changes when it does not delegate to the two default subagents. */
interface Delegation {
  tools(declared: readonly string[]): string[];
  section: string;
}

/**
 * One entry per tool, however the items group them: a comma or a space
 * separates two, except inside parentheses or before an opening one.
 */
function splitTools(items: readonly string[]): string[] {
  return items.flatMap((item) => {
    let depth = 0;
    const separated = item.replace(/\s*\(|\)|\s*,\s*|\s+/g, (found) => {
      if (found.endsWith("(")) depth++;
      else if (found === ")") depth = Math.max(0, depth - 1);
      else if (depth === 0) return "\0";
      return found;
    });
    return separated.split("\0").filter(Boolean);
  });
}

/** `Agent`, or `Task` as it was called, with the names it is restricted to; an unclosed list still counts. */
const DELEGATES = /^(?:Agent|Task)(?:\s*\(([^]*?)\)?)?$/;

/** The declared tools, with the names each delegating one allows replaced; one left with none is dropped. */
function narrow(declared: readonly string[], allow: (asked?: string[]) => string[]): string[] {
  return splitTools(declared).flatMap((tool) => {
    const delegates = DELEGATES.exec(tool);
    if (!delegates) return [tool];
    const names = allow(delegates[1]?.split(/[\s,]+/).filter(Boolean));
    return names.length > 0 ? [`Agent(${names.join(", ")})`] : [];
  });
}

/** For a `maestro.subagents` list: `Agent` is narrowed to the listed names. */
function toListed(subagents: readonly ResolvedSubagent[]): Delegation {
  const names = subagents.map((s) => s.name);
  return { tools: (declared) => narrow(declared, () => names), section: subagentSection(subagents) };
}

/** For a disabled, optional antagonist with no list: `Agent` no longer allows it. */
const WITHOUT_ANTAGONIST: Delegation = {
  tools: (declared) =>
    narrow(declared, (asked = ["executor"]) =>
      asked.map((name) => (name === "*" ? "executor" : name)).filter((name) => name !== "antagonist"),
    ),
  section: `## Subagents\n\n${NO_ANTAGONIST}`,
};

/** One `agents.<name>` declaration. `delegation` is given only for the maestro. */
function render(root: string, config: ConfigData, name: AgentName, delegation?: Delegation): Rendered {
  const declared = config.agents?.[name] ?? {};
  const { description, model, tools, enabled } = declared;
  if (typeof enabled !== "boolean") return { name, problem: `agents.${name}.enabled must be true or false` };
  if (!enabled) return { name, disabled: true };
  if (typeof description !== "string" || !description) return { name, problem: `agents.${name}.description must be a text` };
  if (typeof model !== "string" || !model) return { name, problem: `agents.${name}.model must be a text` };
  if (!Array.isArray(tools) || !tools.every((t) => typeof t === "string")) {
    return { name, problem: `agents.${name}.tools must be a list of tool names` };
  }
  const forbidden = name === "antagonist" ? forbiddenForAntagonist(tools) : [];
  if (forbidden.length > 0) return { name, problem: `agents.${name}.tools: an antagonist cannot use ${forbidden.join(", ")}` };

  const bodies: string[] = [];
  for (const path of behaviorPaths(config, name)) {
    const source = readSource(root, path, realAgentEnvironment());
    if ("reason" in source) return { name, problem: `instructions ${source.reason}` };
    bodies.push(source.text);
  }

  if (!delegation) return { name, content: definition(name, description, tools, model, bodies) };
  return { name, content: definition(name, description, delegation.tools(tools), model, [...bodies, delegation.section]) };
}

/** Everything the config asks to project, or the reasons its subagent list is refused. Reads only. */
function plan(root: string, config: ConfigData): { agents: Rendered[] } | { refused: string[] } {
  const list = resolveSubagents(root, config.maestro?.subagents, realAgentEnvironment());
  if (list.problems.length > 0) return { refused: list.problems.map(describeProblem) };
  if (list.agents.length === 0) {
    const skipped = config.agents?.antagonist?.enabled === false && !readWorkflow(root).settings.antagonist.mandatory;
    const delegation = skipped ? WITHOUT_ANTAGONIST : undefined;
    return { agents: AGENT_NAMES.map((name) => render(root, config, name, name === "maestro" ? delegation : undefined)) };
  }
  return {
    agents: [
      render(root, config, "maestro", toListed(list.agents)),
      ...list.agents.map((s) => ({ name: s.name, content: definition(s.name, s.description, s.tools, s.model, s.bodies) })),
    ],
  };
}

/** The model one enabled agent declares, under the role whose factory default it is measured against. */
export interface DeclaredModel {
  name: string;
  role: AgentName;
  model: string;
}

/**
 * The models of the agents `plan` renders: the maestro and the `maestro.subagents` entries, or the three default agents.
 * Without a config file there are none; `problem` says why they cannot be told. Reads only.
 */
export function declaredModels(root: string): { agents: DeclaredModel[]; problem: string | null } {
  const loaded = loadConfigFile(join(root, CONFIG_PATH));
  if (loaded === null) return { agents: [], problem: null };
  if ("reason" in loaded) return { agents: [], problem: `${CONFIG_PATH} ${loaded.reason}` };
  const config = loaded.data as ConfigData;
  const list = resolveSubagents(root, config.maestro?.subagents, realAgentEnvironment());
  if (list.problems.length > 0) return { agents: [], problem: list.problems.map(describeProblem).join("; ") };
  const names: readonly AgentName[] = list.agents.length === 0 ? AGENT_NAMES : ["maestro"];
  const defaults = names.flatMap((name) => {
    const { enabled, model } = config.agents?.[name] ?? {};
    return enabled === true && typeof model === "string" && model ? [{ name, role: name, model }] : [];
  });
  return { agents: [...defaults, ...list.agents.map(({ name, role, model }) => ({ name, role, model }))], problem: null };
}

/** `lstat`, so a symlink counts as something already there, dangling or not. */
function stat(path: string): Stats | null {
  try {
    return lstatSync(path);
  } catch {
    return null;
  }
}

type State = "absent" | "current" | "outdated" | "foreign";

/** `outdated` is ours and untouched; `foreign` is anything maestro didn't last write. */
function stateOf(path: string, content: string, recorded: string | undefined): State {
  const found = stat(path);
  if (found === null) return "absent";
  if (!found.isFile()) return "foreign";
  const onDisk = computeChecksum(readFileSync(path, "utf8"));
  if (onDisk === computeChecksum(content)) return "current";
  return onDisk === recorded ? "outdated" : "foreign";
}

export interface ProjectAgentsResult {
  written: string[];
  updated: string[];
  /** Files left as they were, with where the new projection went. */
  kept: { name: string; path: string; quarantinePath: string }[];
  skipped: { name: string; reason: string }[];
  /** Why the `maestro.subagents` list was refused; then no agent file is touched. */
  refused: string[];
  /** What the install record should carry from now on. */
  records: AgentRecordEntry[];
  /** The maestro is enabled and has a definition to start from. */
  startable: boolean;
}

/**
 * Writes each enabled `agents.<name>` declaration to `<targetDir>/<name>.md`,
 * or the maestro and the `maestro.subagents` entries when that list is filled.
 *
 * A file is only replaced when its checksum is the one recorded for the last
 * write. Anything else stays, and the new projection goes to quarantine under
 * a name derived from its content, so repeating the run adds nothing. A
 * disabled agent is neither written nor deleted.
 */
export function projectAgents(root: string, targetDir: string, known: readonly AgentRecordEntry[] = []): ProjectAgentsResult {
  const result: ProjectAgentsResult = { written: [], updated: [], kept: [], skipped: [], refused: [], records: [], startable: false };
  const records = new Map(known.map((a) => [a.name, a]));
  const config = readConfig(root);
  const planned = config ? plan(root, config) : { agents: [] };
  if ("refused" in planned) return { ...result, refused: planned.refused, records: [...known] };

  for (const agent of planned.agents) {
    const { name } = agent;
    if ("disabled" in agent) continue;
    if ("problem" in agent) {
      result.skipped.push({ name, reason: agent.problem });
      continue;
    }
    const path = `${targetDir}/${name}.md`;
    const full = join(root, path);
    const state = stateOf(full, agent.content, records.get(name)?.checksum);
    const checksum = computeChecksum(agent.content);
    if (name === "maestro") result.startable = true;

    if (state === "foreign") {
      const quarantinePath = `${QUARANTINE_DIR}/agent-${name}-${checksum.slice(0, 12)}.md`;
      if (stat(join(root, quarantinePath)) === null) {
        mkdirSync(join(root, QUARANTINE_DIR), { recursive: true });
        writeFileSync(join(root, quarantinePath), agent.content, { flag: "wx" });
      }
      result.kept.push({ name, path, quarantinePath });
      continue;
    }
    if (state === "absent") {
      mkdirSync(dirname(full), { recursive: true });
      writeFileSync(full, agent.content, { flag: "wx" });
      result.written.push(name);
    } else if (state === "outdated") {
      writeFileSync(full, agent.content);
      result.updated.push(name);
    }
    records.set(name, { name, path, checksum });
  }

  result.records = [...records.values()];
  return result;
}

/** Differences between the config, the recorded checksums and the files. Reads only. */
export function diagnoseProjectedAgents(root: string): string[] {
  const targetDir = claudeCodeAdapter.projectsAgentsTo!;
  const config = readConfig(root);
  if (!config?.agents) return [];
  const record = readRecordFile(root, RECORD_PATH);
  if (record ? record.target !== claudeCodeAdapter.name : !existsSync(join(root, ".claude"))) return [];

  // A refused list is reported by the agent profile diagnosis, with each reason.
  const planned = plan(root, config);
  if ("refused" in planned) return [];

  const messages: string[] = [];
  for (const agent of planned.agents) {
    const { name } = agent;
    const path = `${targetDir}/${name}.md`;
    const recorded = record?.agents?.find((a) => a.name === name)?.checksum;
    if ("problem" in agent) {
      messages.push(`agent ${name} cannot be projected: ${agent.problem}`);
    } else if ("disabled" in agent) {
      if (recorded && stat(join(root, path))) messages.push(`${name} is disabled in ${CONFIG_PATH} but ${path} is still there`);
    } else {
      const state = stateOf(join(root, path), agent.content, recorded);
      if (state === "absent") messages.push(`${path} is missing: run setup`);
      if (state === "outdated") messages.push(`${path} differs from ${CONFIG_PATH}: run setup to update it`);
      if (state === "foreign") {
        messages.push(`${path} was edited or not written by maestro, and differs from ${CONFIG_PATH}: setup keeps it`);
      }
    }
  }
  for (const { name, path } of record?.agents ?? []) {
    if (planned.agents.some((a) => a.name === name) || !stat(join(root, path))) continue;
    messages.push(`${path} is still there but ${name} is no longer declared in ${CONFIG_PATH}: setup does not delete it`);
  }
  return messages;
}
