# Maintaining ubobotalle/paseo

Use `origin` for `ubobotalle/paseo` and `upstream` for `getpaseo/paseo`. Target
`ubobotalle/paseo:main` for both feature and sync PRs. Keep product changes out of sync PRs.

## Check for updates

After the [workflow](../.github/workflows/fork-sync.yml) reaches `main`, enable Actions in
the fork. **Check Paseo upstream** previews a merge every six hours. Read the run summary
for the incoming commits and any conflicting paths. No checkout or token with write access
is needed for this check.

To open a draft for a clean update, choose **Run workflow** on `main` and check the draft
option. For daily drafts at 00:23 UTC, set the Actions repository variable
`FORK_SYNC_DRAFT=true`. Both modes need **Allow GitHub Actions to create and approve pull
requests** under **Settings → Actions → General**. Leave this permission off for checks only.

Reserve `codex/sync-upstream` for the workflow. It advances only by fast-forward. Mark the
draft ready for review to freeze its contents. Approve the CI run if GitHub prompts you.
If GitHub blocks a branch update (for example, due to workflow changes), use the manual
path below. Keep only one open sync PR for the same changes.

## Resolve conflicts or sync manually

Start in a clean worktree. Use a fresh branch so the automation cannot overwrite fixes.

```sh
git fetch --no-tags origin main
git fetch --no-tags upstream main
git switch --no-track -c "codex/sync-$(git rev-parse --short upstream/main)" origin/main
git merge --no-ff --no-edit upstream/main
```

Resolve conflicts against the inventory below. Stage only resolved files and run
`git merge --continue` if Git stopped for conflicts. Use `git merge --abort` to abandon
an in-progress merge. Push with `git push -u origin HEAD` and open a draft against the fork's
`main`. Link any superseded draft before closing it.

## Review a sync PR

The daily sync pins the first fetched upstream commit for the entire run. If upstream
advances, leave later commits for the next run. Stop if upstream rewrites history, the
fork base or review head changes unexpectedly, or the merge conflicts.

- Check incoming workflow and dependency changes before approving CI.
- Verify each affected customization below and record evidence per [QA](qa.md).
- Follow the [development checks](development.md) and wait for required CI checks.
- Select **Create a merge commit**. Squashing or rebasing drops the upstream ancestry
  Git needs to identify previously imported changes.
- After merging, fetch `origin main` and run
  `git merge-base --is-ancestor <reviewed-upstream-sha> origin/main`. Exit status 0 confirms
  the reviewed revision is in the fork.

## Fork inventory

Record each customization here in its feature PR. Remove its row when upstream covers the
same behavior and the fork-specific code has been removed.

| Customization     | Files                                                                  | Check after upstream changes                                                                                         |
| ----------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Upstream sync     | `.github/workflows/fork-sync.yml`, `scripts/release-triggers.test.mjs` | Run a read-only preview. Confirm the destination is this fork, and review any changes to CI triggers or permissions. |
| Maintenance guide | `docs/fork-maintenance.md`                                             | Keep this guide separate. Verify that `CLAUDE.md` matches the merged upstream snapshot exactly.                      |
