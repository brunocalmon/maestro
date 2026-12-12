#!/usr/bin/env bash
HOOK_INPUT=$(cat)
decision=allow
message=''
context=''
PROJECT_DIR="${CLAUDE_PROJECT_DIR:-$PWD}"
_hook_flat=$(printf '%s' "$HOOK_INPUT" | tr '\n' ' ')
_hook_str() { printf '%s' "$_hook_flat" | sed -n "s/.*\"$1\"[[:space:]]*:[[:space:]]*\"\\(\\([^\"\\\\]\\|\\\\.\\)*\\)\".*/\\1/p" | head -n 1; }
HOOK_TOOL=$(_hook_str tool_name)
HOOK_SESSION=$(_hook_str session_id)
HOOK_PROMPT=$(_hook_str prompt)
HOOK_FILE=$(_hook_str file_path)
[ -n "$HOOK_FILE" ] || HOOK_FILE=$(_hook_str path)
_hook_commands() { printf '%s' "$_hook_flat" | LC_ALL=C awk -v mode="$1" '
  function item(s) { if (mode == "list") printf "%s", s }
  function rest(s) { if (mode == "rest") printf "%s", s }
  {
    n = split($0, part, "\"")
    rest(part[1])
    for (i = 2; i <= n; i += 2) {
      key = part[i]; whole = 1
      take = depth == 1 || value
      if (take) { item(sep part[i]); sep = "\n" }
      if (!depth) rest("\"" part[i])
      while (i < n) {
        len = length(part[i]); slashes = 0
        while (slashes < len && substr(part[i], len - slashes, 1) == "\\") slashes++
        if (slashes % 2 == 0) break
        i++; whole = 0
        if (take) item("\"" part[i])
        if (!depth) rest("\"" part[i])
      }
      if (!depth && i < n) rest("\"")
      after = part[i + 1]
      value = depth == 2 && kind == "{" && whole && key == "command" && after ~ /^[ \t\r]*:[ \t\r]*$/
      if (!depth && whole && key == "commands" && match(after, /^[ \t\r]*:[ \t\r]*\[/)) {
        rest(substr(after, 1, RLENGTH)); after = substr(after, RLENGTH + 1); depth = 1
      }
      if (!depth) { rest(after); continue }
      len = length(after)
      for (j = 1; j <= len && depth; j++) {
        c = substr(after, j, 1)
        if (c == "[" || c == "{") { if (++depth == 2) kind = c }
        else if (c == "]" || c == "}") depth--
      }
      if (!depth) rest(substr(after, j - 1))
    }
  }'; }
_hook_list=''
case "$_hook_flat" in
  *'"commands"'*)
    # When awk fails, the raw event is judged, one string per line, as a batch is.
    if _hook_list=$(_hook_commands list) && _hook_rest=$(_hook_commands rest); then _hook_flat=$_hook_rest
    else _hook_list=$(printf '%s' "$HOOK_INPUT" | tr '"' '\n'); _hook_flat=$HOOK_INPUT; fi ;;
esac
HOOK_COMMAND=$(_hook_str command)
if [ -z "$HOOK_COMMAND" ]; then
  _hook_lang=$(_hook_str language)
  case "${_hook_lang:-shell}" in shell|bash|sh|zsh) HOOK_COMMAND=$(_hook_str code) ;; esac
fi
[ -n "$HOOK_COMMAND" ] || HOOK_COMMAND=$_hook_list

HOOK_EVENT="after-tool"
HOOK_TARGET_EVENT="PostToolUse"
MAESTRO_BIN_maestro='/home/bcalmon/Projects/maestro/dist/cli.js'

