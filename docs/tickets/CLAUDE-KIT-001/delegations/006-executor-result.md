## Inventory
### A — CLI commands plan, run, report
- Files and symbols: `src/cli.ts:83` (`USAGE_PLAN`), `src/cli.ts:96` (`USAGE_RUN`), `src/cli.ts:109` (`USAGE_REPORT`), `src/cli.ts:138-148` (`USAGE_TOP`, lines 145-147 list plan/run/report), `src/cli.ts:298` (`PLAN_FLAGS`), `src/cli.ts:307` (`formatPlan`), `src/cli.ts:379` (`formatRun`), `src/cli.ts:430` (`formatTelemetryReport`), `src/cli.ts:524-526` (handler table), `src/cli.ts:537-539` (`ALIASES` plan/run/report). Modules used only through these handlers: `src/plan/assemble.ts`, `src/plan/render.ts`, `src/plan/run.ts` (`decidePlan`), `src/plan/store.ts` (`readApprovedPlan`, `writeApprovedPlan`), `src/plan/model.ts`.
- Callers outside the item: `src/delegation/brief.ts:2` and `src/delegation/run.ts:1` import `src/plan/model.ts` (F, serves A). `src/setup/run.ts:25` and `src/mcp/tool.ts:10` import `src/approval/decide.ts`, which `src/plan/run.ts:1` and `src/delegation/cli-gate.ts:1` also use. `src/setup/run.ts:13` and `src/plan/run.ts:2` import `src/telemetry/trace.ts`. `src/cli.ts:389` and `src/cli.ts:340` also depend on D and C (see D and C rows).
- Tests: `tests/plan-command.test.ts` (AC-001 refuses without --task; AC-002 prints usage; AC-013 unknown flag refused), `tests/run-command.test.ts` (AC-001 to AC-003), `tests/telemetry-report.test.ts` (AC-008, AC-009, AC-014), `tests/plan-approval.test.ts`, `tests/plan-assemble.test.ts`, `tests/plan-store.test.ts`, `tests/approval-*.test.ts` (approval flow, shared with setup), `tests/cli-help.test.ts` (every command documents usage), `tests/cli-run-gate.test.ts`, `tests/cli-spawn.test.ts`, `tests/cli-approval-real.test.ts`.
- Docs: `README.md:41-43`, `docs/flows.md:74-109`, `docs/frontend.md:72-73`, `docs/database.md:136-140`, `docs/README.md:54`, `docs/testing.md:331-332`, `PROJECT.md:201`.
- Classification: coupled. The dispatch and handlers have no caller outside `src/cli.ts`, but `formatPlan` calls D (`src/cli.ts:334-340`) and C (`src/cli.ts:335`, `:345`), and `formatRun` calls B and F (`src/cli.ts:389-414`). Shared modules `src/approval/*` (used by setup and MCP) and `src/telemetry/trace.ts` (used by setup) must stay.
- Confidence: high

### B — Multi-agent telemetry (recording and reading)
- Files and symbols: `src/telemetry/record.ts:11` (`AgentTelemetryEntry`), `src/telemetry/store.ts:6` (`TELEMETRY_DIR`), `src/telemetry/store.ts:24` (`readTelemetryRecord`), `src/telemetry/store.ts:42` (`appendTelemetryEntry`), `src/telemetry/render.ts:4` (`renderTelemetry`), `src/delegation/run.ts:10` (type import), `src/delegation/run.ts:15-18` (`TelemetryHooks`), `src/delegation/run.ts:33` (`cli.telemetry`), `src/delegation/run.ts:45-48` and `:76` (record calls), `src/cli.ts:21-23` (imports), `src/cli.ts:410` (telemetry closure that appends entries), `src/cli.ts:430-444` (`formatTelemetryReport`). Not part of B: `src/telemetry/trace.ts` (shared with setup and plan) and `src/telemetry/read.ts:25` (`readTrace`, reads the setup record via `src/setup/record.ts` and is used by `src/doctor.ts:24,41,166`).
- Callers outside the item: `src/cli.ts:21-23`, `src/cli.ts:410`, `src/cli.ts:440-444` (A handler); `src/delegation/run.ts:10,17,33` (F). `src/telemetry/trace.ts` callers: `src/plan/run.ts:2,33`, `src/setup/run.ts:13,410`, `src/cli.ts:32,324`. `src/telemetry/read.ts` callers: `src/doctor.ts:24,166`.
- Tests: `tests/telemetry-record.test.ts` (AC-001 to AC-007), `tests/telemetry-store.test.ts` (AC-006, AC-012, AC-013), `tests/telemetry-report.test.ts` (AC-008, AC-009, AC-014). Not B: `tests/trace-*.test.ts` cover `readTrace` (setup record).
- Docs: `README.md:43`, `docs/decisions.md:59-60`, `docs/database.md:41,139-140`, `docs/architecture.md:81,165`, `docs/frontend.md:69,73`, `docs/integrations.md:77`, `docs/testing.md:229-232,331-332`, `docs/application.md:103-107,291`.
- Classification: coupled. Recording is called from `src/delegation/run.ts` (F, serves A), so the recording path cannot go without F/A changes. `src/telemetry/trace.ts` is shared with setup and plan and must stay. `store.ts`, `render.ts` and `record.ts` are otherwise only used by A and F.
- Confidence: high

