Executor 043 report (summary of the returned text; about 111k tokens).

- Files: `src/config/yaml.ts`, `src/config/write.ts`, `src/setup/run.ts`, `src/doctor/maestro.ts`, `src/agents/read.ts`, new `tests/config-invalid-block.test.ts`, version files (2.1.61); FIND-INT-026 moved to `docs/findings/archived/`.
- Shapes that threw: every block `SCHEMA_KEYS` walks into, written empty, null, as a number, boolean, text, empty string, list or alias. `doctor` also threw on an empty `maestro`.
- All criteria pass. 161 test files, 668 tests.
- Limit: a block-style list inside an invalid block may be re-indented, and spacing before an inline comment normalized.
- It restored the committed `.version-checksum.json` after a second source edit, so the version moved by one patch.
- Out of scope: `setup` still throws when the whole file is a scalar or a list, or has a syntax error and keys to add; `doctor` throws on an empty `config.yaml`.
- A hook blocked an `rm -rf`, so temporary directories stayed in the scratchpad.
