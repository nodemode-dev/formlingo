# FormLingo

FormLingo is a language learner and an offline translator that run on your own computer. You get courses, short lessons, review timed by FSRS, a role-play tutor and pronunciation feedback. It translates text, documents, speech and images, and makes lessons from your own material. Everything runs on open models you download once, with no account. The only network use is model downloads and, only if you join, formai.quest. It belongs to the FormAI family of apps and is free under Apache-2.0.

**Current version:** v0.17.0 (`src-tauri/tauri.conf.json`) · **Stack:** TypeScript and Vite window, Python and FastAPI engine, Tauri 2 desktop shell, Kotlin and Chaquopy Android shell · **Platforms:** web (from source), macOS, Windows, Linux, Android (in testing) · built by NodeAgentc, Inc.

## Status at a glance

| Area | State |
| --- | --- |
| Translator (text, documents, word cards, History, Phrasebook) | Stable in testing, run with real models |
| Speech (Whisper hearing, Conversation, system voices) | Stable in testing; Kokoro voices blocked by a GPL phonemizer |
| Learning (six courses, lessons, FSRS review, goal, streak) | Stable in testing |
| Talk tutor (Gemma 4 E2B or Ollama) and pronunciation | In testing; Ollama not run in the build environment |
| Images (Gemma 4 E2B image reader) | In testing; Ollama image path not run |
| Your own lessons | In testing; meanings are machine-made and shown for checking |
| Daily quests | In testing |
| formai.quest client | Built and run against a local server; no public relay yet |
| Desktop app | Built and released for macOS, Windows and Linux (deb, rpm, AppImage) by formcompiler |
| Agents (MCP, skills, CLI) | Stable in testing |
| Providers (OpenCode, Anthropic, OpenAI, xAI, Google, OpenRouter, Ollama, LM Studio, your own) | **In testing**: no live provider call was run for v0.15.0 |
| Android app | **In testing**: built by formcompiler's experimental android extra, never run on a device; translation and speech are desktop only; the engine's start is checked before every APK · see [[Android]] |
| Own titlebar on Linux and Windows | **In testing**: not run on a real Linux or Windows desktop |

## Where to go

- Using the app: [[User-Manual]], then [[Manual-Window-Menus-and-Shortcuts]] · [[Manual-Translate-and-Conversation]] · [[Manual-Learn-Review-and-Words]] · [[Manual-Talk-Tutor]] · [[Manual-Models-and-Preferences]] · [[Manual-Agents]] · [[Manual-Android]]
- [[Getting-Started]] to install, run and find your way around.
- [[Architecture]] for how the engine, window and shell fit together.
- Subsystems:
  - [[Engine-and-Commands]]
  - [[Window-and-Dock]]
  - [[Translator]]
  - [[Speech-and-Voices]]
  - [[Learning-and-Review]]
  - [[Talk-Tutor]]
  - [[Images]]
  - [[Your-Own-Lessons]]
  - [[Quests-and-formai-quest]]
  - [[Models-and-Runtimes]]
  - [[Agents-MCP-and-Skills]]
- [[Desktop-App]] for building the app on your computer, and [[Android]] for the Android app.
- [[Releasing]] for how a version is cut and built.
- [[Privacy]] for exactly what leaves the computer, and when.
- [[Development-Workflow]] and [[Troubleshooting]].

## Editing and publishing this wiki

These pages live in the repository under `.docs/wiki/`, the source of truth, and are reviewed in pull requests like code. The GitHub wiki is only where they are published: the `wiki` workflow (`.github/workflows/wiki.yml`) copies `.docs/wiki/` into it on every push to `main` that touches the wiki, and can be run by hand. Do not edit in the GitHub web editor: the next publish overwrites it. The GitHub wiki must have one page created by hand once before the first publish, because the workflow clones the wiki repository and it does not exist until then.

Changing a subsystem's contract means updating its page in the same pull request. Write full words, use real paths, and say what is untested. Formatting rule: no emoji and no em dashes (use the interpunct `·`, a comma, a colon or parentheses). Versions are written `v1.2.3`; times are US Eastern.
