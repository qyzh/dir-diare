# Agent Rules — dir-diare

> Applied to **all coding agents** (Claude Code, OpenAI Codex, OpenCode, Hermes subagents) operating in this repository.  
> See `CLAUDE.md` for Claude Code-specific instructions.

## 1. Branch & Merge Protocol

**All merges between `main`, `dev`, and any other branch must use a Pull Request.** This is non-negotiable.

```
NO direct git push       → to any branch
NO direct git merge      → onto main or dev
YES:  git push           → to a feature branch
YES:  gh pr create       → open a PR
YES:  gh pr merge        → merge only via PR
```

### Branch Topology

| Branch      | Source      | Target         | Notes                  |
| ----------- | ----------- | -------------- | ---------------------- |
| `main`      | `dev`       | —              | Production; protected  |
| `dev`       | `feature/*` | —              | Integration; protected |
| `feature/x` | `dev`       | `dev`          | Use a descriptive name |
| `hotfix/x`  | `main`      | `main` + `dev` | Urgent fixes only      |

> The `dev` → `main` sync is a **versioned release** and follows: `chore(release): vX.Y.Z — <summary>` (e.g. `chore(release): v1.5.0 — next 16.3, nav active state`). See §2.1.

## 2. Commit & PR Message Convention

Follow [Conventional Commits](https://www.conventionalcommits.org/).

```
<type>(scope): <subject>

<body — wrap at 100 chars, imperative mood>

<Refs #123 | Fixes #123 | Closes #123>
```

| Type       | Use for                                    |
| ---------- | ------------------------------------------ |
| `feat`     | New feature                                |
| `fix`      | Bug fix                                    |
| `chore`    | Tooling, config, deps (no runtime change)  |
| `docs`     | Doc-only changes                           |
| `style`    | Whitespace, formatting, missing semicolons |
| `refactor` | Restructure, no functional change          |
| `perf`     | Performance improvement                    |
| `test`     | Add/fix tests                              |
| `build`    | Build system or dep changes                |
| `ci`       | CI/CD changes                              |
| `merge`    | Branch synchronization                     |

**Rules:**

- Subject line is lowercase, ≤ 72 chars, no trailing `.`
- Reference the PR number: `feat(parser): handle nested arrays (#164)`
- For a `dev` → `main` sync, title is `chore(release): vX.Y.Z — <summary>` per §2.1 (squash-merge, then tag `vX.Y.Z`)

### 2.1 Release Versioning (dev → main)

**Version lives in two places (must stay in sync):**

- `package.json:version` — e.g. `"version": "1.5.0"`
- git tag `vX.Y.Z` — created on the merge commit of the `dev` → `main` PR (`git tag vX.Y.Z && git push origin vX.Y.Z`)

**Strict SemVer (`MAJOR.MINOR.PATCH`):**

| Bump            | When                                                                    | Example           |
| --------------- | ----------------------------------------------------------------------- | ----------------- |
| `MAJOR` `X.0.0` | Breaking change (API/DB/schema, requires migration)                     | `1.4.9` → `2.0.0` |
| `MINOR` `X.Y.0` | New feature, non-breaking (`feat`, `refactor` with user-visible change) | `1.4.9` → `1.5.0` |
| `PATCH` `X.Y.Z` | Bug fix / chore / deps / docs only (`fix`, `chore`, `ci`)               | `1.5.0` → `1.5.1` |

**dev → main PR procedure:**

```
1. Bump version: edit package.json:version → X.Y.Z
2. git log origin/main..origin/dev --oneline  # review commits since last release
3. Decide bump by highest change: breaking → MAJOR, else feat → MINOR, else PATCH
4. PR base=main head=dev title=chore(release): vX.Y.Z — <human summary>
   body must list: version, SemVer reason, included PRs (#190, #191, #188 etc.)
5. Merge with --merge (preserve merge commit) OR --squash (single release commit)
   Recommended: --merge for traceability
6. Tag: git checkout main && git pull && git tag vX.Y.Z -m "release vX.Y.Z" && git push origin vX.Y.Z
7. (Optional) Create GitHub Release from tag with changelog
```

**Commit history naming:**

```
main:  b08d26d merge: sync dev with main — remove Claude Code (#190)  # old style
main:  chore(release): v1.5.0 — next 16.3, nav active state, claude removal (#192)  # new style ✓
dev:   feat scopes per Conventional Commits (unchanged)
```

Tags give `git log --oneline --decorate` and `gh release list` clear history; `package.json:version` is source for `npm`/`Vercel` and `next.config` if needed.

PR descriptions are branch-aware:

- **Target `dev` or `main`** (incl. `feature/*` → `dev` and `dev` → `main`): must fully populate the default template `.github/PULL_REQUEST_TEMPLATE.md` (Description, Related Issues, Type of Change, Testing, Screenshots, Checklist — all boxes green before merge). `dev` → `main` release PRs additionally list version, SemVer reason, and included PRs per §2.1 step 4.
- **Other bases** (feature ↔ feature, etc.): may use the lightweight template `.github/PULL_REQUEST_TEMPLATE/simple.md` (Summary / Changes / Testing) and follow what changed — no need to fill unrelated sections.

## 3. Code Style

Matches `.prettierrc` in `package.json`:

```json
{
    "trailingComma": "es5",
    "tabWidth": 4,
    "semi": false,
    "singleQuote": true
}
```

- 4-space indentation
- No semicolons
- Single quotes (double only for strings containing single quotes)
- `import`/function ordering: external deps → internal modules → relative imports

## 4. Quality Gates

**Do not run a full build on every edit.** Full verification is only required for substantial changes and before publishing:

- **Big refactor / runtime code change:** run `npm install` (if deps changed), `npm run build` (Next.js must pass) and `npm run typecheck` before declaring done.
- **Before commit or PR (any scope):** full gates must pass — `npm run build` + `npm run typecheck` (plus `next lint` if configured). Fix all errors introduced by your changes.
- **Small / doc / style-only changes:** lightweight `npm run typecheck` is sufficient; do not block every intermediate edit with a full build.

**Prettier (branch-gated):** style compliance `npm run format:check` is **only required on `dev` or `main`** — i.e. when `git branch --show-current` is `dev`/`main` or the PR base is `dev`/`main`. Feature branches may skip the check; run `npm run format` before opening a PR to `dev` to normalize. Staged files are formatted automatically by the Husky pre-commit hook.

```bash
# branch-gated check (use in CI and locally)
if [[ "$(git branch --show-current)" == "dev" || "$(git branch --show-current)" == "main" ]]; then
    npm run format:check
fi
```

## 5. AI Agent Specific Rules

- **Never** add `Co-authored-by: Claude` or similar trailer — a pre-commit hook blocks this and will fail the commit.
- Do not commit `.env`, `.env.local`, `node_modules/`, or any generated/`.next` artifacts.
- Do not modify `.github/workflows/*` secrets or inject tokens.
- When in doubt, open a PR in "draft" mode and request review rather than guessing.

## 6. Worktree Protocol

All feature/hotfix worktrees live **inside the repo** so the path is always relative to the project on any machine:

```
<repo-root>/.worktrees/<name>
```

`.worktrees/` is already gitignored — never commit worktree contents from the main checkout, and never force-add ignored files from a worktree.

**Rules:**

- Dir `<name>` is short kebab-case with no `feature/` prefix; it maps to branch `feature/<name>` (or `hotfix/<name>`).
- Cut from `dev` (`main` only for hotfix) — e.g. `git worktree add -b feature/<name> .worktrees/<name> dev`.
- Prefer the helper: `npm run wt -- add <name> [base]` / `npm run wt -- remove <name>` (see below).
- Merges still follow §1: push the feature branch, merge only via PR. Never commit inside a worktree directly to `dev`/`main`.
- After merge: `git worktree remove .worktrees/<name> && git worktree prune`.
- Tool-managed worktrees (e.g. `~/.codex/worktrees/`) are out of scope — leave them alone.

**New-worktree setup checklist** (run before first commit inside the worktree):

1. Copy `.env.local` from the main checkout — same machine, same trust boundary. `npm run build` needs the Mongo URI and fresh worktrees don't have it.
2. Copy the ignored `**/*.test.*` files over — they are gitignored, so fresh worktrees lack them and the pre-commit `vitest run` fails with "No test files found". Keep them uncommitted.
3. After any `npm install`, check `git status`: `package.json` has no `name` field so npm rewrites `package-lock.json`'s `name` to the directory name — revert that hunk.

**Helper (`npm run wt`):**

```
npm run wt -- add <name> [base]     # create .worktrees/<name> on feature/<name> from base (default dev),
                                    # then copy .env.local + local *.test.* files when present
npm run wt -- remove <name>         # git worktree remove + prune (refuses when dirty unless --force)
npm run wt -- list                  # git worktree list
```
