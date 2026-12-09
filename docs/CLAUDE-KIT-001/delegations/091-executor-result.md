# Result 091 — executor (sonnet), check 090 fixes

Report as returned, shortened. R3-7, N1, N2, N3 fixed, N4 documented; version 2.1.93; `npm run verify` exit 0, 182 files, 1691 tests (re-run by the maestro: same). No `--force`, `-D` or `rm -rf` in `src/task` (grep by the maestro).

- R3-7: label = simplified branch + `-` + first 6 hex of the sha1 of the exact branch (`feat/x` becomes `feat-x-<6hex>`); directory `<label>-<8hex random>`; `tmp new --branch <name>` computes it; `--label` still works; both together exit 2. Four tests, red clean.
- N1: the preflight accepts a gone directory with no registration when the branch is checked out nowhere else; F4 runs only `git branch -d`; F5 checks only this task's registration; the refusal for other stale registrations names their exact paths and no longer says "prune yourself". Four tests, three red clean (the fourth is a guard).
- N2: `--allow-ignored <path>` repeatable on `close` only, `node_modules` or `node_modules/`; the refusal lists unnamed ignored paths and prints the ready command; `.env` stays refused until named; strict parsing (exit 2). Four tests, red first (in the strict-parsing test only the help assertion turned it red).
- N3, N4: ADR 0025, workflow doc (known limits include N4), rules block, `delegate` skill, briefing template, `REQUIREMENTS.md`.
- Honest limits: ignored paths printed quoted by git (spaces) are compared as printed; the ready command omits `--verify` and `--default-branch`; two existing tests changed setup because the label format changed.
