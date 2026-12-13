---
ticket: CLAUDE-KIT-002
mode: full
updated: 2026-12-13
---

# Next session — CLAUDE-KIT-002

The maestro writes the prompt for the next session between the two markers
below, as plain text, and replaces the whole block each time. `maestro ticket
status` copies it verbatim.

<!-- maestro:next-session:begin -->
Ticket: CLAUDE-KIT-002 (full, split_prs true), PR 16 (draft).
Worktree: /home/bcalmon/Projects/maestro-wt-kit002, branch feat/CLAUDE-KIT-002.
State: the three features are implemented. Verification round 5 (the one accepted beyond the limit) ended CHANGES_REQUIRED. One open defect, F-10: since the F-07 fix (cc20420), every reader ignores a config that is not UTF-8, so its `workflow` settings are lost. Only the writers must refuse it.
Read first: docs/tickets/CLAUDE-KIT-002/FINDINGS.md (F-10), delegations/010-antagonist-result.md, delegations/010-antagonist-brief.md.
Next action: ask the human whether to delegate the F-10 fix and another verification round. Delegate nothing before the answer. After APPROVED, finish ticket-verify and run `gh pr ready 16`. Never merge.
<!-- maestro:next-session:end -->