### C — Non-Claude backends and targets
- Files and symbols: `src/backends/detect.ts:52` (`realBackendEnvironment`), `src/backends/detect.ts:66` (`detectBackends`); `src/backends/known.ts:10` (`SUPPORTED_AGENT_BACKENDS` = pi, agy, claude, codex, goose), `:19` (`KNOWN_AGENT_BACKENDS`, adds `dsh` and `cursor-agent`). `src/delegation/cli-backends/pi.ts`, `agy.ts`, `codex.ts`, `goose.ts`; `src/delegation/cli-backends/registry.ts:2-6` (`resolveAdapter`, `ADAPTERS`); `src/delegation/cli-backends/adapter.ts`. `src/targets/antigravity.ts:14` (`antigravityAdapter`), `src/targets/registry.ts:3,7,35`. Not in C list but used by the registry: `src/delegation/cli-backends/claude.ts`. No file exists for `cursor` or `dsh` (names only in `known.ts:19`). `ollama` is in D.
- Callers outside the item: `src/backends/detect.ts` ← `src/cli.ts:15,285,335,345,405`, `src/doctor.ts:25,121-128`, `src/delegation/run.ts:3`, `src/delegation/cli-select.ts:2`, `src/models/recommend.ts:1`. `src/backends/known.ts` ← `src/delegation/cli-select.ts:3`, `src/models/recommend.ts:2`. `cli-backends/registry.ts` ← `src/delegation/run.ts:4`. `src/targets/antigravity.ts` ← `src/targets/registry.ts:3`, which is imported by `src/hooks/detect.ts:5` and `src/setup/run.ts:5`. String references only: `src/setup/env.ts:27` (`hasAntigravity`), `src/setup/run.ts:335,498` (`adapter.name === "antigravity"`).
- Tests: `tests/backends-*.test.ts` (about 14 files, e.g. `backends-lista-fixa-sem-sondagem.test.ts`, `backends-suportados-presentes.test.ts`), `tests/cli-backends-adapter.test.ts`, `tests/cli-run-tools.test.ts`, `tests/cli-select.test.ts`, `tests/hooks-events-adapter.test.ts:6` (antigravity adapter), `tests/setup-antigravity.test.ts`, `tests/setup-instructions-direction.test.ts`, `tests/extensions-migrate-direction.test.ts`, `tests/skills-projection.test.ts`.
- Docs: `README.md:27,54`, `docs/README.md:37`, `docs/integrations.md:29-32,45-48`, `docs/architecture.md:40,152,180`, `docs/application.md:37-40,100,280,330`, `PROJECT.md:17,25,168`, `src/setup/readme.ts:31,58` (generates README text naming the backends).
- Classification: coupled. `detect.ts` is used by `doctor.ts` (informative layer), `recommend` and `run`. `antigravity.ts` is a registered target, used by setup and hooks detection. Both would need changes in setup, doctor and their tests.
- Confidence: medium. Greps covered `src`, `tests`, `scripts`, `resources`, `docs`, root files, but not `specs/` (out of stated scope).

