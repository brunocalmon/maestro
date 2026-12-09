# 096c executor result (recorded by the maestro from the executor's report)

B-1, B-2, B-3 fixed; the parallel `progress set` loss fixed; tests in `tests/ticket-hardening.test.ts`; version 2.1.100; no assertion changed.

- B-1: `readText` returns null unless the path is a regular file (`statSync().isFile()`); `progress set` reports `FAIL P2 ... is not a readable file; nothing was written`. Three real-FIFO tests (SIGKILL timeout 5 s), red then green.
- B-2: `Object.create(null)` and `Object.hasOwn`; five keys tested (constructor, toString, __proto__, hasOwnProperty, valueOf), red then green; real duplicates still caught.
- B-3: a closing `---\r` is reported as CRLF; one guard test passed vacuously.
- **Parallel `progress set`:** the old code lost updates silently (6 parallel calls all printed OK, only 2 phases survived). Now it takes the lock `PROGRESS.yaml.lock` (`wx`, holds the pid) in step P1, holds it across read and write, releases it in a finally, and does not wait. A loser prints `FAIL P1 another maestro ticket progress set is writing ...; nothing was written; run it again`, exit 1.
- **Stale lock:** the next call clears a lock whose pid is dead (ESRCH) or an empty one older than 10 s; a live pid's lock is never removed. Limits: the pid check is per machine and pid namespace; a reused pid keeps a dead writer's lock alive (remove by hand).
- `adopt` with a FIFO PROGRESS.yaml exits 0 (an existing file counts as present, ADR note 9); `progress set` does not read INDEX.md, so a FIFO INDEX.md does not affect it.
- Docs: ADR 0027 notes 21-25 (PROPOSED), `ticket-commands.md` (3 limit bullets), REQUIREMENTS T-8.
- Maestro re-ran `npm run verify`: exit 0, 189 files, 1839 tests, version 2.1.100. By hand in a throwaway repo: 6 parallel `progress set` gave 2 winners (phases 1 and 4) and 4 losers with the FAIL P1 message, PROGRESS.yaml had exactly the 2 entries, no lock left; a FIFO INDEX.md gave `check` rc 1 and `status` rc 0 within the 5 s timeout.
