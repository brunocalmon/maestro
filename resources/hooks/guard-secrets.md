---
kind: hook
name: guard-secrets
description: >-
  Block shell commands that would print credential files into the transcript,
  where they become part of the conversation and any log of it.
event: before-shell
tools: Bash|mcp__.*(execute|run_in_terminal|shell).*
blocking: true
self_check:
  - Does this block the read paths without blocking ordinary work on the same files?
---

## Why this exists

A secret printed into a transcript has left the machine. It is in the
conversation, in whatever logs the editor keeps, and in any context sent onward.
Deleting the file afterwards does not undo that.

The check is deliberately narrow: it blocks commands that *display* a
credential file or a secret variable, not commands that reference one. Editing
`.env`, or a script that reads it at runtime, is ordinary work and stays allowed.

It is not a shell interpreter. It stops the common accidental forms, not a
command written to get around it.

## Script

```sh
reason='Blocked: this command would print credentials into the transcript, where they cannot be recalled. Read the file with an editor tool, or reference the variable without displaying it.'

# A display command whose target really is a credential file. The trailing
# boundary matters: without it, ".env" also matches "notes.environment".
# `;`, `&` and `|` count as boundaries too, so `cat .env; pwd` is still caught.
# A batch tool puts each of its commands on its own line.
if printf '%s' "$HOOK_COMMAND" | grep -qE \
  '(^|[;&|]|&&|\|\|)[[:space:]]*(cat|less|more|head|tail|bat|xxd|od|strings)([[:space:]]+-[^[:space:]]+)*[[:space:]]+[^[:space:]]*(\.env([.[:space:];&|"'"'"']|$)|id_rsa|id_ed25519|id_ecdsa|\.pem([[:space:];&|"'"'"']|$)|\.p12|\.pfx|\.netrc|credentials|secrets?\.(ya?ml|json|toml))'
then
  decision=deny
  message="$reason"
fi

# Wholesale environment dumps. Anchored to command position so a commit message
# or prompt that merely mentions printenv is not treated as running it.
if printf '%s' "$HOOK_COMMAND" | grep -qE \
  '(^|[;&|]|&&|\|\|)[[:space:]]*(printenv|env)([[:space:]]*$|[[:space:]]*\|)'
then
  decision=deny
  message="$reason"
fi

# The same leaks in the forms the two patterns above cannot see: arguments
# before the file, quoting, and secret variables. This splits the command into
# words as a shell would, so a quoted mention is not mistaken for a command.
# No apostrophe may appear inside the awk program.
if [ "$(printf '%s' "$HOOK_COMMAND" | awk '
function secret(name) {
  return name == "KEY" || name == "PASS" || toupper(name) ~ /TOKEN|SECRET|PASSWORD|PASSWD|PASSPHRASE|CREDENTIAL|API_?KEY|ACCESS_?KEY|PRIVATE_?KEY|_(KEY|PWD|PASS)$/
}
function file(w) {
  if (w ~ /\.env($|\.)|id_rsa|id_ed25519|id_ecdsa|\.pem$|\.p12|\.pfx|\.netrc|credentials|secrets?\.(ya?ml|json|toml)/) leak = 1
}
function flush() {
  if (!has) return
  if (redir == "") { argv[++argc] = word; shows[argc] = expands }
  else if (redir == "<") input[++inputs] = word
  else if (redir ~ />/ && (fd == "" || fd == "1") && !(redir ~ /&$/ && word ~ /^[0-9-]$/) && word !~ /^\/dev\/(stdout|stderr|tty)$/) hidden = 1
  word = redir = ""; has = expands = 0
}
function finish() {
  flush()
  if (!(depth && captured[depth])) judge()
  argc = inputs = hidden = 0; redir = ""
}
# grep and sed: the first operand is the pattern or script unless a flag gave
# it, and some flags mean nothing from the file is printed.
function filtered(s, takes, quiet, quietLong,    k, j, w, c, last, given, n, operand) {
  for (k = s + 1; k <= argc; k++) {
    w = argv[k]
    if (!last && w == "--") last = 1
    else if (!last && w ~ /^--/) {
      if (w ~ quietLong) return
      if (w ~ /^--(regexp|file|expression)(=|$)/) given = 1
      if (w ~ /^--(regexp|file|expression|max-count|after-context|before-context|context|label)$/) k++
    } else if (!last && w ~ /^-./) {
      for (j = 2; j <= length(w); j++) {
        c = substr(w, j, 1)
        if (index(quiet, c)) return
        if (index(takes, c)) {
          if (c == "e" || c == "f") given = 1
          if (j == length(w)) k++
          break
        }
      }
    } else operand[++n] = w
  }
  for (k = given ? 1 : 2; k <= n; k++) file(operand[k])
  for (k = 1; k <= inputs; k++) file(input[k])
}
function judge(    s, k, w, cmd, names, nul, prints, other) {
  if (hidden) return
  for (s = 1; s <= argc; s++) {
    w = argv[s]
    if (w ~ /(^|\/)(sudo|env|command|exec|nohup|nice)$/) {
      while (s < argc && argv[s + 1] ~ /^-/) s += argv[s + 1] ~ /^-[ugn]$/ ? 2 : 1
    } else if (w !~ /^[A-Za-z_][A-Za-z0-9_]*[+]?=/ && w !~ /^(if|then|elif|else|while|until|do|time|!|[{])$/) break
  }
  if (s > argc) return
  cmd = argv[s]; sub(/.*\//, "", cmd)
  if (cmd == "echo") {
    for (k = s + 1; k <= argc; k++) if (shows[k]) leak = 1
  } else if (cmd == "printenv") {
    for (k = s + 1; k <= argc; k++) {
      if (argv[k] ~ /^(-0|--null)$/) nul = 1
      else if (argv[k] !~ /^-/) { names = 1; if (secret(argv[k])) leak = 1 }
    }
    if (nul && !names) leak = 1
  } else if (cmd == "export") {
    for (k = s + 1; k <= argc; k++) {
      if (argv[k] ~ /^-.*p/) prints = 1
      if (argv[k] ~ /^-.*f|=/) other = 1
    }
    if (s == argc || (prints && !other)) leak = 1
  } else if (cmd ~ /^(grep|egrep|fgrep)$/) {
    filtered(s, "efmABCdD", "qclL", "^--(quiet|silent|count|files-with-matches|files-without-match)$")
  } else if (cmd == "sed") {
    filtered(s, "efl", "i", "^--in-place(=|$)")
  } else if (cmd ~ /^(cat|less|more|head|tail|bat|xxd|od|strings|base64)$/) {
    for (k = s + 1; k <= argc; k++) if (argv[k] !~ /^-/) file(argv[k])
    for (k = 1; k <= inputs; k++) file(input[k])
  }
}
# Each line is one whole command: a batch gives several, and nothing left open
# by one (quote, here-document, subshell) carries into the next.
{
  raw = $0
  text = delim = quote = word = redir = fd = ""
  has = expands = depth = argc = inputs = hidden = 0
  # The command arrives still escaped as a JSON string.
  gsub(/\\\\/, "\001", raw); gsub(/\\n/, "\n", raw); gsub(/\\t/, "\t", raw); gsub(/\\r/, "", raw)
  gsub(/\\"/, "\"", raw); gsub(/\001/, "\\", raw)
  # Heredoc bodies are data, not commands.
  lines = split(raw, line, "\n")
  for (i = 1; i <= lines; i++) {
    if (delim != "") { w = line[i]; sub(/^\t+/, "", w); if (w == delim) delim = ""; continue }
    text = text line[i] "\n"
    if (match(line[i], /(^|[^<])<<-?[ \t]*[\\"\047]?[A-Za-z_][A-Za-z0-9_]*/)) {
      delim = substr(line[i], RSTART, RLENGTH); sub(/^.*<<-?[ \t]*[\\"\047]?/, "", delim)
    }
  }
  n = length(text)
  for (i = 1; i <= n; i++) {
    c = substr(text, i, 1); d = substr(text, i + 1, 1)
    if (quote == "\047") { if (c == quote) quote = ""; else word = word c; continue }
    if (c == "\\") { if (d != "\n") { word = word d; has = 1 }; i++; continue }
    if (c == "$" && match(substr(text, i + 1, 200), /^[{]?[A-Za-z_][A-Za-z0-9_]*/)) {
      name = substr(text, i + 1, RLENGTH); after = substr(text, i + 1 + RLENGTH, 2)
      braced = sub(/^[{]/, "", name)
      # ${NAME:+word} and ${NAME+word} never expand to the value.
      if (secret(name) && !(braced && after ~ /^:?[+]/)) expands = 1
    }
    if (quote == "\"") { if (c == quote) quote = ""; else word = word c; continue }
    if (c == "\047" || c == "\"") { quote = c; has = 1; continue }
    # A comment also ends at ";", so nothing written after one is skipped.
    if (c == "#" && !has) { while (i < n && substr(text, i + 1, 1) !~ /[;\n]/) i++; continue }
    if (c == " " || c == "\t") { flush(); continue }
    if (c == ">" || c == "<" || (c == "&" && d == ">")) {
      if (word ~ /^[0-9]+$/) { fd = word; word = ""; has = 0 } else { flush(); fd = "" }
      redir = c
      while (substr(text, i + 1, 1) ~ /[<>&|]/) redir = redir substr(text, ++i, 1)
      continue
    }
    if (c ~ /[;&|()\n]/) {
      # NAME=$(...) keeps the output in a variable instead of printing it.
      assigns = c == "(" && word ~ /^[A-Za-z_][A-Za-z0-9_]*=[$]$/ && (!argc || argv[1] ~ /^(export|local|declare|readonly)$/)
      if (assigns) { word = ""; has = argc = 0 } else finish()
      if (c == "(") { inherited = depth && captured[depth]; captured[++depth] = assigns || inherited }
      if (c == ")" && depth) depth--
      continue
    }
    word = word c; has = 1
  }
  finish()
}
END { if (leak) print "leak" }')" = leak ]
then
  decision=deny
  message="$reason"
fi
```
