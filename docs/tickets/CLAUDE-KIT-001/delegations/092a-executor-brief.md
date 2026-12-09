## Role

Executor, writing a specification. Work in `/home/bcalmon/Projects/maestro-wt-phase7`, branch `feat/claude-kit-phase7`. Write the ADR only; no code.

## Task

Write `docs/adr/0027-maestro-ticket-and-progress-index.md`, status PROPOSED, in the format of `docs/adr/0025-task-life-cycle.md` and the template `resources/templates/adr/0001-decision-template.md` (read both first, and `docs/adr/README.md`, which needs a row; also `docs/tickets/CLAUDE-KIT-001/adr/000-index.md`). It records the human's decisions of `docs/tickets/CLAUDE-KIT-001/QUESTIONS.md` Q59 to Q62 (read them, and Q20 and Q21, and the FOLLOW-UP "structured progress index" in `docs/tickets/CLAUDE-KIT-001/FINDINGS.md`, and FIND-INT-018) and must be precise enough that a second executor can write tests and code from it without asking:

- `maestro ticket init --ticket <id> --mode full|local`: run in the worktree; copies `docs/_template/` (docs root from config `workflow.docs.root`, default `docs`) to `<docs-root>/<id>/` without `adr/0001-decision-template.md`; writes `ticket`, `mode`, `status: DRAFT`, `updated` in the `INDEX.md` front matter; creates an empty `PROGRESS.yaml` and a `NEXT-SESSION.md` with an empty delimited prompt block; refuses an existing `<docs-root>/<id>/`, an id that does not match `workflow.ticket.pattern`, a bad mode, and a missing template (tell the human to run `maestro setup`). Nothing overwritten.
- `maestro ticket progress set --phase <n> --category <name> --status <pending|in-progress|done> [--ticket <id>]`: the only writer of `PROGRESS.yaml`; the exact YAML format (give a complete example, field names, ordering, how an entry is replaced), atomic write, validation.
- `maestro ticket status [--ticket <id>]`: prints the Wayfinder block (Done, Now, Next as derived from `PROGRESS.yaml` phase states) with facts it can check (ticket and mode from `INDEX.md`, branch, worktree, clean tree from git) and the next-session prompt copied from the delimited block of `NEXT-SESSION.md` (state the exact delimiters); a missing datum prints `unknown` and names the file; never infers; read only; exit 0. Give a complete example of the output.
- `maestro ticket check [--ticket <id>]`: steps with ids, `OK <id>` / `FAIL <id> ...` / `WARN <id> ...` like `maestro task`; structure (FAIL): `INDEX.md` has valid `ticket` and `mode`, required files exist, `PROGRESS.yaml` valid, `NEXT-SESSION.md` has the delimited block; coherence with git (WARN): branch and worktree cited exist, a phase `done` has no open branch; drift against `LOGBOOK.md` (WARN, the LOGBOOK wins): a phase `done` needs at least one dated entry in `LOGBOOK.md` that mentions that phase (list the exact match rule); exit 0 with no FAIL, 1 with a FAIL, 2 on usage.
- How the ticket id is found when `--ticket` is absent (for example from the branch name by `workflow.ticket.branch_prefix`, or the single directory under the docs root; say what happens when it is ambiguous).
- The decision section: options and trade-offs for each of the four decisions (A chosen, B rejected, why), consequences, and a "Known limits" list that is honest (a false WARN on the LOGBOOK mention; the tool cannot force the agent to call it; the cache can lag; and so on). Also say what this does NOT change (`task open|close`, the grilling, the `.env` check).
- Add a mermaid diagram of the check steps and of the data flow (`LOGBOOK.md` authoritative, `PROGRESS.yaml` cache, `NEXT-SESSION.md` prompt, git facts), valid syntax, quoted labels.

## Constraints

Write only the ADR and the two index rows. Do not change code or tests. Do not commit or push: the maestro commits. No Co-Authored-By trailer. Do not invent a requirement the human did not decide: where something is open, list it under "Open points for the human" with a recommendation. Do not touch `guard-destructive`. Temporary files, if any, only in the directory printed by `node dist/cli.js task tmp new --label 092a`; never `mktemp -d`.

## Verification

Every relative link in the ADR resolves (check with a short script or `ls`); the ADR number and row in both indexes match; the mermaid blocks have balanced brackets and quoted labels. `git status` shows only the ADR and the two index files.

## Expected output

At most 25 lines: the decisions encoded, the open points with your recommendations, the checks you ran and the files changed.
