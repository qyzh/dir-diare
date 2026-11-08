# Agent Rules — dir-diare

Applies to all coding agents in this repository. Read `CLAUDE.md` for Claude-specific instructions when that local file exists.

## Start and finish each task

1. Inspect `git status --short`, the current branch, and `git worktree list`. Read applicable instructions before editing; preserve unrelated changes.
2. Reuse a suitable existing task branch/worktree. For new feature or hotfix work, follow §6. Resolve routine implementation choices within the requested scope.
3. Make focused changes and run checks according to §4. Investigate failures; distinguish introduced problems from existing or environment-related failures.
4. Before handoff, inspect the diff and report changed files, checks actually run, remaining limitations, and commit/PR status.

Commit, push, create PRs, and merge only when requested or already authorized for this task. Reuse existing authorization; do not ask again for the same action. Stage only task-related files or hunks and inspect the staged diff before committing.

## 1. Branch & Merge Protocol

**All branch integration must use Pull Requests.** Never push directly to `main`/`dev` or merge locally onto them. The one exception is the release version-bump commit, which is pushed directly to `dev` right before the release PR, as described in [.github/RELEASING.md](.github/RELEASING.md). Authorized pushes to feature/hotfix branches are allowed.

| Branch      | Start from | PR target          | Purpose              |
| ----------- | ---------- | ------------------ | -------------------- |
| `feature/*` | `dev`      | `dev`              | Normal development   |
| `hotfix/*`  | `main`     | `main`, then `dev` | Urgent fixes         |
| `dev`       | —          | `main`             | Versioned release    |
| `main`      | —          | —                  | Protected production |

### Merge and sync

| Flow                         | Method                                                                                                      |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `feature/*` → `dev`          | Squash: `gh pr merge <n> --squash --delete-branch`. One Conventional Commit per PR, ending in the PR number |
| `dev` → `main`               | Merge commit, as in [.github/RELEASING.md](.github/RELEASING.md)                                            |
| `main` → `dev` (hotfix sync) | Merge commit through its own reconcile PR; never rebase shared history                                      |

**Catch up by rebasing.** When `dev` moves ahead of your unmerged feature branch, run `git fetch origin && git rebase origin/dev`, resolve conflicts, then rerun the affected gates (§4). This rebase is authorized for your own task branch; pushing it still needs push authorization, and the push is `git push --force-with-lease`. Never rebase `dev`, `main`, a branch someone else uses, or one already merged. Do not merge `dev` into a feature branch, because the squash discards that commit anyway.

For a release, version bump, or hotfix reconciliation, read [.github/RELEASING.md](.github/RELEASING.md) before acting. It defines SemVer selection, synchronized version fields, PR order, and versioned commit/PR messages. Do not create Git tags or GitHub Releases.

## 2. Commit & PR Messages

