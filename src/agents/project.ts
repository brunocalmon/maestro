import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync, type Stats } from "node:fs";
import { dirname, join } from "node:path";
import { stringify } from "yaml";
import { AGENT_NAMES, AGENTS_DIR, SUBAGENT_ROLES, type AgentName } from "../config/schema.js";
import { CONFIG_PATH } from "../config/write.js";
import { parse } from "../config/yaml.js";
import { computeChecksum } from "../extensions/anchor.js";
import { QUARANTINE_DIR } from "../extensions/repair.js";
import { RECORD_PATH, type AgentRecordEntry } from "../setup/record.js";
import { readRecordFile } from "../setup/write.js";
import { claudeCodeAdapter } from "../targets/claude-code.js";
import { describeProblem } from "./profile.js";
import { realAgentEnvironment } from "./read.js";
import { resolveSubagents, type ResolvedSubagent } from "./subagents.js";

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
  const path = join(root, CONFIG_PATH);
  if (!existsSync(path)) return null;
  const document = parse(readFileSync(path, "utf8"));
  if (document.errors.length > 0) return null;
  return (document.toJS() as ConfigData | null) ?? null;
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
    ...(audited
      ? []
      : [
          "",
          "There is no antagonist: delegate none. Where these instructions call for one, the human's approval alone closes the gate; record the skip, with its reason, under \"Skips and overrides\" in `AUDIT.md`.",
        ]),
  ].join("\n");
}

/** One `agents.<name>` declaration. `subagents` is the list that replaces the others, given only for the maestro. */
function render(root: string, config: ConfigData, name: AgentName, subagents: readonly ResolvedSubagent[] = []): Rendered {
  const declared = config.agents?.[name] ?? {};
  const { description, model, tools, enabled } = declared;
  if (typeof enabled !== "boolean") return { name, problem: `agents.${name}.enabled must be true or false` };
  if (!enabled) return { name, disabled: true };
  if (typeof description !== "string" || !description) return { name, problem: `agents.${name}.description must be a text` };
  if (typeof model !== "string" || !model) return { name, problem: `agents.${name}.model must be a text` };
  if (!Array.isArray(tools) || !tools.every((t) => typeof t === "string")) {
    return { name, problem: `agents.${name}.tools must be a list of tool names` };
  }

  const bodies: string[] = [];
  for (const path of behaviorPaths(config, name)) {
    if (!existsSync(join(root, path))) return { name, problem: `instructions file not found: ${path}` };
    bodies.push(readFileSync(join(root, path), "utf8").trim());
  }

  if (subagents.length === 0) return { name, content: definition(name, description, tools, model, bodies) };
  const allowed = `Agent(${subagents.map((s) => s.name).join(", ")})`;
  const narrowed = (tools as string[]).map((t) => (/^Agent(\(.*\))?$/.test(t) ? allowed : t));
  return { name, content: definition(name, description, narrowed, model, [...bodies, subagentSection(subagents)]) };
}

/** Everything the config asks to project, or the reasons its subagent list is refused. Reads only. */
function plan(root: string, config: ConfigData): { agents: Rendered[] } | { refused: string[] } {
  const list = resolveSubagents(root, config.maestro?.subagents, realAgentEnvironment());
  if (list.problems.length > 0) return { refused: list.problems.map(describeProblem) };
  if (list.agents.length === 0) return { agents: AGENT_NAMES.map((name) => render(root, config, name)) };
  return {
    agents: [
      render(root, config, "maestro", list.agents),
      ...list.agents.map((s) => ({ name: s.name, content: definition(s.name, s.description, s.tools, s.model, s.bodies) })),
    ],
  };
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
