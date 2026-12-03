---
name: github-workflow
description: Use when doing git/GitHub operations: branches, commits, PRs, issues, reviews, CI checks, or using gh. Covers commit style and safe pushing rules.
---

# GitHub Workflow

## Rules
- Only commit/push/PR when the user explicitly asks. Never force-push, hard-reset, or amend published commits without approval.
- Never commit secrets, `.env`, keys, tokens, or `node_modules`.
- Inspect before acting: `git status`, `git diff`, `git log --oneline -10`.

## Branching
- Feature branches off `main`: `feat/<topic>`, `fix/<topic>`, `chore/<topic>`, `docs/<topic>`.
- Keep branches focused; rebase/merge from `main` before opening a PR.

## Commits
- Conventional, imperative subject: `feat(api): add workflow compile endpoint`.
- Body explains the why and notable changes. One logical change per commit.
- Stage only intended files (`git add <paths>`), not `git add -A` blindly.

## Pull requests
```powershell
gh pr create --title "<title>" --body "<summary + test plan>"
gh pr checks
gh pr view --web
```
- PR body: what/why, screenshots for UI, test/verification steps, risk notes.
- Address review comments in new commits (don't amend rejected history).

## Verification gate before PR
```powershell
# backend
python -m pytest; uvx ruff check src tests
# frontend
npm.cmd run lint; npx.cmd tsc --noEmit; npx.cmd vitest run
```

## Safety
`git push`, `git reset --hard`, `gh pr merge`, `gh release` are approval-gated. Ask before running.
