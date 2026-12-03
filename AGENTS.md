# Project Rules (Shared: Antigravity + Codex)

- Project: vastra-express
- Stack: nextjs-prisma-postgres
- Deploy target: vps-or-cloudrun

## Commands
- Verify gate (run before review/deploy): `./scripts/gate.sh`
- Worktree isolation: Codex writes only inside `.worktrees/codex-*`; Antigravity owns main checkout, browser verification, and deployment.

## Token & Quality Discipline
- Read targeted files/line ranges; avoid scanning lockfiles, `node_modules/`, `dist/`, `.next/`, or `.worktrees/`.
- Fix deterministic lint/type/test failures from `./scripts/gate.sh` before invoking cross-agent review.
- Keep diffs surgical; report only changed files, commands run, and blockers.
