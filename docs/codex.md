# Using Agent Ledger With Codex

Copy the skill folder into your Codex skills directory:

```bash
cp -R skills/agent-ledger ~/.codex/skills/agent-ledger
```

Then use prompts like:

```text
Use Agent Ledger to plan and track this multi-agent task.
```

Codex should load the skill, initialize `.agent-ledger/`, create a plan, and keep run files updated while work proceeds.

## Optional Alias

```bash
alias ledger="node /path/to/agent-ledger/skills/agent-ledger/scripts/agent-ledger.mjs"
```

Then from any workspace:

```bash
ledger init
ledger status
ledger doctor
ledger report
```

## Good Codex Workflow

1. Ask Codex to use Agent Ledger.
2. Let Codex create `.agent-ledger/plan.md`.
3. Create runs only for tasks with clear ownership.
4. Use approval files for risky operations.
5. Run `ledger doctor` before final reporting.
