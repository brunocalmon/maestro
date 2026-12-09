import type { CanonicalEvent, Hook, HookKind } from "./source.js";
import { binVariables, type DependencyResolution } from "./resolve.js";

/** Event name in the format the target uses. */
export type TargetEvent =
  | "PreToolUse" | "PostToolUse" | "Stop" | "SessionStart" | "PreCompact" | "UserPromptSubmit" | "SubagentStart";

/** Where the setup writes each hook's script, relative to the project root. */
export const HOOKS_DIR = ".maestro/hooks";

/** The `command` a settings entry carries for a script hook: a reference, never the script itself. */
export function scriptReference(name: string): string {
  return `"$CLAUDE_PROJECT_DIR/${HOOKS_DIR}/${name}.sh"`;
}

/**
 * Trailing shell comment that gives a dispatch entry an identity of its
 * own. A script entry is recognized by its path; a dispatch entry has no
 * file, and without a marker a second setup couldn't tell its own entry
 * from a third party's and would add it again.
 */
export function dispatchMarker(name: string): string {
  return `# maestro:hook=${name}`;
}

export interface TranslatedHook {
  name: string;
  event: TargetEvent;
  /** The event as the hook declared it, before translation — what the record keeps. */
  canonicalEvent: CanonicalEvent;
  /**
   * Tool-name regex the target matches against. Absent for events that
   * take no matcher (`Stop`, `SessionStart`, ...). Never the hook's name:
   * v0.3.x wrote `matcher: name` and no hook ever fired, because the
   * target only matches tool names.
   */
  matcher?: string;
  blocking: boolean;
  kind: HookKind;
  /** What goes into settings: a reference to the script file, or the dispatch command itself. */
  command: string;
  /** Full body of the script file; absent for dispatch hooks. */
  scriptBody?: string;
  /** Kept for callers that execute the translated hook directly: the script body, or the dispatch command. */
  script: string;
}

const EVENT_MAP: Record<CanonicalEvent, TargetEvent> = {
  "before-shell": "PreToolUse",
  "before-tool": "PreToolUse",
  "after-file-edit": "PostToolUse",
  "after-tool": "PostToolUse",
  stop: "Stop",
  "session-start": "SessionStart",
  "before-compact": "PreCompact",
  "on-prompt": "UserPromptSubmit",
  "subagent-start": "SubagentStart",
};

/** Default matcher per canonical event; `tools:` in the hook overrides it. */
const MATCHER_MAP: Partial<Record<CanonicalEvent, string>> = {
  "before-shell": "Bash",
  "before-tool": "Bash",
  "after-file-edit": "Edit|Write|MultiEdit|NotebookEdit",
  "after-tool": "Edit|Write|MultiEdit|NotebookEdit",
};

/**
 * Converts a canonical hook to the target's format.
 *
 * Returns a structure and doesn't write a file. This separation is
 * deliberate: it's what lets the script's fidelity be verified without
 * touching disk. In v0.2.8, escaping and writing lived on the same path,
 * the escape was consumed twice, and every guard started allowing
 * anything — a defect that survived review because the generated file
 * looked correct.
 */
export function translateForClaudeCode(hook: Hook, bins: DependencyResolution = {}): TranslatedHook {
  const kind: HookKind = hook.kind ?? "script";
  const matcher = hook.tools ?? MATCHER_MAP[hook.event];
  const base = {
    name: hook.name,
    event: EVENT_MAP[hook.event],
    canonicalEvent: hook.event,
    ...(matcher !== undefined ? { matcher } : {}),
    blocking: hook.blocking,
    kind,
  };
  if (kind === "dispatch") {
    // No wrapper: the binary reads the event JSON from stdin and its exit
    // code is the decision. The preamble consumed stdin before the
    // fragment ran, so a dispatched hook never saw the event.
    const command = `${hook.script.trim()} ${dispatchMarker(hook.name)}`;
    return { ...base, command, script: command };
  }
  // The fragment passes through without any transformation, embedded
  // between preamble and postamble. Escaping here and again during
  // serialization is the defect this fatia exists to avoid.
  const scriptBody = wrap(hook, bins);
  return { ...base, command: scriptReference(hook.name), scriptBody, script: scriptBody };
}

