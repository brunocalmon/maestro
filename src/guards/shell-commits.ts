/**
 * Finds the calls the guards judge in a shell command line, `git commit`,
 * `git push` and `gh pr`, and the directory each one runs in. It reads the text
 * the way a shell splits it, so a call that is only quoted is not one; it does
 * not run anything, so a directory it cannot work out from the text is unknown:
 * a commit or a `gh pr` call there is left unjudged, a push is still reported.
 */
import { existsSync, statSync } from "node:fs";
import { basename, resolve } from "node:path";

export interface CommitCall {
  /** Directory `git` runs in. */
  dir: string;
  /** `--git-dir` and `--work-tree`, as given. */
  flags: string[];
}

/** A word as written: text, and variables still to be expanded. `null` marks what only the shell knows. */
type Word = (string | { name: string } | null)[];

interface Command {
  words: Word[];
  heredocs: string[];
  /** Text inside `$(...)` or backticks. */
  nested: string[];
  /** The operator that ends it. */
  end: string;
}

/** Index after the body of the here-document that ends at `delimiter`, starting at `from`. */
function afterHeredoc(text: string, from: number, delimiter: string, tabs: boolean, body: string[] = []): number {
  let i = from;
  while (i < text.length) {
    const end = text.indexOf("\n", i);
    const line = text.slice(i, end < 0 ? undefined : end);
    i = end < 0 ? text.length : end + 1;
    if ((tabs ? line.replace(/^\t+/, "") : line) === delimiter) break;
    body.push(line);
  }
  return i;
}

