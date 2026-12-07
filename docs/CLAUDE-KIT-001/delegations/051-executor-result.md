Executor 051 report (summary of the returned text; about 57k tokens).

- Files: `src/config/{yaml,write,workflow}.ts`, `src/agents/{project,read}.ts`, `src/setup/layout.ts`, `tests/config-hardening.test.ts`, ADR 0021, spec, enforcement matrix, version files (2.1.67).
- All criteria pass. Before the fix 24 tests of `config-hardening` failed; 890 tests in 164 files after.
- Choices: a `!!set` or `!!omap` where a block belongs makes the whole file unread; `Task(...)` is rewritten as `Agent(...)` and spaces also separate tools; without an antagonist `Agent(*)` becomes `Agent(executor)`.
- Out of scope: FIND-INT-039, 040 and 041.