### D — Local model code and the `recommend` command
- Files and symbols: `src/models/recommend.ts:146` (`recommend`), `src/models/ollama.ts:72` (`listOllamaModels`), `src/models/capacity.ts:22` (`readCapacity`), `src/models/context-window.ts:57` (`realContextWindowReader`), `src/models/task-type.ts:18` (`resolveTaskType`). `recommend` command: `src/cli.ts:118` (`USAGE_RECOMMEND`), `src/cli.ts:274-295` (`formatRecommend`), `src/cli.ts:523` (dispatch). `plan` also uses it at `src/cli.ts:334-340`.
- Callers outside the item: `src/cli.ts:17-18,34-36,270,284-292,334-340`. `src/models/recommend.ts:1-2` imports `src/backends/detect.ts` and `src/backends/known.ts` (C). Only `src/cli.ts` imports `ollama.ts`, `capacity.ts` and `task-type.ts` in `src`.
- Tests: `tests/models-*.test.ts` (about 17 files, e.g. `models-recommend.test.ts`, `models-ollama-ausente.test.ts`, `models-paridade-real.test.ts`), `tests/recommend-*.test.ts` (`recommend-relato`, `recommend-sem-tipo`, `recommend-context-window`), `tests/context-window.test.ts`, `tests/task-types-config.test.ts:51`, `tests/cli-help.test.ts` (recommend --help).
- Docs: `README.md:40`, `PROJECT.md:17,166-168`, `docs/architecture.md:72,96,183`, `docs/application.md:74,76,287,344-345`, `docs/decisions.md:44`, `docs/integrations.md:50-51`, `docs/testing.md:152,328`, `docs/README.md:32`.
- Classification: coupled. `recommend` (the command) is an independent dispatch entry, but `plan` also depends on the models code (`src/cli.ts:334-340`), and `recommend.ts` depends on C and E.
- Confidence: high

### E — `task_types` block of `.maestro/config.yaml` and its readers
- Files and symbols: `.maestro/config.yaml:94` (`task_types:` block; entries `ajuste_pontual`, `trabalho_em_arquivos`, `leitura_ampla`, each `context_window_min`; the end line was not confirmed because the `cat | head -120` output was cut). `src/config/schema.ts:114-121` (`TaskTypeRequirement`, `MaestroSection.task_types`), `:168` (key listed as `maestro.task_types`), `:240` (defaults). `src/config/read.ts:16` (`readMaestroSection`). `src/cli.ts:270` (`resolveTaskType(readMaestroSection(root).task_types ...)`). `src/models/task-type.ts:4,18` (`ResolvedTaskType`, `resolveTaskType`).
- Callers outside the item: `src/cli.ts:17,28,268-270` (only use of `readMaestroSection` in `src`). `src/models/recommend.ts` receives the resolved requirement (D). `src/config/schema.ts` is the defaults source for setup seeding (`tests/task-types-config.test.ts:16`).
- Tests: `tests/task-types-config.test.ts` (AC-004 seeded by setup, AC-005 user config preserved, AC-006 unknown type refused, `:51` import), `tests/agents-config-schema.test.ts:25,34-36`, `tests/recommend-sem-tipo.test.ts`, `tests/recommend-context-window.test.ts`.
- Docs: `docs/database.md:36,60,123`, `docs/decisions.md:44`, `docs/architecture.md:183`, `docs/application.md:76`, `docs/testing.md:228`. (`docs/tickets/CLAUDE-KIT-001/` excluded.)
- Classification: coupled. The only runtime reader is `src/cli.ts:270` (in the `recommend` and `plan` paths). The schema and defaults (`schema.ts:114-121, 168, 240`) make the config key part of config validation and setup seeding.
- Confidence: high

### F — `src/delegation/**`
- Files and symbols (file: items served; outside importers):
  - `run.ts` (141 lines): A and B (`runDelegation`, `TelemetryHooks`); imported by `src/cli.ts:19` (A).
  - `brief.ts` (93): A (`buildBriefs`, `renderBriefs`, `findProfile`, `resolveBehavior`); imported by `run.ts:2`, `cli-backends/adapter.ts:1`. Outside: none in `src`; tests only.
  - `behavior.ts` (23): A; `composeBehavior`, used by `brief.ts:3`. Outside: none (tests only).
  - `cli-behavior-file.ts` (25): A; `withTemporaryAgentsFile`, used by `run.ts:8`. Outside: none.
  - `cli-gate.ts` (11): A; `decideSpawn`, used by `run.ts:7`. Outside: none (imports `approval/decide.ts`, which is shared with setup and MCP).
  - `cli-spawn.ts` (32): A; `spawnCliAgent`, used by `run.ts:9` and `cli.ts:20,408`. Outside: `src/cli.ts:20` (A).
  - `cli-select.ts` (35): A and C (uses `SUPPORTED_AGENT_BACKENDS` and `BackendResult`, `run.ts:5`). Outside: none.
  - `cli-tools.ts` (20): A (`checkToolsSupport`), used by `run.ts:6`. Outside: none.
  - `cli-backends/adapter.ts` (19): A and C (`CliBackendAdapter`). Outside: none.
  - `cli-backends/registry.ts` (14): A and C (`resolveAdapter`, `ADAPTERS`), used by `run.ts:4`. Outside: none.
  - `cli-backends/pi.ts` (19), `agy.ts` (18), `codex.ts` (14), `goose.ts` (27): C. Outside: none (tests only).
  - `cli-backends/claude.ts` (19): not in the C list; the Claude backend, registered in `registry.ts:3`. Outside: none.
