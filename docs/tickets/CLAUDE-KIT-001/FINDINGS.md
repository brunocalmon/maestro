---
ticket: CLAUDE-KIT-001
mode: full
status: IMPLEMENTING
updated: 2026-12-08
---

# Findings — CLAUDE-KIT-001

Out-of-scope issues found while working on this ticket. Each finding is also
recorded as a file in `docs/findings/internal/`, following its format.

| ID | Title | Status | Found in |
| --- | --- | --- | --- |
| FIND-INT-006 | Baseline `npm run verify` fails on 2 AC-007 tests of the README homepage | fixed 2026-12-06 by removal (commit `7e8d821`): generator and tests deleted; archived in `docs/findings/archived/` | Phase 0 baseline |
| FIND-INT-007 | No documented branch naming convention in the repository | fixed (2026-12-07): convention `feat/<ticket-id>` documented in `docs/workflow/spec.md` §5.1 (Q11) | Phase 0 item 1 |
| FIND-INT-008 | `PROJECT.md` counts 5 commands and 7 hooks; the code has 8 commands and 8 hook files | fixed by removal 2026-12-06 (`PROJECT.md` deleted, commit `7e8d821`); archived. Counts recheck in Phases 1 and 8 | Phase 0 item 3 |
| FIND-INT-009 | No single ADR numbering rule yet | fixed 2026-12-07 (delegation 029, version 2.1.49); archived | Phase 0 item 3 |
| FIND-INT-010 | `.maestro/install.json` records 2.1.34; `package.json` is 2.1.36 | open, filed; not fixed. Handled in Phase 4.4 | Phase 0 item 3 |
| FIND-INT-011 | Question: why `doctor` exits non-zero for an ABSENT subsystem | closed 2026-12-07: the human keeps the current behaviour; archived | Phase 0 item 3 |
| FIND-INT-012 | The briefing code that Q6 meant to keep was removed in category F | closed 2026-12-07: removal accepted, Q6 corrected; archived | Phase 2 start |
| FIND-INT-013 | Docs and findings still describe what Phase 1 removed | fixed 2026-12-07 (`98d33f1`, `e00c032`); archived | Phase 2 start |
| FIND-INT-014 | Seven Phase 1 delegation results were never saved (012, 015–020) | **priority low**, not blocking; the human decides whether to reconstruct. Carried over from phase verification | Phase 2 start |
| FIND-INT-015 | `.gitignore` repeats blocks and still cites `SPEC-0005` | **priority low**, not blocking | Phase 2 review |
| FIND-INT-016 | Phase-transition mechanics (worktree teardown/creation, standard start command) must ship as part of Phase 4's `setup`-delivered rules block, not stay hand-written only in this ticket's `METHODOLOGY.md` | fixed 2026-12-07 (delegation 033); archived | Phase 3 start, mentor discussion outside this session |
| FIND-INT-017 | Worktree creation for a new phase must verify local `main` matches `origin/main` exactly (0 ahead/behind) first, fast-forwarding if not; a stale `main` can silently base a new worktree on an outdated merge | fixed as an instruction 2026-12-07 (delegations 032, 033); archived | Phase 3 start, mentor discussion outside this session |
| FIND-INT-018 | The Wayfinder status block and the next-session kickoff prompt must be something the tool itself always surfaces (e.g. a `wayfinder`/`ticket status` output), not something that depends on an external orchestrating chat to remember to produce | fixed 2026-12-09, accepted by the human at the Phase 7 gate; archived in `docs/findings/archived/` | Phase 3 start, mentor discussion outside this session |
| FIND-INT-019 | Portuguese text left in a repository configured as `en_US` | **priority low**, not blocking | Phase 3, Q8 |
| FIND-INT-020 | Shipped agent behavior still offers an external CLI route and ad-hoc agents | fixed for new projects 2026-12-07 (delegation 033); archived | Phase 3, delegation 023 |
| FIND-INT-021 | `protect-authorship` cites a `commit-msg` git hook that does not exist | open; the human decides: correct the text or ship the hook | Phase 3, delegation 023 |
| FIND-INT-022 | The Phase 1 inventory file required by its acceptance criteria was never committed | **priority low**, not blocking. Carried over from phase verification | Phase 3, delegation 023 |
| FIND-INT-023 | The bootstrap `maestro.md` is tracked, with no recorded decision to commit it early | closed 2026-12-07: the file stays tracked (Q18); archived | Phase 3, delegation 023 |
| FIND-INT-024 | `guard-secrets` allows common ways to print a secret | fixed 2026-12-08 (055, 2.1.69), gaps stated in the matrix; archived | Phase 3, delegation 024 |
| FIND-INT-025 | A repeated `setup` drops fields from `.maestro/install.json` | fixed 2026-12-07 (delegation 031); archived | Phase 4, delegation 030 |
| FIND-INT-026 | The config backfill throws on an empty or scalar block | fixed 2026-12-07 (delegation 043, 2.1.61); archived | Phase 4, delegation 031 |
| FIND-INT-027 | `setup` rewrites the bundled skill on every run | **priority low**, not blocking | Phase 4, delegation 032 |
| FIND-INT-028 | The maestro agent lists no `Skill` tool | closed, fixed in 2.1.60 (`docs/findings/archived/`) | Phase 4, delegations 035, 036, 041 |
| FIND-INT-029 | `setup` rewrites `install.json` on every run | **priority low**, not blocking | Phase 4, delegation 039 |
| FIND-INT-030 | The test suite leaves temporary projects behind and can fill `/tmp` | fixed 2026-12-07 (delegation 042); archived | Phase 4, delegation 041 |
| FIND-INT-031 | `setup` and `doctor` still carry migrations of older installs | fixed 2026-12-08 (053, 2.1.68); archived | Phase 5, Q24 |
| FIND-INT-032 | `context_budget` and `reasoning_effort` are never read | **priority low**, not blocking | Phase 5, Q24 |
| FIND-INT-033 | `setup` and `doctor` throw on a malformed config file | fixed 2026-12-08 (048, 049, 051, 2.1.67); a read-only file is FIND-INT-039; archived | Phase 5, delegation 043 |
| FIND-INT-034 | Enforcement matrix rows still say the Phase 4 kit is not delivered | **priority low**, not blocking | Phase 5, delegation 046 |
| FIND-INT-035 | Projects already set up keep the old agent texts | fixed 2026-12-12 (phase 8c): `setup` refreshes a never-edited seeded file to the delivered text (`src/agents/seed.ts`, `tests/agents-seed-refresh.test.ts`); edited files are kept | Phase 5, delegation 046 |
| FIND-INT-036 | Some wrong-typed agent values are ignored without a warning | **priority low**, not blocking | Phase 5, delegation 049 |
| FIND-INT-037 | Parallel `setup` runs on one project can crash | **priority low**, accepted (Q29) | Phase 5, review 050 |
| FIND-INT-038 | Some odd `workflow` values are accepted | fixed 2026-12-08 (055, 2.1.69); archived | Phase 5, review 050 |
| FIND-INT-039 | A read-only config with missing keys makes `setup` throw | **priority low**, not blocking | Phase 5, delegation 051 |
| FIND-INT-040 | A bare `*` in the maestro tools is not narrowed | **priority low**, not blocking | Phase 5, delegation 051 |
| FIND-INT-041 | Unused imports in `src/setup/run.ts` | **priority low**, not blocking | Phase 5, delegation 051 |
| FIND-INT-042 | A `settings.json` holding `null` makes `setup` throw | **priority low**, not blocking | Phase 6, delegation 053 |
| FIND-INT-043 | A `commands[]` list is cut at the first `]` | fixed 2026-12-08 (057, 2.1.71); archived | Phase 6, delegation 055 |
| FIND-INT-044 | Configured projects keep the old hooks-fallback block | **priority low**, not blocking | Phase 6, delegation 056 |
| FIND-INT-045 | The workflow hooks start node even with the workflow off | **priority low**, not blocking | Phase 6, delegation 056 |
| FIND-INT-046 | `guard-ticket-branch` refuses edits during a rebase | fixed 2026-12-08 (058, 2.1.72); archived | Phase 6, review 056 |
| FIND-INT-047 | A list of command objects reaches the guards with its last command only | fixed 2026-12-08 (059, 2.1.73); archived | Phase 6, delegation 057 |
| FIND-INT-048 | A here-document in a batch hides the later commands from `guard-secrets` | fixed 2026-12-08 (059, 2.1.73); archived | Phase 6, delegation 057 |
| FIND-INT-049 | The shell guards may be inert with the macOS `sed` | open, not verified, for later (Q36) | Phase 6, delegation 057 |
| FIND-INT-050 | `guard-destructive` misses a destructive command on a second line | fixed (062, 2.1.75), archived | Phase 6, delegation 059 |
| FIND-INT-051 | `ticket-init` can create a worktree before the maestro kit (`.claude/`, `.maestro/`, `AGENTS.md`/`CLAUDE.md`) is committed on the default branch; a `git worktree` does not carry uncommitted files, so hooks/skills silently never fire in the new worktree | closed 2026-12-09, already fixed in 2.1.57 (Q48) | Phase 6, external test outside this session (Interview project) |
| FIND-INT-052 | No hook or check stops a `git push` when `workflow.mode: local`; RF-01 already implies "the human merges the branch" in local mode, but nothing enforces no-push today. Reinforces the open `guard-pr-draft` decision on what counts as approved without a remote PR | fixed 2026-12-09 (069, 2.1.80) | Phase 6, external test outside this session (Interview project) |
| FIND-INT-053 | RF-28 (approved plan before any delegation) is scoped as `check` only, never `hook` — feasibility of a blocking hook here was never verified, unlike `guard-fresh-session` (delegation 054). Before Phase 6 closes, verify feasibility the same way (L10-style); if feasible, deliver as hook, if not, keep `check` and say so explicitly rather than leave it assumed | fixed 2026-12-09 (072, 2.1.83), live check 2026-12-09: refused in a real session (Task call matched by the `Agent` matcher); archived | Phase 6, external test outside this session (Interview project) |
| FIND-INT-054 | Moving the session's working directory mid-session needs a directory-change tool, not a shell `cd`: a plain `cd` changes relative paths but not which directory's `.claude/settings.json` the session loads from, so hooks/skills installed after silently never fire. Undocumented; not a hook, a `how-to/` runbook gap | fixed 2026-12-09 (070, 071, 2.1.82) | Phase 6, external test outside this session (Interview project) |
| FIND-INT-055 | `guard-secrets` refuses quoted text read as an environment dump | fixed 2026-12-09 (065, 066, 2.1.78) | Phase 6, delegation 061 |
| FIND-INT-056 | `guard-destructive` misses a prefixed destructive command | fixed 2026-12-09 (065, 066, 2.1.78) | Phase 6, delegation 062 |
| FIND-INT-057 | A hook's `ask` decision refuses instead of asking | fixed 2026-12-09 (068, 2.1.79); live check 2026-12-09 in `claude -p`: asked, no person to answer, so denied; the on-screen prompt of an interactive session not yet seen | Phase 6, maestro |
| FIND-INT-058 | A batch of commands is not judged when `awk` fails | fixed 2026-12-09 (078, 2.1.86); archived | Phase 6, maestro |
| FIND-INT-059 | Added context with a tab or control character can produce invalid JSON | open, scope not decided | Phase 6, delegation 068 |
| FIND-INT-060 | Tool input can override event fields read by `_hook_str` | open, scope not decided | Phase 6, delegation 068 |
| FIND-INT-061 | After `/cd`, maestro hooks still run from the start directory | open, scope not decided | Phase 6, delegation 070 review |
| FIND-INT-062 | The `docs/` root does not define the wiki structure (`findings/` outside `docs/`, a ticket and loose folders at its root); the structure must come from the tool and its guards, not from manual moves | fixed, accepted by the human at the Phase 8 gate on 2026-12-12 (ADR 0028) | Phase 6, human |
| FIND-INT-063 | Nothing tells an agent, or checks, what may live outside the repository: briefings send logs and clones to `mktemp -d` and drafts and probes ended in `/tmp` and the session scratchpad; working agreement 15 covers it by hand only; promoted to a product rule by the human 2026-12-09 (ADR 0026), fixed 2026-12-09 (Phase 8): `maestro ticket check` step O1 reports a record that cites /tmp, the scratchpad, `mktemp` or `~/` as WARN (it exempts prohibitions and instructions, a bare `mktemp -d` and `~/.` configuration paths; tuned 2026-12-09) (human chose "rule in ticket check"); briefing text, skills, behavior and router carry the rule | fixed, accepted by the human at the Phase 8 gate on 2026-12-12 | Phase 6, human |
| FIND-INT-064 | The task life cycle (open from a healthy `main`, close back to a healthy `main`, defects on `main` recorded) is manual and was run in the wrong order; it must be a deterministic step of the tool with rigid diagrams in the docs | fixed 2026-12-09, accepted by the human at the Phase 7 gate; archived in `docs/findings/archived/` | Phase 7 start, human |
| FIND-INT-065 | Temporary files created by the cycle (review clones, probes) have no owner and no deterministic cleanup; the agent cannot remove them because `guard-destructive` stops any `rm -rf` | fixed 2026-12-09, accepted by the human at the Phase 7 gate; archived in `docs/findings/archived/` | Phase 7, human |
| FIND-INT-066 | A ticket created before `maestro ticket` (CLAUDE-KIT-001 itself) cannot adopt the tool: `progress set` needs `PROGRESS.yaml`, `init` refuses an existing folder; found by dogfooding on 2026-12-09 | fixed 2026-12-09, accepted by the human at the Phase 7 gate; archived in `docs/findings/archived/` | Phase 7, dogfooding |
| FIND-INT-067 | A `workflow.ticket.pattern` that matches blank text (such as `.+`) is rejected by the config validation and silently replaced by the default pattern, with no message | open, scope not decided | Phase 7, antagonist 096b result |
| FIND-INT-068 | The maestro does not anticipate or recover from `task close` refusing an ignored path (typically `node_modules`) and leaves no trace; extends archived FIND-INT-064 without reopening it; text in `behavior.md`, the `ticket-verify` skill and the router rules block: list ignored paths before `close`, name only disposable ones, on refusal read the printed command and retry, always one LOGBOOK line, never work around by hand | fixed, accepted by the human at the Phase 8 gate on 2026-12-12 | Phase 8, human |
| FIND-INT-069 | Five wiki kinds (`prds`, `rfcs`, `brainstorms`, `discussions`, `issues`) have no producer and nothing requires them; ADR 0028 created the folders without producers | open, priority high; planned fix in phase 8c, before ADR 0028 is accepted | Phase 8c, human |
| FIND-INT-070 | `.maestro/config.yaml` is created once and never maintained or read by hooks | open, priority high; ticket 2 | Phase 8c, human |
| FIND-INT-071 | Agent definitions have no single source of truth; this repository's generated maestro carries the old text; no executor or antagonist is generated here (raises FIND-INT-035) | open, priority high; the text refresh in phase 8c, the redesign in ticket 2 | Phase 8c, human |
| FIND-INT-072 | Subagent tools, skills and limits are not declared in a visible place; `capability.skills` and `mcp_servers` are not applied | open, priority medium; ticket 2 | Phase 8c, human |
| FIND-INT-073 | Skills: one source, no override, a name clash aborts the whole set | open, priority medium; ticket 2 | Phase 8c, human |
| FIND-INT-074 | Nothing guides the user or the maestro to the right skill for the request and the stage | open, priority medium; ticket 2 | Phase 8c, human |
| FIND-INT-075 | `maestro setup` outside Claude Code does nothing and exits 0 | fixed 2026-12-12 (phase 8c): `setup` without `.claude/` exits 1 and names `--target claude-code`; matrix in `docs/workflow/compatibility.md` | Phase 8c, human |
| FIND-INT-076 | No ticket close with consolidation, no reconcile for a first install, no owner or alias | open, priority high; ticket 2, first manual consolidation before ticket 1 closes | Phase 8c, human |
| FIND-INT-077 | `setup` is never reapplied after a new version and this repository does not use the kit it ships (8 of 17 hooks, no workflow block, install recorded as 2.1.34) | open, priority high; repaired here on 2026-12-12, the checks in ticket 2 and a gate rule in the Phase 8 gate | Phase 8c, human |
| FIND-INT-078 | maestro state is versioned against its own config (quarantine, install.json), no final newline in `approved-commands.json`, empty code graph, shared exclude | open, priority low; ticket 2 | Phase 8c, maestro |
| FIND-INT-079 | A resumed `docs migrate` warns about links that are already rewritten | open, priority low; ticket 2 | Phase 8c, review 113 (F6) |
| FIND-INT-080 | Leftovers of the records and origin rules (append after an undated section, K3 root links, K2 URL, `spec.md` row) | open, priority low; ticket 2 | Phase 8c, executor 116 |
| FIND-INT-081 | A clone or worktree has no `skills-lock.json`, so `setup` disowns the installed skills | open, priority high | Phase 8 gate, maestro |
| FIND-INT-082 | Versioned hook scripts hold the absolute path of the CLI that ran `setup` | open, priority high | Phase 8 gate, maestro |
| FIND-INT-083 | The operating guide and the section "How the Maestro delegates" were not found | fixed by step 117; Phase 8 gate passed 2026-12-12 | Phase 8 gate, maestro |
| FIND-INT-084 | A normal install needs `skills` on PATH for `doctor`, and `chmod +x` | fixed by step 118 (2.1.113) | Phase 8 gate, executor |
| FIND-INT-085 | `ticket init --adopt` does not create `LOGBOOK.md` | open, priority low; ticket 2 | Phase 8 gate, executor |
| FIND-INT-086 | `doctor` does not run the ticket check (global criterion 9) | fixed, merged in PR 13 | Phase 8 gate, executor |
| FIND-INT-087 | A hoisted `skills` package would be reported missing by `setup` and `doctor` | open, priority low; not reproduced | Step 118, executor |
| FIND-INT-088 | Gaps of the `D1` step and of the ticket check in `doctor` | open, priority low; ticket 2 | Review 120 (F5, F6), executor 122 |
| FIND-INT-089 | Skill, router and help texts omit part of what `ticket check` checks | open, priority low; ticket 2; sources corrected by step 124, installed copies wait for `setup` | Review 120 (F7), executor 122 |
| FIND-INT-090 | CI coverage step: fork pull request, suite run twice, no report on failure | open, priority low; ticket 2 | Review 120 (F8), executor 122 |
| FIND-INT-091 | `ticket check` lacks most of the 14 checks of criterion 9 | fixed, merged in PR 13 | Human decision 2026-12-12, original prompt |
| FIND-INT-092 | A second `setup` rewrites `.maestro/install.json` (timestamps and run id) | open, priority low; ticket 2 | Phase 9 end-to-end runs |
| FIND-INT-093 | `setup` never refreshes a workflow skill, even one nobody edited | open, priority high | Post-merge check, maestro |

