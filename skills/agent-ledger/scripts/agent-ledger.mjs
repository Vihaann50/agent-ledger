#!/usr/bin/env node

import { existsSync } from "node:fs";
import {
  mkdir,
  readdir,
  readFile,
  writeFile,
  appendFile,
} from "node:fs/promises";
import { basename, join, resolve } from "node:path";

const STATUSES = new Set([
  "planned",
  "running",
  "blocked",
  "waiting_approval",
  "review",
  "completed",
  "failed",
  "abandoned",
]);

const RUN_TYPES = new Set([
  "coding",
  "research",
  "review",
  "design",
  "ops",
  "docs",
  "other",
]);

const OUTCOMES = new Set(["completed", "failed", "abandoned"]);
const APPROVAL_DECISIONS = new Set(["approved", "denied", "cancelled"]);
const ACTIVE_STATUSES = new Set(["planned", "running", "blocked", "waiting_approval", "review"]);

function usage() {
  console.log(`Agent Ledger

Usage:
  agent-ledger.mjs init [--root DIR] [--project NAME]
  agent-ledger.mjs plan --objective TEXT [--constraints TEXT] [--subtasks TEXT] [--verify TEXT]
  agent-ledger.mjs start --title TITLE --owner OWNER --objective TEXT [--type TYPE] [--scope TEXT] [--files a,b] [--depends id1,id2]
  agent-ledger.mjs update --run RUN_ID --status STATUS --note TEXT [--files a,b] [--commands TEXT] [--blockers TEXT] [--next TEXT]
  agent-ledger.mjs approval --run RUN_ID --title TITLE --reason TEXT --risk TEXT [--action TEXT]
  agent-ledger.mjs decide --approval APPROVAL_ID --status approved|denied|cancelled --note TEXT
  agent-ledger.mjs close --run RUN_ID --outcome completed|failed|abandoned --summary TEXT [--tests TEXT] [--files a,b] [--risks TEXT]
  agent-ledger.mjs status [--root DIR]
  agent-ledger.mjs doctor [--root DIR]
  agent-ledger.mjs report [--root DIR] [--output FILE]
`);
}

function parseArgs(argv) {
  const [command, ...rest] = argv;
  const args = { _: [] };

  for (let index = 0; index < rest.length; index += 1) {
    const token = rest[index];
    if (!token.startsWith("--")) {
      args._.push(token);
      continue;
    }

    const key = token.slice(2);
    const next = rest[index + 1];
    if (!next || next.startsWith("--")) {
      args[key] = "true";
      continue;
    }

    args[key] = next;
    index += 1;
  }

  return { command, args };
}

function requireArg(args, name) {
  const value = args[name];
  if (!value || value === "true") {
    throw new Error(`Missing required --${name}`);
  }
  return value;
}

function nowIso() {
  return new Date().toISOString();
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70) || "run";
}

function compactTimestamp(date = new Date()) {
  const pad = (value) => String(value).padStart(2, "0");
  return [
    date.getUTCFullYear(),
    pad(date.getUTCMonth() + 1),
    pad(date.getUTCDate()),
    "-",
    pad(date.getUTCHours()),
    pad(date.getUTCMinutes()),
    pad(date.getUTCSeconds()),
  ].join("");
}