const HEREDOC = /^<<(-?)[ \t]*\\?(['"]?)([^\s'"<>;&|()]+)\2/;

/** Index of the `)` that closes the `(` just before `from`, skipping quoted text and here-documents. */
function closing(text: string, from: number): number {
  let depth = 1;
  let pending: RegExpExecArray[] = [];
  for (let i = from; i < text.length; i++) {
    const c = text[i];
    if (c === "\\") i++;
    else if (c === "'" || c === '"') {
      while (++i < text.length && text[i] !== c) if (c === '"' && text[i] === "\\") i++;
    } else if (c === "<" && text[i + 1] === "<" && text[i + 2] !== "<" && text[i - 1] !== "<") {
      const here = HEREDOC.exec(text.slice(i));
      // `$((1<<2))` is a shift, not a here-document.
      if (here && !/^\d/.test(here[3]!)) {
        pending.push(here);
        i += here[0].length - 1;
      }
    } else if (c === "\n" && pending.length > 0) {
      let next = i + 1;
      for (const here of pending) next = afterHeredoc(text, next, here[3]!, here[1] === "-");
      pending = [];
      i = next - 1;
    } else if (c === "(") depth++;
    else if (c === ")" && --depth === 0) return i;
  }
  return text.length;
}

function split(text: string): Command[] {
  const commands: Command[] = [];
  let command: Command = { words: [], heredocs: [], nested: [], end: "" };
  let word: Word | null = null;
  let redirect = false;
  let pending: { delimiter: string; tabs: boolean; owner: Command }[] = [];
  let i = 0;

  const add = (part: Word[number]) => void (word ??= []).push(part);
  const endWord = () => {
    if (word && !redirect) command.words.push(word);
    if (word) redirect = false;
    word = null;
  };
  const endCommand = (operator: string) => {
    endWord();
    command.end = operator;
    commands.push(command);
    command = { words: [], heredocs: [], nested: [], end: "" };
    redirect = false;
  };
  /** `$` and backtick, outside single quotes. */
  const expansion = () => {
    if (text[i] === "`") {
      const end = text.indexOf("`", i + 1);
      command.nested.push(text.slice(i + 1, end < 0 ? undefined : end));
      add(null);
      i = end < 0 ? text.length : end + 1;
      return;
    }
    if (text[i + 1] === "(") {
      const end = closing(text, i + 2);
      command.nested.push(text.slice(i + 2, end));
      add(null);
      i = end + 1;
      return;
    }
    const name = /^\$(?:\{([A-Za-z_]\w*)\}|([A-Za-z_]\w*))/.exec(text.slice(i));
    if (name) {
      add({ name: (name[1] ?? name[2])! });
      i += name[0].length;
    } else {
      add("$");
      i++;
    }
  };
  const heredocBodies = () => {
    for (const { delimiter, tabs, owner } of pending) {
      const lines: string[] = [];
      i = afterHeredoc(text, i, delimiter, tabs, lines);
      owner.heredocs.push(lines.join("\n"));
    }
    pending = [];
  };

  while (i < text.length) {
    const c = text[i]!;
    if (c === "\\") {
      if (text[i + 1] !== "\n") add(text[i + 1] ?? "");
      i += 2;
    } else if (c === "'") {
      const end = text.indexOf("'", i + 1);
      add(text.slice(i + 1, end < 0 ? undefined : end));
      i = end < 0 ? text.length : end + 1;
    } else if (c === '"') {
      add("");
      i++;
      while (i < text.length && text[i] !== '"') {
        if (text[i] === "\\" && '"\\$`\n'.includes(text[i + 1] ?? "")) {
          if (text[i + 1] !== "\n") add(text[i + 1]!);
          i += 2;
        } else if (text[i] === "$" || text[i] === "`") expansion();
        else add(text[i++]!);
      }
      i++;
    } else if (c === "$" || c === "`") {
      expansion();
    } else if (c === "#" && word === null) {
      const end = text.indexOf("\n", i);
      i = end < 0 ? text.length : end;
    } else if (c === " " || c === "\t") {
      endWord();
      i++;
    } else if (c === "<" && text[i + 1] === "<" && text[i + 2] !== "<") {
      endWord();
      const here = HEREDOC.exec(text.slice(i));
      if (here) pending.push({ delimiter: here[3]!, tabs: here[1] === "-", owner: command });
      i += here ? here[0].length : 2;
    } else if (c === "<" || c === ">") {
      // A file descriptor right before a redirection is not an argument.
      if ((word as Word | null)?.every((p) => typeof p === "string" && /^\d*$/.test(p))) word = null;
      endWord();
      redirect = true;
      i += /^[<>]+[&|]?/.exec(text.slice(i))![0].length;
    } else if ("\n;&|()".includes(c)) {
      const operator = /^(&&|\|\||\|&|;;|[\n;&|()])/.exec(text.slice(i))![0];
      endCommand(operator);
      i += operator.length;
      if (operator === "\n") heredocBodies();
    } else if (c === "~" && word === null && /^~(?=$|[/\s;&|)])/.test(text.slice(i))) {
      add({ name: "HOME" });
      i++;
    } else {
      add(c);
      i++;
    }
  }
  endCommand("");
  return commands;
}

const KEYWORDS = new Set(["if", "then", "elif", "else", "while", "until", "do", "!", "{", "}", "time"]);
const WRAPPERS = new Set(["command", "builtin", "exec", "nohup", "env", "sudo", "nice", "timeout", "stdbuf", "xargs"]);
const SHELLS = new Set(["bash", "sh", "zsh", "dash"]);
const ASSIGNMENT = /^([A-Za-z_]\w*)=/;

interface Shell {
  dir: string | null;
  variables: Map<string, string | null>;
}

function expand(word: Word, shell: Shell): string | null {
  let out = "";
  for (const part of word) {
    const value = part === null || typeof part === "string" ? part
      : part.name === "PWD" ? shell.dir
      : shell.variables.has(part.name) ? shell.variables.get(part.name)!
      : process.env[part.name] ?? null;
    if (value === null) return null;
    out += value;
  }
  return out;
}

const into = (dir: string | null, path: string | null): string | null =>
  dir === null || path === null ? null : resolve(dir, path);

/** The subcommand of a `git` call, its arguments, and where it runs: `at` is `null` when the text does not say. */
function gitCall(args: (string | null)[], shell: Shell, environment: Map<string, string | null>) {
  let dir = shell.dir;
  let gitDir = environment.get("GIT_DIR");
  let workTree = environment.get("GIT_WORK_TREE");
  let i = 0;
  for (; i < args.length; i++) {
    const arg = args[i];
    if (arg == null || !arg.startsWith("-")) break;
    const [option, ...rest] = arg.split("=");
    const value = () => (rest.length > 0 ? rest.join("=") : args[++i] ?? null);
    if (option === "-C") dir = into(dir, args[++i] ?? null);
    else if (option === "--git-dir") gitDir = value();
    else if (option === "--work-tree") workTree = value();
    else if (arg === "-c" || arg === "--namespace" || arg === "--config-env") i++;
  }
  const at: CommitCall | null = dir === null || gitDir === null || workTree === null ? null : {
    dir,
    flags: [...(gitDir ? [`--git-dir=${gitDir}`] : []), ...(workTree ? [`--work-tree=${workTree}`] : [])],
  };
  return { subcommand: args[i], rest: args.slice(i + 1), at };
}

/** The long options of `git push` that take a value, so that a value is not read as an option. */
const PUSH_VALUES = new Set(["--push-option", "--receive-pack", "--exec", "--repo"]);

/** Whether the arguments of a `git push` make it send nothing: a dry run or the help. */
function sendsNothing(args: (string | null)[]): boolean {
  let dryRun = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--") break;
    if (arg == null || !arg.startsWith("-")) continue;
    if (arg === "--help") return true;
    if (arg === "--dry-run" || arg === "--no-dry-run") dryRun = arg === "--dry-run";
    else if (PUSH_VALUES.has(arg)) i++;
    else if (!arg.startsWith("--")) {
      for (let j = 1; j < arg.length; j++) {
        if (arg[j] === "o") {
          if (j === arg.length - 1) i++;
          break;
        }
        if (arg[j] === "h") return true;
        if (arg[j] === "n") dryRun = true;
      }
    }
  }
  return dryRun;
}

