import { describe, it, expect } from "vitest";
import { MCP_SHELL, MCP_SHELL_BATCH, executableDir, runScript, scriptFor, shellEvent } from "./helpers-command-position";
import { project } from "./helpers-hooks";

const root = project();
const secrets = scriptFor("guard-secrets");
const destructive = scriptFor("guard-destructive");

const run = (script: string, command: string, tool = "Bash") => runScript(script, shellEvent(tool, command), root).status;
const batch = (script: string, commands: string[]) =>
  runScript(script, { session_id: "s", tool_name: MCP_SHELL_BATCH, tool_input: { commands } }, root).status;

describe("guard-secrets: text a shell does not run is not an environment dump", () => {
  it.each([
    "grep -E 'a|env|b' src",
    'grep -E "a|env|b" src',
    'rg "x|printenv|y" .',
    'git commit -m "docs: a|env|b"',
    "git commit -m 'run; env | sort'",
    'echo "a|env|b"',
    "sed -n '/a|env|b/p' notes.md",
    "awk '/a|env|b/' notes.md",
    'gh pr create --title t --body "a | env | b"',
    "cat > notes.md <<'EOF'\n| a | env | b |\nEOF",
    "cat > notes.md <<EOF\nit's here\nenv\nit's there\nEOF",
    "cat <<-'END'\n\tenv\n\tEND",
    "python3 - <<'EOF'\npattern = 'a|env|b'\nEOF",
    "git commit -m \"$(cat <<'EOF'\nfix: guard\n\nenv | sort\nEOF\n)\"",
    "ls # ; env | sort",
    "source .venv/bin/activate && grep -E 'a|env|b' f",
    "find . -name x | xargs grep -E 'a|env|b'",
    "env > vars.txt",
    "env FOO=1 make",
    "echo $((1 << 2)) env",
    'case "$x" in env) ls ;; esac',
    'export NOTE="never print env"',
  ])("allows %j", (command) => {
    expect(run(secrets, command)).toBe(0);
    expect(batch(secrets, ["pwd", command])).toBe(0);
  });
});

describe("guard-secrets: a dump a shell runs is stopped", () => {
  it.each([
    "env",
    "printenv",
    "env | sort",
    "ls; env",
    "ls && env | grep x",
    "ls || printenv",
    "ls | env",
    "env; ls",
    "ls\nenv",
    "ls\n  env | sort",
    "echo $(env)",
    'echo "$(env | sort)"',
    "echo `env`",
    'echo "`printenv`"',
    "x=$(ls; env | sort)",
    "bash -c env",
    'bash -c "env"',
    "sh -lc 'ls; env | sort'",
    'eval "env"',
    "eval 'ls; env | sort'",
    "(env)",
    "{ env; }",
    "if true; then env; fi",
    "sudo env",
    "FOO=1 env",
    "timeout 5 env",
    "env 2>&1 | sort",
    "bash <<EOF\nenv\nEOF",
    "bash <<'EOF'\n  env | sort\nEOF",
    "ssh host <<EOF\nenv\nEOF",
    "cat <<EOF | bash\nenv\nEOF",
    "cat <<EOF\n$(env)\nEOF",
    'bash <<< "env"',
    "echo env | sh",
    "echo 'ls; env | sort' | sudo bash",
    "(echo 'env') | bash",
    "bash <(echo env)",
    "cat > s.sh <<EOF\nenv\nEOF\nbash s.sh",
    "echo 'ls; env | x' > s.sh; ./s.sh",
    "c='ls; env | sort'; eval \"$c\"",
    "ssh host 'ls; env | sort'",
    "ssh host env",
    "docker exec box sh -c 'env'",
    "find . -exec sh -c 'env | sort' \\;",
    "watch 'env | sort'",
    "su root -c env",
    "git -c alias.x='!ls; env | sort' x",
    "function f { env; }; f",
    "export X=1; ls & env",
    "git rebase -x 'ls; env | sort' main",
    "unknown-tool 'ls; env | sort'",
    "echo 'unterminated\nenv",
    "case a in a) env ;; esac",
  ])("%j", (command) => {
    expect(run(secrets, command)).toBe(2);
    expect(run(secrets, command, MCP_SHELL)).toBe(2);
    expect(batch(secrets, ["pwd", command])).toBe(2);
  });

  it("stays fast on a large command", () => {
    const command = `cat > f <<EOF\n${"some env text\n".repeat(3000)}EOF\necho "${"x env\n".repeat(3000)}"\nenv`;
    const r = runScript(secrets, shellEvent("Bash", command), root);
    expect(r.status).toBe(2);
    expect(r.ms).toBeLessThan(5000);
  });
});

