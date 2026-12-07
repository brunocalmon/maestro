import { chmodSync, existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Some tests leave read-only directories, which cannot be emptied as they are. */
function makeWritable(dir: string): void {
  chmodSync(dir, 0o700);
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    // A symlink is not a directory here, so nothing outside `dir` is touched.
    if (entry.isDirectory()) makeWritable(join(dir, entry.name));
  }
}

/**
 * Points TMPDIR at a directory owned by this run, so everything the tests and
 * their subprocesses create is removed together, whether they pass or fail.
 *
 * Vitest picks its own temporary directory before any global setup runs, and
 * leaves it behind; it is only reachable through the internal `_tmpDir`.
 */
export default function setup(project: { vitest: object }): () => void {
  const { _tmpDir: vitestDir } = project.vitest as { _tmpDir?: unknown };
  if (typeof vitestDir !== "string") {
    throw new Error("Vitest no longer exposes _tmpDir: update tests/global-setup.ts");
  }

  const previous = process.env.TMPDIR;
  const runDir = mkdtempSync(join(tmpdir(), "maestro-test-run-"));
  process.env.TMPDIR = runDir;

  return () => {
    if (previous === undefined) delete process.env.TMPDIR;
    else process.env.TMPDIR = previous;
    for (const dir of [runDir, vitestDir]) {
      if (existsSync(dir)) makeWritable(dir);
      rmSync(dir, { recursive: true, force: true });
    }
  };
}
