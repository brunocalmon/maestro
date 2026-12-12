/** Turns a glob over repository-relative paths into a test. No dependency: Node 20 has no `path.matchesGlob`. */

/**
 * Whether a path matches `glob`: `**` is any number of folders, `*` and `?` stay inside one name, `{a,b}` is either,
 * and a trailing `/` is everything below the folder. Every other character, `[` included, stands for itself.
 */
export function matcher(glob: string): (path: string) => boolean {
  const source = glob.replace(/^\.?\//, "").replace(/\/$/, "/**");
  let re = "";
  let open = 0;
  for (let i = 0; i < source.length; i++) {
    const c = source[i]!;
    if (c === "*" && source[i + 1] === "*") {
      const folders = source[i + 2] === "/";
      re += folders ? "(?:[^/]*/)*" : ".*";
      i += folders ? 2 : 1;
    } else if (c === "*") re += "[^/]*";
    else if (c === "?") re += "[^/]";
    else if (c === "{" && source.indexOf("}", i) > i) {
      open++;
      re += "(?:";
    } else if (c === "}" && open > 0) {
      open--;
      re += ")";
    } else if (c === "," && open > 0) re += "|";
    else re += c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  const whole = new RegExp(`^${re}$`);
  return (path) => whole.test(path);
}