/**
 * Wraps the fragment in what makes it executable.
 *
 * The block inside the Markdown isn't a complete script: it reads
 * variables someone needs to supply and communicates via `decision` and
 * `message`, which someone needs to emit. The `guard-destructive`
 * fragment ends at the last `fi` without printing anything — alone, it
 * would never block.
 */
function wrap(hook: Hook, bins: DependencyResolution = {}): string {
  // Stdout carries the decision as JSON, and any other text on it turns an
  // `ask` into an allowed call. A `PreToolUse` fragment that uses `decision`
  // therefore writes to stderr.
  const guarded = EVENT_MAP[hook.event] === "PreToolUse" && /\bdecision=/.test(hook.script);
  return [
    PREAMBLE,
    `HOOK_EVENT=${JSON.stringify(hook.event)}`,
    `HOOK_TARGET_EVENT=${JSON.stringify(EVENT_MAP[hook.event])}`,
    // Known binary locations, resolved once at setup time and handed to
    // the fragment as variables — a fragment that needs a CLI reads
    // `MAESTRO_BIN_<name>` first and falls back to PATH.
    ...binVariables(bins),
    ...(guarded ? ["exec 7>&1 1>&2"] : []),
    "",
    FRAGMENT_START + hook.script + FRAGMENT_END,
    ...(guarded ? ["exec 1>&7 7>&-"] : []),
    POSTAMBLE,
  ].join("\n");
}

/** Extracts the fragment back out, to check the round trip. */
export function unwrap(command: string): string {
  const i = command.indexOf(FRAGMENT_START);
  const j = command.lastIndexOf(FRAGMENT_END);
  if (i < 0 || j < 0) return command;
  return command.slice(i + FRAGMENT_START.length, j);
}

const FRAGMENT_START = "# >>> hook fragment\n";
const FRAGMENT_END = "\n# <<< hook fragment";

