# Privacy

What leaves the computer, and when. The short answer: nothing, unless you download a model, run the tutor somewhere else than on this computer, or join formai.quest.

## Never sent

- What you translate, say, type in lessons, or write to the tutor while it runs on this computer.
- Your recordings: they are deleted when the command that used them ends.
- Your progress, words, phrasebook and history.
- No telemetry, no crash reports, no account, no ads.

The window talks only to its own engine on 127.0.0.1. The engine refuses requests that do not name a loopback host. Every request needs the window key, which is new at each start (`backend/app/core/guard.py`).

## Sent only when you ask

| When | What, and to where |
| --- | --- |
| You press Download in Models | The model's files are fetched from the address shown beside it (Hugging Face, pinned to a revision) and checked against their SHA-256. Your licence acceptance is recorded on the computer, not sent. |
| You use Ollama for the tutor or images | Your chat or picture goes to the address Preferences, Providers holds for Ollama. That is this computer (127.0.0.1:11434, or `FORMLINGO_OLLAMA`) until you change it. With the address of another computer it goes to that computer, in plain HTTP when the address starts with `http://`. |
| You use a provider for the tutor or images | Your chat or picture goes to the provider's address in Preferences, Providers, with its key if you kept one. A key is sent only over https or to this computer. |
| You join formai.quest | FormLingo fetches the signed relay index and sentence packs at most once an hour. At the end of each round it sends your answers to formai.quest, with an anonymous key made on the computer and the name you chose, if any. Reports send the sentence id and your reason. |

Leaving Quests stops both fetching and sending. `quest.leave` with `forget` also deletes the key, the points and any unsent answers.

## Agents

Agents you run (Claude Code, Codex, Cursor, Antigravity, Grok Build, OpenCode) reach FormLingo's data through its MCP server. When the Talk tutor uses a provider you chose in Preferences, Providers, what you say to it and the images you ask it to read go to that provider's address with your key; keys are kept in the system keychain, or sealed in a file where none answers, and no command reads them. What they do with it is up to them and their makers. A change asked for by an agent outside the window waits until you allow it there. You can block outside agents altogether.

## Where the data is

Everything is in one data folder: the document (`formlingo.json`), models, your courses and the Quests state. Delete the folder and FormLingo starts fresh. See [[Getting-Started]] for where it is.
