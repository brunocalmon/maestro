Executor 044 report (summary of the returned text; about 114k tokens).

- Files: `src/agents/subagents.ts` (new), `project.ts`, `read.ts`, `profile.ts`, `src/config/schema.ts`, `src/setup/run.ts`, `.maestro/config.yaml`, version files (2.1.62), tests.
- Removed fields and criteria 1 to 8: pass. No `task_types` leftover existed. 162 test files, 687 tests; the 29 new tests failed first.
- Choices: `tools: []` means no tools; `model: ""` means the role default; the default description is the factory one; a missing or empty referenced file, a missing skill path or a non-list value refuses the list; no `Agent` entry is added to a maestro without one; a refused list makes `doctor` exit 1 and holds back the drift warnings until fixed.
- Texts now wrong or incomplete: `resources/agents/maestro/behavior.md` and `description.md`; `resources/skills/delegate/SKILL.md`; the `ticket-analyze`, `ticket-tdd` and `ticket-verify` skills; spec RF-27, §5.11, D15; enforcement matrix RF-27; ADR 0011.
- Out of scope: an antagonist can still be given `*`, and can write through `Bash`; `doctor` exits 1 in a new `HOME` where `skills` is not on `PATH`.
