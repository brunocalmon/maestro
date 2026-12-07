Executor 045 report (summary of the returned text; about 109k tokens).

- Files: new `src/config/workflow.ts` and `tests/config-workflow.test.ts`; `src/config/{schema,yaml}.ts`, `src/agents/{subagents,project}.ts`, `src/setup/{layout,run}.ts`, `src/doctor/maestro.ts`, version files (2.1.63).
- Criteria 1 to 8: pass. 163 test files, 765 tests. The new workflow test file first failed on the missing module, so its cases did not fail one by one.
- Smoke run in a temporary project and `HOME`: it answered the `setup` approval there, which installed the third-party skills into that temporary project.
- Choices: invalid values and the mandatory-antagonist contradiction are report lines, so exit codes do not change; one bad item discards its whole list; an empty `branch_prefix` or `pattern` is accepted; backfilled keys get no section comment.
- Raised: with no antagonist the generated maestro section still tells it to delegate to one.
- Texts now wrong: `workflow-rules.md` (Antagonist section; fixed `docs/adr/` and ticket paths), `ticket-init` (asks for the mode), `resources/agents/maestro/behavior.md` (two subagents).
- Out of scope, from reading only: an alias to a missing anchor would likely make `setup` and `doctor` throw.
