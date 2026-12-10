# Branching Model

How work reaches `main` in FormLingo. Everything arrives through a pull request: nothing is pushed to `main` directly.

## The branches

```
main ──●────────────●──────────────●──▶   always releasable; formcompiler builds releases from it
        \          /              /
         feat/... ●──●──●        /         one feature or phase, many commits, one pull request
                         \      /
                          fix/... ●        a fix, small and quick
```

| Branch | Made from | Merges into | Rules |
| --- | --- | --- | --- |
| `main` | (none) | (none) | Protected. Changed only by merging a reviewed pull request with a merge commit. Never force-pushed. |
| `feat/[area]-[topic]` | `main` | `main` | A feature or a whole phase. Every commit builds and passes the checks. The last commit is the release commit when the branch carries a version. |
| `fix/[area]-[topic]` | `main` | `main` | One problem. A patch version when released alone. |
| `docs/[topic]` | `main` | `main` | Documentation only, including the wiki source in `.docs/wiki/`. |

formcompiler makes its own short-lived build branches. Do not create or push `compile_v*` branches by hand.

## Area prefixes

The area in a branch name and in a commit's scope is one of: `translate`, `speech`, `learn`, `talk`, `images`, `quests`, `models`, `mcp`, `skills`, `agents`, `dock`, `window`, `desktop`, `release`, `docs`. For example: `feat/quests-relay`, `fix(images): ...`.

## Workflow

1. Branch from an up-to-date `main`.
2. Commit as you go: `type(scope): what changed (x.y.z)`, with one coherent change per commit, made by hand.
3. Run the checks in [[Development-Workflow]] and paste what they printed in the pull request.
4. Open the pull request with a summary, the commits, the version sites moved, the checks, and a "Not run" list.
5. Merge with a merge commit, so each commit and its signature stays. Never squash.

## Versioning

Semantic versions written with dots: `0.11.0`, tagged `v0.11.0`. A minor version is a phase or a feature, and a patch is a fix. The release commit `chore(release): version x.y.z (x.y.z)` is the last commit of its branch and moves every version site. Tags are made on `main` by the release process, never on a feature branch.

## GitHub protection settings

Set once on `main`:

- Require a pull request before merging, with one approval.
- Require the `ci` workflow to pass.
- Allow merge commits only (turn off squash and rebase merging).
- Block force pushes and deletion.

## Keeping branches healthy

- Delete a branch after it is merged.
- A branch that falls far behind `main` is merged from `main`, never rebased once others have pulled it.
- Archive a rejected branch before deleting it, so its commits can be recovered.
