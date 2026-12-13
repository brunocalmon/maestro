# Delegation 013 — executor result

**Model:** sonnet. Commit `15ee406`, version 2.1.126. Page: [Evidence](../EVIDENCE.md).

- 106 cases: 105 pass, 1 fail.
- CX-16: the output example of ADR 0036 lists `package_manager` before `runtime`, against the order sentence of the same ADR; the binary follows the sentence.
- Observed, no case failed: `project: !!set {}` is refused with a reason no ADR names; on a Latin-1 config with no `agents` block, `setup` does not project the three agents.
- Not exercised: a live `claude --agent maestro` session, the `resume`/`clear`/`compact` sources, macOS and Windows, concurrency, the test suite.
