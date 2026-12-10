# FormLingo

FormLingo is a language learner and an offline translator that run on your own computer. You get courses, short lessons, review timed by FSRS, a role-play tutor and pronunciation feedback. It translates text, documents, speech and images, and makes lessons from your own material. Everything runs on open models you download once, with no account. The only network use is model downloads and, only if you join, formai.quest. It belongs to the FormAI family of apps and is free under Apache-2.0.

Version 0.11.0 · TypeScript and Vite window, Python and FastAPI engine, Tauri 2 desktop shell · built by NodeAgentc, Inc.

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
| Desktop app | Linux .deb built, installed and launched; macOS and Windows not yet built |
| Agents (MCP, skills, CLI) | Stable in testing |

## Where to go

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
- [[Desktop-App]] for building the app on your computer.
- [[Privacy]] for exactly what leaves the computer, and when.
- [[Development-Workflow]] and [[Troubleshooting]].

## Editing and publishing this wiki

These pages live in the repository under `.docs/wiki/` and are reviewed in pull requests like code. The GitHub wiki is only where they are published. Do not edit in the GitHub web editor: the next publish overwrites it. To publish after a change is merged:

```sh
git clone https://github.com/nodemode-dev/formlingo.wiki.git /tmp/formlingo-wiki
cp .docs/wiki/*.md /tmp/formlingo-wiki/
cd /tmp/formlingo-wiki && git add -A && git commit -m "docs: publish the wiki from .docs/wiki" && git push
```

Changing a subsystem's contract means updating its page in the same pull request. Write full words, use real paths, and say what is untested. No emoji and no em dashes: use the interpunct where an em dash would go.
