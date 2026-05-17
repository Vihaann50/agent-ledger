# Using Agent Ledger With Claude

Agent Ledger does not need an API. It works as a local file protocol Claude can follow.

## Option 1: Use As A Project Skill

Add the `skills/agent-ledger` folder to the place where your Claude environment supports custom skills or project context. Then ask:

```text
Use Agent Ledger to plan and track this work. Initialize a local ledger in this project, create run files for parallel tasks, and keep approvals/decisions recorded.
```

## Option 2: Use Without Shell Access

If Claude cannot run local commands, give it `skills/agent-ledger/SKILL.md` plus the files in `references/` and `assets/templates/`. Claude can manually create the same `.agent-ledger/` files.

Ask Claude to:

- create `.agent-ledger/config.json`
- create `.agent-ledger/plan.md`
- create one file per task in `.agent-ledger/runs/`
- create approval files in `.agent-ledger/approvals/`
- update `.agent-ledger/decisions.md`
- produce a final report from the ledger state

## Recommended Prompt

```text
Use Agent Ledger. Before starting, create a plan with subtasks, dependencies, ownership, approvals needed, and verification. Track every agent task in `.agent-ledger/runs/`. Do not mark a run complete until it has a handoff, changed files, verification, and residual risks.
```

## Limitations

Without shell access, Claude must maintain the ledger manually. The protocol still works, but commands like `doctor` and `report` must be simulated by reading the files.
