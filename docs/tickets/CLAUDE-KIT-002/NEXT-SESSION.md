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
State: the three features are implemented. Verification rounds 2, 3 and 4 ended CHANGES_REQUIRED, so the round limit is reached. One open defect, F-07: `config sync` corrupts a config that is not UTF-8.
Read first: docs/tickets/CLAUDE-KIT-002/FINDINGS.md (F-07), delegations/008-antagonist-result.md, delegations/006-antagonist-brief.md.
Next action: ask the human whether to delegate the F-07 fix and one verification round beyond the limit. Delegate nothing before the answer. After APPROVED, finish ticket-verify and run `gh pr ready 16`. Never merge.
<!-- maestro:next-session:end -->
