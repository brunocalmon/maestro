import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { CONFIG_PATH } from "../config/write.js";
import { loadConfig, parse } from "../config/yaml.js";
import type { AgentProfile, MaestroSection, SubagentEntry } from "../config/schema.js";
import { describeProblem, validateProfileShape, type ProfileProblem } from "./profile.js";
import { refusedSource } from "./source.js";
import { resolveSubagents } from "./subagents.js";

/** Propriedades cujo `value` é um caminho que precisa existir em disco. */
const PATH_PROPERTIES = [
  ["identity", "description"],
  ["instruction", "behavior"],
  ["instruction", "additional_behavior"],
] as const;

/**
 * Fontes de sistema de arquivos, injetadas para a leitura ser testável sem
 * inventar um disco — mesmo padrão já usado por `doctor.ts`.
 */
export interface AgentEnvironment {
  exists(path: string): boolean;
  read(path: string): string;
  /** The path with symlinks resolved; absent, the path is taken as written. */
  realPath?(path: string): string;
}

export function realAgentEnvironment(): AgentEnvironment {
  return { exists: (p) => existsSync(p), read: (p) => readFileSync(p, "utf8"), realPath: (p) => realpathSync(p) };
}

export interface AgentConfig {
  maestro: AgentProfile;
  subagents: SubagentEntry[];
}

/** Divergências que a leitura recusa e o `doctor` relata — o mesmo conjunto, calculado uma vez só. */
export function collectProblems(root: string, env: AgentEnvironment = realAgentEnvironment()): ProfileProblem[] {
  const configPath = join(root, CONFIG_PATH);
  if (!env.exists(configPath)) {
    return [{ profile: "<config>", property: CONFIG_PATH, reason: "arquivo de configuração ausente" }];
  }

  const loaded = loadConfig(env.read(configPath));
  if ("reason" in loaded) return [{ profile: "<config>", property: CONFIG_PATH, reason: `not read: ${loaded.reason}` }];
  const maestro = (loaded.data as { maestro?: MaestroSection }).maestro;
  if (maestro === undefined) {
    return [{ profile: "<config>", property: "maestro", reason: "seção ausente" }];
  }
  if (maestro === null) {
    return [{ profile: "<config>", property: "maestro", reason: "has no value" }];
  }

  const list = resolveSubagents(root, maestro.subagents, env).problems;
  const problems = validateProfileShape(maestro);

  // Só resolve caminho depois que a forma bate: apontar "arquivo não existe"
  // sobre uma propriedade malformada confundiria a causa real.
  if (problems.length > 0) return [...problems, ...list];

  const name = maestro.identity?.name?.value ?? "<sem nome>";
  const groups = maestro as unknown as Record<string, Record<string, { value: unknown }> | undefined>;

  for (const [group, key] of PATH_PROPERTIES) {
    const declared = groups[group]?.[key]?.value;
    if (declared === undefined || declared === "") continue;
    if (typeof declared !== "string") {
      problems.push({ profile: name, property: `${group}.${key}`, reason: "must be a path to a file" });
      continue;
    }
    const refused = env.exists(join(root, declared)) ? refusedSource(root, declared, env) : `arquivo não encontrado: ${declared}`;
    if (refused) problems.push({ profile: name, property: `${group}.${key}`, reason: refused });
  }

  const skills = groups.capability?.skills?.value;
  for (const skill of Array.isArray(skills) ? (skills as unknown[]) : []) {
    if (typeof skill !== "string") {
      problems.push({ profile: name, property: "capability.skills", reason: "must be a list of paths" });
    } else if (!env.exists(join(root, skill))) {
      problems.push({ profile: name, property: "capability.skills", reason: `caminho não encontrado: ${skill}` });
    }
  }
  return [...problems, ...list];
}

/**
 * Carrega os perfis de agente do projeto.
 *
 * Recusa em voz alta diante de qualquer divergência, nomeando perfil,
 * propriedade e motivo: um perfil parcialmente válido levaria o
 * planejamento a decidir sobre estado que a pessoa não escreveu.
 */
export function readAgentConfig(root: string, env: AgentEnvironment = realAgentEnvironment()): AgentConfig {
  const problems = collectProblems(root, env);
  if (problems.length > 0) {
    throw new Error(`configuração de agentes inválida:\n  ${problems.map(describeProblem).join("\n  ")}`);
  }

  const document = parse(env.read(join(root, CONFIG_PATH))).toJSON() as { maestro: MaestroSection };
  const { subagents, ...maestro } = document.maestro;
  return { maestro: maestro as AgentProfile, subagents: Array.isArray(subagents) ? subagents : [] };
}
