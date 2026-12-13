# Findings

## Findings

None.

## Out-of-Scope Bug Findings

- `deliverLocalSkills` (`src/setup/run.ts`) writes `.agents/skills/` without a
  symbolic link check. Pre-existing, seen by the Antagonist in round 1; not
  changed here.

- `createLayout` (`src/docs/init.ts`) writes the `README.md` pages of the docs
  layout through a link that leaves the project. Pre-existing; they are not
  delivered files of ADR 0033; not changed here.

Known and left out: FIND-INT-081.

## Follow-ups

None.

## Unrelated errors

None.
