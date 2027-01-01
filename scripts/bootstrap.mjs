#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const servicesDir = path.join(rootDir, "services");
const openmotionDir = path.join(servicesDir, "openmotion");

const args = new Set(process.argv.slice(2));
const openmotionUrl = process.env.OPENMOTION_GIT_URL || "https://github.com/nexu-io/openmotion.git";

if (args.has("--help") || args.has("-h")) {
  console.log(`Usage: node scripts/bootstrap.mjs [--update] [--skip-openmotion]\n\nOptions:\n  --update          Pull latest changes if services/openmotion already exists\n  --skip-openmotion Only prepare local storage directories`);
  process.exit(0);
}

for (const dir of [
  "storage/assets",
  "storage/brandkits",
  "storage/motion-guides",
  "storage/renders/stills",
  "storage/renders/videos",
  "storage/manifests",
  "remotion/public/workbench-assets",
]) {
  mkdirSync(path.join(rootDir, dir), { recursive: true });
}
console.log("[bootstrap] Local storage directories ready.");

if (args.has("--skip-openmotion")) {
  console.log("[bootstrap] Skipped OpenMotion clone (--skip-openmotion). Starter templates still render out of the box.");
  process.exit(0);
}

mkdirSync(servicesDir, { recursive: true });

if (!existsSync(path.join(openmotionDir, ".git"))) {
  console.log(`[bootstrap] Shallow-cloning OpenMotion (no Git LFS) from ${openmotionUrl} ...`);
  execFileSync(
    "git",
    [
      "-c", "filter.lfs.process=",
      "-c", "filter.lfs.smudge=",
      "-c", "filter.lfs.required=false",
      "clone", "--depth", "1", "--single-branch", "--branch", "main",
      openmotionUrl,
      openmotionDir,
    ],
    { stdio: "inherit", cwd: rootDir }
  );
  console.log("[bootstrap] OpenMotion cloned into services/openmotion/.");
} else if (args.has("--update")) {
  console.log("[bootstrap] Updating existing services/openmotion (git pull --ff-only) ...");
  execFileSync("git", ["-C", openmotionDir, "pull", "--ff-only"], { stdio: "inherit" });
} else {
  console.log("[bootstrap] services/openmotion already present (pass --update to git pull).");
}

console.log("\n[bootstrap] Done! Next steps:\n  pnpm install\n  pnpm build:web\n  pnpm start\n\nThen open http://127.0.0.1:4310");