- Classification: `src/delegation/**` is coupled to A (cli.ts dispatch) and to C and B through `run.ts`. Only `src/cli.ts:19-20` import from outside `src/delegation/**` in `src`. Other importers are tests (`tests/delegation-*.test.ts`, `tests/cli-*.test.ts`, `tests/cli-backends-adapter.test.ts`).
- Confidence: high for the importer list. Medium for classifications of `cli-tools.ts`, `cli-behavior-file.ts` and `cli-spawn.ts` (the internal logic was not read, only the import graph).

## File list (category I candidates)
| Path | Item | Lines (wc -l) | Classification |
|---|---|---|---|
| src/plan/assemble.ts | A | 57 | coupled (only cli.ts uses it) |
| src/plan/model.ts | A (shared with F) | 39 | coupled (delegation imports it) |
| src/plan/render.ts | A | 33 | coupled (cli.ts only) |
| src/plan/run.ts | A | 40 | coupled (cli.ts; uses approval/decide.ts and telemetry/trace.ts) |
| src/plan/store.ts | A | 46 | coupled (cli.ts, plan/run.ts) |
| src/telemetry/record.ts | B | 20 | coupled (run.ts, cli.ts) |
| src/telemetry/store.ts | B | 47 | coupled (cli.ts only) |
| src/telemetry/render.ts | B | 22 | coupled (cli.ts only) |
| src/telemetry/read.ts | not B (setup record, doctor) | 38 | coupled (doctor.ts) |
| src/telemetry/trace.ts | not B (shared) | 41 | coupled (setup, plan, cli) |
| src/delegation/run.ts | A, B | 141 | coupled (cli.ts) |
| src/delegation/brief.ts | F, A | 93 | coupled (run.ts, adapter.ts) |
| src/delegation/behavior.ts | F, A | 23 | coupled (brief.ts, run.ts) |
| src/delegation/cli-behavior-file.ts | F, A | 25 | coupled (run.ts) |
| src/delegation/cli-gate.ts | F, A | 11 | coupled (run.ts) |
| src/delegation/cli-spawn.ts | F, A | 32 | coupled (cli.ts, run.ts) |
| src/delegation/cli-select.ts | F, A, C | 35 | coupled (run.ts) |
| src/delegation/cli-tools.ts | F, A | 20 | coupled (run.ts) |
| src/delegation/cli-backends/adapter.ts | F, C | 19 | coupled (registry, run.ts) |
| src/delegation/cli-backends/registry.ts | F, C | 14 | coupled (run.ts) |
| src/delegation/cli-backends/pi.ts | C | 19 | coupled (registry.ts only) |
| src/delegation/cli-backends/agy.ts | C | 18 | coupled (registry.ts only) |
| src/delegation/cli-backends/codex.ts | C | 14 | coupled (registry.ts only) |
| src/delegation/cli-backends/goose.ts | C | 27 | coupled (registry.ts only) |
| src/delegation/cli-backends/claude.ts | not in C list | 19 | coupled (registry.ts) |
| src/backends/detect.ts | C, D | 76 | coupled (cli.ts, doctor.ts, run.ts, recommend.ts, cli-select.ts) |
| src/backends/known.ts | C | 19 | coupled (cli-select.ts, recommend.ts) |
| src/targets/antigravity.ts | C | 50 | coupled (targets/registry.ts, hooks/setup via registry) |
| src/targets/registry.ts | C (edit point) | 44 | coupled (hooks/detect.ts, setup/run.ts) |
| src/models/recommend.ts | D | 186 | coupled (cli.ts) |
| src/models/ollama.ts | D | 75 | coupled (cli.ts) |
| src/models/capacity.ts | D | 24 | coupled (cli.ts) |
| src/models/context-window.ts | D | 59 | coupled (cli.ts) |
| src/models/task-type.ts | D, E | 28 | coupled (cli.ts) |
| .maestro/config.yaml (task_types block, from line 94) | E | not counted | coupled (cli.ts:270, schema defaults) |

