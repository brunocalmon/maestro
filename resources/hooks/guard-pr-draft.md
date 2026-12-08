---
kind: hook
name: guard-pr-draft
description: >-
  With the ticket workflow on, refuses opening a ticket's pull request outside
  draft and taking it out of draft before its verification is recorded.
event: before-shell
tools: Bash|mcp__.*(execute|run_in_terminal|shell).*
blocking: true
self_check:
  - Does this allow other gh commands and quoted mentions, and say which file and value it found?
---

## Why this exists

A pull request that leaves draft asks people to review it. That should happen
only after the verification is on record, not when the code merely looks done.

The rules are in the `maestro guard pr-draft` command; this script only calls it.
When `maestro` cannot be found or the call fails, the action goes through with a
warning: a broken installation must not stop all work.

## Script

```sh
_maestro="${MAESTRO_BIN_maestro:-}"
[ -f "$_maestro" ] || _maestro=$(command -v maestro 2>/dev/null)
if [ -z "$_maestro" ]; then
  echo "guard-pr-draft: maestro was not found at the recorded path or on PATH; the action is allowed unchecked." >&2
else
  case "$_maestro" in
    *.js) _answer=$(printf '%s' "$HOOK_INPUT" | node "$_maestro" guard pr-draft "$PROJECT_DIR") ;;
    *) _answer=$(printf '%s' "$HOOK_INPUT" | "$_maestro" guard pr-draft "$PROJECT_DIR") ;;
  esac
  _status=$?
  if [ "$_status" -ne 0 ]; then
    echo "guard-pr-draft: the call to maestro failed (exit $_status); the action is allowed unchecked." >&2
  else
    case "$_answer" in
      "maestro-deny: "*)
        decision=deny
        message="${_answer#maestro-deny: }"
        ;;
    esac
  fi
fi
```
