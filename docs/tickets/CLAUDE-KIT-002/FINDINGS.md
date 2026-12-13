# Findings

## Finding contract

| Field | Values |
|---|---|
| Type | `BLOCKER` · `OUT-OF-SCOPE BUG` · `FOLLOW-UP` · `UNRELATED ENV ERROR` |
| Evidence | Output, log or screenshot in full |
| Needs a new ticket? | Yes / No |
| Order relative to the merge | `Pre-merge` (blocks) / `Post-merge follow-up` |
| Instructions | What to do to solve it (the finding already brings the path) |

One block per finding, under the matching section:

```markdown
### F-<NN> — <title>

| Field | Value |
|---|---|
| Type | <type> |
| Evidence | <below, in full> |
| Needs a new ticket? | <Yes / No> |
| Order relative to the merge | <Pre-merge / Post-merge follow-up> |
| Instructions | <what to do> |
```

## Findings

None.

### F-07 — `config sync` corrupts a config that is not UTF-8

| Field | Value |
|---|---|
| Type | `BLOCKER` |
| Evidence | delegation 008: a Latin-1 config is written with exit 0 and its bytes `0xE7`, `0xE3`, `0xE9` replaced by U+FFFD |
| Needs a new ticket? | No |
| Order relative to the merge | Pre-merge |
| Instructions | refuse to write when the bytes are not valid UTF-8, with a test on bytes; then one more verification round, which needs the human's word |

## Out-of-Scope Bug Findings

None.

## Follow-ups

### F-01 — The evidence of FIND-INT-070 is partly stale

| Field | Value |
|---|---|
| Type | `FOLLOW-UP` |
| Evidence | this repository's `.maestro/config.yaml` now has the `agents` and `workflow` blocks |
| Needs a new ticket? | No |
| Order relative to the merge | Pre-merge |
| Instructions | update the finding when its status changes, in this ticket |

### F-02 — `STACK_LABEL_TO_PROJECT_KEY` has no user

| Field | Value |
|---|---|
| Type | `FOLLOW-UP` |
| Evidence | `grep -rn STACK_LABEL_TO_PROJECT_KEY src` shows only its definition, `src/config/schema.ts:203` |
| Needs a new ticket? | No |
| Order relative to the merge | Post-merge follow-up |
| Instructions | remove it or use it, outside this ticket |

### F-03 — The router's hook fallback text will not name the new hook

| Field | Value |
|---|---|
| Type | `FOLLOW-UP` |
| Evidence | the `maestro: hooks fallback` section of `AGENTS.md` lists the hooks; `maestro-context-session` does not exist yet |
| Needs a new ticket? | No |
| Order relative to the merge | Post-merge follow-up |
| Instructions | nothing is lost without the hook but the report; add a line if the person wants it |

### F-04 — The rest of "Config that lives" is not in this ticket

| Field | Value |
|---|---|
| Type | `FOLLOW-UP` |
| Evidence | `OVERVIEW.md`, Non-scope: `system` detection, `config show` and `doctor` failing on drift are excluded; FIND-INT-070 names them in its definitive fix |
| Needs a new ticket? | No |
| Order relative to the merge | Post-merge follow-up |
| Instructions | carry them in the next ticket of the RFC |

### F-05 — `docs/workflow/` may not name the new commands and hook

| Field | Value |
|---|---|
| Type | `FOLLOW-UP` |
| Evidence | the pages under `docs/workflow/` list commands and hooks and were not edited or checked for `config sync`, `context` and `maestro-context-session` |
| Needs a new ticket? | No |
| Order relative to the merge | Post-merge follow-up |
| Instructions | add them where the pages enumerate commands or hooks |

### F-06 — `setup` and `doctor` still write the config in place

| Field | Value |
|---|---|
| Type | `FOLLOW-UP` |
| Evidence | `ensureConfigFile` and `backfillConfigFile` (`src/config/write.ts`) use an in-place write; the truncation reproduced for `config sync` (delegation 004) takes the same path there; from reading the code, not reproduced, the backfill can also round large numbers and rewrite `007` or `+5` |
| Needs a new ticket? | No |
| Order relative to the merge | Post-merge follow-up |
| Instructions | reuse `replaceFile` and `keepScalarText` for the backfill, in the next ticket that touches the config |

## Unrelated errors

None.
