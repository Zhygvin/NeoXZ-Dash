import fs from "node:fs";
import path from "node:path";

const ROOT_DIR = process.cwd();
const IGNORED_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next"]);

/**
 * Recursively scans the workspace for directory symlinks or dangling symlinks
 * (such as `.claude/skills/modern-web-guidance` created by external CLI installers)
 * that break recursive file-hashers (`EISDIR: read ... is a directory`),
 * removes them, and prunes empty `.claude` directories.
 */
export function sanitizeWorkspace(rootDir = ROOT_DIR) {
  const removedSymlinks = [];
  const cleanedDirs = [];
  const errors = [];

  function walk(currentDir) {
    let entries;
    try {
      entries = fs.readdirSync(currentDir, { withFileTypes: true });
    } catch (err) {
      errors.push({ path: currentDir, error: err instanceof Error ? err.message : String(err) });
      return;
    }

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      const relPath = path.relative(rootDir, fullPath) || entry.name;

      if (entry.isSymbolicLink()) {
        let isDirTarget = false;
        let isBroken = false;
        try {
          const stat = fs.statSync(fullPath);
          isDirTarget = stat.isDirectory();
        } catch {
          isBroken = true;
        }

        // Remove any directory symlink, broken symlink, or .claude/* symlink
        if (isDirTarget || isBroken || relPath.startsWith(".claude")) {
          try {
            fs.unlinkSync(fullPath);
            removedSymlinks.push({
              path: relPath,
              reason: isBroken ? "broken-symlink" : isDirTarget ? "directory-symlink" : "agent-symlink",
            });
          } catch (err) {
            errors.push({ path: relPath, error: err instanceof Error ? err.message : String(err) });
          }
        }
        continue;
      }

      if (entry.isDirectory()) {
        if (IGNORED_DIRS.has(entry.name)) {
          continue;
        }
        walk(fullPath);
      }
    }
  }

  walk(rootDir);

  // Prune empty .claude/skills and .claude directories if present
  const claudeDirs = [
    path.join(rootDir, ".claude", "skills"),
    path.join(rootDir, ".claude"),
  ];
  for (const dir of claudeDirs) {
    try {
      if (fs.existsSync(dir) && fs.lstatSync(dir).isDirectory()) {
        const remaining = fs.readdirSync(dir);
        if (remaining.length === 0) {
          fs.rmdirSync(dir);
          cleanedDirs.push(path.relative(rootDir, dir));
        }
      }
    } catch (err) {
      errors.push({ path: path.relative(rootDir, dir), error: err instanceof Error ? err.message : String(err) });
    }
  }

  return {
    rootDir,
    removedSymlinks,
    cleanedDirs,
    errors,
    clean: errors.length === 0,
  };
}

const isCli =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isCli) {
  const result = sanitizeWorkspace();
  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(result, null, 2));
  } else if (result.removedSymlinks.length > 0 || result.cleanedDirs.length > 0) {
    console.log(
      `[DEPLOY-HYGIENE] Removed ${result.removedSymlinks.length} symlink(s) and ${result.cleanedDirs.length} empty directory(ies):`,
      result.removedSymlinks.map((s) => s.path)
    );
  } else {
    console.log("[DEPLOY-HYGIENE] Workspace verified clean (0 directory symlinks outside node_modules).");
  }
  if (!result.clean) {
    console.error("[DEPLOY-HYGIENE] Errors:", result.errors);
    process.exitCode = 1;
  }
}
