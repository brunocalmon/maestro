# FIND-INT-071 — Agent definitions have no single source of truth

| Field | Value |
| --- | --- |
| ID | FIND-INT-071 |
| Status | open, priority high; planned fix in ticket 2 |
| Target | `src/agents/seed.ts`, `src/agents/project.ts`, `resources/agents/`, `.maestro/subagents/`, `.claude/agents/` |
| Evidence | 2026-12-12: the same agent exists in `resources/agents/<name>/` (package), `.maestro/subagents/maestro/` (seeded copy, never overwritten) and `.claude/agents/maestro.md` (generated); only the maestro has a `description.md`. In this repository the seeded `behavior.md` differs from the package's, and the generated `.claude/agents/maestro.md` carries the old short text, so the maestro running here does not receive the rules of Phases 4 to 8. `.claude/agents/` holds no executor or antagonist. A person cannot tell what to edit. Relates to FIND-INT-035, which is raised to high. |
| Local mitigation | None. |
| Definitive fix | RFC "Agents": factory in the package, override only in `.maestro/agents/<name>/`, generated definitions regenerated with a printed diff, `maestro agents show \| sync`. Phase 8c refreshes the old maestro text. |
| New ticket? | Yes, ticket 2 (the text refresh is in phase 8c). |
| Before/after merge | The refresh before; the redesign after. |
