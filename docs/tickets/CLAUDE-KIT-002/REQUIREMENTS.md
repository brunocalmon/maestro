# Requirements

"Briefing" below is [the executor briefing](delegations/001-executor-brief.md),
which carries the decisions already taken.

## Functional

| ID | Requirement | Source |
|---|---|---|
| RF-01 | `maestro config sync` detects `project.prog_lang`, `runtime`, `package_manager` and `test_framework` from files of the repository and fills the empty ones | Briefing, ADR 0035 |
| RF-02 | `config sync` prints each change and each difference | Briefing, ADR 0035 |
| RF-03 | `maestro context` prints one line per drift and one reminder line with the fix | Briefing, ADR 0036 |
| RF-04 | A `session-start` hook adds the output of `context` to the context of a maestro session | Briefing, ADR 0037 |

## Non-functional

| ID | Attribute | Requirement |
|---|---|---|
| RNF-01 | Safety | `context` and the hook write nothing |
| RNF-02 | Idempotency | A second `config sync` changes nothing |
| RNF-03 | Preservation | `config sync` keeps comments and filled values |
| RNF-04 | Availability | The hook never blocks a session; with no `maestro` binary it is silent |
| RNF-05 | Noise | With no drift, `context` and the hook print nothing |

## Business rules

| ID | Rule | Source |
|---|---|---|
| BR-01 | A filled value is never overwritten | Briefing |
| BR-02 | A value with no evidence stays empty | Briefing |
| BR-03 | An unreadable config is not written | Briefing |
| BR-04 | A hook never writes | RFC, "Config that lives" |

## Edge cases

These come from the analysis of the code; the human has not validated them yet.

| # | Case | Expected behavior |
|---|---|---|
| 1 | No config file | `sync` exits 1 and names `maestro setup`; `context` prints nothing |
| 2 | Invalid YAML | `sync` writes nothing and exits 1; `context` reports it and exits 0 |
| 3 | `project` is a single value, a list or has no value | `sync` writes nothing and exits 1; `context` reports it |
| 4 | Lock files of two package managers and no `packageManager` field | `package_manager` stays empty |
| 5 | Two of Vitest, Jest and Mocha declared | `test_framework` stays empty |
| 6 | Invalid `package.json` | Only the lock files and `tsconfig.json` count |
| 7 | A filled value spelled differently from the detected one | Kept and reported as different |
| 8 | A session started without `--agent maestro` | The hook is silent |
| 9 | An installed `maestro` with no `context` command | The hook is silent |
