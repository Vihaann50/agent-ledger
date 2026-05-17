# Coding Project Example

Prompt:

```text
Use Agent Ledger to coordinate a small coding project. Split research, implementation, and review into separate runs only where ownership does not overlap.
```

Suggested run split:

- `research`: inspect existing import/export patterns
- `coding`: implement CSV parser in `lib/import`
- `review`: verify parser behavior and docs

Approval examples:

- installing dependencies
- destructive migrations
- publishing a PR
