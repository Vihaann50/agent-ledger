#!/usr/bin/env node

import { existsSync } from "node:fs";
import { mkdir, rm } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(repoRoot, "dist");
const output = join(distDir, "agent-ledger.zip");

async function main() {
  await mkdir(distDir, { recursive: true });
  if (existsSync(output)) await rm(output);

  const result = spawnSync(
    "zip",
    [
      "-r",
      output,
      "README.md",
      "LICENSE",
      "docs",
      "examples",
      "skills/agent-ledger",
    ],
    {
      cwd: repoRoot,
      encoding: "utf8",
    }
  );

  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    process.stderr.write(result.stderr);
    process.exit(result.status ?? 1);
  }

  console.log(output);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
