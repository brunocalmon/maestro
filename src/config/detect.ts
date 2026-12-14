import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** The `project` keys the repository gives evidence for, in the order they are reported. */
export const DETECTED_KEYS = ["prog_lang", "runtime", "package_manager", "test_framework"] as const;

export type DetectedKey = (typeof DETECTED_KEYS)[number];

/** A value and the file and field that gave it. */
export interface Evidence {
  value: string;
  source: string;
}

/** The first lock file of a manager that is there is the one named. */
const LOCK_FILES: [manager: string, files: string[]][] = [
  ["npm", ["package-lock.json", "npm-shrinkwrap.json"]],
  ["pnpm", ["pnpm-lock.yaml"]],
  ["yarn", ["yarn.lock"]],
  ["bun", ["bun.lock", "bun.lockb"]],
];

const TEST_FRAMEWORKS: [dependency: string, value: string][] = [
  ["vitest", "Vitest"],
  ["jest", "Jest"],
  ["mocha", "Mocha"],
];

type Manifest = Record<string, any>;

const isObject = (value: unknown): value is Manifest => typeof value === "object" && value !== null && !Array.isArray(value);

/** `package.json`, or an empty object when it gives no evidence. */
function readManifest(root: string): Manifest {
  try {
    const manifest: unknown = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    return isObject(manifest) ? manifest : {};
  } catch {
    return {};
  }
}

/** What the files of `root`, and of no subfolder, say about the project. Reads only. */
export function detectProject(root: string): Partial<Record<DetectedKey, Evidence>> {
  const manifest = readManifest(root);
  const there = (file: string) => existsSync(join(root, file));
  const depends = (name: string) =>
    [manifest.dependencies, manifest.devDependencies].some((block) => isObject(block) && Object.hasOwn(block, name));
  const found: Partial<Record<DetectedKey, Evidence>> = {};

  if (there("tsconfig.json")) found.prog_lang = { value: "TypeScript", source: "tsconfig.json" };
  else if (depends("typescript")) found.prog_lang = { value: "TypeScript", source: "package.json typescript" };

  const engine: unknown = manifest.engines?.node;
  if (typeof engine === "string" && engine !== "") found.runtime = { value: "Node.js", source: "package.json engines.node" };
  else if (depends("@types/node")) found.runtime = { value: "Node.js", source: "package.json @types/node" };

  const declared: unknown = manifest.packageManager;
  const named = typeof declared === "string" ? declared.split("@")[0]! : "";
  const locks = LOCK_FILES.flatMap(([manager, files]) => {
    const file = files.find(there);
    return file === undefined ? [] : [{ value: manager, source: file }];
  });
  if (LOCK_FILES.some(([manager]) => manager === named)) {
    found.package_manager = { value: named, source: "package.json packageManager" };
  } else if (locks.length === 1) found.package_manager = locks[0]!;

  const frameworks = TEST_FRAMEWORKS.filter(([dependency]) => depends(dependency));
  if (frameworks.length === 1) {
    const [dependency, value] = frameworks[0]!;
    found.test_framework = { value, source: `package.json ${dependency}` };
  }
  return found;
}

/** A detected value the config does not have. */
export interface Difference extends Evidence {
  key: DetectedKey;
  /** What the config holds now. */
  current: unknown;
  /** Absent, null or `""`: a key with no value to lose. */
  empty: boolean;
}

/** Where the `project` values differ from what `root` gives evidence for. Reads only. */
export function compareProject(root: string, project: Record<string, unknown>): Difference[] {
  const detected = detectProject(root);
  return DETECTED_KEYS.flatMap((key) => {
    const evidence = detected[key];
    const current = project[key];
    if (!evidence || current === evidence.value) return [];
    return [{ key, current, empty: current === undefined || current === null || current === "", ...evidence }];
  });
}
