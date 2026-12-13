import { diagnoseProjectedAgents } from "../agents/project.js";
import { diagnoseWorkflow, readWorkflow } from "../config/workflow.js";
import { describeInvalidBlock, diagnoseConfigFile } from "../config/write.js";
import { ticketPath } from "../docs/layout.js";
import { oldLayoutFail, oldLayoutTickets } from "../docs/scan.js";
import { isDirectory, repositoryAt, ticketOf } from "../guards/ticket-state.js";
import { assessConfiguration, nextStepsNote, type ConfigurationAssessment } from "../setup/layout.js";
import { ticketSteps } from "../ticket/check.js";
import { loadContext } from "../ticket/context.js";

export type FindingLevel = "FAIL" | "WARN";

export interface MaestroFinding {
  level: FindingLevel;
  area: string;
  message: string;
}

/**
 * What the maestro itself guarantees, read straight off `assessConfiguration`
 * — the same function `setup` uses to decide what to install, so this layer
 * can never claim a gap that `setup` doesn't also see.
 *
 * `FAIL`: something `setup` would repair, or a real defect (broken hook,
 * orphaned marker). `FAIL` moves `exitCode` to 1.
 * `WARN`: a pending conversational configuration step, or third-party
 * content the maestro doesn't own — never affects `exitCode`.
 */
export function diagnoseMaestro(assessment: ConfigurationAssessment): MaestroFinding[] {
  const findings: MaestroFinding[] = [];

  if (assessment.unreadableSettings) {
    findings.push({ level: "FAIL", area: "hooks", message: ".claude/settings.json is not valid JSON" });
  }
  if (assessment.missingHookScripts.length > 0) {
    findings.push({ level: "FAIL", area: "hooks", message: `settings.json references a hook script that no longer exists: ${assessment.missingHookScripts.join(", ")}` });
  }
  if (assessment.unpairedMarkers.length > 0) {
    findings.push({ level: "FAIL", area: "instructions", message: `anchor markers without a matching pair: ${assessment.unpairedMarkers.join(", ")}` });
  }
  for (const section of assessment.unknownSections) {
    findings.push({ level: "WARN", area: "instructions", message: `non-standard content in CLAUDE.md: ${section.replace(/^##\s*/, "")}` });
  }
  for (const p of assessment.divergentProjections) {
    findings.push({ level: "WARN", area: "skills", message: `projected skill diverged from the source: ${p.name}` });
  }
  for (const t of assessment.divergentTemplates) {
    findings.push({ level: "WARN", area: "templates", message: `delivered file ${t.reason === "edited" ? "diverged from what was delivered" : "is missing"}: ${t.path}` });
  }
  for (const h of assessment.uncoveredFallbackHooks) {
    findings.push({ level: "FAIL", area: "hooks", message: `hooks-fallback rule points at a hook with no installed script: ${h.name}` });
  }

  const note = nextStepsNote(assessment);
  if (note) {
    if (assessment.missingSkillSection) findings.push({ level: "WARN", area: "configuration", message: `AGENTS.md has no "## Agent skills" section — run /setup-matt-pocock-skills` });
  }
  for (const block of assessment.missingBlocks) {
    findings.push({ level: "FAIL", area: "instructions", message: `expected block missing: ${block}` });
  }

  for (const block of assessment.missingConfigBlocks) {
    findings.push({ level: "WARN", area: "config", message: `.maestro/config.yaml has no ${block} block: run setup` });
  }

  return findings;
}

/** ADR 0028: a ticket at `<docs.root>/<ticket>/` is the old layout; FAIL with the command that migrates it. */
function diagnoseLayout(root: string): MaestroFinding[] {
  const { ticket, docs } = readWorkflow(root).settings;
  const old = oldLayoutTickets(root, docs, new RegExp(ticket.pattern));
  return old.length === 0 ? [] : [{ level: "FAIL", area: "docs", message: oldLayoutFail(docs, old) }];
}

/** The `ticket check` of the ticket the branch names, when its folder exists: each `FAIL` and `WARN` step is a finding (ADR 0029). */
function diagnoseTicket(root: string): MaestroFinding[] {
  const { settings } = readWorkflow(root);
  if (!settings.enabled) return [];
  const repository = repositoryAt(root);
  const id = repository === null ? null : ticketOf(repository.branch, settings);
  if (repository === null || id === null || !isDirectory(ticketPath(repository.root, settings.docs.root, id))) return [];
  const context = loadContext(repository.root);
  if (context === null) return [];
  return ticketSteps(context, id).flatMap(({ line }): MaestroFinding[] => {
    const [, level, message] = /^(FAIL|WARN) ([\s\S]*)$/.exec(line) ?? [];
    return level === undefined ? [] : [{ level: level as FindingLevel, area: "ticket", message: `${id}: ${message}` }];
  });
}

/** Read-only entry point: reads the disk once, diagnoses, never writes. */
export function diagnoseMaestroProject(root: string): MaestroFinding[] {
  const agents = diagnoseProjectedAgents(root).map((message): MaestroFinding => ({ level: "WARN", area: "agents", message }));
  const config = diagnoseConfigFile(root).map((block): MaestroFinding => ({ level: "WARN", area: "config", message: describeInvalidBlock(block) }));
  const workflow = diagnoseWorkflow(root).map((message): MaestroFinding => ({ level: "WARN", area: "config", message }));
  return [...diagnoseMaestro(assessConfiguration(root)), ...config, ...workflow, ...diagnoseLayout(root), ...agents, ...diagnoseTicket(root)];
}
