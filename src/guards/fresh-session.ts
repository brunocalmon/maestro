/**
 * The rule behind `guard-fresh-session` and `record-fresh-session`: no executor
 * or antagonist session is continued or reused (RNF-13).
 *
 * One file per record, in the repository's common git directory:
 * `maestro/fresh-session/<sha256 of the session>/<sha256 of the ID or name>.<type>`.
 * Hashing keeps any value of an event inside that folder, and subagents that
 * start together write different files, so no record is lost. Only the
 * existence of a file is read back.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const TYPES = ["executor", "antagonist"];

export interface SessionEvent {
  session_id?: unknown;
  tool_name?: unknown;
  tool_input?: Record<string, unknown>;
  agent_id?: unknown;
  agent_type?: unknown;
}

const digest = (value: string): string => createHash("sha256").update(value).digest("hex");

/**
 * Records a started or named executor or antagonist, and returns the reason to
 * refuse a message to one, or `null`.
 */
export function freshSession(event: SessionEvent, commonDir: string): string | null {
  const { session_id: session, tool_name: tool, tool_input: input = {} } = event;
  if (typeof session !== "string" || session === "") return null;
  const folder = join(commonDir, "maestro", "fresh-session", digest(session));
  const recordOf = (recipient: string, type: string): string => join(folder, `${digest(recipient)}.${type}`);

  if (tool === "SendMessage") {
    const to = input.to;
    if (typeof to !== "string" || to === "") return null;
    const type = TYPES.find((candidate) => existsSync(recordOf(to, candidate)));
    if (type === undefined) return null;
    return [
      `guard-fresh-session: SendMessage to ${to} refused.`,
      "Rule: with workflow.enabled, no executor or antagonist session is continued or reused (RNF-13).",
      `Found: ${recordOf(to, type)}: ${to} is recorded as an ${type} subagent of this session.`,
      "Do: delegate to a new subagent with a new briefing that holds everything it needs.",
    ].join("\n");
  }

  // A tool call made inside a subagent carries `agent_id` too, so the tool name decides first.
  const [recipient, type] = tool === "Agent" ? [input.name, input.subagent_type]
    : tool === undefined ? [event.agent_id, event.agent_type]
    : [];
  if (typeof recipient !== "string" || recipient === "" || typeof type !== "string" || !TYPES.includes(type)) return null;
  mkdirSync(folder, { recursive: true });
  writeFileSync(recordOf(recipient, type), `${JSON.stringify({ session_id: session, recipient, agent_type: type })}\n`);
  return null;
}
