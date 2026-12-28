---
name: add-command
description: Adds or changes a command in FormLingo's one catalogue, so the window, the command line, the MCP server and the skill references all gain it at once. Use when adding a command, changing its parameters or title, or marking it read-only.
---

# Add a command

Load `sub-skills/laws-and-logs/SUB-SKILL.md` first. A command is the only way anything changes the document: the window, `./formlingo cli`, the MCP server and the agent dock all reach the engine through the same catalogue, so a command added here appears everywhere at once. Adding one is one change in one place, followed by `./formlingo agents sync`.

## Where commands live

- `backend/app/cmd/registry.py`: the `@command` decorator, `Param`, `CommandError`, and the catalogue every surface reads. Do not edit it to add a command.
- `backend/app/cmd/commands/`: one module per area. `registry.load_modules()` imports every module in this package, so a new module needs no list edited anywhere. `phrasebook.py` holds `phrase.save`, `phrase.list`, `phrase.remove` and `phrase.clear`; `models.py` holds the model commands, which pass `undoable=False` because a download is not document state.
- `backend/app/cmd/runner.py`: runs a command by name. A command that changes something runs inside `doc.change(title, ...)`, which takes the undo snapshot, bumps the revision, saves and tells the window; if the command raises, the collections are put back. A command registered with `undoable=False` runs outside `doc.change` and is no undo step. A read-only command runs under the document's lock and changes nothing.

## Steps

1. Pick an id in the form `area.verb` (`phrase.save`), a title in title case (`Save Phrase`) and one sentence that says what it does. Every command needs all three (clause 5.2 of the Form App Contract).
2. Write the function in the area's module, or a new module under `backend/app/cmd/commands/`:

   ```python
   @command(
       "phrase.edit",
       "Edit Phrase",
       "Give the phrase with the given id a new translation.",
       params=(Param("id", "string", "The id of the phrase.", True, 40), Param("target", "string", "The new translation.", True, TEXT_MAX)),
   )
   def edit(doc, id: str, target: str) -> dict:
       ...
       return {"phrase": row}
   ```

   The function takes the document and the parameters by name and returns a small dict. It refuses bad input with `CommandError("A plain sentence.")`, which every surface shows as it is. Parameter types are `string`, `integer`, `number` and `boolean`; give strings a maximum length. Pass `read_only=True` for a command that only reads; the window's palette shows what it returns. When such a command still writes something, a file or a row, pass `writes=True` as well (`phrase.export`, `lesson.answer`): it keeps its answer and makes no undo step, but the catalogue no longer calls it read-only and an outside agent waits for the person. Pass `window_only=True` for a command only the person may start from the window (one that fetches from the network or asks for a file, say): the command line and every agent are refused it at once, before any question is asked, with a sentence that says to ask the person to run it there.
3. Change only `doc.data[collection]` inside the function (add a collection to `COLLECTIONS` in `backend/app/doc/document.py` when a new kind of data needs one); never write files, start processes or keep state of your own there. Anything the window must show comes from the document, never from the command's return value alone.
4. Run `./formlingo agents sync`. It rewrites `agents/manifest.json` and the generated tool reference in the formlingo-driving pack, and mirrors the skills. The MCP server gains one tool for the command; read its name from `tools/list`, never guess it.
5. Verify: the selfcheck (its `commands` count goes up by one), `./formlingo cli commands [id]` to see the entry, `./formlingo cli run [id] key=value --settings-dir ''` once on a throwaway folder, `./formlingo agents sync --check`, then `scripts/mcp_smoke.py`. Log the decision in `backend/HASHOUT_LOG.md` in the same commit.

## Changing a command

An id is permanent once released: agents and saved scripts call it. Add a parameter as optional, never retype or remove one; give a replacement command a new id and keep the old one until the owner says otherwise. Run `agents sync` after any change to a title, a sentence or a parameter.
