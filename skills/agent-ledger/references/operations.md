# Agent Ledger Operations

Use these definitions to make multi-agent work concrete and auditable.

## Status Values

- `planned`: defined but not started
- `running`: actively being worked
- `blocked`: cannot proceed without another run, missing context, failing dependency, or environment problem
- `waiting_approval`: requires explicit human approval
- `review`: implementation is ready for review or integration
- `completed`: done and verified enough for the task
- `failed`: attempted and could not complete
- `abandoned`: intentionally stopped because it is no longer needed

## `init`

Purpose: create the local ledger.

Inputs:
- workspace root
- optional project name

Outputs:
- `.agent-ledger/config.json`
- `.agent-ledger/backlog.md`
- `.agent-ledger/decisions.md`
- `.agent-ledger/runs/`
- `.agent-ledger/approvals/`
- `.agent-ledger/reports/`

Rules:
- Do not overwrite existing run files.
- Preserve existing decisions.
- If a ledger exists, report its location and leave content intact.

## `plan`

Purpose: turn a user objective into safe parallelizable work.

Required fields:
- objective
- constraints
- subtasks
- dependencies
- owner for each subtask
- editable scope for each subtask
- expected output
- verification steps

Outputs:
- `.agent-ledger/plan.md`

Rules:
- Capture subtasks before creating runs.
- If a subtask has unclear ownership, keep it in the plan instead of starting a run.
- Do not split work only to look parallel.
- Parallelize only when tasks have disjoint write scopes or are read-only.
- Identify the local critical path and keep immediate blocking work local.
- Mark risky work that needs approval.

## `doctor`

Purpose: validate the local ledger.

Checks:
- required files and folders exist
- run files have required frontmatter
- statuses are known
- approvals point to existing runs
- approval statuses are known
- active runs older than one day are surfaced as stale

Rules:
- Run before final reports when the CLI is available.
- Treat doctor failures as operational issues to fix or disclose.

## `start-run`

Purpose: create a run file for a task.

Required fields:
- id
- title
- owner
- type: `coding`, `research`, `review`, `design`, `ops`, `docs`, or `other`
- status
- objective
- scope
- allowed files/directories
- dependencies
- expected output
- verification plan

Rules:
- A run must have one owner.
- A coding run must list file or directory ownership.
- If ownership is broad or unclear, keep the run in `planned` until clarified.

## `update-run`

Purpose: append progress and keep status accurate.

Required fields:
- timestamp
- status
- note

Optional fields:
- changed files
- blockers
- commands run
- decisions
- next action

Rules:
- Do not rewrite history except to fix formatting.
- Add new notes chronologically.
- Update `updated_at` whenever changing a run.

## `request-approval`

Purpose: pause risky work and produce a human-readable approval item.

Required fields:
- title
- linked run
- reason
- risk
- requested action
- status: `requested`, `approved`, `denied`, or `cancelled`

Rules:
- Creating an approval file does not grant approval.
- Update the linked run to `waiting_approval`.
- Record the user's decision in the approval file and `decisions.md`.

## `review`

Purpose: inspect completed work before integration.

Checklist:
- Does the output satisfy the run objective?
- Did the run stay inside its ownership scope?
- Are changed files listed?
- Are tests or verification commands recorded?
- Are risks and follow-ups explicit?
- Did it conflict with other runs?

Outcomes:
- `accepted`: ready to integrate
- `needs_changes`: send back with concrete fixes
- `rejected`: close or replace the run

## `decide-approval`

Purpose: record the human decision for an approval request.

Required fields:
- approval id
- status: `approved`, `denied`, or `cancelled`
- note

Rules:
- Record the decision in the approval file.
- Append the decision to `decisions.md`.
- If approved, return the linked run to `running`.
- If denied or cancelled, mark the linked run `blocked` until the plan changes.

## `close-run`

Purpose: end a run deliberately.

Required fields:
- outcome: `completed`, `failed`, or `abandoned`
- summary
- changed files
- verification
- residual risks

Rules:
- Every started run must eventually close.
- Failed runs should include what was tried and why it failed.
- Abandoned runs should include why the task is no longer needed.

## `status`

Purpose: show current operating state.

Group runs by:
- active: `planned`, `running`, `blocked`, `waiting_approval`, `review`
- done: `completed`
- stopped: `failed`, `abandoned`

Always surface:
- blocked runs
- approval requests
- runs stale longer than one work session

## `final-report`

Purpose: produce a concise user-facing summary.

Include:
- objective
- completed runs
- unresolved blockers
- approvals requested or used
- changed files
- verification
- decisions
- recommended next step
