# FIND-INT-021 — `protect-authorship` cites a `commit-msg` git hook that does not exist

| Field | Value |
| --- | --- |
| ID | FIND-INT-021 |
| Status | open |
| Target | `resources/hooks/protect-authorship.md` |
| Evidence | Checked 2026-12-07: lines 6 and 16 say a `commit-msg` git hook strips the trailers. `scripts/git-hooks/` holds only `pre-push`, and `git grep commit-msg -- src scripts` finds nothing. The script also acts only when the command string holds the literal `git commit` and the trailer, and matches a fixed list of names: a message from a file (`-F`) or an editor, `git -C <dir> commit` and unlisted AI names pass (delegation 026). It can also block a human trailer, when a listed name follows before the next quote or the address contains `noreply@`, against its own `self_check` (delegation 027). |
| Local mitigation | None. |
| Definitive fix | Correct the text, or ship the git hook. The human decides which. |
| New ticket? | No. Phase 6 (enforcement hooks), unless the human wants it earlier. |
| Before/after merge | Not tied to the Phase 3 merge. |
