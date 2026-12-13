# Audit

> **Agent:** this page belongs to the Maestro. The Antagonist is read-only: it returns the verdict and the Maestro records it here.

## Orchestration plan

| Agent | Task | Stipulated context | Chosen model | Recommended model | Justification |
|---|---|---|---|---|---|
| antagonist | audit the ADRs and the contract | ~50k | sonnet | sonnet | judging ambiguity in a rule needs more than haiku |
| executor | tests, code and texts, with `verify` | ~120k | sonnet | sonnet | TypeScript and several copies of one rule |
| antagonist | audit the diff against the contract | ~70k | sonnet | sonnet | must reproduce `setup` cases |
| antagonist | audit the end-to-end evidence | ~50k | sonnet | sonnet | its verdict releases the PR |

**Date:** 2026-12-13
**Decision:** approved by the human, with the commits, the push and the draft PR of this branch, and no merge.