describe("guard-secrets: a dump in text that can start a process is stopped", () => {
  const dump = "ls; env | sort";

  it.each([
    `python3 -c 'import os; os.system("${dump}")'`,
    `python3 - <<'EOF'\nimport subprocess\nsubprocess.run("${dump}", shell=True)\nEOF`,
    `python3 <<< 'from os import system; system("${dump}")'`,
    `echo 'import os; os.popen("${dump}")' | python3`,
    `cat > s.py <<'EOF'\nimport os\nos.system("${dump}")\nEOF\npython3 s.py`,
    `node -e 'require("child_process").execSync("${dump}")'`,
    `ruby -e 'system "${dump}"'`,
    `perl -e 'print \`${dump}\`'`,
    `php -r 'shell_exec("${dump}");'`,
    `deno eval 'new Deno.Command("sh", { args: ["-c", "${dump}"] })'`,
    `docker exec box python3 -c 'import os; os.system("${dump}")'`,
    `$PY -c 'import os; os.system("${dump}")'`,
    `awk 'BEGIN { system("${dump}") }'`,
    `awk 'BEGIN { "${dump}" | getline x; print x }'`,
    `awk '{ print $0 | "${dump}" }' f`,
    `awk -f - <<'EOF'\nBEGIN { system("${dump}") }\nEOF`,
    `sed '1e ${dump}' f`,
    `sed -e '/x/e ${dump}' f`,
    `sed -n 's/.*/${dump}/ep' f`,
    `rg --pre 'sh -c "${dump}"' x .`,
  ])("%j", (command) => {
    expect(run(secrets, command)).toBe(2);
    expect(run(secrets, command, MCP_SHELL)).toBe(2);
    expect(batch(secrets, ["pwd", command])).toBe(2);
  });

  it.each([
    "python3 - <<'EOF'\nfrom pathlib import Path\np = Path('notes.md')\np.write_text(p.read_text().replace('a|env|b', 'c'))\nEOF",
    `python3 - <<'EOF'\ntext = '${dump}'\nEOF`,
    `node -e 'console.log("${dump}")'`,
    "awk '/a|env|b/ { print $1 }' notes.md",
    `awk '$0 ~ "a|env|b" || NR == 1 { print }' notes.md`,
    "sed -n '/a|env|b/p' example.md",
    "sed 's/a|env|b/x/g' notes.md",
    "grep -E 'a|env|b' notes.md",
    `rg '${dump}' .`,
    `cat > s.py <<'EOF'\nos.system("${dump}")\nEOF`,
    `git commit -m "python subprocess ${dump}"`,
  ])("allows %j", (command) => {
    expect(run(secrets, command)).toBe(0);
    expect(batch(secrets, ["pwd", command])).toBe(0);
  });
});

const STOPPED = ["rm -rf /", "rm -rf build", "git push --force", "git push origin main -f", "git reset --hard", "git clean -fd", "git checkout ."];

const PREFIXES = [
  "if true; then ",
  "for x in a; do ",
  "if false; then ls; else ",
  "{ ",
  "! ",
  "(",
  "case x in x) ",
  "f() { ",
  "function f { ",
  "sudo ",
  "sudo -E ",
  "sudo -u root ",
  "/usr/bin/sudo -- ",
  "env ",
  "env -i -u HOME A=1 ",
  "command ",
  "nohup ",
  "time -p ",
  "timeout 5 ",
  "timeout -s KILL --preserve-status 5m ",
  "nice -n 5 ",
  "VAR=x ",
  'VAR="a b" OTHER=$(date +%s) ',
  "VAR='a;b' ",
  "ls | xargs -n 1 ",
  "true && then FOO=1 sudo -u x env B=2 nohup timeout 5 ",
];

describe("guard-destructive: a prefix does not hide a command", () => {
  it.each(STOPPED)("%s", (command) => {
    for (const prefix of PREFIXES) {
      expect(run(destructive, prefix + command), prefix).toBe(2);
      expect(run(destructive, `ls\n${prefix}${command}`), prefix).toBe(2);
      expect(batch(destructive, ["pwd", prefix + command]), prefix).toBe(2);
    }
    expect(run(destructive, `if true; then ${command}; fi`)).toBe(2);
  });

  it.each([
    "echo sudo git reset --hard",
    "echo then rm -rf build",
    "echo VAR=x git clean -fd",
    'git commit -m "sudo git reset --hard"',
    'git commit -m "docs: no; sudo rm -rf build"',
    "git commit -m 'a && VAR=1 git reset --hard'",
    'git commit -m "x\nthen; sudo git reset --hard"',
    "sudo -E echo rm -rf build",
    "sudo git status",
    "env A=1 git push --force-with-lease",
    "time git log --grep reset",
  ])("allows %j", (command) => {
    expect(run(destructive, command)).toBe(0);
  });
});

describe("without a working awk the command is judged as it arrived", () => {
  const env = { PATH: `${executableDir("awk", "exit 1")}:${process.env.PATH}` };
  const status = (script: string, command: string) => runScript(script, shellEvent("Bash", command), root, env).status;

  it("guard-secrets", () => {
    expect(status(secrets, "ls; env | sort")).toBe(2);
    expect(status(secrets, "printenv")).toBe(2);
    expect(status(secrets, "ls env")).toBe(0);
  });

  it("guard-destructive", () => {
    expect(status(destructive, "git reset --hard")).toBe(2);
    expect(status(destructive, "sudo git reset --hard")).toBe(2);
    expect(status(destructive, "ls")).toBe(0);
  });

  it("guard-destructive judges commands[] as the raw event", () => {
    const inBatch = (commands: unknown[]) =>
      runScript(destructive, { session_id: "s", tool_name: MCP_SHELL_BATCH, tool_input: { commands } }, root, env).status;
    expect(inBatch(["git reset --hard"])).toBe(2);
    expect(inBatch(["ls", { label: "l", command: "git reset --hard" }])).toBe(2);
    expect(inBatch(["ls", "pwd"])).toBe(0);
  });
});
