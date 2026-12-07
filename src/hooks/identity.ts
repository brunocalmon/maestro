import type { SettingsEntry } from "./claude-code.js";

const REFERENCE = /\.maestro\/hooks\/([A-Za-z0-9._-]+)\.sh/;
const MARKER = /#\s*maestro:hook=([A-Za-z0-9._-]+)\s*$/;

/**
 * The hook's name when the entry is one of ours, else `null`.
 *
 * Identity lives in the command's path, never in `matcher`: the matcher is
 * a tool-name regex the target owns.
 */
export function isMaestroEntry(entry: SettingsEntry | { matcher?: string; hooks: { command: string }[] }): string | null {
  for (const h of entry.hooks) {
    const m = REFERENCE.exec(h.command) ?? MARKER.exec(h.command);
    if (m?.[1]) return m[1];
  }
  return null;
}
