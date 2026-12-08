---
kind: hook
name: guard-destructive
description: >-
  Ask for confirmation before shell commands that discard work irreversibly.
event: before-shell
tools: Bash|mcp__.*(execute|run_in_terminal|shell).*
blocking: true
self_check:
  - Does this ask rather than deny, so deliberate use stays possible?
  - Are the patterns anchored to command position, so a quoted argument that mentions a command is not treated as running it?
---

## Why this exists

These commands are all legitimate and all unrecoverable. The asymmetry is what
matters: confirming one costs a moment, and running one by mistake costs work
that no longer exists anywhere.

It asks rather than denies. A hook that makes a legitimate operation impossible
gets disabled, and then it protects nothing at all.

Every pattern is anchored to **command position** — the start of the command, or
just after a `;`, `|`, `&&` or `||`. Matching anywhere in the string would flag
`git commit -m "remove rm -rf from the docs"`, which runs nothing dangerous. A
guard that trips on ordinary work is a guard that gets switched off.

Destructive SQL is the exception: it lives inside a quoted argument by nature,
so it is matched only when the command also invokes a database client.

A line break starts a command too. The command arrives JSON-escaped, so one
that spans lines is first rewritten with one shell command per line. A break
inside quotes does not start one, and the body of a here-document is left out
unless a shell reads it. It is not a shell interpreter.

## Script

