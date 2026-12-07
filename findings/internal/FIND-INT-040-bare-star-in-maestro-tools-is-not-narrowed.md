# FIND-INT-040 — A bare `*` in the maestro tools is not narrowed

| Field | Value |
| --- | --- |
| ID | FIND-INT-040 |
| Status | open, priority low, not blocking |
| Target | `src/agents/project.ts` |
| Evidence | 2026-12-08, executor 051: `*` in `agents.maestro.tools` still allows delegation to any agent, with a subagent list or without an antagonist. |
| Local mitigation | The default tool list has no `*`. |
| Definitive fix | Refuse `*` for the maestro or expand it. |
| New ticket? | No. |
| Before/after merge | Not blocking. |
