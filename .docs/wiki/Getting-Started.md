# Getting Started

From a fresh clone to a lesson and a translation, on macOS, Linux or Windows.

## Download the app

The desktop installers (macOS app and disk image, Windows installers, Linux AppImage, deb and rpm) and the Android APK are built and released by formcompiler, never by this repository. Each release `vX.Y.Z` on the Releases page carries them with `SHA256SUMS.txt`. The Android app is `formlingo-X.Y.Z-android-arm64.apk`, for Android 14 or later on arm64; it is in testing (see [[Android]] and [[Manual-Android]]).

## Install and run from source

Requirements: Node 22.12 or newer and Python 3.12 or newer. Rust is only needed for the desktop app.

```sh
git clone https://github.com/nodemode-dev/formlingo.git
cd formlingo
./formlingo_oc_install      # the engine's venv and the window's packages
./formlingo install-models  # optional runtimes: translation, speech, the tutor (lessons and review work without them)
./formlingo                 # the window at http://localhost:5430
```

On Windows use `formlingo_oc_install.bat`, `formlingo.bat install-models` and `formlingo.bat`. `./formlingo doctor` checks the toolchain, the installs and the ports when something does not start.

| Service | Address |
| --- | --- |
| Window (Vite, this computer only) | http://localhost:5430 |
| Window preview | http://localhost:5431 |
| Engine (FastAPI) | http://127.0.0.1:8430 |

| Task | macOS and Linux | Windows |
| --- | --- | --- |
| First install | `./formlingo_oc_install` | `formlingo_oc_install.bat` |
| Install or update everything | `./formlingo install` | `formlingo.bat install` |
| Optional model runtimes | `./formlingo install-models` | `formlingo.bat install-models` |
| Run in development | `./formlingo` (or `./formlingo boot`) | `formlingo.bat` |
| Check the toolchain and ports | `./formlingo doctor` | `formlingo.bat doctor` |
| Build the window | `./formlingo build` | `formlingo.bat build` |
| Serve the built window with the engine | `./formlingo serve` | `formlingo.bat serve` |
| Desktop app, development | `./formlingo desktop dev` | `formlingo.bat desktop dev` |
| Desktop app, bundle | `./formlingo install-desktop`, then `./formlingo desktop build` | the same with `formlingo.bat` |
| Android APK (Linux or macOS) | `setup/build_android` | not supported |

## First steps in the window

1. **Models:** download M2M100 (any to any, 973 MB) for translation and Whisper base for speech. Each one shows its licence before downloading.
2. **Preferences, Languages:** set I speak and Translate into (the language you are learning).
3. **Home:** pick a course, then Continue Learning.
4. **Translate:** type or paste, drop a document, or open the Image tab for a photo.
5. **Learn, Make:** paste a text in the language you are learning and make a lesson from it.
6. **Talk:** download the Gemma 4 E2B tutor (2.8 GB) to role-play.

The workspaces are Home, Translate, Conversation, Learn, Review, Talk, Words and Models; Ctrl or Cmd with 1 to 8 switches between them. Ctrl or Cmd with K opens the command palette, which lists every command with its shortcut.

## From the shell

```sh
./formlingo cli translate es Where is the station?
./formlingo cli hear memo.m4a en
./formlingo cli read menu.jpg en
./formlingo cli lesson story.docx
./formlingo cli quests
```

## Where your data lives

FormLingo keeps everything in one data folder: the document (`formlingo.json`), the models, your courses (`courses/`) and the Quests state (`quests/`). `FORMLINGO_DATA_DIR` moves it. By default it is the system's application data folder, or `FormLingoData` beside a portable build. Models shows the models folder inside it, with the free space.

Next: [[Architecture]].
