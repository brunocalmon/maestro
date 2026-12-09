# FIND-INT-013 — Docs and findings still describe what Phase 1 removed

| Field | Value |
| --- | --- |
| ID | FIND-INT-013 |
| Status | fixed 2026-12-07 in CLAUDE-KIT-001 Phase 2: items (a) to (f) in `98d33f1`, item (g) in `e00c032` |
| Target | `README.md`, `docs/findings/`, `.gitignore`, `docs/tickets/CLAUDE-KIT-001/` |
| Evidence | Checked 2026-12-07 on `b41ecae`. (a) `README.md`, section "Status", says the previous multi-agent commands and modules are still in the code; `maestro --help` lists only `version`, `doctor`, `setup`, `extension`. (b) `FIND-INT-005` is open about the `antigravity` target, removed in `33858f1`. (c) `FIND-EXT-001` targets `.claude/skills/framework-documentator`, which does not exist. (d) `FIND-INT-009` cites `src/setup/readme.ts` and README lines that no longer exist; `FIND-INT-011` cites `SPEC-0025`, whose file and code tag are gone. (e) `docs/findings/README.md` names "spec do maestro" as a form of definitive fix. (f) `.gitignore` has `/specs.md` three times (lines 21, 54, 81). (g) `OVERVIEW.md` "Working branch" names the Phase 1 branch and worktree; `METHODOLOGY.md` "Records and numbering" says the Wiki is not committed yet. |
| Local mitigation | None. |
| Definitive fix | Update or archive each item. Done in the redefined Phase 2, approved by the human. |
| New ticket? | No. Handled inside CLAUDE-KIT-001. |
| Before/after merge | Not blocking. Before Phase 3, which writes new docs on top of these. |