/** Told of every program a command line calls, other than the ones `walk` follows itself. */
type Visit = (name: string, args: (string | null)[], shell: Shell, environment: Map<string, string | null>) => void;

function walk(text: string, shell: Shell, visit: Visit, depth: number): void {
  if (depth > 5) return;
  const subshells: Shell[] = [];
  const inside = (script: string) => walk(script, { dir: shell.dir, variables: new Map(shell.variables) }, visit, depth + 1);

  for (const command of split(text)) {
    command.nested.forEach(inside);
    const args = command.words.map((word) => expand(word, shell));
    let at = 0;
    while (KEYWORDS.has(args[at] ?? "")) at++;
    const environment = new Map<string, string | null>();
    const assignments = () => {
      for (let match; (match = ASSIGNMENT.exec(literalHead(command.words[at]))); at++) {
        const value = args[at] ?? null;
        environment.set(match[1]!, value === null ? null : value.slice(match[0].length));
      }
    };
    assignments();
    if (at === args.length) environment.forEach((value, name) => shell.variables.set(name, value));
    while (WRAPPERS.has(basename(args[at] ?? ""))) {
      const wrapper = basename(args[at++]!);
      while (args[at]?.startsWith("-")) at += ["-u", "-n", "-g"].includes(args[at]!) ? 2 : 1;
      if (wrapper === "timeout") at++;
      assignments();
    }

    const name = basename(args[at] ?? "");
    const rest = args.slice(at + 1);
    if (name === "cd" || name === "pushd") {
      const target = rest.find((a) => a === null || a === "-" || !a.startsWith("-"));
      // In a pipeline or in the background the change stays in that process.
      if (!["|", "|&", "&"].includes(command.end)) {
        shell.dir = target === "-" ? null : into(shell.dir, target === undefined ? process.env.HOME ?? null : target);
      }
    } else if (name === "popd") {
      shell.dir = null;
    } else if (name === "eval") {
      inside(rest.map((a) => a ?? "").join(" "));
    } else if (SHELLS.has(name)) {
      const flag = rest.findIndex((a) => /^-[a-z]*c[a-z]*$/.test(a ?? ""));
      if (flag >= 0) {
        const script = rest.slice(flag + 1).find((a) => a === null || !a.startsWith("-"));
        if (script) inside(script);
      } else if (rest.every((a) => a?.startsWith("-"))) {
        command.heredocs.forEach(inside);
      }
    } else {
      visit(name, rest, shell, environment);
    }

    if (command.end === "(") subshells.push({ dir: shell.dir, variables: new Map(shell.variables) });
    if (command.end === ")") Object.assign(shell, subshells.pop() ?? {});
  }
}

