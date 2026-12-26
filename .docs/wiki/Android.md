# Android

FormLingo for Android (new in v0.15.0) packs the desktop window and the unchanged engine into an APK for Android 14 or later on arm64. The shell is FormPDF's Kotlin shell with FormLingo's names; Chaquopy runs the engine's Python inside the app, and an Android WebView shows the window. The APK is built by formcompiler's experimental `android` extra with `setup/build_android`; it has not been run on a device from this repository. The user's view is [[Manual-Android]]; the shell's own notes are `android/README.md` and `android/HASHOUT_LOG.md`.

## Layout

| Path | What lives there |
| --- | --- |
| `setup/build_android` | Builds `release-dist/formlingo-<version>-android-arm64.apk` in five steps: the window, Android wheels no index publishes, staging the engine and window for Chaquopy, the notices, Gradle. Before Gradle it runs the start check |
| `setup/android_start_check` | Starts the engine on this computer as the app would: only Android's packages, Chaquopy's file placement, a restart after a kill |
| `setup/android_wheels.py` | Builds pydantic-core for Android; lxml, cryptography and cffi come from Chaquopy's index |
| `setup/notices_android.py` | The APK's own third-party notices |
| `android/app/build.gradle.kts` | `ai.nodemode.formlingo`, `minSdk 34`, `targetSdk` and `compileSdk 35`, `arm64-v8a`, Chaquopy 17.2.0 with Python 3.13 |
| `android/app/src/main/java/ai/nodemode/formlingo/MainActivity.kt` | The WebView, the form factor, shared text and files, the save sheets, the failed start with Try again, the Termux bridge |
| `android/app/src/main/java/ai/nodemode/formlingo/Engine.kt` | Starts Python once per process and publishes the engine's address, window key and `/mcp`; keeps only a good start, so a failed one can be tried again |
| `android/app/src/main/java/ai/nodemode/formlingo/Files.kt` | Copies opened and shared files (only `content:` addresses, up to 50 MB) into the Inbox, and files from the Outbox to where the person chose |
| `android/app/src/main/java/ai/nodemode/formlingo/Termux.kt`, `EngineProvider.kt` | The family's shared Termux bridge and engine discovery, unchanged but for the package line |
| `android/app/src/main/java/ai/nodemode/formlingo/SecretKey.kt` | The family's Keystore-wrapped data key for sealed provider keys |
| `backend/formlingo_android.py` | Starts the engine on 127.0.0.1 with `FORMLINGO_PLATFORM=android`, on the last start's port when it is free |
| `backend/app/services/window_store.py`, `backend/app/services/outbox.py` | The kept window settings and the files on their way out of the app |
| `backend/requirements_android.txt` | The engine's packages for Chaquopy |
| `backend/app/core/form_secrets.py`, `backend/app/core/keys.py` | The family's shared key store: keychain, else `secrets.sealed` |
| `frontend/src/ui/android.ts`, `frontend/src/styles/android.css` | The form factor classes and Android layout |
| `frontend/src/ui/save-file.ts`, `frontend/src/ui/typing.ts` | Saving and opening through Android, and room for the field being typed in while the keyboard is open |
| `frontend/src/dock-termux.ts`, `frontend/src/dock-ollama.ts`, `frontend/src/dock-providers.ts` | The dock's Termux agents, Ollama and Providers tabs |

## How it works

1. `MainActivity` loads the data key (`SecretKey`) before Python starts; if it cannot be unwrapped, the engine does not start and the app says why.
2. `Engine` starts `backend/formlingo_android.py` in a thread of the app's process. The engine serves `frontend/dist` (staged as `formlingo_res`) and keeps its data in the app's private `files/FormLingo`.
3. The engine's window key goes only to pages from the engine's own address, through a document-start script, as on the desktop.
4. Before the first script, the app sets `window.__FORM_PLATFORM__` (`desktop`, `tablet` or `phone`) and fires `form-platform` on change.
5. `VIEW` and `SEND` of text, Markdown, subtitles, PDF, Word and PNG, JPEG and WebP pictures are copied into the Inbox and opened as on the desktop; shared text opens in Translate.
6. Commands that need CTranslate2, faster-whisper, onnxruntime or llama.cpp answer that they are not available in FormLingo for Android. The tutor and the picture reader use the chosen provider or Ollama by its address.
7. The window's own settings are kept in `window-store.json` in the data folder and put back before the page's first script, so they stay when the port changes.
8. A failed start shows the engine's own reason and **Try again**.
9. The window asks the live link (`/api/live`) for an answer every 20 seconds and on return to the app (`form-resume`), and replaces a silent one.

## The contract

1. Every save goes through Android's save sheet (ACTION_CREATE_DOCUMENT): the file is written to the Outbox and handed to `FormlingoAndroid.save`, which copies from the Outbox only. Use `saveOut` in `frontend/src/ui/save-file.ts` for a new export. The notice comes after the answer, with the name it gives; closing the sheet says nothing.
2. Keep `Termux.kt`, `EngineProvider.kt` and `SecretKey.kt` identical to the family's copies apart from the package line.
3. A provider key never reaches the engine through an environment variable.
4. A new Python dependency needs an Android wheel or a pure-Python package; check `backend/requirements_android.txt`.

## Gotchas

- The build needs Java 17 or newer, `ANDROID_SDK_ROOT`, Node 22, `python3.13` and Rust with `aarch64-linux-android`; it installs NDK 28.2 unless `NDK_HOME` names one.
- Without the four `FORMAI_ANDROID_*` variables the APK is signed with the debug key, and a debug-signed and a release-signed APK cannot update each other.
- Audio files are not accepted by the shell, because hearing needs faster-whisper.
- Chaquopy unpacks a package only when it is imported. `formlingo_android.py` imports `formlingo_res` for that reason; without it the app shows only `{"detail":"Not Found"}` (0.15.0 to 0.16.1).
- A green Android extra means the APK built and the engine started on the build computer, not that the app starts on a device. The Android changes of v0.17.0 were not run on a device or emulator.

## Related

[[Architecture]] · [[Window-and-Dock]] · [[Releasing]] · [[Manual-Android]]
