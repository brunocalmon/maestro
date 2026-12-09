Executor 046 report (summary of the returned text; about 93k tokens).

- Files: `src/agents/project.ts`, `tests/setup-subagents.test.ts`; maestro texts, five skills, four templates under `resources/`; `docs/workflow/spec.md` (new §5.12) and the enforcement matrix; ADR 0021, the ADR README and pointers in 0011, 0015, 0019; version 2.1.64.
- Criteria 1 to 7: pass. 163 test files, 766 tests. The new test was seen failing first.
- Choices: one settings table in `workflow-rules.md`; a ticket id outside the pattern is confirmed with the human; mandatory antagonist with none available stops the work; with split PRs the ticket closes after the last one; how-to links in `REFERENCES.md` became code paths; the `Agent(executor, antagonist)` entry in the spec example is now quoted.
- Out of scope: with an empty list, `agents.antagonist.enabled: false` and `mandatory: false`, the maestro's tools still name `antagonist` and nothing says there is none; seeded `.maestro/subagents/*` files are never overwritten; enforcement matrix rows of Phase 4 are stale; templates stay in `docs/_template/` whatever `docs.root` is (documented in spec §5.1).
