# Desktop App

The desktop app is a Tauri 2 shell around a frozen engine. Building it yourself, what is inside it, and what was checked: `docs/desktop.md`. Releases for everyone are made by the family's formcompiler from `apps/formlingo.json`, never by this repository (`docs/RELEASE.md`).

| Path | What lives there |
| --- | --- |
| `src-tauri/tauri.conf.json`, `Cargo.toml` | App identity (`ai.nodemode.formlingo`), the bundle, and the engine as a resource |
| `src-tauri/src/main.rs`, `packaged.rs` | Finding the engine beside the app, in `Resources/` on macOS or in `lib/FormLingo/` on Linux; starting it on a free loopback port; failing with a sentence when it is missing |
| `src-tauri/Info.plist`, `entitlements.plist` | macOS microphone use description and audio-input entitlement |
| `setup/install_desktop`, `setup/freeze_backend`, `setup/desktop_build` | PyInstaller and the model runtimes; freezing the engine with the runtimes' data and binaries; bundling |
| `apps/formlingo.json` | formcompiler's record: platforms (macOS arm64 and x64, Linux x64, Windows x64), toolchains, MSVC on Windows for llama-cpp-python |

## State

| Platform | State |
| --- | --- |
| Linux x64 | Built by formcompiler as AppImage, deb and rpm; a local `.deb` (215 MB) was installed and launched under a virtual display: the engine started from `/usr/lib/FormLingo/engine` and the window connected. FormLingo's own titlebar (v0.15.0) was not run on a real desktop |
| macOS | Built and signed by formcompiler on its macOS runners (arm64 and x64); not run on a Mac from this repository |
| Windows | Built by formcompiler on its Windows runner, with MSVC for llama-cpp-python; not run on Windows from this repository; the own titlebar (v0.15.0) not run on a real desktop |
| Android | A separate APK, not a desktop build: see [[Android]] |

## Contract

- **The engine is frozen with every runtime.** `install-desktop` installs them, and `freeze_backend` warns when they are missing. A desktop build that cannot translate is a broken build.
- **Nothing GPL inside the bundle.** FFmpeg's LGPL libraries ship as separate shared files, as NOTICE.md says.
- **LICENSE and NOTICE.md travel in every bundle** (see the `linux` section of `tauri.conf.json`).
- **Close a running FormLingo before rebuilding.** The bundler copies the engine into `src-tauri/target`, and a running copy makes it fail with "Text file busy".