function listArg(value) {
  if (!value || value === "true") return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function yamlList(values) {
  if (!values.length) return "[]";
  return `\n${values.map((value) => `  - ${escapeYaml(value)}`).join("\n")}`;
}

function escapeYaml(value) {
  if (/^[a-zA-Z0-9_./:-]+$/.test(value)) return value;
  return JSON.stringify(value);
}

function ledgerRoot(args) {
  return join(resolve(args.root || process.cwd()), ".agent-ledger");
}

async function ensureLedger(root, projectName) {
  await mkdir(join(root, "runs"), { recursive: true });
  await mkdir(join(root, "approvals"), { recursive: true });
  await mkdir(join(root, "reports"), { recursive: true });

  const configPath = join(root, "config.json");
  const timestamp = nowIso();
  if (!existsSync(configPath)) {
    await writeFile(
      configPath,
      JSON.stringify(
        {
          version: 1,
          project: projectName || basename(resolve(root, "..")),
          created_at: timestamp,
          updated_at: timestamp,
        },
        null,
        2
      ) + "\n"
    );
  }

  const backlogPath = join(root, "backlog.md");
  if (!existsSync(backlogPath)) {
    await writeFile(backlogPath, "# Agent Ledger Backlog\n\n");
  }

  const decisionsPath = join(root, "decisions.md");
  if (!existsSync(decisionsPath)) {
    await writeFile(decisionsPath, "# Agent Ledger Decisions\n\n");
  }
}

async function init(args) {
  const root = ledgerRoot(args);
  await ensureLedger(root, args.project);
  console.log(`Initialized Agent Ledger at ${root}`);
}

async function plan(args) {
  const root = ledgerRoot(args);
  await ensureLedger(root, args.project);

  const objective = requireArg(args, "objective");
  const constraints = listArg(args.constraints);
  const subtasks = listArg(args.subtasks);
  const verification = listArg(args.verify);
  const approvals = listArg(args.approvals);
  const timestamp = nowIso();
  const planPath = join(root, "plan.md");

  const content = `# Agent Ledger Plan

Updated: ${timestamp}

## Objective

${objective}

## Constraints

${constraints.map((item) => `- ${item}`).join("\n") || "- None recorded."}

## Subtasks

${subtasks.map((item, index) => `- [ ] ${index + 1}. ${item}`).join("\n") || "- [ ] Define subtasks before starting runs."}

## Dependencies

- Identify blocking relationships before parallelizing work.

## Ownership

- Assign one owner and explicit editable scope per run.

## Approvals Needed

${approvals.map((item) => `- ${item}`).join("\n") || "- None identified yet."}

## Verification

${verification.map((item) => `- ${item}`).join("\n") || "- Record verification before closing runs."}

## Notes

- Parallelize only when ownership is disjoint or work is read-only.
- Keep immediate blocking work on the critical path.
`;

  await writeFile(planPath, content);
  console.log(planPath);
}

async function start(args) {
  const root = ledgerRoot(args);
  await ensureLedger(root, args.project);

  const title = requireArg(args, "title");
  const owner = requireArg(args, "owner");
  const objective = requireArg(args, "objective");
  const type = args.type || "other";
  if (!RUN_TYPES.has(type)) {
    throw new Error(`Invalid --type ${type}. Use one of: ${Array.from(RUN_TYPES).join(", ")}`);
  }

  const timestamp = nowIso();
  const id = `${compactTimestamp()}-${slugify(title)}`;
  const runPath = join(root, "runs", `${id}.md`);
  const scope = args.scope || "Unspecified";
  const files = listArg(args.files);
  const dependencies = listArg(args.depends);
  const expected = args.expected || "Defined by run owner.";
  const verification = args.verify || "Record verification before closing.";

  const body = `---
id: ${id}
title: ${escapeYaml(title)}
owner: ${escapeYaml(owner)}
type: ${type}
status: running
objective: ${escapeYaml(objective)}
scope: ${escapeYaml(scope)}
allowed_files:${yamlList(files)}
dependencies:${yamlList(dependencies)}
created_at: ${timestamp}
updated_at: ${timestamp}
---

# ${title}

## Objective

${objective}

## Scope

${scope}

## Expected Output

${expected}

## Verification Plan

${verification}

## Progress Log

- ${timestamp}: Started by ${owner}.

## Changed Files

${files.map((file) => `- ${file}`).join("\n") || "- None recorded yet."}

## Blockers

- None recorded.

## Handoff

Not ready.
`;

  await writeFile(runPath, body);
  console.log(id);
}

function parseFrontmatter(content) {
  if (!content.startsWith("---\n")) return { data: {}, body: content };
  const end = content.indexOf("\n---\n", 4);
  if (end === -1) return { data: {}, body: content };
  const raw = content.slice(4, end);
  const body = content.slice(end + 5);
  const data = {};
  let currentList = null;

  for (const line of raw.split("\n")) {
    if (/^\s+-\s+/.test(line) && currentList) {
      data[currentList].push(line.replace(/^\s+-\s+/, "").trim().replace(/^"|"$/g, ""));
      continue;
    }

    const match = line.match(/^([a-zA-Z0-9_]+):\s*(.*)$/);
    if (!match) continue;
    const [, key, value] = match;
    if (value === "") {
      data[key] = [];
      currentList = key;
    } else if (value === "[]") {
      data[key] = [];
      currentList = null;
    } else {
      data[key] = value.replace(/^"|"$/g, "");
      currentList = null;
    }
  }

  return { data, body };
}

function serializeFrontmatter(data) {
  const order = [
    "id",
    "title",
    "owner",
    "type",
    "status",
    "objective",
    "scope",
    "allowed_files",
    "dependencies",
    "run",
    "created_at",
    "updated_at",
  ];

  const keys = [
    ...order.filter((key) => Object.prototype.hasOwnProperty.call(data, key)),
    ...Object.keys(data).filter((key) => !order.includes(key)),
  ];

  const lines = ["---"];
  for (const key of keys) {
    const value = data[key];
    if (Array.isArray(value)) {
      lines.push(`${key}:${yamlList(value)}`);
    } else {
      lines.push(`${key}: ${escapeYaml(String(value))}`);
    }
  }
  lines.push("---");
  return `${lines.join("\n")}\n`;
}

async function readRun(root, runId) {
  const runPath = join(root, "runs", `${runId}.md`);
  if (!existsSync(runPath)) {
    throw new Error(`Run not found: ${runId}`);
  }
  const content = await readFile(runPath, "utf8");
  return { runPath, ...parseFrontmatter(content) };
}

async function writeRun(runPath, data, body) {
  data.updated_at = nowIso();
  await writeFile(runPath, `${serializeFrontmatter(data)}${body.replace(/^\n+/, "")}`);
}

async function update(args) {
  const root = ledgerRoot(args);
  const runId = requireArg(args, "run");
  const status = requireArg(args, "status");
  if (!STATUSES.has(status)) {
    throw new Error(`Invalid --status ${status}. Use one of: ${Array.from(STATUSES).join(", ")}`);
  }

  const note = requireArg(args, "note");
  const { runPath, data, body } = await readRun(root, runId);
  const timestamp = nowIso();
  data.status = status;

  const extra = [];
  for (const file of listArg(args.files)) extra.push(`  - file: ${file}`);
  if (args.commands) extra.push(`  - commands: ${args.commands}`);
  if (args.blockers) extra.push(`  - blockers: ${args.blockers}`);
  if (args.next) extra.push(`  - next: ${args.next}`);

  const entry = `\n- ${timestamp}: [${status}] ${note}${extra.length ? `\n${extra.join("\n")}` : ""}\n`;
  const nextBody = appendSection(body, "Progress Log", entry);
  await writeRun(runPath, data, nextBody);
  console.log(`Updated ${runId}`);
}

function appendSection(body, heading, text) {
  const marker = `## ${heading}`;
  const index = body.indexOf(marker);
  if (index === -1) return `${body.trimEnd()}\n\n${marker}\n${text}`;
  const insertAt = index + marker.length;
  return `${body.slice(0, insertAt)}\n${text}${body.slice(insertAt).replace(/^\n/, "")}`;
}

async function approval(args) {
  const root = ledgerRoot(args);
  const runId = requireArg(args, "run");
  const title = requireArg(args, "title");
  const reason = requireArg(args, "reason");
  const risk = requireArg(args, "risk");
  const action = args.action || title;
  const timestamp = nowIso();
  const id = `${compactTimestamp()}-approval-${slugify(title)}`;
  const approvalPath = join(root, "approvals", `${id}.md`);

  await readRun(root, runId);

  const content = `---
id: ${id}
run: ${runId}
status: requested
created_at: ${timestamp}
updated_at: ${timestamp}
---

# ${title}

## Request

${action}

## Reason

${reason}

## Risk

${risk}

## Decision

Pending.

## Decision Log

- ${timestamp}: Approval requested for ${runId}.
`;

  await writeFile(approvalPath, content);
  await update({
    ...args,
    status: "waiting_approval",
    note: `Approval requested: ${title}`,
  });
  console.log(id);
}

async function readApproval(root, approvalId) {
  const approvalPath = join(root, "approvals", `${approvalId}.md`);
  if (!existsSync(approvalPath)) {
    throw new Error(`Approval not found: ${approvalId}`);
  }
  const content = await readFile(approvalPath, "utf8");
  return { approvalPath, ...parseFrontmatter(content) };
}

async function writeApproval(approvalPath, data, body) {
  data.updated_at = nowIso();
  await writeFile(approvalPath, `${serializeFrontmatter(data)}${body.replace(/^\n+/, "")}`);
}

async function decide(args) {
  const root = ledgerRoot(args);
  const approvalId = requireArg(args, "approval");
  const status = requireArg(args, "status");
  const note = requireArg(args, "note");
  if (!APPROVAL_DECISIONS.has(status)) {
    throw new Error("Invalid approval --status. Use approved, denied, or cancelled.");
  }

  const { approvalPath, data, body } = await readApproval(root, approvalId);
  const timestamp = nowIso();
  data.status = status;
  const nextBody = appendSection(body, "Decision Log", `\n- ${timestamp}: [${status}] ${note}\n`);
  await writeApproval(approvalPath, data, nextBody);

  await appendFile(
    join(root, "decisions.md"),
    `## ${timestamp}\n\n- Decision: Approval ${approvalId} ${status}.\n- Reason: ${note}\n- Runs: ${data.run || "unknown"}\n\n`
  );

  if (data.run) {
    await update({
      ...args,
      run: data.run,
      status: status === "approved" ? "running" : "blocked",
      note: `Approval ${approvalId} ${status}: ${note}`,
    });
  }

  console.log(`Marked ${approvalId} as ${status}`);
}

async function close(args) {
  const root = ledgerRoot(args);
  const runId = requireArg(args, "run");
  const outcome = requireArg(args, "outcome");
  if (!OUTCOMES.has(outcome)) {
    throw new Error("Invalid --outcome. Use completed, failed, or abandoned.");
  }

  const summary = requireArg(args, "summary");
  const { runPath, data, body } = await readRun(root, runId);
  const timestamp = nowIso();
  data.status = outcome;

  const files = listArg(args.files);
  const handoff = `
${body.replace(/## Handoff[\s\S]*$/, "").trimEnd()}

## Handoff

### Summary

${summary}

### Changed Files

${files.map((file) => `- ${file}`).join("\n") || "- No files recorded."}

### Verification

${args.tests || "No verification recorded."}

### Risks

${args.risks || "No residual risks recorded."}

### Closed

- ${timestamp}: ${outcome}
`;

  await writeRun(runPath, data, handoff);
  console.log(`Closed ${runId} as ${outcome}`);
}

async function listRuns(root) {
  const runsDir = join(root, "runs");
  if (!existsSync(runsDir)) return [];
  const names = (await readdir(runsDir)).filter((name) => name.endsWith(".md")).sort();
  const runs = [];
  for (const name of names) {
    const content = await readFile(join(runsDir, name), "utf8");
    const { data } = parseFrontmatter(content);
    runs.push({ ...data, file: name });
  }
  return runs;
}

async function listApprovals(root) {
  const approvalsDir = join(root, "approvals");
  if (!existsSync(approvalsDir)) return [];
  const names = (await readdir(approvalsDir)).filter((name) => name.endsWith(".md")).sort();
  const approvals = [];
  for (const name of names) {
    const content = await readFile(join(approvalsDir, name), "utf8");
    const { data } = parseFrontmatter(content);
    approvals.push({ ...data, file: name });
  }
  return approvals;
}

async function status(args) {
  const root = ledgerRoot(args);
  const runs = await listRuns(root);
  const approvals = await listApprovals(root);
  printStatus(runs, approvals);
}

function printStatus(runs, approvals) {
  const active = runs.filter((run) => ACTIVE_STATUSES.has(run.status));
  const done = runs.filter((run) => run.status === "completed");
  const stopped = runs.filter((run) => run.status === "failed" || run.status === "abandoned");
  const requestedApprovals = approvals.filter((item) => item.status === "requested");

  console.log(`Active: ${active.length} | Completed: ${done.length} | Stopped: ${stopped.length} | Requested approvals: ${requestedApprovals.length}`);
  const order = ["blocked", "waiting_approval", "review", "running", "planned"];
  for (const statusName of order) {
    const group = active.filter((run) => run.status === statusName);
    if (!group.length) continue;
    console.log(`\n${statusName}:`);
    for (const run of group) {
      const approvalCount = requestedApprovals.filter((item) => item.run === run.id).length;
      const approvalText = approvalCount ? ` | approvals: ${approvalCount}` : "";
      console.log(`- ${run.id} :: ${run.title} (${run.owner || "unowned"}) | updated: ${run.updated_at || "unknown"}${approvalText}`);
    }
  }
  if (requestedApprovals.length) console.log("\nrequested approvals:");
  for (const approvalItem of requestedApprovals) {
    console.log(`- ${approvalItem.id} for ${approvalItem.run}`);
  }
}

async function doctor(args) {
  const root = ledgerRoot(args);
  const problems = [];

  if (!existsSync(root)) {
    problems.push(`Ledger does not exist: ${root}`);
  }
  for (const required of ["config.json", "backlog.md", "decisions.md"]) {
    const target = join(root, required);
    if (!existsSync(target)) problems.push(`Missing ${required}`);
  }
  for (const requiredDir of ["runs", "approvals", "reports"]) {
    const target = join(root, requiredDir);
    if (!existsSync(target)) problems.push(`Missing ${requiredDir}/`);
  }

  const runs = await listRuns(root);
  const approvals = await listApprovals(root);
  const runIds = new Set(runs.map((run) => run.id));

  for (const run of runs) {
    if (!run.id) problems.push(`${run.file}: missing id`);
    if (!run.title) problems.push(`${run.file}: missing title`);
    if (!run.owner) problems.push(`${run.file}: missing owner`);
    if (!STATUSES.has(run.status)) problems.push(`${run.file}: invalid status ${run.status || "(missing)"}`);
    if (run.status === "completed" && !run.updated_at) problems.push(`${run.file}: completed run missing updated_at`);
    if (ACTIVE_STATUSES.has(run.status) && run.updated_at) {
      const ageHours = (Date.now() - Date.parse(run.updated_at)) / 36e5;
      if (Number.isFinite(ageHours) && ageHours > 24) {
        problems.push(`${run.file}: active run is stale (${Math.round(ageHours)}h since update)`);
      }
    }
  }

  for (const approvalItem of approvals) {
    if (!approvalItem.id) problems.push(`${approvalItem.file}: missing id`);
    if (!approvalItem.run) problems.push(`${approvalItem.file}: missing linked run`);
    if (approvalItem.run && !runIds.has(approvalItem.run)) {
      problems.push(`${approvalItem.file}: linked run does not exist (${approvalItem.run})`);
    }
    if (!["requested", "approved", "denied", "cancelled"].includes(approvalItem.status)) {
      problems.push(`${approvalItem.file}: invalid approval status ${approvalItem.status || "(missing)"}`);
    }
  }

  if (problems.length) {
    console.log(`Doctor found ${problems.length} problem(s):`);
    for (const problem of problems) console.log(`- ${problem}`);
    process.exitCode = 1;
    return;
  }

  console.log("Doctor found no problems.");
}

async function report(args) {
  const root = ledgerRoot(args);
  const runs = await listRuns(root);
  const approvals = await listApprovals(root);
  const timestamp = nowIso();
  const completed = runs.filter((run) => run.status === "completed");
  const active = runs.filter((run) => ACTIVE_STATUSES.has(run.status));
  const requestedApprovals = approvals.filter((item) => item.status === "requested");

  const content = `# Agent Ledger Report

Generated: ${timestamp}

## Completed Runs

${completed.map((run) => `- ${run.id}: ${run.title} (${run.owner || "unowned"})`).join("\n") || "- None."}

## Active Runs

${active.map((run) => `- [${run.status}] ${run.id}: ${run.title} (${run.owner || "unowned"})`).join("\n") || "- None."}

## Requested Approvals

${requestedApprovals.map((item) => `- ${item.id}: linked run ${item.run}`).join("\n") || "- None."}

## Stopped Runs

${runs
  .filter((run) => run.status === "failed" || run.status === "abandoned")
  .map((run) => `- [${run.status}] ${run.id}: ${run.title}`)
  .join("\n") || "- None."}
`;

  if (args.output) {
    const outputPath = resolve(args.output);
    await writeFile(outputPath, content);
    console.log(outputPath);
    return;
  }

  const reportPath = join(root, "reports", `${compactTimestamp()}-report.md`);
  await mkdir(join(root, "reports"), { recursive: true });
  await writeFile(reportPath, content);
  console.log(content);
}

async function main() {
  const { command, args } = parseArgs(process.argv.slice(2));
  try {
    switch (command) {
      case "init":
        await init(args);
        break;
      case "plan":
        await plan(args);
        break;
      case "start":
        await start(args);
        break;
      case "update":
        await update(args);
        break;
      case "approval":
        await approval(args);
        break;
      case "decide":
        await decide(args);
        break;
      case "close":
        await close(args);
        break;
      case "status":
        await status(args);
        break;
      case "doctor":
        await doctor(args);
        break;
      case "report":
        await report(args);
        break;
      case "help":
      case "--help":
      case "-h":
      case undefined:
        usage();
        break;
      default:
        throw new Error(`Unknown command: ${command}`);
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

main();
