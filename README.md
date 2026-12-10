<p align="center">
  <img src="assets/app-icon/formlingo-256.png" width="128" height="128" alt="FormLingo icon: a ribbon owl with the Form mark">
</p>

<h1 align="center">FormLingo</h1>

<p align="center">
  <b>FormLingo - instead of DuoLingo & Google Translate: the local first language learning & translator from the FormAI family of apps.</b><br>
  Desktop version first w/ iOS & Android to follow. Runs on your own computer & mobile, no account.<br>
  Free & open-source under Apache-2.0.
</p>

<p align="center">
  <img alt="version 0.10.0" src="https://img.shields.io/badge/version-0.10.0-eef0f4?style=flat-square">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-Vite-3178c6?style=flat-square">
  <img alt="Python" src="https://img.shields.io/badge/Python-FastAPI-3776AB?style=flat-square">
  <img alt="Tauri 2" src="https://img.shields.io/badge/Tauri-2-2f7bf5?style=flat-square">
  <img alt="License: Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-3a3a3a?style=flat-square">
  <img alt="Status: pre-release" src="https://img.shields.io/badge/status-pre--release-d69e2e?style=flat-square">
</p>

<p align="center">
  <a href="#what-it-is">What it is</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#built-for-agents">Agents</a> ·
  <a href="#under-the-hood">Under the hood</a> ·
  <a href="#development">Development</a> ·
  <a href="#licensing">Licensing</a>
</p>

## What it is

FormLingo is two things in one window, both running on your own computer once their models are downloaded, with no account and nothing sent anywhere:

<table>
  <tr>
    <td width="33%" valign="top"><h3>Learn</h3>A course path of short, varied lessons, review timed to your memory, stories, speaking and a conversation partner that runs locally. No lives, no energy, no paywall.</td>
    <td width="33%" valign="top"><h3>Translate</h3>Text, documents, voice, conversation and images, offline, with small open translation models and a local Gemma model for the hard cases.</td>
    <td width="33%" valign="top"><h3>Make your own</h3>Turn your own texts, conversations and audio clips into lessons, in the app or through Claude Code, Codex, Cursor or Antigravity in the agent dock.</td>
  </tr>
</table>

This version adds quests: three small goals a day from what you are learning, and, only if you choose to join, formai.quest, where your practice helps translate real texts people asked for into an open, credited corpus ([docs/quests.md](docs/quests.md)). It learns from you: paste a text, or give it a document, subtitles, a saved web page, a voice memo, a photo or a conversation you just had, and FormLingo makes a lesson pack of its useful sentences and words, with meanings you can correct before it goes on your path; share packs as .flpack files ([docs/own-lessons.md](docs/own-lessons.md)). It reads: photograph or paste a menu, sign, page or screenshot and FormLingo reads its text on this computer with the tutor's own Gemma model, line by line as it goes, and translates each line beside the original, to hear, copy or keep ([docs/images.md](docs/images.md)). It talks back: a role-play tutor that runs on your own computer (Gemma 4 E2B) or in Ollama, stays in the scene, speaks at your level and fixes your mistakes gently, plus word-by-word feedback on how you sound ([docs/talk.md](docs/talk.md)). It teaches: six courses written for FormLingo (Spanish in six units, and starters in French, German, Italian, Portuguese and Japanese), lessons that mix choosing, typing, building sentences, matching, listening and speaking, review timed to your memory with FSRS-6, and a daily goal and streak with freezes you earn. Write your own course in the same format: [docs/courses.md](docs/courses.md). It hears and speaks too: a two-person Conversation view, speaking instead of typing, listening to either side of a translation, and recordings written down and translated, all on this computer (how, and how fast: [docs/speech.md](docs/speech.md)). It translates offline: text with its paragraphs kept, word cards with several meanings, other wordings per sentence, whole .txt, .md, .docx and .pdf files, a searchable history and a phrasebook you can export. Models lists the open translation, speech, voice and meaning models FormLingo can run, shows each licence before downloading, and checks every file against a pinned fingerprint. Desktop builds, and the agents and skills pass, land in the version that follows, and this page says what each version really does. How the translator works, and how fast it is: [docs/translation.md](docs/translation.md).

## Quick start