The files of the open rows above are in `docs/findings/internal/`; fixed ones are in `docs/findings/archived/`. Language: the finding files are in English (`en_US`); FIND-INT-006 and FIND-INT-007 were translated before round 3, by the human's decision.

## Antagonist skipped under the working agreement

Marker for each deliverable where the antagonist was not invoked, under the working agreement of 2026-12-07 (`METHODOLOGY.md`, rule 8). Not a bug list; it records the validation that was skipped, so the human can ask for it later.

| Deliverable | Commit | Scope | Verification used instead |
| --- | --- | --- | --- |
| Phase 1 category A (plan, run, report removed) | `8878589` | `src/cli.ts`, `src/plan/`, plan/run/report tests | executor 013 result; maestro review; `npm run verify`; CI |
| Dangling tags in hook resources (delegation 012) | `fa05eb5` | five `resources/hooks/*.md` files | executor 012; maestro review; `npm run verify` |
| CI fix for the maestro-layer test (delegation 014) | `99e6cd8` | `tests/doctor-maestro-layer.test.ts` | executor 014; maestro review; CI run 47711001126 green |
| Phase 1 category F (delegation 015) | `551626d` | `src/delegation/**`, `src/plan/model.ts`, delegation tests | executor 015; maestro review; `npm run verify`; CI |
| Phase 1 category B (delegation 016) | `39c54eb` | `src/telemetry/record.ts`, `store.ts`, `render.ts` and their tests | executor 016; maestro review; `npm run verify`; CI |
| Phase 1 category D (delegation 017) | `6e37c91` | `src/models/`, `recommend` command and tests | executor 017; maestro review; `npm run verify`; CI |
| Phase 1 category C1 (delegation 018) | `ac89d74` | `src/backends/`, doctor backend layer, `cli_backend` | executor 018; maestro review; `npm run verify`; CI |
| Phase 1 category C2 (delegation 019) | `33858f1` | antigravity target, setup/doctor/mcp antigravity code and tests | executor 019; maestro review (one Claude assertion restored); `npm run verify`; CI |
| Phase 1 category E (delegation 020) | `b9fe1e3` | `task_types` config in schema, `read.ts`, `.maestro/config.yaml`, its test | executor 020; maestro review; `npm run verify`; CI |
| Phase 2 docs reconciliation (delegation 021) | `98d33f1` | `README.md`, `docs/findings/`, `.gitignore` | executor 021; maestro review of the diff and cited references; `npm run verify` |
| Phase 4 router comment and version bump (delegation 029) | this commit | `src/extensions/router.ts`, version files | executor 029; maestro review of the diff; `npm run verify` |
| Phase 4 templates and runbooks (delegation 030) | the commit after 029 | `src/setup/`, `src/doctor/`, `resources/templates/`, `resources/how-to/` | executor 030; maestro review of the code and five of the 16 files; `npm run verify`. The text of the files is added to review 034 |
| Phase 4 agent registration and projection (delegation 031) | the commit after 030 | `src/agents/`, `src/config/`, `src/setup/`, `src/doctor/`, `resources/agents/` | executor 031; maestro review of the code and agent texts; `npm run verify`. Live enforcement of the tool restrictions is not verified. The agent texts are added to review 034 |
| Phase 4 workflow skills (delegation 032) | the commit after 031 | `resources/skills/` (five skills), `src/setup/templates.ts` | executor 032; maestro review of the code, `ticket-init` and the workflow rules; `npm run verify`. The skill texts are added to review 034 |
| Phase 4 rules block and maestro texts (delegation 033) | the commit after 032 | `src/extensions/`, `src/setup/layout.ts`, `resources/agents/maestro/`, ADR index template | executor 033; maestro review of the diff against rule 13; `npm run verify`. The texts are added to review 034 |
| Phase 4 two wording fixes (delegation 034) | the commit after 033 | executor `behavior.md`, `ticket-verify` | executor 034; `npm run verify` re-run by maestro |
| Phase 4 round 2 fixes (delegation 038) | this commit | kit texts, `router.ts`, enforcement matrix | executor 038; maestro diff review; `npm run verify`; 2-round budget used |
| `doctor` writes nothing (delegation 040) | this commit | `src/doctor/subsystems.ts` and its test | executor 040, test-first; maestro review; `npm run verify` |
| `Skill` tool for the maestro (delegation 041) | this commit | `src/config/schema.ts`, its test, spec | executor 041; live session check; `npm run verify` |
| Per-run temporary directory (delegation 042) | this commit | `tests/global-setup.ts`, `vitest.config.ts` | executor 042; maestro review of the diff; `npm run verify`; no new `/tmp` entry |
| Invalid config blocks (delegation 043) | this commit | `src/config/`, `src/setup/run.ts`, `src/doctor/maestro.ts`, `src/agents/read.ts` | executor 043, test-first; maestro review of the source diff; `npm run verify` |
| Phase 5 round 2 fixes (delegation 051, Q29) | this commit | `src/config/`, `src/agents/`, `src/setup/layout.ts`, ADR 0021, spec, matrix | executor 051, test-first; maestro review of the diff; `npm run verify`; 2-round budget used |
| Phase 5 link and stale-note check (delegation 052) | this commit | ADR 0015, ADR 0019 | executor 052; maestro review and wording correction; `npm run verify` |

