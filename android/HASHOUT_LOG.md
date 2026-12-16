# HASHOUT_LOG · Android shell (android/, setup/build_android)

Why the Android app is the way it is, newest first. Read before editing.

## FormLingo for Android, FormPDF's shell · 0.15.0

FormLingo is in the family's group A (contract C5): the app is FormPDF's Kotlin shell, as FormAnything carries it, with FormLingo's names, its own launcher icons (from `src-tauri/icons/android`), its file types and its engine entry. AGP 8.13.2, Kotlin 2.2.21, Chaquopy 17.2.0 with Python 3.13, Gradle 8.14.3, Java 17, `minSdk 34`, `targetSdk` and `compileSdk 35`, `arm64-v8a` only, `applicationId` `ai.nodemode.formlingo` (formcompiler's `catalog.identifier`). The release key is read from `FORMAI_ANDROID_*`, with FormPDF's `FORMPDF_ANDROID_*` names as fallbacks, and the debug key is used when neither is set.

`Termux.kt` and `EngineProvider.kt` are the family's shared files, copied unchanged but for the package line (the reviewed versions: no permission of the app's own, so Form apps signed with different debug keys install side by side; the provider answers only a caller with the same signature). `Engine` publishes the engine's address, window key and `/mcp` once Python has started it, clears the provider when the start fails, and a watch thread clears it when the engine's server thread ends. The engine is never stopped from the activity: it belongs to the process, and a stop there would leave a later activity holding a dead address.

File types: the activity takes `VIEW` and `SEND` of plain text, Markdown, WebVTT and SubRip subtitles, PDF, Word (`.docx`) and PNG, JPEG and WebP images, the files FormLingo's Open takes that can be used on Android (audio is left out: hearing needs faster-whisper). Only `content:` addresses are taken: the VIEW filter names only the `content` scheme, and `Files.bringIn` refuses any other scheme in VIEW data or SEND `EXTRA_STREAM`, so a `file:` address hands an empty path. A file is copied into `files/FormLingo/Inbox` under a safe name with its extension (at most 50 MB) on a background thread and handed to the window's `__formlingoOpen`, which opens it as a dropped file is opened; `SEND` of text without a file goes to `__formlingoShare`, which puts it in Translate. A file that cannot be copied hands an empty path, and the window says so.

Not done here: the APK is not built on this machine for this repository (the orchestrator builds the group's proofs; formcompiler builds the rest).
