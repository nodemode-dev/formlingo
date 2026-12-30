<p align="center">
  <img src="assets/app-icon/formlingo-256.png" width="128" height="128" alt="FormLingo icon: a ribbon owl with the Form mark">
</p>

<h1 align="center">FormLingo</h1>

<p align="center">
  <b>FormLingo - instead of DuoLingo & Google Translate: the local first language learning & translator from the FormAI family of apps.</b><br>
  Built and released for macOS, Windows and Linux. Runs on your own computer, no account.<br>
  Free & open-source under Apache-2.0.
</p>

<p align="center">
  <img alt="version 0.17.2" src="https://img.shields.io/badge/version-0.17.2-eef0f4?style=flat-square">
  <img alt="Python and FastAPI" src="https://img.shields.io/badge/engine-Python%20%2B%20FastAPI-3776AB?style=flat-square&logo=python&logoColor=white">
  <img alt="TypeScript and Vite" src="https://img.shields.io/badge/TypeScript-Vite-3178c6?style=flat-square">
  <img alt="macOS, Windows, Linux" src="https://img.shields.io/badge/macOS%20%C2%B7%20Windows%20%C2%B7%20Linux-native-2f7bf5?style=flat-square">
  <img alt="License: Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-3a3a3a?style=flat-square">
  <img alt="Status: Live - v0.17.2" src="https://img.shields.io/badge/status-Live%20--%20v0.17.2-2ea043?style=flat-square">
</p>

<p align="center">
  <a href="https://formlingo.formai.tools/"><b>Download FormLingo on formai.tools</b></a> ·
  <a href="#run-it-from-source">Run it from source</a>
</p>

<br>

<p align="center">
  <img src="docs/images/formlingo-hero.webp" alt="A Spanish lesson in FormLingo: the course path on the left with five lessons done, the word a la derecha answered as to the right with Nice! below it, and today's progress, streak and quests on the right" width="100%">
  <br>
  <sub>Directions, the sixth lesson of the Spanish course, with the path and today's progress beside it.</sub>
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#everything-in-the-box">In the box</a> ·
  <a href="#built-for-agents">Agents</a> ·
  <a href="#under-the-hood">Under the hood</a> ·
  <a href="#download">Download</a> ·
  <a href="#run-it-from-source">Run from source</a>
</p>

<br>

<table>
  <tr>
    <td width="25%" valign="top"><h3>Learn</h3>A course path of short, varied lessons, review timed to your memory, stories, speaking and a conversation partner that runs locally. No lives, no energy, no paywall.</td>
    <td width="25%" valign="top"><h3>Translate</h3>Text, documents, voice, conversation and images, offline, with small open translation models and a local Gemma model for the hard cases.</td>
    <td width="25%" valign="top"><h3>Make your own</h3>Turn your own texts, conversations and audio clips into lessons, in the app or through Claude Code, Codex, Cursor, Antigravity, Grok Build or OpenCode in the agent dock.</td>
    <td width="25%" valign="top"><h3>Local-first</h3>No account and nothing sent anywhere once the models are downloaded, unless you join formai.quest.</td>
  </tr>
</table>

<br>

## Features

FormLingo is two things in one window, both running on your own computer once their models are downloaded.

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/images/formlingo-translate.webp" alt="Translate with a two-paragraph Spanish text about a Saturday market on the left, its English translation on the right and the translation history beside it" width="100%">
      <br><sub>Spanish to English offline with OPUS-MT, paragraphs kept, and the history.</sub>
      <h3>Translate offline</h3>
      Small open models on this computer, with a word card, Explain and a phrasebook for anything worth keeping.
    </td>
    <td width="50%" valign="top">
      <img src="docs/images/formlingo-words.webp" alt="Words with thirty Spanish words learned, each with its meaning, a memory bar and when it comes back for review" width="100%">
      <br><sub>Thirty words from the first five lessons, each timed to come back before it is forgotten.</sub>
      <h3>Review timed to your memory</h3>
      Every word you learn gets a memory bar and a time to come back, scheduled with FSRS.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/images/formlingo-home.webp" alt="Home with the six courses, today's goal of 144 of 20 XP reached, a one-day streak, two words due and all three quests done, and recent translations below" width="100%">
      <br><sub>Home after a morning's lessons: the goal, the streak, words due and today's quests.</sub>
      <h3>A day at a glance</h3>
      Pick up where you left off, see what is due and what you translated last, with no lives and no paywall.
    </td>
    <td width="50%" valign="top">
      <img src="docs/images/formlingo-models.webp" alt="Models listing the open translation models with their size and licence, OPUS-MT Spanish to English installed and ready, and Download buttons for the rest" width="100%">
      <br><sub>Models: each licence shown before download, each file checked against a pinned fingerprint.</sub>
      <h3>Open models, your choice</h3>
      Translation, speech, voices, a meaning matcher, a tutor and an image reader, downloaded only when you want them.
    </td>
  </tr>
