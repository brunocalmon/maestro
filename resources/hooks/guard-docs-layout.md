---
kind: hook
name: guard-docs-layout
description: >-
  With the workflow on, refuses creating, directly under the docs root, a folder
  that is not one of the ten kinds or a file other than README.md.
event: before-tool
tools: Edit|Write|MultiEdit|NotebookEdit|Bash|mcp__.*(execute|run_in_terminal|shell).*
blocking: true
self_check:
  - Does this stay silent with the workflow off, for anything inside a kind and for what already exists, and does the refusal name the ten kinds?
---

## Why this exists

The root of the docs folder lists kinds of document, and nothing else (ADR 0028).
Text cannot refuse a wrong folder; this guard does, for `mkdir`, `mv`, `cp` and
`git mv` in a shell and for the file tools.

The rules are in the `maestro guard docs-layout` command; this script only calls it.
When `maestro` cannot be found or the call fails, the action goes through with a
warning: a broken installation must not stop all work.

## Script

```sh
_maestro="${MAESTRO_BIN_maestro:-}"
[ -f "$_maestro" ] || _maestro=$(command -v maestro 2>/dev/null)
if [ -z "$_maestro" ]; then
  echo "guard-docs-layout: maestro was not found at the recorded path or on PATH; the action is allowed unchecked." >&2
else
  case "$_maestro" in
    *.js) _answer=$(printf '%s' "$HOOK_INPUT" | node "$_maestro" guard docs-layout "$PROJECT_DIR") ;;
    *) _answer=$(printf '%s' "$HOOK_INPUT" | "$_maestro" guard docs-layout "$PROJECT_DIR") ;;
  esac
  _status=$?
  if [ "$_status" -ne 0 ]; then
    echo "guard-docs-layout: the call to maestro failed (exit $_status); the action is allowed unchecked." >&2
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
