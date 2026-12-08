---
kind: hook
name: guard-delegation-plan
description: >-
  With the ticket workflow on, refuses a delegation to a workflow subagent on a
  ticket branch until the ticket's AUDIT.md records an approved orchestration
  plan.
event: before-tool
tools: Agent
blocking: true
self_check:
  - Does this allow every other agent type and branch, and say which file it read, what it found and what to do?
---

## Why this exists

A delegation spends the person's money on a model and a task. They approve the
orchestration plan first, and `AUDIT.md` is where that decision is recorded.

The rules are in the `maestro guard delegation-plan` command; this script only
calls it. When `maestro` cannot be found or the call fails, the action goes
through with a warning: a broken installation must not stop all work.

## Script

```sh
_maestro="${MAESTRO_BIN_maestro:-}"
[ -f "$_maestro" ] || _maestro=$(command -v maestro 2>/dev/null)
if [ -z "$_maestro" ]; then
  echo "guard-delegation-plan: maestro was not found at the recorded path or on PATH; the action is allowed unchecked." >&2
else
  case "$_maestro" in
    *.js) _answer=$(printf '%s' "$HOOK_INPUT" | node "$_maestro" guard delegation-plan "$PROJECT_DIR") ;;
    *) _answer=$(printf '%s' "$HOOK_INPUT" | "$_maestro" guard delegation-plan "$PROJECT_DIR") ;;
  esac
  _status=$?
  if [ "$_status" -ne 0 ]; then
    echo "guard-delegation-plan: the call to maestro failed (exit $_status); the action is allowed unchecked." >&2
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
