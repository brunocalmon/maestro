export interface LanguageException {
  id: string;
  paths: string[];
  language: string;
  reason: string;
}

export interface LanguageSection {
  default: string;
  exceptions: LanguageException[];
}

export interface ProjectSection {
  prog_lang: string;
  runtime: string;
  package_manager: string;
  framework: string;
  test_framework: string;
  documentation_style: string;
}

export interface SystemSection {
  os: string;
  distro: string;
  ram_gb: number | null;
  cpu: string;
  gpu: string;
  baremetal: boolean | null;
  container: boolean | null;
}

export interface GitGroup {
  description: string;
  paths: string[];
  ignored: boolean;
}

export interface GitSection {
  default: "ignored" | "tracked";
  groups: Record<string, GitGroup>;
}

/**
 * Como o maestro deve tratar uma propriedade durante o planejamento.
 *
 * `suggested` entra como ponto de partida: o planejamento pode propor algo
 * diferente, desde que explique o trade-off ao humano. `required` é
 * vinculante — se o maestro não puder respeitá-la, ele usa outro perfil ou
 * cria um subagent ad-hoc, nunca ignora a restrição.
 */
export type PropertyMode = "suggested" | "required";

/**
 * Formato uniforme de toda propriedade configurável.
 *
 * A forma é sempre a mesma, mesmo no caso simples: uma única maneira de
 * escrever a mesma coisa elimina ambiguidade tanto para o parser quanto para
 * quem lê o arquivo.
 */
export interface ConfiguredProperty<T> {
  value: T;
  mode: PropertyMode;
}

/** Quem o agente é — `description` é o que o planejamento lê para casar perfil e tarefa. */
export interface AgentIdentity {
  name: ConfiguredProperty<string>;
  description: ConfiguredProperty<string>;
}

/** Como o agente pensa: modelo, quanto da janela de contexto usar antes de delegar, e esforço de raciocínio. */
export interface AgentCognition {
  context_budget: ConfiguredProperty<number>;
  reasoning_effort: ConfiguredProperty<string>;
}

/** Como o agente se comporta — `behavior` substitui o padrão, `additional_behavior` soma a ele. */
export interface AgentInstruction {
  behavior: ConfiguredProperty<string>;
  additional_behavior: ConfiguredProperty<string>;
}

/** O que o agente pode fazer. `skills` aceita caminho para `.agents/skills/*` já instalada, sem duplicar. */
export interface AgentCapability {
  skills: ConfiguredProperty<string[]>;
  mcp_servers: ConfiguredProperty<string[]>;
}

/** The maestro's profile. Its model and tools are `agents.maestro`. */
export interface AgentProfile {
  identity: AgentIdentity;
  cognition: AgentCognition;
  instruction: AgentInstruction;
  capability: AgentCapability;
}

export const SUBAGENT_ROLES = ["executor", "antagonist"] as const;

export type SubagentRole = (typeof SUBAGENT_ROLES)[number];

/** One `maestro.subagents` entry: only `role` and the name are required. */
export interface SubagentEntry {
  role: SubagentRole;
  identity: Pick<AgentIdentity, "name"> & Partial<AgentIdentity>;
  cognition?: Partial<AgentCognition> & { model?: ConfiguredProperty<string> };
  instruction?: Partial<AgentInstruction>;
  capability?: Partial<AgentCapability> & { tools?: ConfiguredProperty<string[]> };
}

/** A filled `subagents` list replaces `agents.executor` and `agents.antagonist`. */
export interface MaestroSection extends AgentProfile {
  subagents: SubagentEntry[];
}

/** The agents `setup` projects to the target, in the order they're written. */
export const AGENT_NAMES = ["maestro", "executor", "antagonist"] as const;

export type AgentName = (typeof AGENT_NAMES)[number];

export const AGENT_DECLARATION_FIELDS = ["description", "model", "tools", "enabled"] as const;

/** What `agents.<name>` declares; `setup` projects it to the target's agent definition. */
export interface AgentDeclaration {
  description: string;
  model: string;
  tools: string[];
  enabled: boolean;
}

/** Settings of the ticket workflow; `config/workflow.ts` reads and validates them. */
export interface WorkflowSection {
  enabled: boolean;
  mode: "full" | "local";
  ticket: { pattern: string; branch_prefix: string; split_prs: boolean };
  /** `adr_origin_from` is optional: the first ADR number `ticket check` step K1 checks. */
  docs: { root: string; adr: string; adr_origin_from?: number };
  antagonist: { mandatory: boolean };
  test_lint: { forbidden_patterns: string[]; paths: string[] };
}

export interface ConfigDocument {
  language: LanguageSection;
  project: ProjectSection;
  system: SystemSection;
  git: GitSection;
  maestro: MaestroSection;
  agents: Record<AgentName, AgentDeclaration>;
  workflow: WorkflowSection;
}

/** Every key the schema requires present — used to prove none is ever omitted. */
export const SCHEMA_KEYS: string[] = [
  "language.default",
  "language.exceptions",
  "project.prog_lang",
  "project.runtime",
  "project.package_manager",
  "project.framework",
  "project.test_framework",
  "project.documentation_style",
  "system.os",
  "system.distro",
  "system.ram_gb",
  "system.cpu",
  "system.gpu",
  "system.baremetal",
  "system.container",
  "git.default",
  "git.groups.common_rules_config",
  "git.groups.common_rules_state",
  "git.groups.installed_skills",
  "git.groups.code_review_graph",
  "maestro.identity.name",
  "maestro.identity.description",
  "maestro.cognition.context_budget",
  "maestro.cognition.reasoning_effort",
  "maestro.instruction.behavior",
  "maestro.instruction.additional_behavior",
  "maestro.capability.skills",
  "maestro.capability.mcp_servers",
  "maestro.subagents",
  ...AGENT_NAMES.flatMap((name) => AGENT_DECLARATION_FIELDS.map((field) => `agents.${name}.${field}`)),
  "workflow.enabled",
  "workflow.mode",
  "workflow.ticket.pattern",
  "workflow.ticket.branch_prefix",
  "workflow.ticket.split_prs",
  "workflow.docs.root",
  "workflow.docs.adr",
  "workflow.antagonist.mandatory",
  "workflow.test_lint.forbidden_patterns",
  "workflow.test_lint.paths",
];

