---
kind: hook
name: maestro-context-session
description: >-
  At session start of the maestro, adds the output of `maestro context`, the
  drift of .maestro/config.yaml, to the session context.
event: session-start
blocking: false
self_check:
  - Does it stay silent for a session whose agent_type is not maestro, and with no drift?
  - Does it leave the working tree untouched and exit 0, also with no maestro binary?
---

## Why this exists

A report that someone has to remember to run does not keep the config current.
Only the maestro session gets it, so that ordinary sessions in the same
repository stay as they are.

The rules are in the `maestro context` command; this script only calls it. It is
silent when `maestro` cannot be found, and when the call fails, as it does with a
`maestro` older than the command.

## Script

```sh
if [ "$(_hook_str agent_type)" = maestro ]; then
  _maestro="${MAESTRO_BIN_maestro:-}"
  [ -f "$_maestro" ] || _maestro=$(command -v maestro 2>/dev/null)
  if [ -n "$_maestro" ]; then
    case "$_maestro" in
      *.js) _report=$(cd "$PROJECT_DIR" 2>/dev/null && node "$_maestro" context 2>/dev/null) ;;
      *) _report=$(cd "$PROJECT_DIR" 2>/dev/null && "$_maestro" context 2>/dev/null) ;;
    esac && context=$_report
  fi
fi
```
