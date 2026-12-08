import { describe, it, expect } from "vitest";
import { MCP_SHELL, MCP_SHELL_BATCH, runScript, scriptFor, shellEvent, TERMINAL } from "./helpers-shell-guards";
import { project } from "./helpers-hooks";

const script = scriptFor("guard-secrets");
const root = project();
const status = (command: string, tool = "Bash") => runScript(script, shellEvent(tool, command), root).status;

const FILES = [
  ".env",
  ".env.local",
  "config/.env",
  "id_rsa",
  "~/.ssh/id_ed25519",
  "id_ecdsa",
  "server.pem",
  "cert.p12",
  "cert.pfx",
  "~/.netrc",
  "~/.aws/credentials",
  "secrets.yaml",
  "secret.yml",
  "secrets.json",
  "secrets.toml",
];

const READERS = ["head -n 5", "tail -c 100", "grep .", "sed -n p", "base64"];

const LEAKS = [
  "head -n 5 .env",
  "grep . .env",
  "sed -n p .env",
  "base64 id_rsa",
  "printenv API_KEY",
  "export -p",
  "echo $API_KEY",
];

describe("guard-secrets denies commands that print a secret", () => {
  it.each(LEAKS)("%s, alone and after a separator", (leak) => {
    for (const command of [leak, `ls; ${leak}`, `true && ${leak}`, `false || ${leak}`, `ls | ${leak}`, `ls\n${leak}`]) {
      expect(status(command), command).toBe(2);
    }
  });

  it.each(FILES)("every reader of %s", (file) => {
    for (const reader of READERS) expect(status(`${reader} ${file}`), reader).toBe(2);
  });

  it.each([
    "grep -n -e KEY .env",
    "grep -A 2 KEY .env",
    "egrep KEY .env",
    "sed 's/a/b/' .env",
    'head -n 5 ".env"',
    "base64 < id_rsa",
    "sudo base64 ~/.ssh/id_rsa",
    "/usr/bin/head -n1 .env",
    "LC_ALL=C grep . .env",
    "(head -n 5 .env)",
    "printenv HOME GITHUB_TOKEN",
    "printenv DB_PASSWORD",
    "printenv AWS_SECRET_ACCESS_KEY",
    "printenv MYSQL_PWD",
    "export",
    'echo "token: ${GITHUB_TOKEN}"',
    'echo "${CLIENT_SECRET:-none}"',
    "echo $apiKey >&2",
    "echo $KEY",
    "printenv -0",
    "echo $(head -n 5 .env)",
    "head -n 5 .env 2>/dev/null",
  ])("%s", (command) => {
    expect(status(command)).toBe(2);
  });

  it.each([MCP_SHELL, MCP_SHELL_BATCH, TERMINAL])("through %s", (tool) => {
    expect(status("head -n 5 .env", tool)).toBe(2);
    expect(status('echo "$API_KEY"', tool)).toBe(2);
  });

  it("in a later command of a batch", () => {
    const event = { session_id: "s", tool_name: MCP_SHELL_BATCH, tool_input: { commands: ["ls # list", "base64 id_rsa"] } };
    expect(runScript(script, event, root).status).toBe(2);
  });
});

describe("guard-secrets leaves ordinary work alone", () => {
  it.each([
    "printenv HOME",
    "echo $PATH",
    "export FOO=bar",
    'grep -r "\\.env" src',
    "grep -n token src/auth.ts",
    "sed -i 's/a/b/' .env",
    "head -n 5 README.md",
    'git commit -m "docs: never run cat .env"',
    "ls -la .env",
    'git commit -m "docs: avoid; head -n 5 .env"',
    "git commit -m \"$(cat <<'EOF'\ndocs: don't run\ncat .env\nhead -n 5 .env\nEOF\n)\"",
    "echo '$API_KEY'",
    "echo \\$API_KEY",
    'echo "${API_KEY:+set} ${#API_KEY}"',
    'echo "API_KEY=$API_KEY" >> .env',
    "sed 's/a/b/' .env > .env.new",
    "grep -q API_KEY .env",
    "echo $PWD $OLDPWD $key",
    "export -f build",
    "TOKEN=$(grep TOKEN .env | cut -d= -f2)",
    "export API_KEY=$(sed -n 1p .env)",
    "cat > notes.md <<'EOF'\nrun: head -n 5 .env\nEOF",
  ])("%s", (command) => {
    expect(status(command)).toBe(0);
  });
});