</table>

## Everything in the box

| | |
| --- | --- |
| **Learn** | Six courses written for FormLingo: Spanish in six units, and starters in French, German, Italian, Portuguese and Japanese. Lessons mix choosing, typing, building sentences, matching, listening and speaking. Review is timed to your memory with FSRS-6. A daily goal, a streak with freezes you earn, and three daily quests. [docs/courses.md](docs/courses.md) |
| **Translate** | Offline text with its paragraphs kept, word cards with other meanings, and whole .txt, .md, .docx and .pdf files. A searchable history and a phrasebook you can export. [docs/translation.md](docs/translation.md) |
| **Hear and speak** | A two-person Conversation view, speaking instead of typing, and recordings written down and translated by Whisper on this computer. It reads aloud with your computer's own voices. [docs/speech.md](docs/speech.md) |
| **Talk** | A role-play tutor on your own computer (Gemma 4 E2B), in Ollama, or with a language model provider you choose (OpenCode, Anthropic, OpenAI, xAI, Google, OpenRouter, LM Studio or your own). It stays in the scene, speaks at your level and fixes mistakes gently, with word-by-word feedback on how you sound. [docs/talk.md](docs/talk.md) |
| **Read images** | Photograph or paste a menu, sign, page or screenshot. FormLingo reads it line by line and translates each line beside the original. [docs/images.md](docs/images.md) |
| **Make your own** | Turn a text, document, subtitles, web page, voice memo, photo or conversation into a lesson pack, and correct its meanings before it goes on your path. Share packs as .flpack files. [docs/own-lessons.md](docs/own-lessons.md) |
| **formai.quest** | Only if you join: rate, choose or correct translations of real texts people asked for, as practice. The results go into an open, credited corpus. [docs/quests.md](docs/quests.md) |

Models lists every open model FormLingo can run. It shows each licence before downloading and checks every file against a pinned fingerprint. How every part works, and what a change to it must keep true, is in the wiki (source in [.docs/wiki](.docs/wiki/Home.md)).

## Built for agents

The window, the command line and the MCP server call the same command catalogue, so what you can click an agent can run.

```sh
./formlingo run mcp                   # the MCP server on stdio (mcp alone works too)
./formlingo run mcp --check           # one line: the version and how many tools it offers
./formlingo cli help                  # the command line over the same catalogue
./formlingo cli translate es Where is the station?   # translate offline from the shell
./formlingo cli hear memo.m4a es       # write down a recording and translate it
./formlingo cli read menu.jpg en       # read the text in an image and translate each line
./formlingo cli lesson story.docx      # make a lesson pack from a file
./formlingo cli quests                 # today's three quests
./formlingo agents install [--dry-run]   # register the server with Claude Code, Codex, Cursor, Antigravity and Grok Build
./formlingo claude | codex | cursor | antigravity | grok   # start that program here with FormLingo attached (grok is Grok Build)
./formlingo agents sync | check       # write or check agents/manifest.json, the command reference and the mirrors
```

A checkout already names the server for Claude Code ([`.mcp.json`](.mcp.json)), Cursor ([`.cursor/mcp.json`](.cursor/mcp.json)), Codex ([`.codex/config.toml`](.codex/config.toml)) and Antigravity ([`.agents/mcp_config.json`](.agents/mcp_config.json)); Grok Build reads the same `.mcp.json` as Claude Code. Two skill packs live in [`skills/`](skills): `formlingo-harness`, for changing this code, and `formlingo-driving`, for using the running app; its `references/command-catalogue.md` lists every tool and command and is written by `agents sync`. The agent dock in the window runs a terminal, Chat for Claude Code and a tab for each of Claude Code, Codex, Cursor, Antigravity, Grok Build and OpenCode beside your lessons and phrasebook, each tab connected to this engine with a token of its own, an Ollama tab for the model chosen in Providers, and a Providers tab for the language model services; a missing program gets an Install button. See [`AGENTS.md`](AGENTS.md).

### Providers