const PREAMBLE = [
  "#!/usr/bin/env bash",
  "HOOK_INPUT=$(cat)",
  "decision=allow",
  "message=''",
  "context=''",
  "PROJECT_DIR=\"${CLAUDE_PROJECT_DIR:-$PWD}\"",
  "_hook_flat=$(printf '%s' \"$HOOK_INPUT\" | tr '\\n' ' ')",
  // Extract fields from the JSON, instead of matching against the whole
  // JSON. The raw input also carries prose: a commit message mentioning
  // `rm -rf` would make a guard fire on text, and a guard that gets in the
  // way of normal work gets turned off.
  "_hook_str() { printf '%s' \"$_hook_flat\" | sed -n \"s/.*\\\"$1\\\"[[:space:]]*:[[:space:]]*\\\"\\\\(\\\\([^\\\"\\\\\\\\]\\\\|\\\\\\\\.\\\\)*\\\\)\\\".*/\\\\1/p\" | head -n 1; }",
  "HOOK_TOOL=$(_hook_str tool_name)",
  "HOOK_SESSION=$(_hook_str session_id)",
  // `UserPromptSubmit` (`on-prompt`) carries the user's message in `prompt`
  // — same single-field extraction pattern as the fields
  // above, so an `on-prompt` hook can inspect the message before deciding.
  "HOOK_PROMPT=$(_hook_str prompt)",
  "HOOK_FILE=$(_hook_str file_path)",
  "[ -n \"$HOOK_FILE\" ] || HOOK_FILE=$(_hook_str path)",
  // The command reaches a hook in different fields depending on the tool:
  // `command` (Bash, terminal), `code` + `language`
  // (MCP shell tools — only shell counts), `commands[]` (MCP batch shell
  // tools: strings, or objects whose `command` is read).
  //
  // A `]` or a brace may appear inside any string, so the list is read string
  // by string. Splitting on `"` keeps this linear: a quote preceded by an odd
  // number of backslashes belongs to the string. Each command stays
  // JSON-escaped, as `command` does, so it holds no line break: the commands
  // are joined with one, and a guard judges each line on its own.
  // `list` prints the commands; `rest` prints the event without them, so a
  // field of a list object is not taken for the top-level one.
  "_hook_commands() { printf '%s' \"$_hook_flat\" | LC_ALL=C awk -v mode=\"$1\" '",
  "  function item(s) { if (mode == \"list\") printf \"%s\", s }",
  "  function rest(s) { if (mode == \"rest\") printf \"%s\", s }",
  "  {",
  "    n = split($0, part, \"\\\"\")",
  "    rest(part[1])",
  "    for (i = 2; i <= n; i += 2) {",
  "      key = part[i]; whole = 1",
  "      take = depth == 1 || value",
  "      if (take) { item(sep part[i]); sep = \"\\n\" }",
  "      if (!depth) rest(\"\\\"\" part[i])",
  "      while (i < n) {",
  "        len = length(part[i]); slashes = 0",
  "        while (slashes < len && substr(part[i], len - slashes, 1) == \"\\\\\") slashes++",
  "        if (slashes % 2 == 0) break",
  "        i++; whole = 0",
  "        if (take) item(\"\\\"\" part[i])",
  "        if (!depth) rest(\"\\\"\" part[i])",
  "      }",
  "      if (!depth && i < n) rest(\"\\\"\")",
  "      after = part[i + 1]",
  "      value = depth == 2 && kind == \"{\" && whole && key == \"command\" && after ~ /^[ \\t\\r]*:[ \\t\\r]*$/",
  "      if (!depth && whole && key == \"commands\" && match(after, /^[ \\t\\r]*:[ \\t\\r]*\\[/)) {",
  "        rest(substr(after, 1, RLENGTH)); after = substr(after, RLENGTH + 1); depth = 1",
  "      }",
  "      if (!depth) { rest(after); continue }",
  "      len = length(after)",
  "      for (j = 1; j <= len && depth; j++) {",
  "        c = substr(after, j, 1)",
  "        if (c == \"[\" || c == \"{\") { if (++depth == 2) kind = c }",
  "        else if (c == \"]\" || c == \"}\") depth--",
  "      }",
  "      if (!depth) rest(substr(after, j - 1))",
  "    }",
  "  }'; }",
  "_hook_list=''",
  "case \"$_hook_flat\" in",
  "  *'\"commands\"'*)",
  "    # When awk fails, the raw event is judged, one string per line, as a batch is.",
  "    if _hook_list=$(_hook_commands list) && _hook_rest=$(_hook_commands rest); then _hook_flat=$_hook_rest",
  "    else _hook_list=$(printf '%s' \"$HOOK_INPUT\" | tr '\"' '\\n'); _hook_flat=$HOOK_INPUT; fi ;;",
  "esac",
  "HOOK_COMMAND=$(_hook_str command)",
  "if [ -z \"$HOOK_COMMAND\" ]; then",
  "  _hook_lang=$(_hook_str language)",
  "  case \"${_hook_lang:-shell}\" in shell|bash|sh|zsh) HOOK_COMMAND=$(_hook_str code) ;; esac",
  "fi",
  "[ -n \"$HOOK_COMMAND\" ] || HOOK_COMMAND=$_hook_list",
  "",
].join("\n");

/**
 * Permission modes in which an `ask` goes out as a prompt request. In any
 * other mode, known or not, it is a refusal.
 */
const ASK_MODES = ["default", "acceptEdits", "auto", "dontAsk"];

