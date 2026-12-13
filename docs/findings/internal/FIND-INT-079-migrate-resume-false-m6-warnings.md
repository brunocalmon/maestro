# FIND-INT-079 — a resumed `docs migrate` warns about links that are already rewritten

| Field | Value |
| --- | --- |
| ID | FIND-INT-079 |
| Status | open, priority low |
| Target | `src/docs/migrate.ts` (`rewriteOne`, the relative link pass) |
| Evidence | 2026-12-12, review 113 of phase 8c (F6), reproduced with the built CLI. In a git repository with `docs/adr/0001-x.md`, `docs/ABC-1/INDEX.md` linking `../adr/0001-x.md` and `findings/internal/`, an interrupted run was staged by hand: `git mv docs/ABC-1 docs/tickets/ABC-1`, the link rewritten to `../../adr/0001-x.md`, `git add docs/tickets`. `maestro docs migrate` resumed and exited 0, leaving the file correct, but printed `WARN M6 docs/tickets/ABC-1/INDEX.md:2 link to ../../adr/0001-x.md does not resolve; left as it is`. The link pass reads the text of a file already rewritten as if it were still in its old folder. Not introduced by steps 109 to 112. |
| Local mitigation | None. The warning is false; `git diff --cached` shows the link is right. |
| Definitive fix | In a resume, try a link from the new folder of its file too, and warn only when it resolves from neither. |
| New ticket? | Yes, ticket 2. |
| Before/after merge | After. |
