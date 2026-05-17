# Agent Ledger

Agent Ledger is a portable skill pack for managing multi-agent AI work through local files. It does not require an API, hosted service, account, or dashboard.

Drop the skill into Claude/Codex-compatible skill environments, or keep it in a repo and point an assistant at `skills/agent-ledger/SKILL.md`.

## What It Gives You

- A repeatable protocol for planning parallel AI work.
- One local run file per agent task.
- Approval tracking for risky actions.
- Handoff and review checklists.
- A tiny no-dependency Node CLI for creating and summarizing ledger files.
- `plan` creates a concrete work plan before runs start.
- `doctor` checks for malformed, stale, or inconsistent ledger state.

## Install

Use the skill folder:

```text
skills/agent-ledger/
```

For Codex-style local skills, copy `skills/agent-ledger` into your skills directory. For Claude-style usage, attach or install the folder where custom skills are supported, or paste the `SKILL.md` instructions into the project context.

## Quick Start

From the workspace you want to manage:

```bash
node /path/to/skills/agent-ledger/scripts/agent-ledger.mjs init
node /path/to/skills/agent-ledger/scripts/agent-ledger.mjs plan --objective "Compare local-first storage options" --subtasks "Research SQLite,Research JSON,Synthesize recommendation"
node /path/to/skills/agent-ledger/scripts/agent-ledger.mjs start --title "Research API options" --owner "agent-1" --type "research" --scope "API comparison" --objective "Compare local-first storage options"
node /path/to/skills/agent-ledger/scripts/agent-ledger.mjs status
```

This creates:

```text
.agent-ledger/
  approvals/
  reports/
  runs/
  backlog.md
  config.json
  decisions.md
```

## Commands

```bash
agent-ledger.mjs init [--project NAME]
agent-ledger.mjs plan --objective TEXT [--constraints TEXT] [--subtasks TEXT] [--verify TEXT]
agent-ledger.mjs start --title TITLE --owner OWNER --objective TEXT [--type TYPE] [--scope TEXT] [--files a,b] [--depends id1,id2]
agent-ledger.mjs update --run RUN_ID --status running --note "Progress note" [--files a,b] [--commands "npm test"]
agent-ledger.mjs approval --run RUN_ID --title TITLE --reason TEXT --risk TEXT [--action TEXT]
agent-ledger.mjs decide --approval APPROVAL_ID --status approved|denied|cancelled --note TEXT
agent-ledger.mjs close --run RUN_ID --outcome completed --summary TEXT [--tests TEXT] [--files a,b] [--risks TEXT]
agent-ledger.mjs status
agent-ledger.mjs doctor
agent-ledger.mjs report
```

## Verify

```bash
node tests/smoke.mjs
```

or:

```bash
npm test
```

## Package

```bash
node scripts/package.mjs
```

or:

```bash
npm run package
```

The package script writes `dist/agent-ledger.zip`.

## Guides

- [Claude usage](docs/claude.md)
- [Codex usage](docs/codex.md)

## Why Local Files

Local files are inspectable, versionable, portable, and provider-agnostic. The same ledger can be used by Claude, Codex, Cursor-style agents, shell scripts, or humans.

## License

MIT
