---
kind: hook
name: guard-ticket-branch
description: >-
  With the ticket workflow on, refuses file edits and commits outside a
  linked worktree on a ticket branch.
event: before-tool
tools: Edit|Write|MultiEdit|NotebookEdit|Bash|mcp__.*(execute|run_in_terminal|shell).*
blocking: true
self_check:
  - Does this stay silent with the workflow off and for files outside the project?
---

## Why this exists

Work on a ticket belongs in its own worktree and branch. A rule in prose is
forgotten exactly when an edit looks small enough to make on the default branch.

The rules are in the `maestro guard ticket-branch` command; this script only calls it.
When `maestro` cannot be found or the call fails, the action goes through with a
warning: a broken installation must not stop all work.

## Script

```sh
_maestro="${MAESTRO_BIN_maestro:-}"
[ -f "$_maestro" ] || _maestro=$(command -v maestro 2>/dev/null)
if [ -z "$_maestro" ]; then
  echo "guard-ticket-branch: maestro was not found at the recorded path or on PATH; the action is allowed unchecked." >&2
else
  case "$_maestro" in
    *.js) _answer=$(printf '%s' "$HOOK_INPUT" | node "$_maestro" guard ticket-branch "$PROJECT_DIR") ;;
    *) _answer=$(printf '%s' "$HOOK_INPUT" | "$_maestro" guard ticket-branch "$PROJECT_DIR") ;;
  esac
  _status=$?
  if [ "$_status" -ne 0 ]; then
    echo "guard-ticket-branch: the call to maestro failed (exit $_status); the action is allowed unchecked." >&2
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
