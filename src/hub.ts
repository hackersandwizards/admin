import { statSync } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import { basename, join } from "node:path";
import { ITEMS_DIR } from "./items.ts";
import { gitAsync } from "./git.ts";
export { uniqueKeys } from "./repo-keys.ts";

const SKIP = new Set([
  "node_modules",
  "dist",
  "build",
  "target",
  "vendor",
  "venv",
  "coverage",
  "_archive",
]);
const MISSING_DIRECTORY = new Set<unknown>(["ENOENT", "ENOTDIR"]);
const UNREADABLE_DIRECTORY = new Set<unknown>(["EACCES", "EPERM", "ELOOP"]);

async function readCheckoutDirectory(dir: string, isRoot: boolean) {
  try {
    if (isRoot) {
      const info = await stat(dir, { throwIfNoEntry: false });
      if (!info?.isDirectory()) return [];
    }
    return await readdir(dir, { withFileTypes: true });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      (MISSING_DIRECTORY.has(error.code) || (!isRoot && UNREADABLE_DIRECTORY.has(error.code)))
    )
      return [];
    throw error;
  }
}

export async function findRepos(root: string, depth = 6): Promise<string[]> {
  const checkouts: string[] = [];
  // Without blocking: the hub answers requests while a later search runs.
  const visit = async (dir: string, level: number): Promise<void> => {
    const entries = await readCheckoutDirectory(dir, level === 0);
    if (entries.some((e) => e.name === ".git")) checkouts.push(dir);
    if (level < depth)
      await Promise.all(
        entries
          .filter((e) => e.isDirectory() && !e.name.startsWith(".") && !SKIP.has(e.name))
          .map((e) => visit(join(dir, e.name), level + 1)),
      );
  };
  await visit(root, 0);
  checkouts.sort();
  const suffix = `/${ITEMS_DIR}`;
  const entries = await Promise.all(
    checkouts.map(async (dir) => {
      const [out, trees] = await Promise.all([
        gitAsync(dir, ["cat-file", "--batch"], `HEAD:${ITEMS_DIR}\nHEAD:package.json\n`),
        gitAsync(dir, ["ls-tree", "-rdz", "--name-only", "HEAD"]),
      ]);
      const nested = trees
        .split("\0")
        .filter((p) => p.endsWith(suffix))
        .map((p) => join(dir, p.slice(0, -suffix.length)));
      const paths =
        /^\S+ tree /.test(out) || out.includes('"@hackersandwizards/') ? [dir, ...nested] : nested;
      if (!paths.length) return undefined;
      const origin = (await gitAsync(dir, ["config", "--get", "remote.origin.url"])).trim() || dir;
      return { origin, dir, paths };
    }),
  );
  // Clones sharing an origin count once: the one whose .git is a directory, not a worktree link.
  const byOrigin = new Map<string, { dir: string; paths: string[] }>();
  for (const entry of entries) {
    if (!entry) continue;
    const had = byOrigin.get(entry.origin);
    if (
      !had ||
      (!statSync(join(had.dir, ".git")).isDirectory() &&
        statSync(join(entry.dir, ".git")).isDirectory())
    )
      byOrigin.set(entry.origin, entry);
  }
  const selected = [...byOrigin.values()].sort((a, b) =>
    basename(a.dir).localeCompare(basename(b.dir)),
  );
  return [...new Set(selected.flatMap(({ paths }) => paths))];
}
