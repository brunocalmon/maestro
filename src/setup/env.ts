import { existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import type { TargetEnvironment } from "../hooks/detect.js";

/**
 * Observes the project to feed detection.
 *
 * Isolated in its own module because it's the only part that touches the
 * filesystem: the decision itself receives the result as a parameter, and
 * that's what makes detection verifiable without depending on the machine.
 */
export function detectEnvironment(root: string = process.cwd()): TargetEnvironment {
  const files: string[] = [];

  const claudeDir = resolve(root, ".claude");
  const hasClaudeCode = existsSync(claudeDir);
  if (hasClaudeCode) {
    try {
      files.push(".claude/", ...readdirSync(claudeDir).map((f) => `.claude/${f}`));
    } catch {
      files.push(".claude/");
    }
  }

  return {
    hasClaudeCode,
    files,
  };
}
