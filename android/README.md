# FormLingo for Android

FormLingo on Android tablets, Samsung DeX, Chromebooks and other large-screen Android devices, and on phones. It is the same window and the same engine as the desktop app, so lessons, review, words, the phrasebook and quests work as they do on a computer, and what needs a desktop runtime says so.

## How it works

| Part | What it is |
| --- | --- |
| Engine | `backend/` unchanged, run inside the app by Chaquopy (Python 3.13). `backend/formlingo_android.py` starts it on `127.0.0.1`, on the last start's port when it is free, in a thread of the app's own process, with `FORMLINGO_PLATFORM=android`. |
| Window | `frontend/dist`, staged as the package `formlingo_res` (imported at start, because Chaquopy unpacks a package only then), served by the engine and shown in an Android WebView. |
| Window key | The engine hands its key to the app, which gives it only to pages from the engine's own address (a document-start script limited to that origin), as the desktop shell does. |
| Shell | `app/src/main/java/ai/nodemode/formlingo/`: `MainActivity` (the WebView, the form factor, shared text and files, the Termux bridge), `Engine` (starts Python once per process), `Files`, `Termux` (the family's shared bridge), `EngineProvider` (the family's engine discovery, contract C9) and `SecretKey` (the family's Keystore-wrapped data key), the shared files changed only on their package line. |
| Packages | `backend/requirements_android.txt`. pydantic-core is built by `setup/android_wheels.py`; lxml, cryptography and cffi come from Chaquopy's index; the rest are pure Python. |

The engine's data lives in the app's private storage (`files/FormLingo`), with the same files as the desktop data folder. Provider keys are sealed there in `secrets.sealed` by the family's shared store, with a data key that the Android Keystore wraps (`FormSecretKey.load`, before Python starts) and that reaches the engine in the process, never through an environment variable. If that key cannot be unwrapped, the engine does not start and the app says why; nothing is replaced.

## What Android adds

- The window knows its form factor: before its first script runs, the app sets `window.__FORM_PLATFORM__ = {os: "android", form, keyboard}`, where form is `desktop` (at least 1024 dp wide with a mouse or touchpad), `tablet` (at least 600 dp) or `phone`, and fires `form-platform` when that changes. The full menu row shows on every form factor, with or without a keyboard, and scrolls sideways when it does not fit. Tablets get touch-sized controls; phones get one column, with the side panel folded to its icons.
- Open or share a text, Markdown, subtitle, PDF, Word or image file to FormLingo and it is copied into the app's Inbox (from `content:` addresses only, up to 50 MB) and opened as on the desktop; shared text opens in Translate.
- Every save opens Android's save sheet. The engine writes the file to `files/FormLingo/Outbox`, `FormlingoAndroid.save(token, path, name, mime)` copies it to the chosen place and answers its name, or '' when closed or failed. `saveFolder(token, path)` does the same for a folder; the window does not use it yet. The Outbox is emptied at each start.
- The window's own settings (theme, layout) are kept in the data folder and put back before the page's first script.
- A failed start shows the engine's reason and Try again. On return to the app the window gets `form-resume` and checks its link to the engine.
- The agent dock has Providers (the language model services in Preferences), Ollama (a server in Termux or on another computer by its address: Load Models asks it for its models, choosing one makes Ollama the chosen provider, and one button sends the tutor to it) and Termux agents.
- The Talk tutor and reading text in images use the provider chosen in Preferences, Providers, or Ollama by its address.

## Agents through Termux

Claude Code, Codex, OpenCode and Grok Build run on the device inside [Termux](https://termux.dev). The Termux agents tab asks Termux, with a background `RUN_COMMAND`, which of `claude`, `codex`, `opencode` and `grok` it has, and lists only those, each with a Start button that opens a Termux session. Until Termux is installed, the Run commands permission is granted and `allow-external-apps=true` is set in `~/.termux/termux.properties`, the tab shows those steps instead. Cursor and Antigravity have no Android build and never appear.

## What stays on the desktop

Translating text and documents, hearing speech and the tutor on this device need CTranslate2, faster-whisper, onnxruntime and llama.cpp, which have no Android build here; each says it is not available in FormLingo for Android. Terminal tabs and Chat in the dock need a shell and the claude program.

## Build

```bash
setup/build_android 0.17.0
```

Before Gradle it runs `setup/android_start_check`, which starts the staged engine on this computer with only Android's packages, twice, the second time after a kill. `FORMLINGO_ANDROID_CHECK_PYTHON` names a Python 3.13 that already has them. That shows the engine starts, not that the app runs on a device: 0.17.0 was not run on one.

It needs Java 17 or newer, the Android SDK (`ANDROID_SDK_ROOT`), Node 22, Python 3.13 as `python3.13` and Rust with the `aarch64-linux-android` target; it installs NDK 28.2 unless `NDK_HOME` names one. The result is `release-dist/formlingo-<version>-android-arm64.apk`, signed with the family's release key when `FORMAI_ANDROID_KEYSTORE` (a path), `FORMAI_ANDROID_KEYSTORE_PASSWORD`, `FORMAI_ANDROID_KEY_ALIAS` and `FORMAI_ANDROID_KEY_PASSWORD` are set (FormPDF's `FORMPDF_ANDROID_*` names are read as fallbacks), and with Android's debug key otherwise.

## Requirements

Android 14 (API 34) or newer, 64-bit Arm (`arm64-v8a`), and an Android System WebView recent enough to run start-of-document scripts.
