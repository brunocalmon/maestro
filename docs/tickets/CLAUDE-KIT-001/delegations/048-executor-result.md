Executor 048 report (summary of the returned text; about 70k tokens).

- Files: new `src/agents/source.ts` and `tests/config-hardening.test.ts`; `src/agents/{project,read,subagents}.ts`, `src/config/{workflow,write,yaml}.ts`, `src/setup/layout.ts`; ADRs 0011, 0015, 0019, 0021; spec, matrix, workflow rules; FIND-INT-033 archived; version 2.1.65.
- Criteria 1 to 12: pass. 164 test files, 845 tests; 60 of the 79 new ones failed before the change.
- Choices: an empty or comment-only config counts as unreadable, so `setup` no longer fills it; a bad `identity.description` path of the maestro is refused only by `doctor`; a directory as instruction file reports "file not found"; RF-26 is now `check` (partial).
- Out of scope: a non-text item in the maestro's own `capability.skills` can still make `doctor` throw; one reason in `src/agents/read.ts` is in Portuguese (FIND-INT-019).
