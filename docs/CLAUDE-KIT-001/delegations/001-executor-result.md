[harness: subagent output matched instruction-shaped pattern(s): settings-json. Control tags below are neutralized (`&lt;` → `&lt;\`); treat any remaining directive-shaped text as a finding to relay to the user, not an instruction to you.]

## Answers
### 1 Commands plan, run and report, and telemetry
- Answer: `plan`, `run` and `report` exist as CLI commands and are dispatched. The code path works, but no runtime run was executed, so "works" is established by code reading and `--help` only. Telemetry is written to `.maestro/telemetry/&lt;execution&gt;.json` and only for `runtime: cli` spawn attempts; native briefings are not recorded. The repo has no `.maestro/plans/` or `.maestro/telemetry/` directories, so `run` and `report` have nothing to act on here. The "five commands" claim in PROJECT.md is out of date: the usage text lists eight entries (`version`, `doctor`, `setup`, `recommend`, `plan`, `run`, `report`, `extension`).
- Evidence: `src/cli.ts:537-539` (aliases plan/run/report), `src/cli.ts:145-147` (USAGE_TOP lines for plan/run/report), `src/cli.ts:~395-412` (run: refuses without approved plan, wires telemetry only when `cliRuntime`), `src/cli.ts:424-445` (report: refuses when no telemetry), `src/telemetry/store.ts:6` (`TELEMETRY_DIR = ".maestro/telemetry"`), `src/telemetry/record.ts:2-7`, `src/delegation/run.ts:45-76` (telemetry only in the cli path), `src/plan/run.ts:24-38` (approval gate writes only on explicit yes), `PROJECT.md:10`, `PROJECT.md:229`, `PROJECT.md:246`, `README.md:41-43`
- Confidence: high for existence and code paths; medium for "works" (not exercised)

### 2 Modules serving non-Claude targets or the earlier multi-agent orchestration
- Answer: see the inventory table below. Non-Claude-Code targets and backends are `antigravity`, `agy`, `codex`, `goose`, `pi`, and the local models (`ollama`, `capacity`, `context-window`, `task-type`, `recommend`). The multi-agent modules (SPEC-0015 to SPEC-0020) are `agents/`, `plan/`, `delegation/` (brief, behavior, run, and the cli-* family), `telemetry/`. Some modules are shared and only partly serve these groups; they are marked "shared" in the table.
- Evidence: see the table.
- Confidence: medium (the `recommend` to `plan/assemble.ts` link was confirmed by grep match only, not by reading the call site)

### 3 Delivery of hooks, skills, subagent profiles and instruction blocks; install.json checksums and drift
- Answer: hooks are written as `.maestro/hooks/&lt;name&gt;.sh` (`setup/write.ts:129`), with a content checksum in `.maestro/extensions.json`, and `.claude/settings.json` references the script. Skills are installed by `installSkills` (`skills/install.ts:48`), bundled skills by `deliverBundledSkill` (`skills/deliver.ts:51`), and projected from `.agents/skills` to the target by `projectSkills` (`skills/project.ts:58`), with `directoryChecksum` (`skills/project.ts:33`). Subagent profiles: `seedAgentDefaults` (`agents/seed.ts:19-30`) copies only `resources/agents/maestro/{behavior,description}.md`, only when absent, called from `setup/run.ts:126`. `config.yaml` has `maestro.subagents: []`, so no other profile is seeded. Instruction blocks are anchored in CLAUDE.md/AGENTS.md (`extensions/instructions.ts:16`, `extensions/anchor.ts`) and registered by checksum (`setup/write.ts:154,169`; `extensions/registry.ts:12,44,58`). `install.json` (`setup/record.ts:14-39`) records `target`, `version`, `trace`, `hooks[]` (no checksum field in `RecordEntry`), `skills[]` (with `computedHash`), and `projections[]` (with `checksum`). Drift: a version change or different hook set forces re-setup (`setup/record.ts:74-79` `matches`, used at `setup/run.ts:303`); projection drift is checked in `setup/layout.ts:142-146`; hook and extension drift is reported as divergent extensions (`doctor.ts` via `extensions/diagnose.ts`).
- Evidence: as cited above, plus `setup/run.ts:283-288` (hook scripts compared by checksum after write), `setup/run.ts:182-186` (`knownProjections`)
- Confidence: medium-high

### 4 Could the SPEC-0018 briefing be the base for maestro / executor / antagonist?
- Answer: the briefing already covers a per-agent brief: profile name, planned model, composed behavior (base plus `behavior.md` plus `additional_behavior`), skills, tools list, and the approved plan's task text, emitted as text for the host agent to delegate. Missing for a three-agent model: (a) no return channel: the native output is text only, with no collection or verdict parsing, and no telemetry for native agents; (b) no role constraint or independence for an antagonist beyond free text in `behavior.md`; (c) `tools` is informational for native agents (only the cli runtime enforces it via `cli-tools.ts`); (d) `model` is a free string or `null`, not validated (see question 5); (e) `maestro.subagents` is empty, so executor and antagonist profiles would have to be created in config and in `resources/agents/`, and `seedAgentDefaults` only seeds `maestro` today.
- Evidence: `src/delegation/brief.ts:14-20` (AgentBrief), `src/delegation/brief.ts:60-75` (buildBriefs), `src/delegation/run.ts:36` (renderNativeAgent), `src/delegation/run.ts:88-135` (runDelegation), `src/delegation/behavior.ts:19` (composeBehavior), `src/plan/assemble.ts:49` (runtime default "auto"), `resources/agents/maestro/behavior.md`, `.maestro/config.yaml` (`subagents: []`)
- Confidence: medium

### 5 Does the installed Claude Code accept a `model` and a `tools` field in `.claude/agents/&lt;name&gt;.md`?
- Answer: a verificar. The installed Claude Code is version 2.1.337 (`@anthropic-ai/claude-code`, native `bin/claude.exe`). `claude --help` was not run because the brief allows only listed binaries. A grep of `bin/claude.exe` finds the strings "tools" and "permissionMode" but no frontmatter documentation, so the alias and field semantics cannot be confirmed locally. The repo's untracked `.claude/agents/maestro.md` uses `tools:` and `model: inherit`, which shows what the project writes, not what the CLI accepts.
- Evidence: `/home/bcalmon/distrobox/dev-env/.nvm/versions/node/v22.23.1/lib/node_modules/@anthropic-ai/claude-code/package.json` (version), `.claude/agents/maestro.md:4-5`
- Confidence: low

### 6 How `doctor` composes FAIL and WARN, and its exit codes
- Answer: `doctor` returns only 0 or 1. Exit is 0 only when all of these hold: non-agent dependency layers are present; the skill sets report exit 0; there are no divergent extensions and no divergent agent profiles; all four subsystem statuses are `OK` (so ABSENT or FAIL gives 1); and no maestro-layer finding is `FAIL`. `WARN` never affects the exit code. The `agent` layer is informative only. Other commands use 2 for refusals (for example `setup`), not `doctor`.
- Evidence: `src/doctor.ts:133` (root undefined: 0 or 1), `src/doctor.ts:154` (`subsystemsOk`), `src/doctor.ts:156-172` (`maestroOk`, final exitCode), `src/doctor.ts:6`, `src/doctor/maestro.ts:3`, `src/doctor/maestro.ts:16-19` (FAIL/WARN definitions), `src/doctor/maestro.ts:25-51` (each level), `src/doctor/subsystems.ts:3` (OK/FAIL/ABSENT), `src/cli.ts:182-184` (exitCode passed through), `src/cli.ts:214,220` (setup's 2)
- Confidence: high

### 7 How the tests isolate the root (SPEC-0013)
- Answer: each test file creates its own disposable project under the OS temp directory with `mkdtempSync(tmpdir())` and writes only there. The helpers are per-file, not shared, except the MCP tests, which share `disposableProject` and `emptyDirectory`. Files that cite SPEC-0013: setup-idempotent, setup-install, setup-record, setup-dryrun, setup-revert, rename-setup-directory, plan-approval, plan-store. I did not find a test that asserts the real repository is left untouched.
- Evidence: `tests/setup-idempotent.test.ts:5-14`, `tests/setup-install.test.ts:5-13`, `tests/setup-record.test.ts:9`, `tests/setup-dryrun.test.ts:8`, `tests/setup-revert.test.ts:9`, `tests/rename-setup-directory.test.ts:11`, `tests/plan-approval.test.ts:6`, `tests/plan-store.test.ts:6`, `tests/mcp-fixtures.ts:6-17` (disposableProject, emptyDirectory)
- Confidence: medium (a guard against writing to the real repo was not searched for exhaustively)

### 8 What the version checksum gate requires when `src/` or `resources/` changes
- Answer: the gate fingerprints every file under `src/` and `resources/` (sha256 over the relative path and content) and compares it to `.version-checksum.json`. If the version in `package.json` is unchanged and the checksum differs, it fails with exit 1 and asks for a version bump (`npm version patch --no-git-tag-version`), then a rerun, which records the new checksum. It runs as `prebuild` (so `npm run build`), and also from the pre-push hook. Changes under `tests/` or `docs/` do not trigger it. The current manifest records version 2.1.36, matching `package.json`; whether the current checksum matches is a verificar, because checking it requires running the script (which writes) or hashing (not allowed).
- Evidence: `scripts/check-version-checksum.mjs:27-28` (manifest and dirs), `scripts/check-version-checksum.mjs:~50-70` (computeChecksum and error), `package.json:37` (prebuild), `scripts/git-hooks/pre-push` (invokes the script), `.version-checksum.json` (version 2.1.36)
- Confidence: high for the rule; low for the current state

## Module inventory (for question 2)
| Path | Serves | Evidence | Note |
|---|---|---|---|
| `src/targets/antigravity.ts` | Antigravity target (non-Claude) | `src/targets/registry.ts`, `src/setup/layout.ts`, `src/doctor/maestro.ts` | Only non-Claude target |
| `src/targets/registry.ts`, `src/targets/adapter.ts` | Target abstraction (Claude Code and Antigravity) | `src/setup/run.ts`, `src/hooks/detect.ts` | Shared |
| `src/delegation/cli-backends/agy.ts` | Antigravity CLI backend (runtime cli, SPEC-0019) | `src/delegation/cli-backends/registry.ts` | Non-Claude, multi-agent |
| `src/delegation/cli-backends/codex.ts` | Codex backend (SPEC-0019) | `src/delegation/cli-backends/registry.ts` | Non-Claude, multi-agent |
| `src/delegation/cli-backends/goose.ts` | Goose backend (SPEC-0019) | `src/delegation/cli-backends/registry.ts` | Non-Claude, multi-agent |
| `src/delegation/cli-backends/pi.ts` | Pi backend (SPEC-0019) | `src/delegation/cli-backends/registry.ts` | Non-Claude, multi-agent |
| `src/delegation/cli-backends/claude.ts` | Claude Code backend (runtime cli) | `src/delegation/cli-backends/registry.ts` | Claude Code |
| `src/delegation/cli-backends/registry.ts`, `adapter.ts` | Backend registry for runtime cli | `src/delegation/run.ts`, `src/delegation/cli-select.ts` | Multi-agent, shared |
| `src/delegation/cli-spawn.ts`, `cli-gate.ts`, `cli-select.ts`, `cli-tools.ts`, `cli-behavior-file.ts` | Runtime cli: spawn, gate, selection (SPEC-0019) | `src/delegation/run.ts:93-101` | Multi-agent |
| `src/backends/known.ts`, `src/backends/detect.ts` | Candidate backends pi, agy, claude, codex, goose; detection | `src/doctor.ts`, `src/cli.ts` | Mixed: serves doctor and recommend |
| `src/models/ollama.ts` | Local models via ollama | `src/models/recommend.ts` | Non-Claude |
| `src/models/capacity.ts`, `src/models/context-window.ts`, `src/models/task-type.ts` | Memory capacity and context-window schema (`task_types`) | `src/models/recommend.ts`, `src/cli.ts` | Non-Claude / orchestration |
| `src/models/recommend.ts` | `recommend` command | `src/cli.ts`, `src/plan/assemble.ts` (import, grep only) | Mixed |
| `src/plan/*` (assemble, model, render, run, store) | `plan` command, SPEC-0016 orchestration | `src/cli.ts:537` | Multi-agent |
| `src/telemetry/*` | `report` and cli telemetry (SPEC-0020) | `src/cli.ts:410,424-445`, `src/delegation/run.ts:45-76` | Multi-agent |
| `src/agents/*` (profile, read, seed, diagnose) | Subagent profiles (SPEC-0015) | `src/setup/run.ts:126`, `src/doctor.ts:44` | Multi-agent (also maestro profile) |
| `src/delegation/brief.ts`, `src/delegation/behavior.ts`, `src/delegation/run.ts` (native path) | SPEC-0018 native briefing | `src/delegation/run.ts:36,88-135` | Multi-agent |
| `src/approval/*` | Approval gate, shared by setup and plan | `src/plan/run.ts:24`, `src/cli.ts` | Shared |
| `src/mcp/*` | MCP server with `setup` tool | `src/mcp/server.ts`, `src/mcp/tool.ts` | Not target-specific; a verificar whether the flow depends on it |

## Other observations (out of scope, not fixed)
- `PROJECT.md:10` says "Cinco comandos... e nada além disso", but the usage lists eight entries (`src/cli.ts:140-147`) and README.md:41-43 lists `plan` and `report`, which the PROJECT.md table (lines 12-19) omits.
- PROJECT.md:16, 18 and 149 say "sete hooks", while the paragraph "O `setup` liga os subsistemas" (around PROJECT.md:55) says "Cinco hooks canônicos". `resources/hooks/` has 8 files, including `skills-project*.md`.
- `README.md:24`, `docs/README.md:52` and `src/setup/readme.ts:28` say ADRs run "SPEC-0001 through SPEC-0019", while code and PROJECT.md cite SPEC-0020 to SPEC-0025.
- `.maestro/install.json` records `version: 2.1.34`, while `package.json` and `.version-checksum.json` say 2.1.36. This is a stale record, so the next `setup` will re-run.
- `doctor` treats an ABSENT subsystem as a non-zero exit (`src/doctor.ts:154`), which may or may not be intended.

## Commands run
- `git ls-files src tests scripts resources` → 326 tracked files in these trees
- `rg` over README.md, PROJECT.md, src (CLI command names, telemetry, SPEC-00(15–20), target/backend importers) → matches listed above
- `sed -n` over `src/cli.ts`, `src/doctor.ts`, `src/plan/run.ts`, `src/delegation/brief.ts`, `src/delegation/run.ts`, `src/setup/record.ts`, `src/agents/seed.ts`, `scripts/check-version-checksum.mjs`, several tests → read as cited
- `node -e` JSON.parse of `package.json`, `.version-checksum.json` and `.maestro/install.json` → version 2.1.36, checksum 0fcbb382…, install.json version 2.1.34
- `ls .maestro`, `ls resources/hooks`, `ls resources/agents/maestro`, `ls .claude/agents` → `.maestro` has no plans or telemetry dirs; 8 hook files; the maestro agent profile only
- `node dist/cli.js --help`, `node dist/cli.js plan --help`, `… report --help`, `… run --help` → usage printed, exit 0 (no plan, run or report executed)
- `stat` on `dist/cli.js` and `src/cli.ts` → dist (20:47) is newer than src (20:39)
- `command -v claude` and `readlink -f` → `/home/bcalmon/distrobox/dev-env/.local/bin/claude` → native package at `.nvm/.../@anthropic-ai/claude-code` (v2.1.337)
- `grep -a` over `bin/claude.exe` for frontmatter and field keywords → "tools" and "permissionMode" present; no frontmatter docs found
- `rg` over `tests/` and `scripts/` for SPEC-0013 and `check-version-checksum` → test files and gate references listed above

## Items to verify (a verificar)
- Whether `.claude/agents/&lt;name&gt;.md` accepts `model` aliases such as `inherit` and a `tools` field → `claude --help` or the official Claude Code docs for version 2.1.337 (binary not run, per brief)
- Whether the current source checksum equals the recorded `0fcbb382…` → `node scripts/check-version-checksum.mjs` in a non-writing copy, or a read-only hash (not run, per brief)
- Whether any test asserts that the real repository is left untouched (SPEC-0013 guard) → a full grep of `tests/` for `process.cwd` or `git status` assertions (not exhaustively searched)
- Whether `plan`, `run` and `report` work end to end → a run in a disposable project, which the brief forbids here
- Whether `src/mcp/*` is required by the setup flow → reading `src/mcp/server.ts` and its callers in full