**Requires:** Node 22.12 or newer and Python 3.12 or newer; Rust only for the desktop app.

```sh
git clone https://github.com/nodemode-dev/formlingo.git
cd formlingo
./formlingo_oc_install    # the engine's venv and the window's packages
./formlingo               # the window at http://localhost:5360
```

On Windows use `formlingo_oc_install.bat` and `formlingo.bat`. `./formlingo doctor` checks the toolchain, the installs and the ports. `./formlingo install-models` adds the optional runtimes that translation, speech and voices need; the models themselves are downloaded from Models in the app.

| Service | Address | Notes |
| --- | --- | --- |
| Window | http://localhost:5360 | Vite, this computer only; `./formlingo frontend` alone |
| Window preview | http://localhost:5361 | `npm run preview` in `frontend/` after a build |
| Engine | http://127.0.0.1:8360 | `FORMLINGO_PORT` moves it; `./formlingo backend` alone |

The desktop app: `./formlingo install-desktop`, then `./formlingo desktop dev` to run it or `./build_app` to build and install it. The icons in `src-tauri/icons` are made from `assets/app-icon/source/formlingo_icon_dark.png` with `npx tauri icon`.

## Built for agents

```sh
./formlingo mcp                       # the MCP server on stdio
./formlingo cli help                  # the command line over the same catalogue
./formlingo cli translate es Where is the station?   # translate offline from the shell
./formlingo cli hear memo.m4a es       # write down a recording and translate it
./formlingo cli read menu.jpg en       # read the text in an image and translate each line
./formlingo cli lesson story.docx      # make a lesson pack from a file
./formlingo cli quests                 # today's three quests
./formlingo agents install [--dry-run]   # register the server with Claude Code, Codex, Cursor and Antigravity
./formlingo agents sync | check       # write or check agents/manifest.json, the command reference and the mirrors
```

A checkout already names the server for Claude Code ([`.mcp.json`](.mcp.json)), Cursor ([`.cursor/mcp.json`](.cursor/mcp.json)) and Codex ([`.codex/config.toml`](.codex/config.toml)). Two skill packs live in [`skills/`](skills): `formlingo-harness`, for changing this code, and `formlingo-driving`, for using the running app; its `references/command-catalogue.md` lists every tool and command and is written by `agents sync`. The agent dock in the window runs a terminal and the agent programs beside your lessons and phrasebook, each tab connected to this engine.

## What FormLingo sends over the network

Nothing, until you press Download in Models: then it fetches that model's files from Hugging Face at a pinned revision, and only those. It has no account, no telemetry and no update check, and the engine listens on 127.0.0.1 only. When an agent program is missing, the dock shows the line that installs it and never runs it.

## Under the hood

- **Window:** vanilla TypeScript and Vite, no framework; colours, spacing and layers from one tokens file, dark by default.
- **Engine:** Python and FastAPI, bound to 127.0.0.1; every route that changes something needs the window's key.
- **Desktop:** a Tauri 2 shell that starts the frozen engine beside the window.
- **Commands:** a registry in `backend/app/cmd/`; a command is a module that registers itself.

## Development

| Command | What it does |
| --- | --- |
| `./formlingo build` | production build of the window into `frontend/dist` |
| `./formlingo serve` | the built window served by the engine on 127.0.0.1:8360 |
| `./formlingo freeze` | the engine frozen into `src-tauri/engine` |
| `./formlingo desktop build --config <file>` | the desktop bundle, as formcompiler builds it |
| `./formlingo clean [--all]` | remove build output (and the installs) |
| `./formlingo version` | the version and commit |

Read [CLAUDE.md](CLAUDE.md) before changing anything; its laws bind people and agents alike. [CONTRIBUTING.md](CONTRIBUTING.md) says what CI runs, [docs/](docs) how a new app is made from this one and how it is released.

## Status

0.10.0, pre-release. It is made to run from source on macOS, Linux and Windows, and has been run from source on Linux; desktop builds come from formcompiler once the app is in its registry. Releases are made by the family's compiler from [`apps/formlingo.json`](apps/formlingo.json), never by this repository.

## Licensing

Apache-2.0, see [LICENSE](LICENSE). Copyright 2026 NodeAgentc, Inc. Every dependency and every family source is listed in [NOTICE.md](NOTICE.md).