/** The text a word starts with, enough to tell `NAME=value` apart. */
function literalHead(word: Word | undefined): string {
  let head = "";
  for (const part of word ?? []) {
    if (typeof part !== "string") break;
    head += part;
  }
  return head;
}

function visitCalls(command: string, dir: string, variables: Record<string, string>, visit: Visit): void {
  walk(command, { dir, variables: new Map(Object.entries(variables)) }, visit, 0);
}

export function findCommits(command: string, dir: string, variables: Record<string, string> = {}): CommitCall[] {
  const found: CommitCall[] = [];
  visitCalls(command, dir, variables, (name, args, shell, environment) => {
    const call = name === "git" ? gitCall(args, shell, environment) : null;
    if (call?.subcommand === "commit" && call.at) found.push(call.at);
  });
  return found;
}

/** Every `git push` that would send something; `null` stands for one whose directory the text does not give. */
export function findPushes(command: string, dir: string, variables: Record<string, string> = {}): (CommitCall | null)[] {
  const found: (CommitCall | null)[] = [];
  visitCalls(command, dir, variables, (name, args, shell, environment) => {
    const call = name === "git" ? gitCall(args, shell, environment) : null;
    if (call?.subcommand === "push" && !sendsNothing(call.rest)) found.push(call.at);
  });
  return found;
}

export interface PullRequestCall {
  /** Directory `gh` runs in. */
  dir: string;
  /** `create` is one that opens no draft; `ready` is one that takes a pull request out of draft. */
  action: "create" | "ready";
}

/** The options of `gh pr create` and `gh pr ready` that take a value, so that a value is not read as an option. */
const GH_SHORT_VALUES = "aBbFHlmprtTR";
const GH_LONG_VALUES = new Set(
  ["assignee", "base", "body", "body-file", "head", "label", "milestone", "project", "recover", "reviewer", "title", "template", "repo"],
);

/** The words and the switches of a `gh` call; of a repeated switch, the last one counts. */
function ghArguments(args: (string | null)[]): { words: (string | null)[]; on: (...names: string[]) => boolean } {
  const words: (string | null)[] = [];
  const switches: [string, boolean][] = [];
  const set = (name: string, value?: string) => void switches.push([name, !/^(0|f|false)$/i.test(value ?? "")]);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i] ?? null;
    if (arg === "--") break;
    if (arg === null || !arg.startsWith("-") || arg === "-") words.push(arg);
    else if (arg.startsWith("--")) {
      const [name, ...value] = arg.slice(2).split("=");
      if (!GH_LONG_VALUES.has(name!)) set(name!, value.length > 0 ? value.join("=") : undefined);
      else if (value.length === 0) i++;
    } else {
      for (let j = 1; j < arg.length; j++) {
        if (GH_SHORT_VALUES.includes(arg[j]!)) {
          if (j === arg.length - 1) i++;
          break;
        }
        if (arg[j + 1] === "=") {
          set(arg[j]!, arg.slice(j + 2));
          break;
        }
        set(arg[j]!);
      }
    }
  }
  return { words, on: (...names) => switches.findLast(([name]) => names.includes(name))?.[1] ?? false };
}

