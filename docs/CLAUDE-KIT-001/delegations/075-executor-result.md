## Result — delegation 075 (executor, sonnet)

- 2.1.84. `guard-delegation-plan` counts a decision as approved only when it is `approved` alone, or followed by `,` `.` `;` `:` `—`, or by a space and `by`, `on` or `per`; `readRecord` opens only a regular file, so a FIFO `AUDIT.md` is refused at once. Tests added; matrix, ADR 0024 and spec list what still gets through (the push forms, `env -C`, interpreter code and `find -delete`, an approval that covers other work). 75,916 tokens.
- Executor choices: `approved (2026-01-01)` and `approved bypass` are now refused (one old test changed); `—` counts directly after `approved`, not after a space.
- Left behind: `/tmp/tmp.OYj9a5VwAX` (its logs and probe repository). A destructive-hook block stopped one probe; it did not work around it.

## Maestro check

- Diff of `src/` read. `npm run verify`: exit 0, 179 files, 1576 tests. Probe on a temporary repository: `approved-not`, `approved? no` and `approvedish` refused; the FIFO refused in 254 ms.
- Known limit: `approved, but not yet` still counts, because a comma follows `approved`. Not told apart from a real approval; listed with the other limits.
