# FIND-INT-028 — The maestro agent lists no `Skill` tool

| Field | Value |
| --- | --- |
| ID | FIND-INT-028 |
| Status | open, not verified in a live session |
| Target | maestro agent tool list (`src/config/schema.ts`, projected to `.claude/agents/maestro.md`) |
| Evidence | Reported by executor 036 and antagonist 035. The workflow depends on the `ticket-*` and `delegate` skills; whether an agent without the `Skill` tool can load them has not been tried. |
| Local mitigation | The shared rules are reachable by path with `Read`. |
| Definitive fix | Try `claude --agent maestro` in a temporary project; add `Skill` to the list if the skills do not load. |
| New ticket? | No. The human decides: before the merge of PR #6 or after. |
| Before/after merge | Recommended before. |
