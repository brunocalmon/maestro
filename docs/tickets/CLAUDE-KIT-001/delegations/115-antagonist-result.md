# 115 — antagonist result on the corrections of step 114

Verdict: **CHANGES_REQUIRED**. 2 FAIL, 4 WARN. The main case of F1 holds.

| ID | Severity | Finding | How |
| --- | --- | --- | --- |
| A1 | FAIL | `Records:` lines of an entry accumulate (`src/ticket/records.ts`), so adding a line, as both messages ask, never clears an invalid or moved path; only editing an append-only entry or writing a new one does. | ran |
| A2 | FAIL | The installer's `--list` runs before approval on every configured project, not only on a clash: `maestro-extension-creator`, delivered by `setup`, is not in the lock (`src/setup/run.ts`). Offline, the skills command drops out of the plan without saying so. | ran |
| A3 | WARN | An index link written from the repository root (`/docs/adr/…`, `docs/adr/…`) is ignored, giving a false OK. | ran |
| A4 | WARN | An origin link `/docs/rfcs/…` is now a false warning; that URLs do not count is not documented. | ran |
| A5 | WARN | `Records:` with a Markdown link or `path#anchor` is refused. | read |
| A6 | WARN | `docs/workflow/enforcement-matrix.md` does not describe the `Records:` rule of `stop-logbook`. | read |

No defect found in F5, F8, F9.

Not checked: the real skills installer, F5 by probe, F8 on CI, the full test diffs.
