import { interpretDecision, type ApprovalResult } from "../approval/decide.js";

/**
 * The gate before each real spawn — the plan's
 * approval authorized who would work, not that every
 * irreversible action may happen now. One call per agent: a
 * refusal here doesn't affect any other agent's gate.
 */
export function decideSpawn(ask: () => boolean): ApprovalResult {
  return interpretDecision(ask);
}
