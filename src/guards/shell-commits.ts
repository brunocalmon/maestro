/**
 * Finds the `git commit` calls of a shell command line and the directory each
 * one runs in. It reads the text the way a shell splits it, so a commit that is
 * only quoted is not one; it does not run anything, so a directory it cannot
 * work out from the text is left unjudged.
 */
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

/** Index of the `)` that closes the `(` just before `from`, skipping quoted text. */
function closing(text: string, from: number): number {
  let depth = 1;
  for (let i = from; i < text.length; i++) {
    const c = text[i];
    if (c === "\\") i++;
    else if (c === "'" || c === '"') {
      while (++i < text.length && text[i] !== c) if (c === '"' && text[i] === "\\") i++;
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
      while (i < text.length) {
        const end = text.indexOf("\n", i);
        const line = text.slice(i, end < 0 ? undefined : end);
        i = end < 0 ? text.length : end + 1;
        if ((tabs ? line.replace(/^\t+/, "") : line) === delimiter) break;
        lines.push(line);
      }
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
      const here = /^<<(-?)[ \t]*\\?(['"]?)([^\s'"<>;&|()]+)\2/.exec(text.slice(i));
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

/** The `git` call in `args`, when its subcommand is `commit`. */
function commitCall(args: (string | null)[], shell: Shell, environment: Map<string, string | null>): CommitCall | null {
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
  if (args[i] !== "commit" || dir === null || gitDir === null || workTree === null) return null;
  return {
    dir,
    flags: [...(gitDir ? [`--git-dir=${gitDir}`] : []), ...(workTree ? [`--work-tree=${workTree}`] : [])],
  };
}

function walk(text: string, shell: Shell, found: CommitCall[], depth: number): void {
  if (depth > 5) return;
  const subshells: Shell[] = [];
  const inside = (script: string) => walk(script, { dir: shell.dir, variables: new Map(shell.variables) }, found, depth + 1);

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
    } else if (name === "git") {
      const call = commitCall(rest, shell, environment);
      if (call) found.push(call);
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

export function findCommits(command: string, dir: string, variables: Record<string, string> = {}): CommitCall[] {
  const found: CommitCall[] = [];
  walk(command, { dir, variables: new Map(Object.entries(variables)) }, found, 0);
  return found;
}
