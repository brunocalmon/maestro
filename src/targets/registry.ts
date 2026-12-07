import type { TargetAdapter, TargetEnvironment, DetectionResult } from "./adapter.js";
import { claudeCodeAdapter } from "./claude-code.js";

const ADAPTERS: Record<string, TargetAdapter> = {
  "claude-code": claudeCodeAdapter,
};

export const DEFAULT_TARGET = "claude-code";

export const KNOWN_TARGETS: readonly string[] = Object.keys(ADAPTERS);

export function getTargetAdapter(name: string): TargetAdapter | undefined {
  return ADAPTERS[name];
}

export function detectTarget(env: TargetEnvironment, explicitTarget?: string): DetectionResult {
  if (explicitTarget !== undefined) {
    if (!KNOWN_TARGETS.includes(explicitTarget)) {
      return {
        found: false,
        target: explicitTarget,
        reason: `unknown target "${explicitTarget}"; known targets: ${KNOWN_TARGETS.join(", ")}`,
      };
    }
    return { found: true, target: explicitTarget, reason: `explicit: --target ${explicitTarget}` };
  }

  // Check evidence for each target adapter
  if (claudeCodeAdapter.detectEvidence(env)) {
    return { found: true, target: "claude-code", reason: "evidence found: .claude/" };
  }

  return {
    found: false,
    target: DEFAULT_TARGET,
    reason: `no evidence of target use; .claude/ is not present`,
  };
}
