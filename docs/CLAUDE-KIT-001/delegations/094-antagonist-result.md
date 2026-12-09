# 094 antagonist result (recorded by the maestro from the hand-back; model output, not a decision)

Scope: `src/ticket/` including `--adopt`, ADR 0027 and the wiring texts. Experiments in a throwaway repo under `maestro task tmp new`. `dist/cli.js` was fresh. **Verdict: FAIL (2: A-1, A-2).**

| Id | Sev | Where | Finding | Suggested fix |
| --- | --- | --- | --- | --- |
| A-1 | FAIL | `command.ts` (`Number(phase)`), `files.ts` (`PHASE_RE`, `renderProgress`) | A huge phase (`1000000000000000000000`) is written as `1e+21`; the reader then rejects the file (`check` FAIL T3, `status` unknown, every later `progress set` fails at P2); only a hand edit recovers it. 9007199254740993 is silently rounded. | Cap the phase (e.g. `^(0\|[1-9][0-9]{0,5})$` or `Number.isSafeInteger`), in the writer, the reader and the docs; test. |
| A-2 | FAIL | `check.ts` T1/T2 (`existsSync`, unreadable maps to WARN), `status.ts` ("file missing") | `INDEX.md` as a directory (or mode 000) gives `WARN T1`, `OK T2`, exit 0. `status` calls it "missing". | T2 requires regular readable files; T1 FAILs when the file exists but cannot be read; fix the `status` reason. |
| A-3 | WARN | `adopt.ts` A4 vs `files.ts` T4 | Reversed or duplicated markers: A4 says OK, `check` T4 FAILs. | A4 warns unless exactly one begin before one end. |
| A-4 | WARN | `adopt.ts writeAtomically`, `progress.ts writeAtomic` | A symlinked `NEXT-SESSION.md` / `PROGRESS.yaml` is replaced by a regular file (link target untouched, link lost). | Refuse symlinked files (A4/P2) or document. |
| A-5 | WARN | `adopt.ts` | Two writes: if the second rename fails the first has happened, message says "nothing was changed". | Reword, or roll back. |
| A-6 | WARN | `files.ts frontMatter` | Duplicate keys: reader takes the last, `setFrontMatter` edits the first. CRLF reason is misleading. | FAIL T1 on a duplicate key; name CRLF in the reason. |
| A-7 | WARN | `context.ts isTicketId` | With a custom pattern such as `.+`, `--ticket ../x` reaches `join()`; not tested. | Reject ids with `/`, `\`, `.` or `..` after the pattern. |
| A-8 | WARN | `command.ts formatTicket` | `--help` anywhere, even as a flag value, prints usage with exit 0. | Look for help only in flag position. |
| A-9 | WARN | `tests/ticket-*.test.ts` | No tests for A-1, A-2, A-4, duplicate keys, concurrent `progress set`; CRLF only for `check`. No vacuous assertions found. | Add them with the fixes. |

Sound: `--adopt` parsing, A1 symlink/file refusal, init concurrency, exit codes and step ids match the docs, no false enforcement claims, the relaxed assertion in `setup-delivers-templates.test.ts` is sound. Not checked: full vitest, mutation testing, a custom pattern, a real concurrent race, the exact wording of T-1..T-6. Doc nit: the ADR says `rev-parse --abbrev-ref HEAD`, the code uses `symbolic-ref`.
