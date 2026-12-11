# Session handoff

Use only for a long task, before compaction, or when a handoff is requested. This is a template, not a log; do not commit filled-in copies.

## Template (about 200 words)

```text
Objective:        <result + acceptance criteria>
User constraints: <scope limits, authorizations, things not to touch>
Paths/symbols:    <files and exported names that matter>
Decisions:        <choice — reason>
Checks:           <command — pass/fail — commit or "uncommitted on <branch>">
Blockers:         <missing info, environment issues, unverified facts>
Next action:      <single concrete next step>
```

Never include credentials, env values, patient details, or raw inquiry payloads.

## Resuming

Check `git status` and `git log -1`, then confirm the listed paths and symbols still match. Rerun checks whose inputs changed. Do not re-explore the whole repository.

## Durable knowledge

- Update [architecture.md](architecture.md), [workflows.md](workflows.md), or [verification.md](verification.md) only when ownership, a contract, a supported command, or a repeatedly useful constraint changes. Edit the one place that owns the rule.
- Fact sign-off status belongs in `UNVERIFIED.md`; security controls in `SECURITY.md`.
- No per-task journals, duplicate memory files, changelogs, or speculative TODO lists.
