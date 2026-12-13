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

HOOK_EVENT="before-shell"
HOOK_TARGET_EVENT="PreToolUse"
MAESTRO_BIN_maestro='/home/bcalmon/Projects/maestro/dist/cli.js'
exec 7>&1 1>&2

# >>> hook fragment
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

# Wholesale environment dumps: `env` or `printenv` with no argument, in text a
# shell would run. Quoted arguments of programs that never run them, and
# here-documents no shell reads, are data. Data still counts when the same
# command may feed it to a shell (a pipe into one, or a file or variable that is
# run later). Where it cannot tell, it stops.
# Text handed to something that can start a process (interpreter code with a
# process call, awk, sed e, rg --pre) gets the plain pattern further down, which
# reads the command as it arrived, quotes and all.
# No apostrophe may appear inside the awk program.
case "$HOOK_COMMAND" in
*env*)
  if ! dumped=$(printf '%s\n' "$HOOK_COMMAND" | LC_ALL=C awk '
function base(w) { sub(/.*\//, "", w); return w }
function isshell(w) { return w ~ /^(sh|bash|zsh|dash|ksh|ash|fish|csh|tcsh)$/ || w ~ /^[$][{]?SHELL[}]?$/ }
# ctx says what becomes of the text: "live" runs, "data" is printed or passed
# on, "stored" goes to a file or a variable.
function inner(ctx, kind) { return ctx == "live" ? kind : ctx }
# For text that cannot be parsed: anything that looks like a dump counts.
function rough(s, ctx) {
  if (s ~ /(^|[;&|(`\n"\047])[ \t]*(printenv|env)[ \t]*($|[;&|)`\n"\047])/) hit[ctx] = 1
}
function parse(s, ctx,    saved) {
  if (level > 8) { rough(s, ctx); return }
  level++; saved = bad; bad = 0
  cmds(s, 1, "", ctx)
  if (bad) rough(s, ctx)
  bad = saved; level--
}
# The substitutions of a here-document with an unquoted delimiter always run.
function subs(s, ctx,    i, n, c) {
  n = length(s)
  for (i = 1; i <= n; i++) {
    c = substr(s, i, 1)
    if (c == "\\") i++
    else if (c == "`") i = cmds(s, i + 1, "`", ctx)
    else if (c == "$" && substr(s, i + 1, 1) == "(") i = cmds(s, i + 2, ")", ctx)
  }
}
function join(a, i, n,    v) { for (; i <= n; i++) v = v a[i] " "; return v }
# A program word that is only a variable or a substitution cannot be read.
function unread(w) { return w ~ /^[$]([{]?[A-Za-z_][A-Za-z0-9_]*[}]?)?$/ }
# Marks interpreters; their code is searched for process calls at the end.
function interp(w, ctx) {
  if (w ~ /^((python|pypy)[0-9.]*|node|nodejs|bun|deno|tsx|ts-node)$/) mark["code", ctx] = 1
  if (w ~ /^(ruby|perl|php)[0-9.]*$/) mark["script", ctx] = 1
}
# Does this awk program call system() or pipe to or from a command?
function awkruns(p) {
  if (unread(p) || p ~ /system|@/) return 1
  gsub(/[|][|]/, " ", p); gsub(/"[^"]*"/, "\"\"", p); gsub(/\/[^\/\n]*\//, "//", p)
  return p ~ /[|]&?[ \t]*getline|print[^;}\n]*[|]/
}
# Does this sed script use the e command or the e flag of s?
function sedruns(p) {
  return unread(p) || p ~ /(^|[;{}\n,])[ \t]*(\/[^\/\n]*\/[IM]?[ \t]*!?[ \t]*)?e/ || p ~ /[0-9$!][ \t]*e/ || p ~ /[^A-Za-z0-9 \t\n][gpiImM0-9]*e[gpiImM0-9]*[ \t]*($|[;}\n]|w )/
}
# Marks awk, sed and rg commands that can start a process from their text.
function starts(a, i, n, ctx,    cmd, k, w, given, first) {
  cmd = base(a[i])
  for (k = i + 1; k <= n; k++) {
    w = a[k]
    if (cmd == "rg" && w ~ /^--pre(=|$)/) mark["program", ctx] = 1
    if (cmd ~ /^[gm]?awk$/ && (w ~ /^(-f|-E|--file|--exec)/ || awkruns(w))) mark["program", ctx] = 1
    if (cmd == "sed") {
      if (w ~ /^(-[A-Za-z]*f|--file)/) mark["program", ctx] = 1
      else if (w ~ /^(-[nrEsz]*e|--expression)$/) { given = 1; if (sedruns(a[++k])) mark["program", ctx] = 1 }
      else if (w ~ /^--expression=/) { given = 1; sub(/^[^=]*=/, "", w); if (sedruns(w)) mark["program", ctx] = 1 }
      else if (w !~ /^-/ && first == "") first = w
    }
  }
  if (first != "" && !given && sedruns(first)) mark["program", ctx] = 1
}
function marked(kind) { return mark[kind, "live"] || (mark[kind, "data"] && fed) || (mark[kind, "stored"] && (fed || scripted)) }
# Judges the words a[i..n] of one command and says what reads its input.
function run(a, i, n, ctx, hidden,    w, o, v, k, takes, cmd, isdata, kind, inline, operand, sub_, config) {
  for (; i <= n; i++) {
    w = base(a[i])
    if (a[i] ~ /^[A-Za-z_][A-Za-z0-9_]*[+]?=/) {
      v = a[i]; sub(/^[^=]*=/, "", v)
      if (v ~ /[ \t\n;&|()`]/) parse(v, inner(ctx, "stored"))
      continue
    }
    if (a[i] ~ /^(if|then|elif|else|while|until|do|coproc|!|[{])$/) continue
    if (a[i] == "function") { i++; continue }
    if (w !~ /^(env|sudo|doas|command|builtin|exec|nohup|nice|setsid|stdbuf|timeout|time|ionice|xargs)$/) break
    if (w == "env" && i == n) { if (!hidden) hit[ctx] = 1; return "data" }
    takes = "^-[of]$"
    if (w == "sudo" || w == "doas") takes = "^-[ugCDhprtURT]$"
    if (w == "timeout") takes = "^-[ks]$"
    if (w == "nice" || w == "ionice") takes = "^-[nc]$"
    if (w == "env") takes = "^-[uC]$"
    if (w == "stdbuf") takes = "^-[ioe]$"
    if (w == "exec") takes = "^-a$"
    if (w == "xargs") takes = "^-[IELPadns]$"
    while (i < n && a[i + 1] ~ /^-/) {
      o = a[++i]
      if (w == "sudo" && o ~ /^-[si]$/ && i == n) { if (ctx == "live") fed = 1; return "live" }
      if (w == "env" && o ~ /^(-S|--split-string)/) {
        v = o; sub(/^(-S|--split-string=?)/, "", v)
        if (v == "" && i < n) v = a[++i]
        parse(v, ctx)
      } else if (o ~ takes) i++
    }
    if (w == "timeout") i++
  }
  if (i > n) return "live"
  cmd = base(a[i])
  if (cmd == "printenv") { if (i == n && !hidden) hit[ctx] = 1; return "data" }
  if (isshell(cmd) || isshell(a[i]) || cmd == "su") {
    for (k = i + 1; k <= n; k++) {
      if (a[k] ~ /^(-[A-Za-z]*c|--command)$/) {
        inline = 1
        if (k < n) { parse(a[++k], ctx); if (a[k] ~ /[$]|[{][}]/ && ctx == "live") fed = 1 }
      } else if (a[k] ~ /^[-+][A-Za-z]*[oO]$/) k++
      else if (a[k] == "-s") { if (ctx == "live") fed = 1 }
      else if (a[k] !~ /^[-+]/) {
        operand = 1
        if (a[k] ~ /^(<|[$]|\/dev\/stdin)/ && ctx == "live") fed = 1
        if (a[k] ~ /[ \t\n;&|()`]/) parse(a[k], ctx)
      }
    }
    if (!inline && ctx == "live") { if (operand && cmd != "su") scripted = 1; else fed = 1 }
    return "live"
  }
  interp(cmd, ctx); starts(a, i, n, ctx)
  # A command name held in a variable may be any interpreter.
  if (a[i] ~ /^[$]/) mark["code", ctx] = mark["script", ctx] = 1
  if (a[i] ~ /^[$]/ && ctx == "live") fed = 1
  if (a[i] ~ /^[.\/~]/ && ctx == "live") scripted = 1
  if (cmd == "eval") {
    v = join(a, i + 1, n); parse(v, ctx)
    if (v ~ /[$]/ && ctx == "live") fed = 1
    return "live"
  }
  if (cmd == "source" || cmd == ".") {
    if (ctx == "live") { if (a[i + 1] ~ /^(<|[$]|\/dev\/stdin)/) fed = 1; else scripted = 1 }
    return "live"
  }
  if (cmd == "ssh") {
    for (k = i + 1; k <= n && a[k] ~ /^-/; k++) if (a[k] ~ /^-[bcDEeFIiJLlmOoPpQRSWw]$/) k++
    if (k >= n) { if (ctx == "live") fed = 1 } else parse(join(a, k + 1, n), ctx)
    return "live"
  }
  if (cmd == "watch") {
    for (k = i + 1; k <= n && a[k] ~ /^-/; k++) if (a[k] ~ /^-[nq]$/) k++
    parse(join(a, k, n), ctx)
    return "live"
  }
  if (cmd ~ /^(export|local|declare|readonly|typeset)$/) {
    for (k = i + 1; k <= n; k++) {
      v = a[k]; sub(/^[A-Za-z_][A-Za-z0-9_]*[+]?=/, "", v)
      if (v ~ /[ \t\n;&|()`]/) parse(v, inner(ctx, "stored"))
    }
    return "data"
  }
  if (cmd == "trap" && i < n) parse(a[i + 1], ctx)
  if (cmd ~ /^(at|batch|crontab|parallel)$/ && ctx == "live") fed = 1
  # Programs that do not run their arguments or their input.
  isdata = cmd ~ /^(echo|printf|grep|egrep|fgrep|rg|ag|sed|jq|cat|head|tail|less|more|wc|sort|uniq|cut|tr|tee|diff|ls|test|\[|\[\[|cd|mkdir|touch|rm|cp|mv|read)$/
  if (cmd ~ /^[gm]?awk$/) {
    isdata = 1
    for (k = i + 1; k <= n; k++) if (a[k] ~ /system|getline|[|][ \t]*"/) isdata = 0
  }
  if (cmd == "git") {
    for (k = i + 1; k <= n && a[k] ~ /^-/; k++) {
      if (a[k] == "-c") config = 1
      if (a[k] == "-c" || a[k] == "-C") k++
    }
    sub_ = a[k]
    isdata = !config && sub_ ~ /^(commit|log|grep|tag|notes|show|diff|status|add|blame|ls-files|stash)$/
  }
  if (cmd == "gh") isdata = a[i + 1] ~ /^(pr|issue|release|search|api)$/
  if (isdata) {
    kind = hidden || cmd == "tee" ? "stored" : "data"
    for (k = i + 1; k <= n; k++)
      if (a[k] ~ /[ \t\n;&|()`]/ || cmd == "echo" || cmd == "printf") parse(a[k], inner(ctx, kind))
    return kind
  }
  # Anything else may run what it is given.
  for (k = i + 1; k <= n; k++) {
    if (isshell(base(a[k]))) return run(a, k, n, ctx, hidden)
    interp(base(a[k]), ctx)
    if (base(a[k]) ~ /^([gm]?awk|sed|rg)$/) starts(a, k, n, ctx)
    if (a[k] ~ /[ \t\n;&|()`]/) parse(a[k], ctx)
  }
  if (cmd ~ /^(python[0-9.]*|node|ruby|perl|php|deno)$/) return hidden ? "stored" : "data"
  return "live"
}
# One frame per nesting level holds the command being read.
function reset(f) { word[f] = redir[f] = fd[f] = ""; has[f] = argc[f] = strings[f] = hidden[f] = 0 }
function flush(f,    w, r) {
  if (!has[f]) return
  w = word[f]; r = redir[f]
  if (r == "") argv[f, ++argc[f]] = w
  else if (r == "<<<") here[f, ++strings[f]] = w
  else if (r ~ />/ && (fd[f] == "" || fd[f] == "1") && !(r ~ /&$/ && w ~ /^[0-9-]+$/) && w !~ /^\/dev\/(stdout|stderr|tty)$/) hidden[f] = 1
  word[f] = redir[f] = fd[f] = ""; has[f] = 0
}
function finish(f, ctx,    a, k, n, reader) {
  flush(f)
  n = argc[f]
  if (n || strings[f]) {
    for (k = 1; k <= n; k++) a[k] = argv[f, k]
    reader = run(a, 1, n, ctx, hidden[f])
    for (k = 1; k <= strings[f]; k++) parse(here[f, k], reader == "live" ? ctx : inner(ctx, reader))
    for (k = 1; k <= docs[f]; k++) if (owner[f, k] == "") owner[f, k] = reader
  }
  reset(f)
}
# Reads the here-documents that start after the line break at i.
function bodies(s, i, f, ctx,    L, m, j, k, line, w, body, who) {
  m = split(substr(s, i + 1), L, "\n")
  j = 1
  for (k = 1; k <= docs[f]; k++) {
    body = ""
    for (; j <= m; j++) {
      line = w = L[j]
      i += length(line) + 1
      if (dash[f, k]) sub(/^\t+/, "", w)
      if (w == tag[f, k]) { j++; break }
      body = body line "\n"
    }
    who = owner[f, k]
    parse(body, who == "" || who == "live" ? ctx : inner(ctx, who))
    if (!literal[f, k]) subs(body, ctx)
  }
  docs[f] = 0
  return i
}
# The position of the "))" that closes the arithmetic at p, or 0.
function arith(s, p, ctx,    i, n, c, d, v) {
  if (substr(s, p, 2) != "((") return 0
  n = length(s)
  for (i = p; i <= n; i++) {
    c = substr(s, i, 1)
    if (c == "(") d++
    else if (c == ")") {
      if (--d == 1) {
        if (substr(s, i + 1, 1) != ")") return 0
        v = substr(s, p + 2, i - p - 2)
        if (v ~ /`|[$][(]/) subs(v, ctx)
        return i + 1
      }
    }
  }
  return 0
}
function quoted(s, i, f, ctx,    n, c, d, e) {
  n = length(s)
  for (; i <= n; i++) {
    c = substr(s, i, 1); d = substr(s, i + 1, 1)
    if (c == "\"") return i
    if (c == "\\") {
      if (d ~ /[$`"\\]/) word[f] = word[f] d; else if (d != "\n") word[f] = word[f] c d
      i++
    } else if (c == "`") {
      i = cmds(s, i + 1, "`", ctx); word[f] = word[f] "$"
    } else if (c == "$" && d == "(") {
      e = arith(s, i + 1, ctx)
      i = e ? e : cmds(s, i + 2, ")", ctx)
      word[f] = word[f] "$"
    } else word[f] = word[f] c
  }
  bad = 1
  return n
}
# Reads commands from i up to closer and returns where it stopped.
function cmds(s, i, closer, ctx,    f, n, c, d, t, e, w, q) {
  f = ++frames
  reset(f); docs[f] = 0
  n = length(s)
  for (; i <= n; i++) {
    c = substr(s, i, 1); d = substr(s, i + 1, 1)
    if (c == "\\") { if (d != "\n") { word[f] = word[f] d; has[f] = 1 }; i++; continue }
    if (c == "\047") {
      t = index(substr(s, i + 1), c)
      if (!t) { bad = 1; t = n - i + 1 }
      word[f] = word[f] substr(s, i + 1, t - 1); has[f] = 1; i += t
      continue
    }
    if (c == "\"") { i = quoted(s, i + 1, f, ctx); has[f] = 1; continue }
    if (c == "$" && d == "\047") {
      for (i += 2; i <= n; i++) {
        c = substr(s, i, 1)
        if (c == "\047") break
        if (c == "\\") { c = substr(s, ++i, 1); if (c == "n") c = "\n" }
        word[f] = word[f] c
      }
      if (i > n) bad = 1
      has[f] = 1
      continue
    }
    if (c == "$" && d == "(") {
      e = arith(s, i + 1, ctx)
      i = e ? e : cmds(s, i + 2, ")", ctx)
      word[f] = word[f] "$"; has[f] = 1
      continue
    }
    if (c == "`") {
      if (closer == c) break
      i = cmds(s, i + 1, c, ctx); word[f] = word[f] "$"; has[f] = 1
      continue
    }
    if (c == "#" && !has[f]) {
      while (i < n && substr(s, i + 1, 1) != "\n" && !(closer == "`" && substr(s, i + 1, 1) == "`")) i++
      continue
    }
    if (c == " " || c == "\t") { flush(f); continue }
    if (c == "<" && d == "<" && substr(s, i + 2, 1) != "<") {
      flush(f)
      t = i + 2; w = ""; q = 0
      dash[f, ++docs[f]] = substr(s, t, 1) == "-"
      if (dash[f, docs[f]]) t++
      while (substr(s, t, 1) ~ /^[ \t]$/) t++
      for (; t <= n && substr(s, t, 1) !~ /[ \t\n;&|<>()`]/; t++) {
        e = substr(s, t, 1)
        if (e ~ /[\\"\047]/) q = 1; else w = w e
      }
      tag[f, docs[f]] = w; literal[f, docs[f]] = q; owner[f, docs[f]] = ""
      i = t - 1
      continue
    }
    if (c == "<" || c == ">" || (c == "&" && d == ">")) {
      if (c != "&" && d == "(") { i = cmds(s, i + 2, ")", ctx); word[f] = word[f] "<()"; has[f] = 1; continue }
      if (word[f] ~ /^[0-9]+$/) { w = word[f]; word[f] = ""; has[f] = 0 } else { flush(f); w = "" }
      fd[f] = w; redir[f] = c
      while (substr(s, i + 1, 1) ~ /[<>&|]/) redir[f] = redir[f] substr(s, ++i, 1)
      continue
    }
    if (c == "(") {
      e = arith(s, i, ctx)
      if (e) { i = e; continue }
      finish(f, ctx); i = cmds(s, i + 1, ")", ctx)
      continue
    }
    # Outside a subshell a ")" ends a case pattern, which does not run.
    if (c == ")") { if (closer == c) break; reset(f); continue }
    if (c ~ /[;&|\n]/) {
      finish(f, ctx)
      if (c == "\n" && docs[f]) i = bodies(s, i, f, ctx)
      continue
    }
    word[f] = word[f] c; has[f] = 1
  }
  finish(f, ctx)
  if (closer != "" && i > n) bad = 1
  return i
}
{
  raw = $0
  # The command arrives still escaped as a JSON string.
  gsub(/\\\\/, "\001", raw); gsub(/\\n/, "\n", raw); gsub(/\\t/, "\t", raw); gsub(/\\r/, "", raw)
  gsub(/\\"/, "\"", raw); gsub(/\\\//, "/", raw); gsub(/\001/, "\\", raw)
  all = all raw "\n"
  parse(raw, "live")
}
END {
  if (hit["live"] || (hit["data"] && fed) || (hit["stored"] && (fed || scripted))) { print "dump"; exit }
  calls = "subprocess|child_process|popen|Popen|spawn|passthru|shell_exec|proc_open|pcntl_|check_output|check_call|getoutput|getstatusoutput|pexpect|plumbum|execSync|execFile|__import__|importlib|getattr|Deno[.](Command|run)|[$]`"
  calls = calls "|(^|[^A-Za-z0-9_])(system|exec[lvpe]*|eval|fork|forkpty)[ \t]*[(]|os[.](system|exec|fork|startfile)|pty[.]|from[ \t]+(os|pty|sh)[ \t]+import|import[ \t]+(os|pty)[ \t]+as"
  calls = calls "|(require|import)[ \t]*[(][ \t]*[^\"\047 \t)]"
  if (marked("program") || (marked("code") && all ~ calls) ||
      (marked("script") && (all ~ calls || all ~ /`|%x|(^|[^A-Za-z0-9_])(system|exec|open|qx|syscall|IO[.]|Open3)/))) print "spawn"
}')
  then
    # Without awk the command is judged as it arrived.
    dumped=spawn
  fi
  if [ "$dumped" = spawn ]; then
    printf '%s' "$HOOK_COMMAND" | grep -qE \
      '(^|[;&|]|&&|\|\|)[[:space:]]*(printenv|env)([[:space:]]*$|[[:space:]]*\|)' && dumped=dump
  fi
  if [ "$dumped" = dump ]; then
    decision=deny
    message="$reason"
  fi
  ;;
esac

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

# <<< hook fragment
exec 1>&7 7>&-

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