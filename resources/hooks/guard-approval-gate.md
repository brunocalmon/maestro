---
kind: hook
name: guard-approval-gate
description: >-
  With the ticket workflow on, refuses code edits on a ticket branch until the
  ticket's INDEX.md says the plan was approved.
event: before-tool
tools: Edit|Write|MultiEdit|NotebookEdit
blocking: true
self_check:
  - Does this leave the docs folder and how-to/ open, and say which status it found?
---

## Why this exists

Implementation starts after a person approves the analysis. The status in the
ticket's `INDEX.md` is where that approval is recorded.

The rules are in the `maestro guard approval-gate` command; this script only calls it.
When `maestro` cannot be found or the call fails, the action goes through with a
warning: a broken installation must not stop all work.

## Script

```sh
_maestro="${MAESTRO_BIN_maestro:-}"
[ -f "$_maestro" ] || _maestro=$(command -v maestro 2>/dev/null)
if [ -z "$_maestro" ]; then
  echo "guard-approval-gate: maestro was not found at the recorded path or on PATH; the action is allowed unchecked." >&2
else
  case "$_maestro" in
    *.js) _answer=$(printf '%s' "$HOOK_INPUT" | node "$_maestro" guard approval-gate "$PROJECT_DIR") ;;
    *) _answer=$(printf '%s' "$HOOK_INPUT" | "$_maestro" guard approval-gate "$PROJECT_DIR") ;;
  esac
  _status=$?
  if [ "$_status" -ne 0 ]; then
    echo "guard-approval-gate: the call to maestro failed (exit $_status); the action is allowed unchecked." >&2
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
