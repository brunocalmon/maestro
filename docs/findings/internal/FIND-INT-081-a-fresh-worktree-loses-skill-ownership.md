# FIND-INT-081 — A clone or worktree has no `skills-lock.json`, so `setup` disowns the installed skills

| Field | Value |
| --- | --- |
| ID | FIND-INT-081 |
| Status | open, priority high |
| Target | `src/setup/run.ts` (`previous: toRecordEntries(readLock(root))`), `src/skills/install.ts`, `.gitignore:96` |
| Evidence | Run on 2026-12-12 in two temporary clones. `skills-lock.json` is ignored by git. Without it, `setup` 2.1.112 treats the installed skills as the person's own, copies only the new upstream ones and records 3 skills in `.maestro/install.json` instead of 38. With the lock file of the main checkout present, 50 are recorded, but about 35 files under `.claude/skills/` are rewritten to the current upstream text and two are deleted. |
| Local mitigation | Do not run `setup` in a worktree without the lock file. |
| Definitive fix | Not designed. Ownership should be read from the versioned install record; an upstream content update should be shown before it is written. |
| New ticket? | To be decided by the human. |
| Before/after merge | To be decided by the human. |

## Seen again after the merge (2026-12-13)

`setup` 2.1.118 in the main checkout changed 40 tracked files (38 modified or deleted
under the skills, maestro agent and behavior, two deletions among them) and added three
new skills; `doctor` then warns `projected skill diverged from the source` for vendored
skills. The changes were left uncommitted for the human to decide.