## Other observations (out of scope, not fixed)
- `src/setup/readme.ts:31,58` generates text naming the agent backends (`pi`, `agy`, `claude`, `codex`, `goose`) and Ollama into a project README; removing C would change setup output (`tests/setup-readme-homepage.test.ts`).
- `src/doctor.ts:119-128` has an informational layer that calls `detectBackends`, so C affects `maestro doctor`.
- `src/doctor.ts:24,166` uses `readTrace` (`src/telemetry/read.ts`), which reads the setup record, not telemetry. The directory name `telemetry/` is therefore misleading for this path.
- `src/approval/*` is shared with setup (`src/setup/run.ts:25`) and MCP (`src/mcp/tool.ts:10`); it is not in items A–F and must not be removed with A.
- `src/plan/*` and `src/approval/*` are not in items A–F, but `plan` depends on them.
- `.maestro/config.yaml` also has `maestro.subagents: []`, which is in `src/config/schema.ts:120,167,233` (not in E; noted only).
- `specs/`, `dist/`, `docs/findings/` at repo root were not inspected (outside the stated scope); `package.json`, `vitest.config.ts`, `Dockerfile`, `tsconfig.json`, `AGENTS.md`, `CLAUDE.md`, `INTERFACE.md`, `DESIGNSYSTEM.MD` were grepped for the item names and have no references except AGENTS.md:22-23 (about guard/graph hooks, not items A–F).
- `docs/tickets/CLAUDE-KIT-001/` was excluded per the brief and was not read.

## Commands run
- `git ls-files src tests scripts resources` → 622 tracked files total in the repo; listed the source tree
- `sed -n 130,150p src/cli.ts`, `sed -n 530,545p src/cli.ts`, `sed -n 255,300p src/cli.ts`, `sed -n 520,545p src/cli.ts`, `sed -n 15,24p src/delegation/run.ts`, `sed -n 1,38p src/telemetry/read.ts` → read the dispatch, usage text, handlers and telemetry read module
- `rg -n` over `src`, `tests`, `scripts`, `resources`, `docs`, root files for `plan|run|report`, `telemetry`, `task_types|taskTypes|task_type`, backend and target names, `models/`, `backends/`, `delegation/`, `antigravity` → caller and reference lists above
- `rg -n "^export"` over `src/telemetry`, `src/models`, `src/backends`, `src/targets/antigravity.ts`, `src/delegation/run.ts` → exports
- `wc -l` on the item files → line counts in the file list
- `cat .maestro/config.yaml | head -120` → read the `task_types` block (end line not confirmed)
- `rg -n` over `package.json`, `vitest.config.ts`, `Dockerfile`, `tsconfig.json`, root docs → no item references (AGENTS.md:22-23 only)

No file was written, edited or deleted. No install, build or test command was run.

## Items to verify (a verificar)
- Category A `plan`/`run`/`report` → checked against `src/cli.ts:83-148, 298-445, 523-539` and the `tests/plan-command`, `tests/run-command`, `tests/telemetry-report` names.
- Category B recording path → checked against `src/delegation/run.ts:10-76` and `src/cli.ts:410`; `src/telemetry/trace.ts` shown shared with setup (`src/setup/run.ts:13,410`) and plan (`src/plan/run.ts:2`).
- Category C backend and target files → checked against the existing file list in `src/backends/`, `src/delegation/cli-backends/`, `src/targets/`; `cursor` and `dsh` have no files, only names in `src/backends/known.ts:19`.
- Category D `recommend` coupling to `plan` → checked against `src/cli.ts:334-340` (plan calls recommend).
- Category E `task_types` readers → checked against `src/cli.ts:270`, `src/config/read.ts:16`, `src/config/schema.ts:114-121, 168, 240`; the block end line in `.maestro/config.yaml` still needs confirmation.
- Category F importers → checked by `rg "delegation/"` over `src`, `tests`, `scripts`: only `src/cli.ts:19-20` import from outside `src/delegation/**`.
- Grep-based: dynamic `import()` paths were included by grepping for the path strings; the internal logic of `cli-tools.ts`, `cli-behavior-file.ts` and `cli-spawn.ts` was not read.
