import { dirname } from "node:path";
import { executable } from "./helpers-hooks";

export { MCP_SHELL, MCP_SHELL_BATCH, runScript, scriptFor, shellEvent } from "./helpers-shell-guards";

/** Directory holding one fake executable, to put in front of PATH. */
export const executableDir = (name: string, content: string): string => dirname(executable(name, content));
