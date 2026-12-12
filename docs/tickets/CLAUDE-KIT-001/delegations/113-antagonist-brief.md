## Role

antagonist (read only)

## Task

Try to break the work of steps 109 to 112 (phase 8c, records flow): `git diff 234c2e1..HEAD`. Judge it against the acceptance criteria of `delegations/109-executor-brief.md` to `112-executor-brief.md`, the scope of phase 8c in `NEXT-SESSION.md`, and `docs/adr/0028-docs-wiki-structure.md`. The executor results (`delegations/109` to `112`) are claims, not evidence.

## Look at these in particular

- A mode-only change on a moved markdown file is accepted when `docs migrate` resumes.
- `docs migrate` resume may print a misleading `WARN M6` for links already rewritten.
- `docs new` and `docs status` against the ADR 0028 wording and its producer table.
- `ticket check` L2, L3, K1, K2, K3 and `stop-logbook` (blocks once, never loops): false warnings, false OKs, projects without the files.
- The alias: an e-mail must never reach `user.yaml` or a document; an existing file is never overwritten; no hang without a terminal. The prompt has no end-to-end test.
- `setup` without target evidence: exit 1 and nothing written, on every caller (CLI, MCP, `doctor`, `task`).
- Agent text refresh: any path where a file the person edited is overwritten; a second `setup` changes nothing.
- Skill name clash: the person's folder stays untouched; the approval plan shows `--skill *` while the command lists fewer names. Say whether that is acceptable.
- The history test of `src/agents/delivered.ts` is skipped on a shallow clone, so CI does not run it. Say how much that matters.
- `docs/workflow/compatibility.md`: claims that the code does not support.

## Constraints

- Change no file in the worktree. Do not commit, push, or run `maestro setup` on this repository.
- Probes only in temporary repositories under the directory printed by `node dist/cli.js task tmp new --branch feat/CLAUDE-KIT-001` (its last line); never `mktemp -d`.
- `dist/` is built from HEAD (`npm run verify` passed: 2055 tests). Do not re-run it; run single test files with `npx vitest run <file>` if needed.
- No mention of an AI anywhere. Outward actions allowed: none.
- If you reach about two thirds of your context, stop and report what was and was not checked.

## Expected output

Verdict (APPROVED or CHANGES_REQUIRED), then each finding with severity (FAIL or WARN), file and line, how you reproduced it, and whether you ran it or only read it. List what you did not check.
