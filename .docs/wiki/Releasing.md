# Releasing

Nothing in this repository pushes, signs or publishes a release. formcompiler, the family's release pipeline, builds every release (the desktop installers and the experimental Android APK) from its entry `apps/formlingo.json`; the owner publishes it. The step by step source is `docs/RELEASE.md`.

## The version sites

The last commit of a release is `chore(release): version X.Y.Z (X.Y.Z)`. The v0.15.0 release commit (`git show --stat 6aad322`) changed these, and every release changes the same set by hand:

| File | What changes |
| --- | --- |
| `src-tauri/tauri.conf.json` | The version formcompiler's gate reads |
| `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock` | The shell's own package |
| `frontend/package.json`, `frontend/package-lock.json` | The window's version (both lock fields) |
| `frontend/src/version.ts` | The version the window shows |
| `backend/app/__init__.py` | The engine's version |
| `README.md` | The version badge, the status badge and the Status line |
| `.docs/wiki/Home.md` | Current version |
| `CHANGELOG.md` | The new `## X.Y.Z` section: for the person using it, then for developers |

## The pull request flow

Work reaches `main` through pull requests that the owner's `fpush` signs, opens and merges with a merge commit once `ci.yml` passes. Never squash. Commit messages read `type(scope): what changed (X.Y.Z)`.

## formcompiler builds the release

1. After the release commit merges, the owner runs `formai-build`, which creates or moves `compile_vX.Y.Z` to main's head.
2. formcompiler checks that `src-tauri/tauri.conf.json` names X.Y.Z and that `ci.yml` passed on that commit, then on each desktop runner runs, from a fresh checkout: `./formlingo install --lite`, `./formlingo install-desktop` and `./formlingo desktop build` with its config file.
3. The experimental `android` extra runs `setup/build_android "$FORMCOMPILER_VERSION"` with Node 22, Python 3.13, Java 17 and Rust for `aarch64-linux-android`, signs the APK with the family key, and adds `formlingo-X.Y.Z-android-arm64.apk` to the release. An APK failure never blocks the desktop release.
4. formcompiler signs the installers and drafts the release `vX.Y.Z` on this repository with the installers, the APK, `SHA256SUMS.txt`, `form-app.json` and `formlingo-skills-vX.Y.Z.zip`. The owner publishes it; the download store and update feeds follow.

## Secrets

This repository holds no signing key, certificate or release token, and its workflows must never be given one. `setup/freeze_backend` signs the frozen engine on macOS with `APPLE_SIGNING_IDENTITY` when formcompiler sets it, and ad hoc otherwise.

## Related

[[Development-Workflow]] · [[Desktop-App]] · [[Android]] · `.docs/BRANCHING.md`
