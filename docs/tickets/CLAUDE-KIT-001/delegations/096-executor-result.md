# 096 executor result (recorded by the maestro from the executor's report)

`maestro ticket init --ticket <id> --adopt` delivered (`src/ticket/adopt.ts`, `parseFlags` with a `switches` list, 15 tests in `tests/ticket-adopt.test.ts`, ADR 0027 steps A1-A5 and notes 8-12, skill `ticket-init` resume case, T-1a). FIND-INT-066 "fixed pending review".

- Red/green: 12 of 15 failed before the code; 3 passed vacuously (flag refusal, `--mode` still required without `--adopt`, no temp file left).
- Choices where the brief was silent: writes in a separate step A5 after checks A1-A4; temp files `.NAME.adopt-<pid>` written before any rename; a symlink at the ticket folder is refused; an existing file counts as present; markers counted as `status` reads them; a missing `mode` in INDEX.md is FAIL A2; `next:` line also on "nothing to adopt".
- Known limit: a file created between the checks and the rename could be overwritten by rename (race judged negligible).
- Version bumped twice (checksum gate): 2.1.98.
- Maestro re-ran `npm run verify`: exit 0, 188 files; `tests/ticket-init.test.ts` unedited.
