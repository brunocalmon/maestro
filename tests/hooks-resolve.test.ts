import { describe, it, expect } from "vitest";
import { resolveHookCommand } from "../src/hooks/resolve";

describe("a hook's command resolves to an absolute path when one is known", () => {
  it("replaces the leading command when a resolution is given", () => {
    const script = "code-review-graph update --brief";
    const resolved = resolveHookCommand(script, { "code-review-graph": "/opt/maestro/.venv-crg/bin/code-review-graph" });
    expect(resolved).toBe("'/opt/maestro/.venv-crg/bin/code-review-graph' update --brief");
  });

  it("leaves the script untouched when nothing resolves for its command", () => {
    const script = "code-review-graph update --brief";
    expect(resolveHookCommand(script, { skills: "/opt/x/skills" })).toBe(script);
  });

  it("leaves the script untouched when the resolution maps to null", () => {
    const script = "code-review-graph update --brief";
    expect(resolveHookCommand(script, { "code-review-graph": null })).toBe(script);
  });

  it("quotes a resolved path containing a single quote safely", () => {
    const script = "code-review-graph update --brief";
    const resolved = resolveHookCommand(script, { "code-review-graph": "/opt/o'brien/code-review-graph" });
    expect(resolved).toBe("'/opt/o'\\''brien/code-review-graph' update --brief");
  });

  it("leaves a multi-line script (a real fragment, not a dispatch one-liner) untouched", () => {
    const script = "#!/usr/bin/env bash\necho hi\n";
    expect(resolveHookCommand(script, { skills: "/opt/x/skills" })).toBe(script);
  });
});
