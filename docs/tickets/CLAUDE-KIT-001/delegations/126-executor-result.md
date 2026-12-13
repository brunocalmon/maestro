# Step 126 — executor result

Summary written by the maestro from the report and from its own run.

## Delivered

F1 to F7 fixed, version 2.1.117; each of F1 to F5 and F7 with a test seen failing before
(F6 is text only). The wiki-check rules moved from ADR 0030 to ADR 0031. F1 and F4 were
reproduced on the old and new builds in temporary projects, as were F2, F3 and F5.

## Choices the briefing did not settle

- F1: a delivery is the words after `Round N`, up to `:` or `(`, ignoring case, so
  renaming a delivery gets around the 3-round limit.
- F2: fixed in `ticket init`, which adds the link to the new ticket's `INDEX.md`; `setup`
  still rewrites no template and `--adopt` is unchanged.
- F3: `C4` asks for a row for any ADR the branch added that names no ticket; this holds
  only on the ticket's branch.
- F5: only the default changed; a `config.yaml` that already holds `id-test`, this
  repository's included, keeps the old matching.
- The new F1 and F4 rules are in ADR 0030 under "Settled while implementing", which the
  human has not seen.

## Left as it was

`doctor` here warns that `docs/tickets/_template/INDEX.md` diverged (hand edit) and that
the projected skill `pr` diverged; installed copies under `.claude/` stay old until
`setup` runs.

## Maestro check

`npm run verify`: exit 1, 2232 of 2233. The failure is a flaky assertion, not in this
step's files: `tests/ticket-progress.test.ts` P3 required the output not to contain `P4`,
and the random temporary directory name `maestro-task-2PvRP4` contains it. The maestro
changed the assertion to match a `P4` result line. `ticket check`: 25 OK, 5 WARN, 2 FAIL,
both expected (`C6` no approved round yet, `C11` this result).