## Out-of-Scope Bug Findings

Fields: type, evidence, new ticket needed?, before/after merge.

### FOLLOW-UP — Phase 7 (moved from Phase 4, Q21): structured progress index (PROGRESS.yaml)

- **Type:** FOLLOW-UP
- **Order:** Post-merge follow-up (Phase 4)
- **Found in:** mentor discussion 2026-12-07 (outside session)
- **Problem:** the visual progress roadmap (phases × categories, done / in-progress / pending) is built by re-reading the prose of LOGBOOK.md, AUDIT.md and OVERVIEW.md and inferring state. That costs tokens on every render and a wrong inference gives a wrong chart.
- **Requirement:** a small structured, disposable progress index per ticket, for example `docs/<ticket>/PROGRESS.yaml` with `{phase, category, status}` entries. It is updated as a cheap side effect whenever a LOGBOOK.md entry is written (one extra line, not a new delegation). Any visual or status rendering is a pure function over that file and is never consulted for decisions.
- **Hard constraint:** the file is a cache, never a second source of truth. LOGBOOK.md stays authoritative. The same quarantine and drift pattern planned for `.claude/agents/*` (D15: doctor checksum with WARN) applies: if PROGRESS.yaml disagrees with what LOGBOOK.md says, doctor reports WARN, LOGBOOK wins, and nothing is hidden.
- **New ticket needed?** no, a Phase 4 item.
- **Status:** fixed 2026-12-09 (`maestro ticket progress set|check`, ADR 0027, `src/ticket/`, tests `tests/ticket-*.test.ts`), accepted by the human at the Phase 7 gate. The cache is checked against the LOGBOOK by `maestro ticket check` (L1).
- **Before/after merge:** after merge (follow-up for Phase 4).
