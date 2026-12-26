---
name: android-providers-menus
description: Explains where FormLingo's Android app, its language model providers, its agent dock programs and its titlebar and menus live in the checkout, how each is built and checked, and the family contracts they follow. Use when changing or building the Android app, the provider setting or keys, the dock's programs or tabs, or the titlebar, menus and the Linux desktop titlebar setting.
---

# Android, providers and menus

## Android (group A)

| Part | Where |
| --- | --- |
| Engine entry | `backend/formlingo_android.py` (`start(home)` answers the address and the window key on two lines, `window_script()` the script that puts the kept window settings back, `alive()`, `stop()`), with `FORMLINGO_PLATFORM=android`; `config.is_android()` reads it |
| Packages | `backend/requirements_android.txt`: no model runtimes and no pseudo-terminal package |
| Shell | `android/` (Kotlin, Chaquopy 17.2.0, AGP 8.13.2, `minSdk 34`, `arm64-v8a`), `applicationId` `ai.nodemode.formlingo` |
| Shared files | `Termux.kt` and `EngineProvider.kt`: the family's copies, changed only in the package line; never edit them here |
| Build | `setup/build_android [VERSION]` writes `release-dist/formlingo-[version]-android-arm64.apk`; `setup/android_wheels.py` builds pydantic-core; `setup/notices_android.py` writes the APK's notices |
| Window | `frontend/src/ui/android.ts`, `frontend/src/styles/android.css`, `frontend/src/dock-termux.ts`; the boot script in `frontend/index.html` sets `data-platform` and `data-form` before the first paint |
| Saving | `saveOut` in `frontend/src/ui/save-file.ts`: the command writes to the Outbox (`backend/app/services/outbox.py`), the shell's `save` opens Android's sheet, the notice waits for the name it answers |

Rules: whatever needs CTranslate2, faster-whisper, onnxruntime or llama.cpp answers a plain sentence on Android (`runtimes.sentence`, `route.needs`, `Local.ready`); never add a runtime that has no Android build without guarding it the same way. The engine provider is cleared when the engine fails to start or its thread ends. Chaquopy unpacks a package only when it is imported, so data shipped as a package must be imported first. Check without a device: a Python 3.13 venv with only `requirements_android.txt`, then `python setup/android_start_check` (`build_android` and CI run it too); `cd android && ./gradlew --no-daemon -q help` configures the project.

## Providers (contract C2)

`backend/app/tutor/providers.py` is the one language model path: the presets, the stored `providers` setting in the document's settings (migrated from the old `tutor` and `FORMLINGO_OLLAMA`), the keys through `backend/app/core/keys.py` over the family's shared `backend/app/core/form_secrets.py` (copied unchanged; never edit it here: the system keychain first, otherwise `secrets.sealed` with AES-GCM and its key in the user config folder; on Android the data key from the shared `SecretKey.kt`, passed to `formlingo_android.start` in the process, never through an environment variable), the endpoint per model for OpenCode, and the `Local`, `Ollama` and `Remote` tutors. Commands are in `backend/app/cmd/commands/providers.py`; keys and model lists are routes in `backend/app/routers/providers.py`, never commands. The window side is `frontend/src/ui/providers-prefs.ts` and the dock's Providers tab in `frontend/src/dock-providers.ts`. After changing a command run `./formlingo agents sync`.

## Agent dock programs (contract C3)

`frontend/src/dock/` is the family's module, held to its `MANIFEST.json`; never edit it. OpenCode and Ollama are added at run time: `agent_lookup.register` in `backend/app/services/agent_programs.py`, extra kinds in `frontend/src/dock-adapter.ts`, the Grok Build label through the adapter's `strings`.

## Titlebar and menus (contract C4)

One command list (`frontend/src/ui/commands.ts`, `menus.ts`) feeds the menu bar, the macOS menu (`native-menu.ts`), shortcuts and the palette. Linux and Windows: the shell builds the main window without a frame (`src-tauri/src/titlebar.rs`), and `frontend/src/ui/titlebar.ts` adds the window buttons and resize edges. Linux: `titlebar.json` in the data folder keeps Use the desktop's titlebar, read when the window is built. macOS: never a menu bar or caption buttons in the window, also when the native menu fails to build. Check: `cargo check` in `src-tauri` with a placeholder `src-tauri/engine` folder and a built `frontend/dist`.
