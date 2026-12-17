# Manual: FormLingo on Android

FormLingo for Android (new in v0.15.0) is the same window and engine as the desktop app, on Android 14 or later with a 64-bit ARM processor (arm64): phones, tablets, Samsung DeX and Chromebooks. It is in testing: the APK is built by the release pipeline, but it had not been run on a device when this page was written. For how it is built, see [[Android]].

## Install

Download `formlingo-<version>-android-arm64.apk` from the `vX.Y.Z` release and open it on the device; Android asks you to allow installs from the app you opened it with. If an older FormLingo was signed with a different key, remove it first.

## Layout

| Device | Layout |
| --- | --- |
| A wide window (1024 dp or more) with a mouse or touchpad, for example DeX or a Chromebook | The desktop layout |
| A tablet (600 dp or more) | Touch-sized controls |
| A phone | One column, with the side bar folded to its icons |

The whole menu row is at the top on every device and scrolls sideways when it does not fit.

## What works and what does not

| Works as on a computer | Desktop only on this version |
| --- | --- |
| Courses, lessons, Review, Words and decks, the Phrasebook, daily quests, your own lessons, formai.quest | Translating text and documents (needs CTranslate2) |
| The Talk tutor and reading pictures, through the provider chosen in Preferences > Providers or an Ollama server by its address | Hearing speech, and the tutor or picture reader on the device itself (need faster-whisper, onnxruntime and llama.cpp) |
| Preferences and themes | Terminal tabs and Chat in the dock |

Each desktop-only feature says that it is not available in FormLingo for Android.

## Opening and sharing files in

Open or share a text, Markdown, subtitle (`.srt`, `.vtt`), PDF, Word (`.docx`) or picture (PNG, JPEG, WebP) with FormLingo from a file manager or another app. It is copied into FormLingo's own storage (up to 50 MB) and opened as on a computer; shared text opens in Translate. Audio files are not taken, because hearing needs faster-whisper.

## Saving files

Known gap: FormLingo for Android does not use Android's save screen (ACTION_CREATE_DOCUMENT) in this version. **Export** in the Phrasebook, **Save** in the Conversation transcript and **Share** in Yours (a `.flpack` lesson pack) open FormLingo's own file browser, which saves inside the app's private storage, where other apps and your file manager cannot reach the file. Until this changes, copy text out with **Copy** instead.

## Agents through Termux

The dock (Window > Agent Dock) has three tabs on Android:

| Tab | What it does |
| --- | --- |
| Providers | The language model services from Preferences > Providers, with **Send the tutor to the chosen provider** |
| Ollama | An Ollama server by its **Address** (in Termux or on another computer): **Load Models**, pick a **Model**, and **Send the tutor to Ollama** |
| Termux agents | Starts Claude Code, Codex, OpenCode or Grok Build installed inside Termux, each with a Start button. Until Termux is ready it shows the steps: install Termux, **Allow running commands in Termux**, and set `allow-external-apps=true` in Termux's settings. **Check again** asks Termux once more |

Cursor and Antigravity have no Android build. Provider keys are sealed in the app's storage with a key that the Android Keystore protects.

## Related

[[User-Manual]] · [[Android]] · [[Manual-Agents]]