Preferences, Providers lists the language model services the Talk tutor and image reading can use: OpenCode (`https://opencode.ai/inference/openai/v1`, with the endpoint chosen per model), OpenCode Go, Anthropic, OpenAI, xAI, Google, OpenRouter, Ollama and LM Studio (their addresses editable), and any number of your own OpenAI-compatible services, each with its model (typed, or picked from the provider's list) and API key. Keys are kept in the system keychain; where none answers they are sealed with AES-GCM in a file only you can read in the data folder, with its key kept apart in your user settings folder (on Android, protected by the Android Keystore). They go only to their provider's address. The `providers.list`, `providers.set` and `providers.remove` commands reach the same setting; no command reads or writes a key.

### Menus and the titlebar

One command list feeds the menus, the shortcuts and the command palette. On macOS the menus are in the system menu bar only. On Linux and Windows FormLingo draws its own titlebar: the mark, the menus (File, Edit, View, Learn, Translate, Window, Help), the title, its tools, and minimise, maximise and close, with resize edges all round. On Linux, Preferences, General, Use the desktop's titlebar gives the window your desktop's frame, with FormLingo's menus in the row under it.

## Under the hood

- **Window:** vanilla TypeScript and Vite, no framework; colours, spacing and layers from one tokens file; 26 themes with FORM-DARK by default, an accent colour, and an interface size from 50% to 200%.
- **Engine:** Python and FastAPI, bound to 127.0.0.1; every route that changes something needs the window's key.
- **Desktop:** a Tauri 2 shell that starts the frozen engine beside the window and ends it with the window. The Linux AppImage adds itself to the applications menu, which you can turn off in Preferences.
- **Commands:** a registry in `backend/app/cmd/`; a command is a module that registers itself.

## What FormLingo sends over the network

Nothing, until you press Download in Models: then it fetches that model's files from Hugging Face at a pinned revision, and only those. If you join formai.quest, it also fetches signed sentence packs at most once an hour and sends the answers you give, with an anonymous key. When the Talk tutor uses a provider you chose in Preferences, Providers, what you say to it and the images you ask it to read go to that provider's address, with your key. It has no account, no telemetry and no update check, and the engine listens on 127.0.0.1 only. The wiki's Privacy page lists exactly what. When an agent program is missing, the dock shows its maker's install line and runs it in a visible tab only when you press Install.

<!-- formbench:start -->
## FormBench

<p>
  <a href="https://formai.tools/benchmarks/formlingo/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://formai.tools/benchmarks/formlingo/score-dark.svg">
      <img src="https://formai.tools/benchmarks/formlingo/score.svg" alt="FormLingo's current FormBench scores: Parity and Beyond" width="720">
    </picture>
  </a>
</p>

How FormLingo compares with what it replaces and with its open rivals, check by check: [formai.tools/benchmarks/formlingo](https://formai.tools/benchmarks/formlingo/). The picture always shows the newest scores.
<!-- formbench:end -->

## Download

| Platform | Download | Release |
|---|---|---|
| macOS | [Download FormLingo for macOS](https://formai.tools/get/formlingo/macos) | [FormLingo releases on FormCompiler](https://github.com/nodemode-dev/formcompiler/releases?q=formlingo-v&expanded=true) |
| Windows | [Download FormLingo for Windows](https://formai.tools/get/formlingo/windows) | [FormLingo releases on FormCompiler](https://github.com/nodemode-dev/formcompiler/releases?q=formlingo-v&expanded=true) |
| Linux | [Download FormLingo for Linux](https://formai.tools/get/formlingo/linux) | [FormLingo releases on FormCompiler](https://github.com/nodemode-dev/formcompiler/releases?q=formlingo-v&expanded=true) |

All FormLingo builds are compiled and released from [FormCompiler](https://github.com/nodemode-dev/formcompiler) from [`apps/formlingo.json`](apps/formlingo.json), never by this repository; this repo holds the source.

## Android

FormLingo for Android runs on Android 14 (API 34) and newer, on 64-bit Arm: tablets, Samsung DeX and Chromebooks first, with the desktop layout on a wide window with a mouse, touch-sized controls on tablets and the side panel folded to its icons on phones. It is the same window and the same engine, run inside the app by Chaquopy, with its data in the app's private storage.

- Works: lessons, review, words, the phrasebook, quests, made lessons, and the Talk tutor and image reading with a provider from Preferences, Providers, or Ollama by its address on your network.
- Not on Android: translating text and documents, hearing speech and the tutor on the device, which need runtimes (CTranslate2, faster-whisper, onnxruntime, llama.cpp) that have no Android build; each says so in the app.
- The whole menu row is at the top of the window on every form factor, scrolling sideways when it does not fit.
- Open or share a text, Markdown, subtitle, PDF, Word or image file with FormLingo and it opens as on the desktop; shared text opens in Translate. Exports open Android's own save sheet.
- In testing: 0.17.0 was checked on a computer that imitates Android, not on a device.
- The agent dock has Providers, Ollama (a server reached by its address, in Termux or on another computer, with its models listed and one chosen for the tutor) and Termux agents: Claude Code, Codex, OpenCode and Grok Build installed inside [Termux](https://termux.dev) start from there once the app may run commands in Termux and `allow-external-apps=true` is set in `~/.termux/termux.properties`; until then the tab shows those two steps.

Build it with `setup/build_android [version]` (Java 17, the Android SDK, Node 22, Python 3.13 and Rust with the `aarch64-linux-android` target); the APK is `release-dist/formlingo-[version]-android-arm64.apk`. [`android/README.md`](android/README.md) says how it works.

## Run it from source

**Requires:** Node 22.12 or newer and Python 3.12 or newer; Rust only for the desktop app.

```sh
git clone https://github.com/nodemode-dev/formlingo.git
cd formlingo
./formlingo_oc_install    # the engine's venv and the window's packages
./formlingo               # the window at http://localhost:5430
```

On Windows use `formlingo_oc_install.bat` and `formlingo.bat`. `./formlingo doctor` checks the toolchain, the installs and the ports. `./formlingo install-models` adds the optional runtimes that translation, speech and voices need; the models themselves are downloaded from Models in the app.

| Service | Address | Notes |
| --- | --- | --- |
| Window | http://localhost:5430 | Vite, this computer only; `./formlingo frontend` alone |
| Window preview | http://localhost:5431 | `npm run preview` in `frontend/` after a build |
| Engine | http://127.0.0.1:8430 | `FORMLINGO_PORT` moves it; `./formlingo backend` alone |

| Command | What it does |
| --- | --- |
| `./formlingo build` | production build of the window into `frontend/dist` |
| `./formlingo serve` | the built window served by the engine on 127.0.0.1:8430 |
| `./formlingo freeze` | the engine frozen into `src-tauri/engine` |
| `./formlingo install-desktop` | PyInstaller, the model runtimes, and a check of Rust and the Tauri toolchain |
| `./formlingo desktop build [--bundles deb]` | the desktop bundle; formcompiler passes `--config [file]` ([docs/desktop.md](docs/desktop.md)) |
| `./formlingo clean [--all]` | remove build output (and the installs) |
| `./formlingo version` | the version and commit |

The desktop app: `./formlingo install-desktop`, then `./formlingo desktop dev` to run it or `./build_app` to build and install it. The icons in `src-tauri/icons` are made from `assets/app-icon/source/formlingo_icon_dark.png` with `npx tauri icon`.

> [!IMPORTANT]
> **Status:** Live, 0.17.2. Built and released for macOS, Windows and Linux, with an Android app built from this source (`setup/build_android`), and it runs from source on all three desktops ([docs/desktop.md](docs/desktop.md)). See [`CHANGELOG.md`](CHANGELOG.md).

**Contributing:** read [CLAUDE.md](CLAUDE.md) before changing anything; its laws bind people and agents alike. [CONTRIBUTING.md](CONTRIBUTING.md) says what CI runs, [docs/](docs) how a new app is made from this one and how it is released.

## Repository

| Path | What it is |
|---|---|
| `backend/` | FastAPI engine: `app/main.py`, the command registry in `app/cmd/`, the course, translation, speech, model and quest services, tests |
| `frontend/` | Vanilla TypeScript and Vite window: the shell, the pages, the agent dock in `src/dock/` |
| `src-tauri/` | Tauri 2 desktop shell |
| `setup/` | the launcher's install, boot, build, freeze, model and agent scripts |
| `skills/` | the two skill packs, mirrored into `.claude/skills` and `.agents/skills` |
| `spec/` | the clean-room specification and its sources |
| `docs/` | one page per part (courses, translation, speech, talk, images, own lessons, quests, desktop) and README images |
| `apps/` | `formlingo.json` and `products-row.json`, the formcompiler entry and FormPortal row |

Docs: [`CHANGELOG.md`](CHANGELOG.md) · Agents: [`CLAUDE.md`](CLAUDE.md), [`AGENTS.md`](AGENTS.md) · Notices: [`NOTICE.md`](NOTICE.md)

<br>

---

## Maintainers

| Maintainer | Role |
|---|---|
| [@nodemode-ai](https://github.com/nodemode-ai) | Owner |
| [@gbarnai](https://github.com/gbarnai) | Co-owner |

## License

FormLingo is licensed under the Apache License 2.0 ([`LICENSE`](LICENSE), SPDX `Apache-2.0`). Copyright 2026 NodeAgentc, Inc. Every dependency and every family source is listed in [NOTICE.md](NOTICE.md).

<sub>Duolingo is a trademark of Duolingo, Inc. Google Translate is a trademark of Google LLC. FormLingo is an independent project and is not affiliated with or endorsed by either; the names say what FormLingo is used instead of.</sub>
