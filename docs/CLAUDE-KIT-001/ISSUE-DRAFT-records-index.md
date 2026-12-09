<!-- Draft body of a GitHub issue (feature, label needs-triage), to open at the Phase 6 gate once `gh` is authenticated. Nothing here is decided. -->

## Problem

An agent that starts a clean session on a ticket has to rebuild what happened from the ticket records (`LOGBOOK.md`, `AUDIT.md`, `QUESTIONS.md`, `FINDINGS.md`, `delegations/NNN-*`, ADRs, the wiki). These files only grow (the logbook is append-only, the delegation counter never resets). Rereading them is expensive in tokens and slow, and it gets worse every phase. Two failure modes were seen in Phase 6 of CLAUDE-KIT-001:

1. **Cold start cost.** Every new session pays to reread the records. Today the agent reads only the recent part of the logbook, which is cheap but guesses what matters.
2. **Lossy recovery.** After a context compaction the summary drops details (for example the exact list of known limits), and the agent has to rebuild them from the records, again by reading large files.

The goal is not "search" for its own sake. It is: **let an agent get the few records it needs with a deterministic tool, instead of loading whole files**, and know exactly where the full text is when the summary is not enough.

## What the human described (kept as input, not as a design)

- A reverse (inverted) index over the large record files, queried by words.
- A query returns summaries with a top limit, and for each result where the full text is (file and line, or another file).
- Possibly a local SQLite database.
- A fixed digest that is renewed over time and is the standard cold-start read.

## Questions to settle before any design

- **Baseline.** How many tokens does a cold start on a mature ticket cost today, and how much of it is spent on files that turned out not to matter? Without this number we cannot tell if the feature pays for itself.
- **Is plain search enough?** `rg` over well-structured Markdown is already deterministic. What does an index add: ranking, summaries, cross-file joins, speed? Is the real gap the summaries, not the lookup?
- **Where do the summaries come from?** Written by an agent (costs tokens, can be wrong or stale), extracted by rule (headings, first line, table rows), or written by hand in the records. A deterministic tool should not depend on a model at query time.
- **Freshness.** The records are edited all the time. Rebuilt on each query, by a hook after edits, or on demand? A stale index that answers confidently is worse than none.
- **Source of truth.** The Markdown files must stay the truth (versioned, reviewable, readable without the tool). The index is a disposable cache, not committed, rebuildable.
- **The digest.** Who writes it, when is it renewed, how large may it be, and how do we avoid it becoming a second logbook that drifts from the first? A candidate: generated from the structured parts (open findings, last decisions, pending tasks), not prose.
- **Scope.** Only ticket records, or also ADRs, docs and code? Per ticket, per repository, or across worktrees (the records live in a worktree but the human works across several)?
- **Fit with existing tools.** `code-review-graph` already indexes code relations; `context-mode` already manages context. What is left that they do not cover?
- **Where it lives.** A `maestro` subcommand (like `maestro guard`), a hook, an MCP server, or a skill that calls `rg`? Each has a different cost to install and to trust.
- **Failure behaviour.** If the index is missing or broken, the agent should fall back to reading files, not stop.

## Out of scope for now

No design, no implementation, no schema. This issue only keeps the problem and the open questions so the discussion can be had later. First step when it is picked up: measure the baseline.

## Origin

Raised by the human during CLAUDE-KIT-001 Phase 6 (2026-12-09), while discussing how memory is kept across sessions. Related note in `docs/CLAUDE-KIT-001/LOGBOOK.md`.
