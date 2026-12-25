# Engine and Commands

The engine is a FastAPI app on 127.0.0.1:8430 that owns all state and does all work. Every capability is a registered command, run the same way whether the window, an agent or the shell asked.

| Path | What lives there |
| --- | --- |
| `backend/formlingo_engine.py` | Entry: serve, `--selfcheck`, and the CLI verbs (`run`, `translate`, `hear`, `read`, `lesson`, `quests`, `doc`, `undo`, `redo`, `mcp`) |
| `backend/app/main.py` | The app and its `ROUTERS` list |
| `backend/app/core/guard.py` | Loopback-only Host, allowed origins, the window key (`X-FormLingo-Token`) on every `/api` and `/mcp` path except health |
| `backend/app/core/config.py` | Names, ports (`FORMLINGO_PORT`), the data folder (`FORMLINGO_DATA_DIR`), the skill packs folder |
| `backend/app/cmd/registry.py` | `@command(name, title, summary, params, read_only, window_only, undoable, writes)` and typed `Param` |
| `backend/app/cmd/runner.py` | Runs a command: undoable ones inside one document change, the rest outside it |
| `backend/app/cmd/commands/` | One module per area: translate, history, phrasebook, speech, learn, mine (your own lessons), talk, images, daily, quests, models, settings |
| `backend/app/doc/document.py` | The document, its revision, undo and redo, `record`, `put` and `drop` |
| `backend/app/doc/events.py` | Live events on the websocket: `doc`, `model` (download progress), `tutor`, `image`, `daily`, `consent` and `terminals` |
| `backend/app/routers/` | HTTP routes for what is not a command: uploads (`images.py`, `speech.py`), files, live, MCP, the agent dock |

## Undo steps and records

A command registered with `undoable=True` (the default) runs inside one document change, and `formlingo_undo` takes it back. Commands that do work in the world rather than editing the document use `undoable=False`. These include translating, transcribing, lessons, models, made courses and quests. They write with `record`, `put` or `drop`, and their MCP description says "kept as a record, not an undo step". The `history`, `progress` and `words` collections are `RECORDED`: undo and redo carry them over untouched.

## Checking it

```sh
cd backend && venv/bin/python formlingo_engine.py --selfcheck   # routers, commands and tools counted; exit 0 only when all import
./formlingo cli commands translate                             # a command's entry
./formlingo cli run quests.today '{}'                          # run one
```

At 0.11.0 the selfcheck reports 11 routers, 62 commands and 68 tools.

## Contract for anything new

- A capability is a command first. Give it a summary a person can read, because the summary is the palette entry, the MCP tool description and the skill reference.
- Decide `read_only` and `undoable` deliberately. A command that downloads, sends or writes outside the document is not an undo step. A `read_only` command that still writes a row or a file takes `writes=True`, so outside agents wait for the person.
- A refusal raises `CommandError` with one sentence that says what to do. It is shown as is in the window and to agents.
- Slow work takes a timeout on the window side (`api.run(name, params, timeout)`) and streams progress as live events, rather than blocking quietly.
- Run `./formlingo agents sync` after adding a command, so the manifest and skill reference match.
