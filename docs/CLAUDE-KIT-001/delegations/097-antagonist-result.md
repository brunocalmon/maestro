# 097 antagonist result (recorded by the maestro from the hand-back; model output, not a decision)

Short re-check of 096b (read only). `dist/cli.js` was fresh. **Verdict: PASS (0 FAIL, 3 WARN).** A-1..A-8 hold for the variants tried, with one residual hole in A-2.

| Id | Sev | Where | Finding | Suggested fix |
| --- | --- | --- | --- | --- |
| B-1 | WARN | `context.ts isReadableFile` used only by T2 and `lack()`; `check.ts:12`, `status.ts`, `phaseLines`, `promptLines`, adopt A2/A4 still call `readText` | A FIFO as INDEX.md, PROGRESS.yaml or NEXT-SESSION.md makes `check`, `status` and `init --adopt` hang (killed by `timeout 5`, rc 124). A FIFO LOGBOOK.md is fine. | `readText` returns null unless `statSync().isFile()`, or every caller checks `isReadableFile` first; add a FIFO test. |
| B-2 | WARN | `files.ts:~46` (`m[1]! in out`) | A front-matter key such as `constructor` or `toString` gives a false `FAIL T1 ... more than once`. | `Object.create(null)`, `Object.hasOwn` or a Map. |
| B-3 | WARN | `files.ts` CRLF detection | `---` opening with a `---\r` closing line is reported as "no front matter", not CRLF. | Also test the closing line. |

Sound: A-1 (variants `-0`, `00`, `+1`, `1e3`, ` 1`, `1\n`, 1000000, Arabic-Indic digit all refused; 0 and 999999 round-trip), A-2 (directory, symlink to directory, mode 000), A-3, A-4, A-5, A-6 (duplicates, case, trailing space), A-7, A-8. No stale wording in the docs. Tests are concrete, but there is no FIFO test and none for `1e3`, `-0`, `00`. Concurrency: 4 parallel `progress set` all landed; with 6 parallel only 1 of 6 got in (the antagonist did not read the losers' output; to be checked, a lock refusal is by design but must be said clearly).

Not checked: full verify, mutation testing, a symlinked ticket folder, a custom pattern that matches newlines (an id with `\n` could inject front matter through `init`; deliberate configuration).