export function findPullRequestCalls(command: string, dir: string, variables: Record<string, string> = {}): PullRequestCall[] {
  const found: PullRequestCall[] = [];
  visitCalls(command, dir, variables, (name, args, shell) => {
    if (name !== "gh" || shell.dir === null) return;
    const { words, on } = ghArguments(args);
    const [group, verb] = words;
    if (group !== "pr" || on("help", "h")) return;
    if ((verb === "create" || verb === "new") && !on("draft", "d")) found.push({ dir: shell.dir, action: "create" });
    if (verb === "ready" && !on("undo")) found.push({ dir: shell.dir, action: "ready" });
  });
  return found;
}

/** The options of `mkdir`, `mv` and `cp` that take a value, so that a value is not read as an operand. */
const PLACING_VALUES = new Set(["-m", "--mode", "-S", "--suffix", "-Z", "--context"]);

/** The operands of a `mkdir`, `mv`, `cp` or `git mv` call, and the target directory given by `-t` or `--target-directory`, when there is one. */
function placing(args: (string | null)[]): { operands: (string | null)[]; target: string | null | undefined } {
  const operands: (string | null)[] = [];
  let target: string | null | undefined;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i] ?? null;
    if (arg === "--") {
      operands.push(...args.slice(i + 1).map((a) => a ?? null));
      break;
    }
    if (arg === null || !arg.startsWith("-") || arg === "-") operands.push(arg);
    else if (arg === "-t" || arg === "--target-directory") target = args[++i] ?? null;
    else if (arg.startsWith("--target-directory=")) target = arg.slice("--target-directory=".length);
    else if (arg.startsWith("-t") && !arg.startsWith("--")) target = arg.slice(2);
    else if (PLACING_VALUES.has(arg)) i++;
  }
  return { operands, target };
}

const isFolder = (path: string): boolean => {
  try {
    return existsSync(path) && statSync(path).isDirectory();
  } catch {
    return false;
  }
};

/**
 * The paths a `mkdir`, `mv`, `cp` or `git mv` call would create or put something at, as absolute paths:
 * each operand of `mkdir`; for the others, the destination, or `<destination>/<name>` for each source when the destination is an existing folder.
 * An operand the text does not give (a variable, a command) is left out.
 */
export function findCreations(command: string, dir: string, variables: Record<string, string> = {}): string[] {
  const found: string[] = [];
  visitCalls(command, dir, variables, (name, args, shell, environment) => {
    let base = shell.dir;
    let rest = args;
    if (name === "git") {
      const call = gitCall(args, shell, environment);
      if (call.subcommand !== "mv") return;
      base = call.at?.dir ?? gitDirectory(args, shell);
      rest = call.rest;
    } else if (name !== "mkdir" && name !== "mv" && name !== "cp") return;
    if (base === null) return;
    const { operands, target } = placing(rest);
    const path = (operand: string | null | undefined): string | null => into(base, operand ?? null);
    if (name === "mkdir") {
      for (const operand of operands) found.push(...[path(operand)].filter((p): p is string => p !== null));
      return;
    }
    const sources = target === undefined ? operands.slice(0, -1) : operands;
    const destination = path(target === undefined ? operands.at(-1) : target);
    if (destination === null || sources.length === 0) return;
    if (isFolder(destination)) {
      for (const source of sources) if (source !== null) found.push(resolve(destination, basename(source)));
    } else if (sources.length === 1) found.push(destination);
  });
  return found;
}

/** The directory `git -C` gives, when the call does not name a work tree. */
function gitDirectory(args: (string | null)[], shell: Shell): string | null {
  let dir = shell.dir;
  for (let i = 0; i < args.length && args[i]?.startsWith("-"); i++) if (args[i] === "-C") dir = into(dir, args[++i] ?? null);
  return dir;
}
