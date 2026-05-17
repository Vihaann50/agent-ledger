---
name: agent-ledger
description: Portable local workflow for planning, tracking, reviewing, and reporting multi-agent AI work without APIs or hosted services. Use when a user asks to coordinate multiple AI agents, parallel agent tasks, Claude/Codex/Cursor agent work, handoffs, approvals, agent status tracking, local run logs, or an agent manager skill/runbook that works through files in a workspace.
---

# Agent Ledger

Agent Ledger gives an AI assistant a local operating protocol for multi-agent work. It stores plans, run files, approvals, decisions, and final reports in `.agent-ledger/` inside the user's workspace.

Use the bundled script when possible:

```bash
node path/to/agent-ledger/scripts/agent-ledger.mjs init
node path/to/agent-ledger/scripts/agent-ledger.mjs status
```

If scripts are unavailable, create and update the same files manually using the schema in `references/schema.md`.

## Core Rules

- Create a ledger before coordinating agent work: `.agent-ledger/`.
- Keep one run file per agent task in `.agent-ledger/runs/`.
- Assign explicit ownership: task, scope, editable files or directories, dependencies, and expected output.
- Avoid duplicate work: read active runs before starting new ones.
- Record human approvals before risky actions such as publishing, destructive commands, credential access, or broad rewrites.
- Close every run as `completed`, `failed`, or `abandoned`; do not leave stale `running` runs unmentioned.
- Final answers must summarize active blockers, completed runs, changed files, verification, and decisions.

## Workflow

1. **Initialize**
   - Run `agent-ledger.mjs init` from the target workspace.
   - Confirm `.agent-ledger/config.json`, `.agent-ledger/backlog.md`, `.agent-ledger/decisions.md`, `.agent-ledger/approvals/`, and `.agent-ledger/runs/` exist.

2. **Plan**
   - Convert the user request into an objective, constraints, subtasks, dependencies, and verification steps.
   - Prefer the script:
     ```bash
     node path/to/agent-ledger/scripts/agent-ledger.mjs plan \
       --objective "Ship a CSV import feature" \
       --subtasks "Inspect existing forms,Implement parser,Review and test" \
       --verify "npm test,npm run build"
     ```
   - Use `references/operations.md` when the work has multiple agents, risky edits, or unclear dependencies.
   - Only create parallel runs for tasks with disjoint ownership or non-blocking research.

3. **Start Runs**
   - Create one run per agent task.
   - Prefer the script:
     ```bash
     node path/to/agent-ledger/scripts/agent-ledger.mjs start \
       --title "Implement import parser" \
       --owner "agent-1" \
       --type "coding" \
       --scope "CSV import flow" \
       --files "app/import,lib/import.ts" \
       --objective "Add CSV import with validation and tests"
     ```
   - If manual, copy `assets/templates/run.md`.

4. **Update Runs**
   - Append progress notes whenever work meaningfully changes.
   - Set status precisely: `planned`, `running`, `blocked`, `waiting_approval`, `review`, `completed`, `failed`, or `abandoned`.
   - Record changed files and verification commands.

5. **Handle Approvals**
   - For human decisions, create an approval item before proceeding:
     ```bash
     node path/to/agent-ledger/scripts/agent-ledger.mjs approval \
       --run "RUN_ID" \
       --title "Allow publishing draft PR" \
       --reason "Needs GitHub network action" \
       --risk "Creates public branch and PR"
     ```
   - Do not treat approval files as permission by themselves; the user must actually approve in the conversation or environment.
   - After the user decides, record the result:
     ```bash
     node path/to/agent-ledger/scripts/agent-ledger.mjs decide \
       --approval "APPROVAL_ID" \
       --status "approved" \
       --note "User approved publishing a draft PR"
     ```

6. **Review and Close**
   - Review each completed run before integration.
   - Close with outcome, summary, changed files, tests, and residual risks:
     ```bash
     node path/to/agent-ledger/scripts/agent-ledger.mjs close \
       --run "RUN_ID" \
       --outcome "completed" \
       --summary "CSV import added with validation" \
       --tests "npm test"
     ```

7. **Report**
   - Run `agent-ledger.mjs doctor` first when available.
   - Use `agent-ledger.mjs report` to produce a Markdown summary.
   - Include blocked or waiting runs in the final user-facing answer.

## Operation Details

Read `references/operations.md` for precise behavior for `init`, `plan`, `start-run`, `update-run`, `request-approval`, `decide-approval`, `review`, `close-run`, `status`, `doctor`, and `final-report`.

Read `references/schema.md` before manually editing ledger files.

## Templates

- `assets/templates/run.md`: run file shape
- `assets/templates/approval.md`: approval request shape
- `assets/templates/handoff.md`: completed-run handoff
- `assets/templates/review.md`: integration review checklist
- `assets/templates/final-report.md`: final user-facing summary