Use Conventional Commits: `<type>(scope): <subject>`. Use `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, or `chore` as appropriate; `merge` is reserved for `main` → `dev` reconciliation, e.g. `merge(reconcile): bring production fixes into dev`.

- Use a lowercase subject, at most 72 characters, without a trailing period.
- Write an imperative body when needed; wrap it at 100 characters. Reference related issues when applicable.
- Include the PR number in the final merge/squash commit when known. Do not invent a number or require one for local commits before a PR exists.
- Release PR titles follow `chore(release): vX.Y.Z — <summary>` and the merge policy in the release guide.

### PR descriptions

- **Base `dev` or `main`:** use [.github/PULL_REQUEST_TEMPLATE.md](.github/PULL_REQUEST_TEMPLATE.md). Fill every section; select only applicable change types. Complete applicable checklist items and mark others `N/A` with a reason. Use `None` for no related issue and explain when screenshots are unnecessary.
- **Other bases:** use [.github/PULL_REQUEST_TEMPLATE/simple.md](.github/PULL_REQUEST_TEMPLATE/simple.md).
- Report actual verification results. An unchecked requirement or failed required gate is not a completed check. If PR creation is authorized but work remains, use a draft and state what blocks readiness.

## 3. Code Style

The `prettier` field in `package.json` is authoritative: four spaces, no semicolons, single quotes, and ES5 trailing commas. Order imports as external dependencies → internal modules → relative imports.

Put routes in `src/app/`, UI in `src/components/` and logic in `src/lib/` (`server/`, `shared/`, `client/`, `canvas/`); see the Source layout in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). File names follow their area: kebab-case in `src/lib/` and `src/components/`; in `src/app/(admin)/x/_components/`, PascalCase for component files and camelCase for other `.ts` files. A component file is named after its export.

Format changed files first with the installed Prettier (`npx --no-install prettier --write <files>`). Reserve repository-wide `npm run format` for an intentional formatting task; preserve unrelated edits.

## 4. Quality Gates

Use the Node/npm versions declared in `package.json`. When dependency installation is needed, use `npm ci` for an unchanged lockfile; use `npm install` for intentional dependency updates and review the manifest/lockfile diff.

| Stage or change                             | Required verification                                                                            |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Iterating                                   | Focused tests/checks relevant to the change; format touched files                                |
| Docs/style-only handoff, without publishing | `npm run typecheck` and formatting check of changed files                                        |
| Runtime change or substantial refactor      | Relevant tests, `npm run build`, and `npm run typecheck`                                         |
| Before any commit or PR                     | `npm run build`, `npm run typecheck`, and `npm run test`; run a lint script if one is configured |

Run full gates on the final candidate rather than on every edit. Reuse passing results while the checked content and environment remain unchanged; after further edits, rerun affected gates. Review any changes made by formatting or hooks before relying on earlier results.

**Formatting gate:** `npm run format:check` is required when the current branch is `dev`/`main` **or the PR base is `dev`/`main`**. For other branches without such a PR, checking changed files is sufficient. Resolve reported formatting issues without silently reformatting unrelated work.

The tracked pre-commit hook runs lint-staged, typecheck, and tests. It does not replace the build gate. The tracked style CI checks formatting; its passing status does not prove build or test success.

Keep maintained regression tests and fixtures in Git so a fresh clone can run the test suite. Do not treat “No test files found” as success or bypass the hook.

## 5. Agent Safety

- Omit AI co-author trailers such as `Co-authored-by: Claude`. This is a policy, not an enforcement claim about the tracked hooks.
- Keep environment files, credentials, `node_modules/`, and generated build artifacts uncommitted. Do not print secrets while inspecting or copying configuration.
- Do not modify workflow secrets or inject tokens into `.github/workflows/*`.
- Preserve unrelated edits. Avoid destructive cleanup or history rewrites unless explicitly authorized; the one standing exception is rebasing your own unmerged task branch onto `origin/dev` (§1).

## 6. Worktree Protocol

New feature/hotfix worktrees belong in `<repo-root>/.worktrees/<short-kebab-name>`. `.worktrees/` is ignored; never force-add its contents from the main checkout. Leave tool-managed worktrees outside the repository alone.

Before creating a worktree, fetch the relevant remote refs and verify the base is current. Use `origin/dev` for a new feature or `origin/main` for a hotfix; if fetching fails, report that freshness could not be verified. Reuse an existing suitable task worktree instead of nesting or duplicating it.

Run the helper from the **main checkout**; it resolves paths relative to the current checkout:

```bash
npm run wt -- add <name> origin/dev
npm run wt -- list
npm run wt -- remove <name>
```

The helper defaults to local `dev` when no base is supplied, always uses `feature/<name>`, and attaches an existing branch without rebasing it onto the requested base. Inspect that branch before reusing it. For a hotfix, create `hotfix/<name>` explicitly:

```bash
git worktree add -b hotfix/<name> .worktrees/<name> origin/main
```

### Setup before verification or the first commit

1. Copy `.env.local` from the main checkout when present, within the same machine/trust boundary. The build needs Mongo configuration. The helper performs this copy; manual hotfix setup must do it explicitly.
2. Run the tracked regression tests; the worktree helper does not copy local test files.
3. Install dependencies as described in §4. After installation, inspect `git status`: the manifest has no `name`, so npm may change the lockfile name to the worktree directory name. Remove only that incidental change while preserving intentional dependency edits.

### Cleanup after merge

Once the PR shows `MERGED`, check the worktree for uncommitted or valuable ignored files, then run from the main checkout:

```bash
npm run wt -- remove <name>      # no --force; never discard local-only work to make it succeed
git branch -D feature/<name>     # squash-merged branches never register as merged, so -d refuses
git fetch --prune
```

The remote branch is already gone via `--delete-branch`; if the PR was merged another way, delete it with `git push origin --delete feature/<name>`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
