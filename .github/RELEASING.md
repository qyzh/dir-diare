# Release workflow — dir-diare

Read this guide when preparing a version bump, a `dev` → `main` release, or hotfix reconciliation. Follow the authorization and quality gates in [AGENTS.md](../AGENTS.md). Ordinary feature work does not bump the release version by itself.

Record semantic versions in `package.json` and version-bump/release commit and PR messages. Keep the lockfile's version fields synchronized with `package.json`. Do not create Git tags or GitHub Releases.

## Select the version

Fetch the remote branch refs, then review `origin/main..origin/dev` and the included PRs before editing version fields. Use `package.json` at `origin/main` as the production baseline and inspect any version already prepared on `origin/dev`. Choose the highest applicable bump:

| Bump  | Change                                                       |
| ----- | ------------------------------------------------------------ |
| Major | Breaking API, database, or schema change requiring migration |
| Minor | New non-breaking feature or user-visible capability          |
| Patch | Fixes, maintenance, dependencies, CI, or documentation only  |

Keep these fields synchronized:

- `package.json`: `version`
- `package-lock.json`: top-level `version` and `packages[""].version`

Do not change dependency versions or the lockfile name as an incidental part of the bump.

## Prepare and merge the release

1. Bring the main checkout's local `dev` level with `origin/dev` (`git switch dev && git merge --ff-only origin/dev`). Select the version first, then update the three JSON fields listed above and nothing else. Commit them as `chore(release): prepare vX.Y.Z`.
2. Run the required gates and review the commit: its diff must touch only the three version fields. Then push it straight to `dev` with a plain `git push origin dev`. This version-bump commit is the only direct push to `dev` that [AGENTS.md](../AGENTS.md) §1 allows; it still needs push authorization, and it is never a force-push. If the push is rejected because `dev` moved, reset local `dev` to `origin/dev`, recheck the release range and SemVer, and redo the bump.
3. Refresh refs and recheck the release range. If additional changes alter the required SemVer bump, correct it with another version-bump commit pushed the same way before proceeding.
4. Open a PR with base `main`, head `dev`, and title `chore(release): vX.Y.Z — <summary>`. Populate the default PR template, including the version, SemVer reason, included PR numbers, verification, and migration notes when applicable.
5. Require the full quality gates for the final release candidate. Merge the release PR with `gh pr merge <number> --merge` to preserve ancestry. Do not squash `dev` → `main`. If repository settings prevent merge commits, report the conflict before changing the policy or using another merge method.
6. Obtain the release PR's actual merge commit SHA. Fetch it, confirm the PR merged into `main`, and verify that commit's manifest and lockfile versions match `X.Y.Z`.
7. Verify that the release merge commit message retains `vX.Y.Z` from the PR title. Report the merged PR, version, and verified merge SHA. The release is complete after these checks; there is no tag or GitHub Release step.

## Hotfixes

Cut `hotfix/<name>` from current `origin/main` and open its PR against `main`. If publishing a hotfix release, choose SemVer from the actual change, synchronize the same version fields in that PR, include `vX.Y.Z` in its Conventional Commit subject and PR title, and run the full gates. The version change stays inside the hotfix PR; never push it directly to `main`. Verify the merged version and commit message using the procedure above.

After merging to `main`, reconcile the hotfix into `dev` through a separate PR. Inspect the divergence first; preserve any newer version already prepared on `dev`. If reconciliation needs conflict resolution, use a dedicated branch and PR rather than merging locally onto `dev` or overwriting its version blindly.
