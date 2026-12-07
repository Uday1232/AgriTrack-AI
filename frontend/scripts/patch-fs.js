const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

/**
 * On Windows exFAT drives, fs.readlink on non-symlink entries throws EISDIR
 * instead of EINVAL, causing Next.js/Webpack resolution in main and worker
 * processes to fail during build. Guarded strictly by process.platform === "win32"
 * so Linux/Vercel builds run standard `next build` untouched.
 */
if (process.platform === "win32") {
  const normalizeReadlinkError = (err, targetPath) => {
    if (err && (err.code === "EISDIR" || err.code === "UNKNOWN")) {
      const normalized = new Error(`EINVAL: invalid argument, readlink '${targetPath}'`);
      normalized.code = "EINVAL";
      normalized.errno = -4071;
      normalized.syscall = "readlink";
      normalized.path = targetPath;
      return normalized;
    }
    return err;
  };

  const origReadlinkSync = fs.readlinkSync.bind(fs);
  fs.readlinkSync = function patchedReadlinkSync(targetPath, options) {
    try {
      return origReadlinkSync(targetPath, options);
    } catch (err) {
      throw normalizeReadlinkError(err, targetPath);
    }
  };

  const origReadlink = fs.readlink.bind(fs);
  fs.readlink = function patchedReadlink(targetPath, options, callback) {
    const cb = typeof options === "function" ? options : callback;
    const opts = typeof options === "function" ? undefined : options;
    const wrappedCb = (err, linkString) => {
      if (err) {
        cb(normalizeReadlinkError(err, targetPath));
        return;
      }
      cb(null, linkString);
    };
    if (opts !== undefined) {
      return origReadlink(targetPath, opts, wrappedCb);
    }
    return origReadlink(targetPath, wrappedCb);
  };

  const origPromisesReadlink = fs.promises.readlink.bind(fs.promises);
  fs.promises.readlink = async function patchedPromisesReadlink(targetPath, options) {
    try {
      return await origPromisesReadlink(targetPath, options);
    } catch (err) {
      throw normalizeReadlinkError(err, targetPath);
    }
  };
}

if (require.main === module) {
  const nextBin = path.resolve(require.resolve("next/dist/bin/next"));
  const env = { ...process.env };

  if (process.platform === "win32") {
    const preloadFlag = "--require ./scripts/patch-fs.js";
    env.NODE_OPTIONS = env.NODE_OPTIONS
      ? `${env.NODE_OPTIONS} ${preloadFlag}`
      : preloadFlag;
  }

  const result = spawnSync(
    process.execPath,
    [nextBin, "build", ...process.argv.slice(2)],
    {
      stdio: "inherit",
      env,
    }
  );
  process.exit(result.status ?? 1);
}
