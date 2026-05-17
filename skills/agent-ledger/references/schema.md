# Agent Ledger File Schema

The ledger root is `.agent-ledger/`.

## Directory Layout

```text
.agent-ledger/
  config.json
  backlog.md
  decisions.md
  approvals/
  reports/
  runs/
```

## Run File

Path:

```text
.agent-ledger/runs/<id>.md
```

Frontmatter:

```yaml
id: 20260517-120000-implement-import-parser
title: Implement import parser
owner: agent-1
type: coding
status: running
objective: Add CSV import with validation and tests
scope: CSV import flow
allowed_files:
  - app/import
  - lib/import.ts
dependencies: []
created_at: 2026-05-17T12:00:00.000Z
updated_at: 2026-05-17T12:00:00.000Z
```

Body sections:

- Objective
- Scope
- Expected Output
- Verification Plan
- Progress Log
- Changed Files
- Blockers
- Handoff

## Approval File

Path:

```text
.agent-ledger/approvals/<id>.md
```

Frontmatter:

```yaml
id: 20260517-121500-approval-publish-pr
run: 20260517-120000-implement-import-parser
status: requested
created_at: 2026-05-17T12:15:00.000Z
updated_at: 2026-05-17T12:15:00.000Z
```

Body sections:

- Request
- Reason
- Risk
- Decision
- Decision Log

## Decisions

Path:

```text
.agent-ledger/decisions.md
```

Format:

```markdown
## 2026-05-17T12:20:00.000Z

- Decision: Use SQLite adapter later, keep JSON store for v0.
- Reason: Avoid setup friction for first release.
- Runs: 20260517-120000-implement-import-parser
```

## Config

Path:

```text
.agent-ledger/config.json
```

Fields:

```json
{
  "version": 1,
  "project": "workspace-name",
  "created_at": "2026-05-17T12:00:00.000Z",
  "updated_at": "2026-05-17T12:00:00.000Z"
}
```
