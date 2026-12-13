# FIND-INT-072 — Subagent tools, skills and limits are not declared in a visible place, and some fields are dead

| Field | Value |
| --- | --- |
| ID | FIND-INT-072 |
| Status | open, priority medium; planned fix in ticket 2 |
| Target | `src/agents/subagents.ts`, `src/agents/project.ts`, `src/config/schema.ts`, `resources/skills/delegate/SKILL.md`, the briefing template |
| Evidence | 2026-12-12: `capability.skills` is only checked for existing paths (`subagents.ts:101-105`) and never reaches the generated definition or the briefing; `mcp_servers`, `context_budget` and `reasoning_effort` are read nowhere (see FIND-INT-032). The escalation table of `delegate` has Agent, Task, Context, Model and Justification, with no tools, skills, prohibitions or sources; the briefing has no capabilities section. Nothing tells an executor or antagonist to consult current external sources. The only restriction is the antagonist edit-tool refusal (RF-26). |
| Local mitigation | None. |
| Definitive fix | RFC: a ceiling per role (`allowed`, `recommended`, `forbidden`), new plan columns, a Capabilities section, a hook check, `research.trusted_sources` with cited sources; the dead fields are read or removed. |
| New ticket? | Yes, ticket 2. |
| Before/after merge | After. |