export interface PlatformEnvironment {
  platform(): string;
}

/**
 * Fixed label-to-key mapping for `sync.ts` — lives here so the
 * schema module stays the single place that names every `project.*` key.
 */
export const STACK_LABEL_TO_PROJECT_KEY: Record<string, keyof ProjectSection> = {
  Linguagem: "prog_lang",
  Runtime: "runtime",
  Testes: "test_framework",
  Framework: "framework",
  "Gerenciador de pacotes": "package_manager",
};

/** Diretório, dentro do projeto, onde cada agente guarda seus arquivos. */
export const AGENTS_DIR = ".maestro/subagents";

/** Sugestão (`suggested`) — o planejamento pode propor algo diferente, explicando o trade-off. */
function suggested<T>(value: T): ConfiguredProperty<T> {
  return { value, mode: "suggested" };
}

/** Obrigatória (`required`) — vinculante, o maestro respeita ou usa outro perfil. */
function required<T>(value: T): ConfiguredProperty<T> {
  return { value, mode: "required" };
}

/**
 * Perfil de fábrica do maestro.
 *
 * Os textos de identidade e comportamento não vivem aqui: são referências a
 * arquivos reais que a semeadura escreve em `.maestro/subagents/maestro/`
 * (nada implícito, nada hardcoded).
 * Model and tools are not here: `agents.maestro` is the one place that sets them.
 */
function defaultMaestroProfile(): MaestroSection {
  return {
    identity: {
      name: required("maestro"),
      description: suggested(`${AGENTS_DIR}/maestro/description.md`),
    },
    cognition: {
      context_budget: suggested(0.7),
      reasoning_effort: suggested("medium"),
    },
    instruction: {
      behavior: suggested(`${AGENTS_DIR}/maestro/behavior.md`),
      additional_behavior: suggested(""),
    },
    capability: {
      skills: suggested([]),
      mcp_servers: suggested([]),
    },
    subagents: [],
  };
}

/** Factory declarations; a `maestro.subagents` entry takes its role's values from here. */
export function defaultAgentDeclarations(): Record<AgentName, AgentDeclaration> {
  return {
    maestro: {
      description: "Orchestrates the workflow, talks to the human, delegates and decides",
      model: "inherit",
      tools: ["Agent(executor, antagonist)", "AskUserQuestion", "Read", "Edit", "Write", "Bash", "Grep", "Glob", "Skill"],
      enabled: true,
    },
    executor: {
      description: "Implements the task of a briefing, only within the declared scope",
      model: "sonnet",
      tools: ["Read", "Edit", "Write", "Bash", "Grep", "Glob"],
      enabled: true,
    },
    antagonist: {
      description: "Validates the artifact against the briefing's criteria and returns the verdict",
      model: "sonnet",
      tools: ["Read", "Grep", "Glob", "Bash"],
      enabled: true,
    },
  };
}

export function defaultWorkflowSettings(): WorkflowSection {
  return {
    enabled: false,
    mode: "local",
    ticket: { pattern: "^[A-Z][A-Z0-9]*(-[A-Z0-9]+)*-[0-9]+$", branch_prefix: "feat/", split_prs: false },
    docs: { root: "docs", adr: "docs/adr" },
    antagonist: { mandatory: true },
    test_lint: { forbidden_patterns: ["(?<![\\w-])id-test(?![\\w-])"], paths: ["tests/**", "test/**", "**/*.test.*", "**/*.spec.*"] },
  };
}

/** Pure default builder — real evidence where known, empty otherwise, never omitted. */
export function buildDefaultConfig(env: PlatformEnvironment): ConfigDocument {
  return {
    language: {
      default: "en_US",
      exceptions: [],
    },
    project: {
      prog_lang: "",
      runtime: "",
      package_manager: "",
      framework: "",
      test_framework: "",
      documentation_style: "",
    },
    system: {
      os: env.platform(),
      distro: "",
      ram_gb: null,
      cpu: "",
      gpu: "",
      baremetal: null,
      container: null,
    },
    git: {
      default: "ignored",
      groups: {
        common_rules_config: {
          description: "config.yaml itself — shared across the team by default",
          paths: [".maestro/config.yaml"],
          ignored: false,
        },
        common_rules_state: {
          description: "maestro operational state (install.json, extensions.json, quarantine/)",
          paths: [".maestro/install.json", ".maestro/extensions.json", ".maestro/quarantine/"],
          ignored: true,
        },
        installed_skills: {
          description: "Skills installed for agents — reinstallable, like dependencies",
          paths: [".claude/skills/", ".agents/skills/"],
          ignored: true,
        },
        code_review_graph: {
          description: "code-review-graph analysis output — path not yet inspected in this project",
          paths: [],
          ignored: true,
        },
      },
    },
    maestro: defaultMaestroProfile(),
    agents: defaultAgentDeclarations(),
    workflow: defaultWorkflowSettings(),
  };
}
