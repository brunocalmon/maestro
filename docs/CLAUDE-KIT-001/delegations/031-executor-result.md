# Delegation 031 result (executor, sonnet)

`agents` config block and projection to `.claude/agents/` (`src/agents/project.ts`), executor and antagonist instructions, checksums, quarantine, `doctor` WARN; 16 new tests; FIND-INT-025 fixed. Version 2.1.53; `npm run verify` exit 0 (158 files, 494 tests).

Claude Code 2.1.337, read from the installed binary, no live session: `omitClaudeMd` is read by the loader; `Agent(executor, antagonist)` is parsed into the allowed agent types, enforcement not exercised; the eight tool names are built in, but an embedded-search mode may not offer `Grep` and `Glob`; `sonnet` and `inherit` are accepted; `--agent` exists (`claude --help`).

Partly met: an empty or scalar config block makes the config backfill throw (existing behaviour); the antagonist's read-only Bash and the executor's scope are instructions, not enforced.

Choices: `agents.maestro` replaces `maestro.cognition.model` and `maestro.capability.tools` (`doctor` warns if they still hold values); `enabled: false` writes and deletes nothing; a reinstall keeps unknown record fields except `trace`.

FIND-INT-010 cause: `install.json` is tracked and only `setup` writes `version`; the last `setup` here ran at 2.1.34. Expected drift, not a code defect.
