# FIND-INT-082 — Versioned hook scripts hold the absolute path of the CLI that ran `setup`

| Field | Value |
| --- | --- |
| ID | FIND-INT-082 |
| Status | open, priority high |
| Target | `src/hooks/claude-code.ts`, `.maestro/hooks/*.sh` |
| Evidence | Seen on 2026-12-12. `.maestro/hooks/guard-push.sh` in this worktree holds `/home/bcalmon/Projects/maestro/dist/cli.js`, the main checkout at 2.1.109, so the live guards here run old code. A rehearsal of `setup` with the worktree build rewrote the path to the worktree, which disappears after the merge. The same path enters `.maestro/approved-commands.json`. |
| Local mitigation | Run `setup` from the main checkout after the merge and a build. |
| Definitive fix | Not designed. Related to FIND-INT-078 (what maestro state is versioned). |
| New ticket? | To be decided by the human. |
| Before/after merge | To be decided by the human. |

## After the merge (2026-12-13)

`setup` from the main checkout at 2.1.118 records the main checkout's CLI, so the guards
there run current code. The cause stands.
