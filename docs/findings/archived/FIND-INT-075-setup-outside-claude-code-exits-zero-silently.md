# FIND-INT-075 — `maestro setup` outside Claude Code does nothing and exits 0

| Field | Value |
| --- | --- |
| ID | FIND-INT-075 |
| Status | fixed 2026-12-12 (phase 8c): `setup` without `.claude/` exits 1 and names `--target claude-code`; matrix in `docs/workflow/compatibility.md` |
| Target | `src/setup/run.ts:259-267`, `src/targets/registry.ts`, the enforcement matrix (RNF-01) |
| Evidence | 2026-12-12: with no `.claude/` evidence and no explicit target, `runSetup` returns `target claude-code ignored: …` with exit 0 and writes nothing; `--target codex` is refused as unknown. The CLI commands are portable, but hooks, subagents and enforcement exist only for Claude Code, and no document says so. RNF-01 is `none / not covered`. |
| Local mitigation | None. |
| Definitive fix | Exit 1 with a message that names `--target claude-code` and what is portable; a compatibility matrix in `docs/workflow/`. A `generic` target stays reserved and is not built (human decision 2026-12-12). |
| New ticket? | No: the message in phase 8c; the matrix text in 8c as docs. |
| Before/after merge | Before the Phase 8 gate. |
