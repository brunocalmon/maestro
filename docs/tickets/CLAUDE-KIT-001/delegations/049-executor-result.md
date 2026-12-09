Executor 049 report (summary of the returned text; about 76k tokens).

- Files: `src/config/yaml.ts`, `src/config/write.ts`, `src/agents/read.ts`, `docs/workflow/spec.md`, `tests/config-hardening.test.ts`, version files (2.1.66).
- All criteria pass: `setup` completes a config with no content and keeps its comments; `doctor` reports the missing blocks and writes nothing; non-text path values and skill items are reported, not thrown.
- The 18 new tests failed before the change; the two "refused empty file" cases were removed. 861 tests in 164 files.
- Out of scope: some wrong-typed agent values are ignored by `setup` without a warning (FIND-INT-036).
