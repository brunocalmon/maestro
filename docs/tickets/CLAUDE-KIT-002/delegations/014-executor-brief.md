## Role

executor

## Task

Correct one document mismatch, case CX-16 of `docs/tickets/CLAUDE-KIT-002/EVIDENCE.md`: the "Output" example of ADR 0036 lists the `package_manager` line before the `runtime` line, while the order sentence of the same ADR and the binary put `runtime` first. Correct the example, run that case again with the built binary, and update the case and the counts in `EVIDENCE.md`, saying what was corrected.

## Acceptance criteria

- The example of ADR 0036 is in the order its own sentence states and matches the binary byte for byte.
- `EVIDENCE.md` shows the new run of CX-16 and counts that agree with its cases.
- No Decision sentence or status of the ADR changes; no code changes.

## Context

`docs/adr/0036-context-reports-config-drift.md`, `docs/tickets/CLAUDE-KIT-002/EVIDENCE.md`.

## Constraints

- Write only those two files. Run the case in a project inside the temporary directory.
- Do not commit. Do not edit `INDEX.md`, `AUDIT.md`, `LOGBOOK.md`, `PROGRESS.yaml`, `delegations/`.
- Never read `.env` or print a secret or an e-mail address.
- Outward actions allowed: none.
- Temporary files: only in the directory printed by `maestro task tmp new --branch feat/CLAUDE-KIT-002` (its last line); never `mktemp -d`.

## Verification

```bash
npm run build
git diff --stat
```

## Expected output

The lines changed and the output of the new run.
