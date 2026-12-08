---
kind: hook
name: guard-push
description: >-
  With the ticket workflow on, asks the person to confirm a git push in mode
  local.
event: before-shell
tools: Bash|mcp__.*(execute|run_in_terminal|shell).*
blocking: true
self_check:
  - Does this pass a dry run and quoted mentions, and say where the mode came from?
---

## Why this exists

In mode `local` the work stays on this machine until the person decides to send
it. A rule in prose is forgotten when a push looks like the natural last step.

The rules are in the `maestro guard push` command; this script only calls it.
When `maestro` cannot be found or the call fails, the action goes through with a
warning: a broken installation must not stop all work.

## Script

```sh
_maestro="${MAESTRO_BIN_maestro:-}"
[ -f "$_maestro" ] || _maestro=$(command -v maestro 2>/dev/null)
if [ -z "$_maestro" ]; then
  echo "guard-push: maestro was not found at the recorded path or on PATH; the action is allowed unchecked." >&2
else
  case "$_maestro" in
    *.js) _answer=$(printf '%s' "$HOOK_INPUT" | node "$_maestro" guard push "$PROJECT_DIR") ;;
    *) _answer=$(printf '%s' "$HOOK_INPUT" | "$_maestro" guard push "$PROJECT_DIR") ;;
  esac
  _status=$?
  if [ "$_status" -ne 0 ]; then
    echo "guard-push: the call to maestro failed (exit $_status); the action is allowed unchecked." >&2
  else
    case "$_answer" in
      "maestro-ask: "*)
        decision=ask
        message="${_answer#maestro-ask: }"
        ;;
    esac
  fi
fi
```
