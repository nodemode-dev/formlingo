---
name: phrasebook-and-commands
description: Saves, lists, removes and clears FormLingo phrasebook entries, runs any catalogue command by name, and undoes or redoes changes through MCP. Use for phrase.save, phrase.list, phrase.remove, phrase.clear, formlingo_execute, formlingo_undo and formlingo_redo.
---

# Phrasebook and commands

Start with `formlingo_status` and `formlingo_get_doc` (`sub-skills/connect-and-status/SUB-SKILL.md`), so you know the revision and the ids before you change anything.

## The phrasebook commands

| Command | Tool | Arguments | Effect |
| --- | --- | --- | --- |
| `phrase.save` | `cmd_phrase_save` | `source`, `target` (each at most 2000 characters, not blank), `from`, `to` (language codes such as `en`, `es`) | Saves the pair; saving the same pair again answers the existing row with `existing: true`. |
| `phrase.list` | `cmd_phrase_list` | optional `filter` | Lists the rows, or only those with the words on either side. Read only. |
| `phrase.remove` | `cmd_phrase_remove` | `id`, as `phrase.list` gives it | Removes that row; an id that does not exist is refused. |
| `phrase.clear` | `cmd_phrase_clear` | none | Removes every row in one step. |
| `phrase.export` | `cmd_phrase_export` | `path`, the full path of a `.csv` file | Writes the rows to that file and replaces one already there, so it waits for the person like any change. |

The live catalogue is the authority: every phase of FormLingo adds commands (models, translation, decks, lessons), and `formlingo_list_commands` shows them with their tools. Model downloads are commands too, but they are not undo steps.

## Running a command by name

`formlingo_execute` runs any command of the catalogue: `{"command": "phrase.save", "params": {"source": "Where is the station?", "target": "Donde esta la estacion?", "from": "en", "to": "es"}}`. Use it for a command whose tool you cannot see; otherwise the command's own tool gives a clearer schema. Parameters are checked before anything runs: an unknown parameter, a wrong type or a text that is too long is refused with a sentence and changes nothing.

## Undo and redo

- Every command that changes the document is one undo step, labelled with the command's title (`Save Phrase`).
- `formlingo_undo` takes back the newest steps (`steps`, default 1) and answers the new revision and the labels taken back; `formlingo_redo` puts them back. A new change after an undo empties what can be redone.
- The history is the document's, not yours: the person's changes in the window are on it too. Before undoing, read `formlingo_get_doc` and undo only what you made, by count.

## Recipes

- Save three phrases: three `cmd_phrase_save` calls, then `cmd_phrase_list` to confirm three new ids and a revision three higher.
- Tidy near-duplicates: list the rows, pick the ids of the repeats, `cmd_phrase_remove` each, list again.
- Start over: say that every phrase will go, `cmd_phrase_clear`, and tell the person one `formlingo_undo` brings them back.