# >>> hook fragment
_crg="${MAESTRO_BIN_code_review_graph:-$(command -v code-review-graph 2>/dev/null)}"
if [ -n "$_crg" ]; then
  _state="$PROJECT_DIR/.maestro/state"
  _hash=""
  if git -C "$PROJECT_DIR" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    if command -v sha256sum >/dev/null 2>&1; then
      _hash=$(git -C "$PROJECT_DIR" status --porcelain -- . ':(exclude).maestro' ':(exclude).code-review-graph' 2>/dev/null | sha256sum | cut -d' ' -f1)
    else
      _hash=$(git -C "$PROJECT_DIR" status --porcelain -- . ':(exclude).maestro' ':(exclude).code-review-graph' 2>/dev/null | shasum -a 256 | cut -d' ' -f1)
    fi
  fi
  _prev=""
  [ -f "$_state/crg-tree.hash" ] && _prev=$(cat "$_state/crg-tree.hash" 2>/dev/null)
  if [ -z "$_hash" ] || [ "$_hash" != "$_prev" ]; then
    (cd "$PROJECT_DIR" && "$_crg" update --brief >/dev/null 2>&1)
    if [ -n "$_hash" ]; then
      mkdir -p "$_state" 2>/dev/null
      printf '%s\n' "$_hash" > "$_state/crg-tree.hash" 2>/dev/null
    fi
  fi
fi

# <<< hook fragment

_hook_mode() { printf '%s' "$HOOK_INPUT" | tr '\n' ' ' | LC_ALL=C awk '
  {
    n = split($0, part, "\"")
    for (i = 1; i <= n; i++) {
      len = length(part[i])
      for (j = 1; j <= len; j++) {
        c = substr(part[i], j, 1)
        if (c == "{" || c == "[") { if (!depth && (opened++ || c != "{")) bad = 1; depth++ }
        else if (c == "}" || c == "]") { if (--depth < 0) bad = 1 }
        else if (!depth && c != " " && c != "\t" && c != "\r") bad = 1
      }
      if (i == n) break
      first = ++i
      while (i < n) {
        len = length(part[i]); slashes = 0
        while (slashes < len && substr(part[i], len - slashes, 1) == "\\") slashes++
        if (slashes % 2 == 0) break
        i++
      }
      if (i == n || !depth) { bad = 1; break }
      if (value) { if (first == i) mode = part[i]; value = 0 }
      else if (depth == 1 && first == i && part[i] == "permission_mode" && part[i + 1] ~ /^[ \t\r]*:[ \t\r]*$/) { found++; value = 1 }
    }
  }
  END { if (!bad && !depth && found == 1) print mode }'; }
_hook_json() { LC_ALL=C awk '
  BEGIN { for (i = 1; i < 32; i++) code[sprintf("%c", i)] = sprintf("\\u%04x", i) }
  {
    if (NR > 1) printf "\\n"
    len = length($0)
    for (i = 1; i <= len; i++) {
      c = substr($0, i, 1)
      if (c == "\\" || c == "\"") printf "\\%s", c
      else if (c in code) printf "%s", code[c]
      else printf "%s", c
    }
  }'; }

# Emits the decision the fragment set. Without this, the fragment doesn't block.
case "$decision" in
  deny) printf '%s\n' "$message" >&2; exit 2 ;;
  ask)
    if [ "$HOOK_TARGET_EVENT" = PreToolUse ]; then
      case "$(_hook_mode)" in
        default|acceptEdits|auto|dontAsk)
          _hook_why=$(printf '%s' "$message" | _hook_json) &&
            printf '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"%s"}}\n' "$_hook_why" &&
            exit 0 ;;
      esac
    fi
    printf '%s\n' "$message" >&2; exit 2 ;;
esac
if [ -n "$context" ]; then
  _hook_ctx=$(printf '%s' "$context" | tr '\n' ' ' | sed 's/\\/\\\\/g; s/"/\\"/g')
  printf '{"hookSpecificOutput":{"hookEventName":"%s","additionalContext":"%s"}}\n' "$HOOK_TARGET_EVENT" "$_hook_ctx"
fi
exit 0