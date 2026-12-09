# FIND-INT-008 — PROJECT.md counts commands and hooks differently from the code

| Field | Value |
| --- | --- |
| ID | FIND-INT-008 |
| Status | fixed by removal (2026-12-06, commit `7e8d821`: `PROJECT.md` is deleted; the wrong counts left with it). The counts must be checked again in the Wiki and in the Phase 1 command removal |
| Target | `PROJECT.md` (removed), `src/cli.ts` (`USAGE_TOP`, lines 138–148), `resources/hooks/` |
| Evidence | `PROJECT.md:10` says "Cinco comandos" (five commands). `PROJECT.md:16` and `:149` say "sete hooks" (seven hooks). Code: `USAGE_TOP` lists 8 commands (`version`, `doctor`, `setup`, `recommend`, `plan`, `run`, `report`, `extension`), checked by `sed -n 136,150p src/cli.ts`. `resources/hooks/` has 8 files (`ls`), all `.md`, including `protect-authorship.md`. |
| Local mitigation | None. Not fixed. |
| Definitive fix | Not decided. The counts depend on the Claude-only cleanup (Phase 1, which removes `plan`, `run`, `report`, Q6) and on the docs update (Phase 8). |
| New ticket? | No. Handled inside CLAUDE-KIT-001 (Phases 1 and 8). |
| Before/after merge | Phase 1 removes commands, so the counts must be recalculated after it. |
