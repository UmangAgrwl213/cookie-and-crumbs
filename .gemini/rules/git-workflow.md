# Incremental Staged Git Workflow

Follow this workflow for all development tasks in this repository:

1. **Commit after every incremental change**: Before moving to the next major step or feature, stage and commit the completed, verified increment.
2. **Keep commits focused and revertible**: Group related files into logical commits using Conventional Commits (`feat(scope): ...`, `fix(scope): ...`, `perf(scope): ...`, `chore(scope): ...`).
3. **Never commit secrets**: Verify `.env` and `.env.local` remain untracked/ignored before staging.
4. **Verify before committing**: Ensure `npm run typecheck` passes for TypeScript changes before creating each commit (or before the final commit of a multi-part change).
5. **Local vs Remote**: Commit locally after each step; push to GitHub (`git push`) only when requested or when ready to sync.
