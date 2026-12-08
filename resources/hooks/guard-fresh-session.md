---
kind: hook
name: guard-fresh-session
description: >-
  With the ticket workflow on, refuses a message that would continue or reuse an
  executor or antagonist subagent of the session.
event: before-tool
tools: SendMessage|Agent
blocking: true
self_check:
  - Does this allow messages to any other recipient, and say what it found and what to do instead?
---

## Why this exists

An executor or antagonist that is messaged again carries what it saw before. A
review is only independent, and a briefing only complete, when the session is
new.

The rules are in the `maestro guard fresh-session` command; this script only
calls it. An `Agent` call is only recorded, because the name it gives is seen
nowhere else; the IDs are recorded by `record-fresh-session`. When `maestro`
cannot be found or the call fails, the action goes through with a warning: a
broken installation must not stop all work.

## Script

```sh
_maestro="${MAESTRO_BIN_maestro:-}"
[ -f "$_maestro" ] || _maestro=$(command -v maestro 2>/dev/null)
if [ -z "$_maestro" ]; then
  echo "guard-fresh-session: maestro was not found at the recorded path or on PATH; the action is allowed unchecked." >&2
else
  case "$_maestro" in
    *.js) _answer=$(printf '%s' "$HOOK_INPUT" | node "$_maestro" guard fresh-session "$PROJECT_DIR") ;;
    *) _answer=$(printf '%s' "$HOOK_INPUT" | "$_maestro" guard fresh-session "$PROJECT_DIR") ;;
  esac
  _status=$?
  if [ "$_status" -ne 0 ]; then
    echo "guard-fresh-session: the call to maestro failed (exit $_status); the action is allowed unchecked." >&2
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
