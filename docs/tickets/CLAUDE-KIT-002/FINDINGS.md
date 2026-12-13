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
| Instructions | fixed by delegation 009 (version 2.1.125): a config that is not UTF-8 is not read; the next round confirmed the file is no longer corrupted and found the regression F-10 |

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

### F-08 — `maestro docs migrate` corrupts a file that is not UTF-8

| Field | Value |
|---|---|
| Type | `FOLLOW-UP` |
| Evidence | delegation 009: reproduced on a Latin-1 config; `src/docs/migrate.ts` is older than this ticket. Issue: `docs/issues/docs-migrate-corrupts-non-utf8-files.md` |
| Needs a new ticket? | Yes |
| Order relative to the merge | Post-merge follow-up |
| Instructions | skip or refuse non-UTF-8 files in `docs migrate` |

### F-09 — Some layout changes of a write are not listed in ADR 0035

| Field | Value |
|---|---|
| Type | `FOLLOW-UP` |
| Evidence | delegation 009: a comment at a key's level or beside a key can move under the written value and gain a blank line; the text is kept |
| Needs a new ticket? | No |
| Order relative to the merge | Post-merge follow-up |
| Instructions | add the cases to "What a write changes" when the config is next touched |

### F-10 — The F-07 fix makes every reader ignore a config that is not UTF-8

| Field | Value |
|---|---|
| Type | `BLOCKER` |
| Evidence | delegation 010: `ticket check`, `ticket init` and `setup` use the default `workflow` instead of the one in a Latin-1 config |
| Needs a new ticket? | No |
| Order relative to the merge | Pre-merge |
| Instructions | fixed by delegation 011 (version 2.1.126) and approved in verification round 6 |

### F-11 — Warnings of the approving verification

| Field | Value |
|---|---|
| Type | `FOLLOW-UP` |
| Evidence | `delegations/012-antagonist-result.md`: two unlisted layout changes; invalid hook JSON for a control byte in an alias name; BOM in `package.json`; `.nan`, `!!binary` and collection-key messages; no test for the `sameScalarText` guard |
| Needs a new ticket? | No |
| Order relative to the merge | Post-merge follow-up |
| Instructions | handle them when the config is next touched |

### F-12 — Warnings of the evidence validation

| Field | Value |
|---|---|
| Type | `FOLLOW-UP` |
| Evidence | `delegations/015-antagonist-result.md`: misleading `doctor` and `setup` messages on a non-UTF-8 config; added blank lines not in ADR 0035; gaps in `EVIDENCE.md`; two tests of the existing suite need the network |
| Needs a new ticket? | No |
| Order relative to the merge | Post-merge follow-up |
| Instructions | correct the messages and the ADR list with F-11 |

## Unrelated errors

None.
