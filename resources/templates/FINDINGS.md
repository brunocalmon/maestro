# Findings

> **Agent:** never fix a finding. Record and classify it. A `BLOCKER` stops the work: record it here and in [Logbook](LOGBOOK.md), notify the human and wait.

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

<blockers and other findings>

## Out-of-Scope Bug Findings

<pre-existing bugs>

## Follow-ups

<related to the scope, can be fixed later>

## Unrelated errors

<environment or log errors unrelated to this change>