```sh
# A command without a line break is judged exactly as it arrived.
# No apostrophe may appear inside the awk program.
cmd=$(printf '%s\n' "$HOOK_COMMAND" | LC_ALL=C awk '
function base(w) { sub(/.*\//, "", w); return w }
function isname(w) { return w ~ /^(sh|bash|zsh|dash|ksh|ash|fish|csh|tcsh)$/ }
# Do the words a[i..n] run a shell that reads its standard input?
function shell(a, i, n,    w, f, forced, k, m, rest, b) {
  for (; i <= n; i++) {
    w = base(a[i])
    if (w ~ /^(sudo|env|command|exec|nohup|nice|setsid|stdbuf|timeout)$/) {
      while (i < n && a[i + 1] ~ /^-/) {
        f = a[++i]
        if (w == "sudo" && f ~ /^-[si]$/) forced = 1
        if (f ~ (w == "sudo" ? "^-[ugCDhprtU]$" : "^-[nuks]$")) i++
      }
      if (w == "timeout") i++
    } else if (a[i] !~ /^[A-Za-z_][A-Za-z0-9_]*=/ && a[i] !~ /^(if|then|elif|else|while|until|do|time|!|[{])$/) break
  }
  if (i > n) return forced
  if (isname(w) || w == "su" || a[i] ~ /^[$][{]?SHELL[}]?$/) return 1
  if (w == "ssh") {
    for (i++; i <= n && a[i] ~ /^-/; i++) if (a[i] ~ /^-[bcDEeFIiJLlmOoPpQRSWw]$/) i++
    if (i >= n) return 1
    for (k = i + 1; k <= n; k++) rest = rest a[k] " "
    m = split(rest, b, " ")
    return shell(b, 1, m)
  }
  if (w ~ /^(docker|podman|kubectl|distrobox|toolbox|chroot|nsenter)$/)
    for (k = i + 1; k <= n; k++) if (isname(base(a[k]))) return 1
  return 0
}
function add(s) { has[d] = 1; if (length(word[d]) < 200) word[d] = word[d] s }
function flush() {
  if (has[d]) { if (skip[d]) skip[d] = 0; else seg[d] = seg[d] word[d] "\034" }
  word[d] = ""; has[d] = 0
}
function segment(    a, n) {
  flush()
  n = split(seg[d], a, "\034") - 1
  if (n > 0 && shell(a, 1, n)) reads[pipe[d]] = 1
  seg[d] = ""; skip[d] = 0
}
function open(kind) {
  ctx[++top] = kind
  if (kind == "(" || kind == "`") { d++; word[d] = seg[d] = ""; has[d] = skip[d] = 0; pipe[d] = ++pipes }
}
function close_(    kind) {
  kind = ctx[top--]
  if (kind == "(" || kind == "`") { segment(); d-- }
}
# Prints the lines L[from..to] with one command per line. Each call starts its
# own level of quoting and words, so nothing left open by a here-document body
# leaks out of it.
function scan(L, from, to,    top0, d0, delim, dash, owner, docs, k, l, s, n, i, c, e, p, q, joined, first, w) {
  top0 = top; d0 = d
  ctx[++top] = ""; d++
  word[d] = seg[d] = ""; has[d] = skip[d] = 0; pipe[d] = ++pipes
  for (k = from; k <= to; k++) {
    s = L[k]; n = length(s); joined = 0
    for (i = 1; i <= n; i++) {
      c = substr(s, i, 1); e = substr(s, i + 1, 1); q = ctx[top]
      p = i > 1 ? substr(s, i - 1, 1) : ""
      if (q == "\047") { printf "%s", c; if (c == q) close_(); else add(c); continue }
      if (c == "\\") {
        if (i == n) { joined = 1; continue }
        printf "%s", c e; if (q != "A") add(e); i++; continue
      }
      if (q == "A") { printf "%s", c; if (c == "\047") close_(); else add(c); continue }
      if (c == "$" && e == "(") { printf "%s", c; add(c); continue }
      if (c == "`") { printf "%s", c; if (q == c) close_(); else open(c); continue }
      if (q == "\"") {
        printf "%s", c
        if (c == q) close_()
        else if (c == "(" && p == "$") { if (e == "(") { open("a"); open("a"); printf "%s", e; i++ } else open("(") }
        else add(c)
        continue
      }
      if (q == "a") { printf "%s", c; if (c == "(") open("a"); else if (c == ")") close_(); continue }
      if (c == "$" && e == "\047") { printf "%s", c e; open("A"); has[d] = 1; i++; continue }
      if (c == "\047" || c == "\"") { printf "%s", c; open(c); has[d] = 1; continue }
      if (c == "#" && (p == "" || p ~ /[ \t;&|(]/)) { printf "%s", substr(s, i); break }
      if (c == " " || c == "\t") { printf "%s", c; flush(); continue }
      if (c == "(") {
        printf "%s", c
        if (e == "(") { open("a"); open("a"); printf "%s", e; i++ } else open("(")
        continue
      }
      if (c == ")") { printf "%s", c; if (q == "(") close_(); else { segment(); pipe[d] = ++pipes }; continue }
      if (c == "<" && e == "<" && substr(s, i + 2, 1) != "<" && p != "<") {
        flush()
        l = i + 2; w = ""
        dash[++docs] = substr(s, l, 1) == "-"
        if (dash[docs]) l++
        while (substr(s, l, 1) ~ /^[ \t]$/) l++
        for (; l <= n && substr(s, l, 1) !~ /[ \t;&|<>()`]/; l++) w = w substr(s, l, 1)
        gsub(/[\\"\047]/, "", w)
        delim[docs] = w; owner[docs] = pipe[d]
        printf "%s", substr(s, i, l - i); i = l - 1
        continue
      }
      if (c == "<" || c == ">") {
        printf "%s", c
        if (word[d] ~ /^[0-9]+$/) { word[d] = ""; has[d] = 0 } else flush()
        skip[d] = 1
        continue
      }
      if (c == "&" && (e == ">" || p == ">" || p == "<")) { printf "%s", c; continue }
      if (c == "|" && p == ">") { printf "%s", c; continue }
      if (c == ";" || c == "&" || c == "|") {
        printf "%s", c; segment()
        if (c == "|" && e != "|") { if (e == "&") { printf "%s", e; i++ } }
        else { pipe[d] = ++pipes; if (e == c) { printf "%s", e; i++ } }
        continue
      }
      printf "%s", c; add(c)
    }
    if (joined) continue
    q = ctx[top]
    if (q == "\047" || q == "\"" || q == "A" || q == "a") { printf "_"; add(" "); continue }
    segment(); pipe[d] = ++pipes; printf "\n"
    for (l = 1; l <= docs; l++) {
      first = k + 1
      while (k < to) {
        w = L[++k]
        if (dash[l]) sub(/^\t+/, "", w)
        if (w == delim[l]) break
      }
      if (reads[owner[l]]) scan(L, first, w == delim[l] ? k - 1 : k)
    }
    docs = 0
  }
  while (d > d0) { segment(); d-- }
  top = top0
  printf "\n"
}
{
  t = $0
  gsub(/\\\\/, "\001", t)
  if (t !~ /\\n/) { print; next }
  gsub(/\\r/, "", t); gsub(/\\t/, "\t", t); gsub(/\\"/, "\"", t); gsub(/\\\//, "/", t)
  m = split(t, L, /\\n/)
  for (j = 1; j <= m; j++) gsub(/\001/, "\\", L[j])
  scan(L, 1, m)
}')

# Command position: start of string, or immediately after a separator.
POS='(^|[;&|]|&&|\|\|)[[:space:]]*'

if printf '%s' "$cmd" | grep -qE "${POS}rm[[:space:]]+(-[a-zA-Z]*[[:space:]]+)*-?[a-zA-Z]*[rRf][a-zA-Z]*[[:space:]]+/[[:space:]]*$"; then
  decision=deny
  message="Blocked: this deletes from the filesystem root."

elif printf '%s' "$cmd" | grep -qE "${POS}rm[[:space:]]+-[a-zA-Z]*(rf|fr|Rf|fR)"; then
  decision=ask
  message="Recursive force delete. Confirm the path is what you intend before continuing."

elif printf '%s' "$cmd" | grep -qE "${POS}git[[:space:]]+push([[:space:]]+[^;&|]*)?[[:space:]]+(--force([[:space:]]|$)|-f([[:space:]]|$))"; then
  decision=ask
  message="Force push rewrites published history and can discard commits other people have. Confirm the branch and that nobody else is on it."

elif printf '%s' "$cmd" | grep -qE "${POS}git[[:space:]]+(reset[[:space:]]+--hard|clean[[:space:]]+-[a-zA-Z]*f|checkout[[:space:]]+\.[[:space:]]*$)"; then
  decision=ask
  message="This discards uncommitted work permanently. Confirm nothing in the working tree is worth keeping."

# Both on one line: a batch puts each command on its own. The text as it arrived
# keeps a here-document with its client; the split one finds a later line.
elif printf '%s\n%s' "$HOOK_COMMAND" "$cmd" | grep -iE '(psql|mysql|mariadb|sqlite3|mongo|mongosh|redis-cli|clickhouse)' \
  | grep -qiE '(drop[[:space:]]+(table|database|schema)|truncate[[:space:]]+table|delete[[:space:]]+from[^;]*$)'; then
  decision=ask
  message="Destructive database statement. Confirm the target is not production and that a backup exists."
fi
```
