# FIND-INT-009 — No single ADR numbering rule yet

| Field | Value |
| --- | --- |
| ID | FIND-INT-009 |
| Status | open (observed in Phase 0 item 3; not decided) |
| Target | `docs/CLAUDE-KIT-001/adr/000-index.md:11,27`, `docs/agents/domain.md:9`, `src/extensions/router.ts:2` |
| Evidence | Checked 2026-12-07 on `b5a33bb`. The original mismatch (docs listing `SPEC-0001` to `SPEC-0019`, code citing `SPEC-0025`) no longer exists: `specs/` was removed in `0367690`, `src/setup/readme.ts` in `7e8d821`, the spec tags in the code in `c707423`, and `README.md` and `docs/README.md` no longer state a range. What remains: `docs/CLAUDE-KIT-001/adr/000-index.md:11` names ADR files `NNNN-<slug>.md`, with `NNNN` the spec decision number (files `0010` to `0018`; `0018` is a process decision, not a spec D-number, `:23`). `000-index.md:27` says the mapping is copied to `docs/adr/README.md` in Phase 3. `docs/agents/domain.md:9` points readers to `docs/adr/`, which does not exist yet. `src/extensions/router.ts:2` cites an "ADR 001" for which no file is tracked in the working tree. |
| Local mitigation | None. |
| Definitive fix | Not decided. The ADR numbering rule for `docs/adr/` must be decided. |
| New ticket? | No. Handled inside CLAUDE-KIT-001 (Phase 3). |
| Before/after merge | Before Phase 3 creates `docs/adr/`. |
