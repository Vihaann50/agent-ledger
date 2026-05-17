#!/usr/bin/env node

import { mkdtemp, rm, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const cli = join(repoRoot, "skills", "agent-ledger", "scripts", "agent-ledger.mjs");

function run(args, cwd) {
  const result = spawnSync("node", [cli, ...args], {
    cwd,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(`Command failed: ${args.join(" ")}\n${result.stderr || result.stdout}`);
  }
  return result.stdout.trim();
}

async function main() {
  const workspace = await mkdtemp(join(tmpdir(), "agent-ledger-test-"));
  try {
    run(["init", "--root", workspace, "--project", "Smoke"], workspace);
    run(
      [
        "plan",
        "--root",
        workspace,
        "--objective",
        "Coordinate a smoke test",
        "--subtasks",
        "Create run,Request approval,Close run",
        "--verify",
        "doctor,report",
      ],
      workspace
    );
    const runId = run(
      [
        "start",
        "--root",
        workspace,
        "--title",
        "Build parser",
        "--owner",
        "agent-1",
        "--type",
        "coding",
        "--scope",
        "parser",
        "--files",
        "lib/parser.ts",
        "--objective",
        "Build parser",
      ],
      workspace
    );
    run(["update", "--root", workspace, "--run", runId, "--status", "review", "--note", "Ready"], workspace);
    const approvalOutput = run(
      [
        "approval",
        "--root",
        workspace,
        "--run",
        runId,
        "--title",
        "Write parser file",
        "--reason",
        "Needs file edit",
        "--risk",
        "Changes source",
      ],
      workspace
    );
    const approvalId = approvalOutput.split("\n").at(-1);
    run(
      [
        "decide",
        "--root",
        workspace,
        "--approval",
        approvalId,
        "--status",
        "approved",
        "--note",
        "Approved in smoke test",
      ],
      workspace
    );
    run(
      [
        "close",
        "--root",
        workspace,
        "--run",
        runId,
        "--outcome",
        "completed",
        "--summary",
        "Parser built",
        "--tests",
        "smoke",
        "--files",
        "lib/parser.ts",
      ],
      workspace
    );
    run(["doctor", "--root", workspace], workspace);
    const report = run(["report", "--root", workspace], workspace);

    if (!existsSync(join(workspace, ".agent-ledger", "plan.md"))) {
      throw new Error("plan.md was not created");
    }
    if (!report.includes("Completed Runs") || !report.includes(runId)) {
      throw new Error("report did not include completed run");
    }

    const decisions = await readFile(join(workspace, ".agent-ledger", "decisions.md"), "utf8");
    if (!decisions.includes("approved")) {
      throw new Error("approval decision was not recorded");
    }

    console.log("Smoke test passed.");
  } finally {
    await rm(workspace, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
