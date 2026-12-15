---
name: formlingo-driving
description: "Use when asked to translate offline, save or tidy phrases, read or clear translation history, hear or transcribe speech, read and translate text in a photo, sign or menu, run a lesson or review, make lessons from your own text or files, start a role play with the local tutor, check today's quests or formai.quest, download, check or remove models (Whisper, Gemma, OPUS-MT), or choose the tutor's model provider in FormLingo, also on Android, through its MCP server (./formlingo mcp, or the engine's /mcp route from a dock tab). Operates a running FormLingo: the first call (formlingo_status), the fixed tools and the cmd_ tool made for each catalogue command, the person's approval of changes, results and refusals, and one sub-skill per area. Also for registering the formlingo MCP server with Claude Code, Codex, Cursor or Antigravity, or working from a tab of FormLingo's agent dock. Not for changing FormLingo's source code, installing or building it (formlingo-harness)."
license: Apache-2.0
metadata:
  product: FormLingo
  pack-version: "0.1.0"
  audience: operating agent
---

# Driving FormLingo

FormLingo keeps one document of collections (phrasebook, history, decks, words, courses, progress, lessons, settings) in its engine; local models live beside it in the data folder. The window, the command line and every agent change it through the same command catalogue, so what an agent does through MCP the person sees in the window at once, and either can undo it. This pack gives the order of operations and the traps; tool names and arguments come from the live server.

## Route first

| Task | Load |
| --- | --- |
| Registering the server, the first call, the person's approval, results and refusals | `sub-skills/connect-and-status/SUB-SKILL.md` |
| Saving, listing and removing phrases, running a command by name, undo and redo | `sub-skills/phrasebook-and-commands/SUB-SKILL.md` |
| Translating text, words and documents, detecting a language, reading or clearing History | `sub-skills/translate-and-history/SUB-SKILL.md` |
| Listing, downloading (with the licence accepted), checking and removing models; missing runtimes | `sub-skills/models/SUB-SKILL.md` |
| Writing down recordings, spoken turns, the speech model, voices and Kokoro | `sub-skills/speech/SUB-SKILL.md` |
| Courses, lessons, review, progress, goals and streaks, writing a course | `sub-skills/learning/SUB-SKILL.md` |
| The Talk tutor, scenes, explanations, Ollama, and pronunciation checks | `sub-skills/talk/SUB-SKILL.md` |
| Reading and translating the text in a photo or screenshot | `sub-skills/images/SUB-SKILL.md` |
| Lessons from the person's own text, files, recordings or photos; writing, adding, sharing and removing lesson packs | `sub-skills/own-lessons/SUB-SKILL.md` |
| Daily quests, and formai.quest (consent, rounds, sending answers) | `sub-skills/quests/SUB-SKILL.md` |
| Working from a tab of the agent dock, beside a person in the open window | `sub-skills/agent-dock/SUB-SKILL.md` |
| Language model providers and their models, where the tutor runs, the dock's programs, the menus, and FormLingo for Android | `sub-skills/providers-and-android/SUB-SKILL.md` |

## Core loop

0. `formlingo_status` first: the version, the document's revision and the size of each collection, whether the window's engine is running, and the person's standing choice for outside agents (ask, allowed or blocked). Plan only what it allows.
1. Discover: `formlingo_list_commands` (with an optional `filter`), or `scripts/list_tools.py` for every tool with its arguments. Never invent a tool or an argument; `references/command-catalogue.md` is the catalogue as `agents sync` last wrote it, and the live list wins.
2. Read: `formlingo_get_doc` gives `{data: {phrasebook, history, decks, words, courses, progress, lessons, settings}, revision}`.
3. Act with the command's own tool (`cmd_phrase_save`, `cmd_models_download`: the id with `.` and `-` turned into `_`), or with `formlingo_execute` and `{command, params}` for any command.
4. Check every result: a refusal comes back as an error with one sentence. Read it before the next step; a declined change is not retried.
5. Verify by reading the document again; take back a mistake with `formlingo_undo`.

## The tools

| Tool | What it does |
| --- | --- |
| `formlingo_status` | What this FormLingo is and the state it is in. Read only; call it first. |
| `formlingo_list_commands` | The command catalogue: name, title, summary, typed parameters, read-only flag and the `cmd_` tool. Read only. |
| `formlingo_get_doc` | The collections and the revision. Read only. |
| `formlingo_execute` | Runs any command by name: `{command: "phrase.save", params: {source, target, from, to}}`. |
| `formlingo_undo`, `formlingo_redo` | Take back or put back edits, one step per command; optional `steps`. Translations, lessons, models, made courses and quests are records that undo leaves alone. |
| `cmd_*` | One tool per command, its parameters as the schema, for example `cmd_phrase_save`, `cmd_models_list`. |

The server also lists resources and prompts. Each resource `formlingo://guide/[area]` is this skill's sub-skill for that area, served by the engine for clients that read resources rather than skills. The three prompts are practice-today, lesson-from-text (text, title) and translate-and-keep (text, to).

## Traps

- A change from outside the window waits until the person allows it there. Reading never waits.
- Ids are the engine's (`p1`, `p2`): read them from `formlingo_get_doc` or `cmd_phrase_list`, never count positions.
- `phrase.clear` removes every phrase in one step; say so before you send it. One `formlingo_undo` brings them all back.
- Model downloads, cancels and removals are not undo steps, and a download needs `acceptLicence: true` after the person has read the licence.
- Undo is shared: it takes back the person's last change as readily as yours.

## Scripts and reference

`scripts/list_tools.py` starts the server and prints each tool with a read or write tag and its arguments (exit 2 when the launcher is not found). `references/command-catalogue.md` is written from the catalogue by `./formlingo agents sync`; never edit it by hand. `evals/evals.json` holds this skill's evaluations and trigger set, for whoever changes it.