const POSTAMBLE = [
  "",
  // Prints the top-level `permission_mode` string of the event. The command and
  // the rest of the tool input are caller's text, so the field is found by
  // nesting depth, not by name alone. Nothing is printed for an event that is
  // not one balanced object, or that carries the field twice.
  "_hook_mode() { printf '%s' \"$HOOK_INPUT\" | tr '\\n' ' ' | LC_ALL=C awk '",
  "  {",
  "    n = split($0, part, \"\\\"\")",
  "    for (i = 1; i <= n; i++) {",
  "      len = length(part[i])",
  "      for (j = 1; j <= len; j++) {",
  "        c = substr(part[i], j, 1)",
  "        if (c == \"{\" || c == \"[\") { if (!depth && (opened++ || c != \"{\")) bad = 1; depth++ }",
  "        else if (c == \"}\" || c == \"]\") { if (--depth < 0) bad = 1 }",
  "        else if (!depth && c != \" \" && c != \"\\t\" && c != \"\\r\") bad = 1",
  "      }",
  "      if (i == n) break",
  "      first = ++i",
  "      while (i < n) {",
  "        len = length(part[i]); slashes = 0",
  "        while (slashes < len && substr(part[i], len - slashes, 1) == \"\\\\\") slashes++",
  "        if (slashes % 2 == 0) break",
  "        i++",
  "      }",
  "      if (i == n || !depth) { bad = 1; break }",
  "      if (value) { if (first == i) mode = part[i]; value = 0 }",
  "      else if (depth == 1 && first == i && part[i] == \"permission_mode\" && part[i + 1] ~ /^[ \\t\\r]*:[ \\t\\r]*$/) { found++; value = 1 }",
  "    }",
  "  }",
  "  END { if (!bad && !depth && found == 1) print mode }'; }",
  // The message as the inside of a JSON string.
  "_hook_json() { LC_ALL=C awk '",
  "  BEGIN { for (i = 1; i < 32; i++) code[sprintf(\"%c\", i)] = sprintf(\"\\\\u%04x\", i) }",
  "  {",
  "    if (NR > 1) printf \"\\\\n\"",
  "    len = length($0)",
  "    for (i = 1; i <= len; i++) {",
  "      c = substr($0, i, 1)",
  "      if (c == \"\\\\\" || c == \"\\\"\") printf \"\\\\%s\", c",
  "      else if (c in code) printf \"%s\", code[c]",
  "      else printf \"%s\", c",
  "    }",
  "  }'; }",
  "",
  "# Emits the decision the fragment set. Without this, the fragment doesn't block.",
  "case \"$decision\" in",
  "  deny) printf '%s\\n' \"$message\" >&2; exit 2 ;;",
  // Only `PreToolUse` has a decision that prompts. Whatever fails on the way to
  // it ends in the refusal below, never in a silent exit 0.
  "  ask)",
  "    if [ \"$HOOK_TARGET_EVENT\" = PreToolUse ]; then",
  "      case \"$(_hook_mode)\" in",
  `        ${ASK_MODES.join("|")})`,
  "          _hook_why=$(printf '%s' \"$message\" | _hook_json) &&",
  "            printf '{\"hookSpecificOutput\":{\"hookEventName\":\"PreToolUse\",\"permissionDecision\":\"ask\",\"permissionDecisionReason\":\"%s\"}}\\n' \"$_hook_why\" &&",
  "            exit 0 ;;",
  "      esac",
  "    fi",
  "    printf '%s\\n' \"$message\" >&2; exit 2 ;;",
  "esac",
  // Additional context is the one thing a hook may put on stdout, and only
  // as the JSON the target expects. Silence otherwise.
  "if [ -n \"$context\" ]; then",
  "  _hook_ctx=$(printf '%s' \"$context\" | tr '\\n' ' ' | sed 's/\\\\/\\\\\\\\/g; s/\"/\\\\\"/g')",
  "  printf '{\"hookSpecificOutput\":{\"hookEventName\":\"%s\",\"additionalContext\":\"%s\"}}\\n' \"$HOOK_TARGET_EVENT\" \"$_hook_ctx\"",
  "fi",
  "exit 0",
].join("\n");

export interface SettingsEntry {
  matcher?: string;
  hooks: { type: "command"; command: string; blocking?: boolean }[];
}

export interface Settings {
  hooks: Partial<Record<TargetEvent, SettingsEntry[]>>;
}

/**
 * Assembles the target's configuration object.
 *
 * Returns a data structure, not text. Whoever serializes it is whoever
 * writes it, and the JSON serializer escapes exactly once.
 */
export function renderSettings(hooks: readonly TranslatedHook[]): Settings {
  const settings: Settings = { hooks: {} };
  for (const h of hooks) {
    const list = (settings.hooks[h.event] ??= []);
    list.push({
      ...(h.matcher !== undefined ? { matcher: h.matcher } : {}),
      hooks: [{ type: "command", command: h.command, ...(h.blocking ? { blocking: true } : {}) }],
    });
  }
  return settings;
}

/** Recovers the scripts in the order they were inserted, to check the round trip. */
export function extractScripts(settings: Settings): string[] {
  const order: TargetEvent[] = ["PreToolUse", "PostToolUse", "Stop", "SessionStart", "PreCompact", "UserPromptSubmit", "SubagentStart"];
  const out: string[] = [];
  for (const event of order) {
    for (const entry of settings.hooks[event] ?? []) {
      for (const h of entry.hooks) out.push(h.command);
    }
  }
  return out;
}
