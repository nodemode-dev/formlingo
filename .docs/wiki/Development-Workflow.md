# Development Workflow

How changes are made, checked and released. The branch model is in `.docs/BRANCHING.md`; the laws for code are in `CLAUDE.md` and `CONTRIBUTING.md`.

## Making a change

1. Branch from `main` (names in `.docs/BRANCHING.md`).
2. Read the area's `HASHOUT_LOG.md` (`backend/`, `frontend/`, `src-tauri/`) before changing code: it says why things are the way they are.
3. Edit by hand, one region at a time. No scripted rewrites, `sed` sweeps or applied patches. Keep comments out of code: decisions go in the HASHOUT log in the same commit.
4. Add features as a command, a router or a pane; `skills/formlingo-harness` walks through each.
5. Every new dependency gets its licence row in `NOTICE.md` first. GPL and AGPL never ship.

## Checking it

| Check | Command |
| --- | --- |
| Toolchain and ports | `./formlingo doctor` |
| Engine compiles and every router imports | `cd backend && venv/bin/python -m compileall -q app && venv/bin/python formlingo_engine.py --selfcheck` |
| Window types and build | `cd frontend && npm run typecheck && npm run build` |
| MCP end to end | `python3 skills/formlingo-harness/scripts/mcp_smoke.py --root .` |
| Skills, mirrors and manifest | `./formlingo agents sync --check` |
| The family's app contract | `python3 -I [kit]/tools/formapp.py validate .` |
| Layout shift | Reload under 4x CPU and network throttling and watch the change happen; the shift must stay 0 |

CI (`.github/workflows/ci.yml`) runs on every pull request and on pushes to `main` and `compile_v*`: the window's `npm ci`, `npm run typecheck` and `npm run build`; the engine's install, `compileall`, `--selfcheck`, a boot probe and `setup/no_telemetry.py`; `setup/android_start_check` on Python 3.13; shell syntax and executable bits; no long dash in tracked markdown and no pictograph in tracked text; and `./formlingo agents check` (the catalogue, the manifest, the references and the mirrors). Android and the desktop bundles are not built by CI.

There are no unit tests yet, by the owner's decision. Verification is the checks above, run for real, with what they printed reported in the pull request.

## Commits and pull requests

- **Commits:** `type(scope): what changed (x.y.z)`, for example `feat(images): ... (0.8.0)`. The release commit `chore(release): version x.y.z (x.y.z)` comes last and moves every version site.
- **Version sites:**
  - `frontend/package.json`, and `frontend/package-lock.json` (twice);
  - `frontend/src/version.ts`;
  - `backend/app/__init__.py`;
  - `src-tauri/tauri.conf.json`, `Cargo.toml` and `Cargo.lock`;
  - the README's version badge, its status badge (`Live - vX.Y.Z`) and its Status line, and the wiki home's version line;
  - the first heading of `CHANGELOG.md`.
- **Pull requests:** everything reaches `main` through a pull request, merged with a merge commit, never squashed. The body has a summary, the commits, the version, the checks run, and a "Not run" list.
- **Text:** no emoji anywhere, and no em dashes in markdown.

- **Identity:** every commit of nodemode-ai's own work has one author and committer, `nodemode-ai <mackin@nodemode.ai>`. A contributor, and any chat or agent working for one, commits under the contributor's own name and GitHub email, and nobody else's commits are re-authored, re-signed, squashed or rebased. No attribution or co-author lines.
- **Dates:** dates and times in the HASHOUT logs and the wiki are US Eastern.

## Releasing

formcompiler builds the desktop releases and the experimental Android APK from `apps/formlingo.json` once a version is on `main`; this repository never publishes releases itself. The version sites, the fpush merge flow, `formai-build` and the android extra are on [[Releasing]]; the source is `docs/RELEASE.md`.
