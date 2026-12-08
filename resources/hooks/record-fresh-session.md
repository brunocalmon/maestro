---
kind: hook
name: record-fresh-session
description: >-
  With the ticket workflow on, records each executor and antagonist subagent that
  starts, so that guard-fresh-session can refuse continuing it.
event: subagent-start
blocking: false
self_check:
  - Does this stay silent and leave the working tree untouched?
---

## Why this exists

A message can address a subagent by its ID, which is first seen when it starts.

The rules are in the `maestro guard fresh-session` command; this script only
calls it. Nothing is refused here: a subagent start cannot be blocked. When
`maestro` cannot be found or the call fails, it warns, because that subagent can
then be continued by its ID.

## Script

```sh
_maestro="${MAESTRO_BIN_maestro:-}"
[ -f "$_maestro" ] || _maestro=$(command -v maestro 2>/dev/null)
if [ -z "$_maestro" ]; then
  echo "record-fresh-session: maestro was not found at the recorded path or on PATH; the subagent is not recorded." >&2
else
  case "$_maestro" in
    *.js) printf '%s' "$HOOK_INPUT" | node "$_maestro" guard fresh-session "$PROJECT_DIR" >/dev/null ;;
    *) printf '%s' "$HOOK_INPUT" | "$_maestro" guard fresh-session "$PROJECT_DIR" >/dev/null ;;
  esac
  _status=$?
  if [ "$_status" -ne 0 ]; then
    echo "record-fresh-session: the call to maestro failed (exit $_status); the subagent is not recorded." >&2
  fi
fi
```
