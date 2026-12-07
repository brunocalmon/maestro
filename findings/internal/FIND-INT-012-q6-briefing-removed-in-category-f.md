# FIND-INT-012 — The briefing code that Q6 meant to keep was removed in Phase 1 category F

| Field | Value |
| --- | --- |
| ID | FIND-INT-012 |
| Status | open (decision needed from the human) |
| Target | `docs/CLAUDE-KIT-001/QUESTIONS.md` (Q6); commit `551626d` |
| Evidence | Q6 recommends "keep and extend the native SPEC-0018 briefing as the base of the 3 agents" and names `src/delegation/brief.ts`, `behavior.ts` and `run.ts:88-135`; its consequence says the briefing is extended in Phase 4. `delegations/015-executor-brief.md` lists `brief.ts` and `behavior.ts` for removal, and `551626d` deleted all of `src/delegation/`. `git grep -E "composeBehavior\|buildBriefs\|renderBriefs" -- src tests` is empty (2026-12-07, `b41ecae`). The Q6 answer itself reads "Remover do escopo (Recomendado)". |
| Local mitigation | None needed now. The code is recoverable with `git show 551626d^:src/delegation/brief.ts` (and `behavior.ts`, `run.ts`). `src/agents/` and `resources/agents/maestro/` are still present. |
| Definitive fix | Not decided. Either accept the removal and correct the Q6 consequence, or restore the needed parts when Phase 4 starts. |
| New ticket? | No. Decided inside CLAUDE-KIT-001. |
| Before/after merge | Before Phase 4 starts. Does not block Phase 2 or Phase 3. |
