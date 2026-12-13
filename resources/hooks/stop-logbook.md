---
kind: hook
name: stop-logbook
description: >-
  With the ticket workflow on, blocks the end of a turn once when work on a
  ticket branch is not recorded in the ticket's LOGBOOK.md, or when its last
  entry has no valid Records line.
event: stop
blocking: true
self_check:
  - Does this block at most once per turn, and name the logbook and the files it found?
---

## Why this exists

What is not documented did not happen. The ticket's `LOGBOOK.md` is what lets
the next session restart from zero. Each entry also says which documents it
produced: `- Records: <path>, <path>` (existing files) or `- Records: none: <reason>`.
The last `Records:` line of an entry is the one judged.

The rules are in the `maestro guard stop-logbook` command; this script only calls it.
When `maestro` cannot be found or the call fails, the turn ends with a
warning: a broken installation must not stop all work.

## Script

```sh
_maestro="${MAESTRO_BIN_maestro:-}"
[ -f "$_maestro" ] || _maestro=$(command -v maestro 2>/dev/null)
if [ -z "$_maestro" ]; then
  echo "stop-logbook: maestro was not found at the recorded path or on PATH; the turn ends unchecked." >&2
else
  case "$_maestro" in
    *.js) _answer=$(printf '%s' "$HOOK_INPUT" | node "$_maestro" guard stop-logbook "$PROJECT_DIR") ;;
    *) _answer=$(printf '%s' "$HOOK_INPUT" | "$_maestro" guard stop-logbook "$PROJECT_DIR") ;;
  esac
  _status=$?
  if [ "$_status" -ne 0 ]; then
    echo "stop-logbook: the call to maestro failed (exit $_status); the turn ends unchecked." >&2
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
