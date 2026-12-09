## Role

Executor.

## Task

Write ADR 0028, "Structure of the docs wiki, produced and kept by the tool" (`docs/adr/0028-docs-wiki-structure.md`, status PROPOSED), in the format of ADR 0025 and ADR 0027. It resolves FIND-INT-062 and records the human's decisions Q63 to Q67 (added to `docs/tickets/CLAUDE-KIT-001/QUESTIONS.md`). It states the context, options, decision, a layout diagram, the contracts of `maestro docs init`, `maestro docs migrate` and the guard, the new `ticket check` step, what migrate rewrites and refuses, trade-offs, validation criteria, "Contracts and payloads", and what is enforced versus only stated. Also: the index row in `docs/adr/README.md`, a LOGBOOK entry, and FIND-INT-062 (file and row) saying the design is decided and implementation follows in Phase 8, still open.

## Acceptance criteria

- The ADR has the sections of ADR 0025 and a PROPOSED status.
- No code, no test, no file moved; nothing else changes.
- `node dist/cli.js ticket check` shows 0 WARN.

## Context

- `docs/adr/0025-task-life-cycle.md`, `0027-maestro-ticket-and-progress-index.md`, `docs/adr/README.md`, ADR 0020 (location rule).
- The human's decisions: Q63 tickets in `<docs.root>/tickets/<ticket>/`; Q64 the tool produces and keeps the structure; Q65 `docs/findings/` under `docs/findings/`; Q66 a fixed set of ten kinds; Q67 one contract, no dual path, scope of Phase 8 is everything.

## Constraints

- Docs only. Do not commit or push.
- Outward actions allowed (push, PR, merge, deploy, shared data, tracker): none.
- Temporary files (clones, logs, probes): only in the directory printed by `maestro task tmp new --branch feat/claude-kit-phase8`; never `mktemp -d`.
- Truth stays in the repository: decisions and evidence go in the ticket folder.

## Verification

```bash
node dist/cli.js ticket check
git status --short
```

## Expected output

The list of files written and the points the decisions left ambiguous.
