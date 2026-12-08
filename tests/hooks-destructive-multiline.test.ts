import { describe, it, expect } from "vitest";
import { MCP_SHELL, MCP_SHELL_BATCH, runScript, scriptFor, shellEvent } from "./helpers-shell-guards";
import { project } from "./helpers-hooks";

const root = project();
const script = scriptFor("guard-destructive");

const bash = (command: string) => runScript(script, shellEvent("Bash", command), root).status;
const batch = (commands: unknown[]) =>
  runScript(script, { session_id: "s", tool_name: MCP_SHELL_BATCH, tool_input: { commands } }, root).status;

const STOPPED = [
  "rm -rf /",
  "rm -rf build",
  "git push --force",
  "git push origin main -f",
  "git reset --hard",
  "git clean -fd",
  "git checkout .",
  'psql -c "drop table users"',
  'psql -c "delete from users"',
];

describe("a command stopped on the first line is stopped on a later one", () => {
  it.each(STOPPED)("%s", (command) => {
    expect(bash(command)).toBe(2);
    for (const text of [`ls\n${command}`, `ls\n    ${command}`, `ls\n\t\t${command}\nls;`, `ls\r\n\n${command}\n`]) {
      expect(bash(text), JSON.stringify(text)).toBe(2);
      expect(runScript(script, shellEvent(MCP_SHELL, text), root).status, JSON.stringify(text)).toBe(2);
      expect(batch(["pwd", text]), JSON.stringify(text)).toBe(2);
      expect(batch([{ label: "l", command: text }]), JSON.stringify(text)).toBe(2);
    }
  });
});

const R = "git reset --hard";

describe("what comes before does not hide a later line", () => {
  it.each([
    `# don't do this\n${R}`,
    `ls # it's here\n${R}`,
    `echo "a\nb"\n${R}`,
    `echo 'a\\'\n${R}`,
    `echo $'a\\'b'\n${R}`,
    `echo \\" \\'\n${R}`,
    `cat > f <<EOF\nit's "open\nEOF\n${R}`,
    `cat <<-'END' > f\n\tx\n\tEND\n${R}`,
    `cat <<A <<B\na\nA\nb\nB\n${R}`,
    `echo $((1<<2))\n${R}`,
    `((x = 1 << y))\n${R}`,
    `cat <<<word\n${R}`,
    `ls &&\n${R}`,
    `ls \\\n&& ${R}`,
    `true; \\\n${R}`,
    `for x in a; do\n  ${R}\ndone`,
    `(\n${R}\n)`,
    `echo "$(\n${R}\n)"`,
    `echo "$(date)"\n${R}`,
    `git commit -m "$(cat <<'EOF'\nit's done\nEOF\n)"\n${R}`,
  ])("%j", (command) => {
    expect(bash(command)).toBe(2);
  });

  it.each([
    "bash",
    "sh -s",
    "/bin/zsh",
    "sudo bash",
    "sudo -u root sh",
    "sudo -s",
    "FOO=1 bash -e",
    "ssh host",
    "ssh -i key user@host bash -s",
    "docker exec -i box bash",
    "bash 2>&1",
    "bash &>log",
    "bash -s $(date)",
  ])("a here-document fed to %s is read as commands", (program) => {
    expect(bash(`${program} <<EOF\n${R}\nEOF`)).toBe(2);
    expect(bash(`ls\n${program} <<'EOF'\n  ${R}\nEOF\nls`)).toBe(2);
  });

  it("also through a pipe into a shell", () => {
    expect(bash(`cat <<EOF | bash\n${R}\nEOF`)).toBe(2);
  });
});

describe("text that is not a command stays allowed", () => {
  it.each([
    `git commit -m "undo\n${R}\nrm -rf /"`,
    `git commit -m 'undo\n\n${R}'`,
    `git commit -m "say \\"no\\"\n${R}"`,
    `git commit -m "$(cat <<'EOF'\nfix: guard\n\n${R}\nrm -rf /\nEOF\n)"`,
    `cat > notes.md <<EOF\n${R}\nrm -rf /\nEOF`,
    `cat <<-EOF > f\n\t${R}\n\tEOF\nls`,
    `tee f <<'EOF' >/dev/null\n${R}\nEOF`,
    `python3 - <<EOF\n${R}\nEOF`,
    `ssh host 'cat > f' <<EOF\n${R}\nEOF`,
    `grep bash <<EOF\n${R}\nEOF`,
    `bash x.sh; cat > f <<EOF\n${R}\nEOF`,
    `ls # note\necho "${R}"`,
  ])("%j", (command) => {
    expect(bash(command)).toBe(0);
    expect(batch(["pwd", command])).toBe(0);
  });
});

describe("a literal backslash followed by n is not a line break", () => {
  it.each([`ls\\n${R}`, `printf 'a\\n${R}'`, `echo a\\\\n${R}`, `grep "x\\nrm -rf y" f`])("%j", (command) => {
    expect(bash(command)).toBe(0);
  });
});

describe("single-line commands are judged as before", () => {
  it.each(["ls; git reset --hard", "ls # ; git reset --hard", 'echo "a; git clean -f"', "echo 'x' | rm -rf y"])("stops %j", (command) => {
    expect(bash(command)).toBe(2);
  });

  it.each(['git commit -m "remove rm -rf from the docs"', "echo git reset --hard", "\tgit reset --hard", "git push --force-with-lease"])("allows %j", (command) => {
    expect(bash(command)).toBe(0);
  });
});

describe("cost", () => {
  it("stays fast on 100 kB", () => {
    const command = `cat > f <<EOF\n${"some text here\n".repeat(7000)}EOF\necho "${"x\n".repeat(20_000)}"\n${R}`;
    const r = runScript(script, shellEvent("Bash", command), root);
    expect(r.status).toBe(2);
    expect(r.ms).toBeLessThan(3000);
  });
});
