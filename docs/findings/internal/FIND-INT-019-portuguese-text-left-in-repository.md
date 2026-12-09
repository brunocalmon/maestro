# FIND-INT-019 — Portuguese text left in a repository configured as `en_US`

| Field | Value |
| --- | --- |
| ID | FIND-INT-019 |
| Status | open, priority low, not blocking |
| Target | code comments, tests, CI workflow, `.gitignore`, `docs/findings/` |
| Evidence | Checked 2026-12-07: `git grep -l -P '(ção\|ções\|não\|você\|então)'` lists tracked files in `tests/` (28), `docs/findings/` (9), `docs/` (7), `src/` (5), the root (3), `.github/` (1) and `scripts/` (1). The pattern is a heuristic: it can miss files, and a match can be a deliberate quote or fixture. `.maestro/config.yaml` has `language.default: en_US`. The human said on 2026-12-07 that Portuguese was a limitation of a tool already removed. |
| Local mitigation | None. |
| Definitive fix | Translate in its own change. Delegation records and quotes of the human stay as written. |
| New ticket? | The human decides. |
| Before/after merge | Not tied to a Phase 3 merge. |

Also seen by delegation 040: `src/agents/read.ts:37` prints `arquivo de configuração ausente` in `doctor` output.
