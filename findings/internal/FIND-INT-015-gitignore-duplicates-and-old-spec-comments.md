# FIND-INT-015 — `.gitignore` repeats blocks and still cites `SPEC-0005`

| Field | Value |
| --- | --- |
| ID | FIND-INT-015 |
| Status | open (not fixed) |
| Target | `.gitignore` |
| Evidence | Checked 2026-12-07 on `98d33f1`. Several patterns appear more than once, for example `.env`, `.env.*`, `/skills-lock.json` and `.obsidian/`. The comments at lines 42 and 92 cite `SPEC-0005`, which no longer exists. |
| Local mitigation | None needed: repeated patterns do not change what git ignores. |
| Definitive fix | Remove the repeated blocks and reword the two comments. Outside the approved Phase 2 list, which covered only the `/specs.md` entries. |
| New ticket? | No. |
| Before/after merge | Not blocking. Low priority. |
