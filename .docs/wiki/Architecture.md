# Architecture

FormLingo has three layers, and the engine does the work. The window renders the engine's state and dispatches commands to it. The desktop shell starts the engine and shows the window. Agents reach the same engine through MCP and the command line.

```
window (TypeScript, Vite, :5360)  ── HTTP + websocket, window key ──▶  engine (Python, FastAPI, 127.0.0.1:8360)
desktop shell (Tauri 2) ── starts ──▶ frozen engine        agents ── MCP (stdio or /mcp) and CLI ──▶ engine
```

| Layer | Source | What lives there |
| --- | --- | --- |
| Engine entry | `backend/formlingo_engine.py`, `backend/app/main.py` | Boot, the selfcheck, the CLI dispatcher, router mounting |
| Engine core | `backend/app/core/` | Configuration, ports and data folder (`config.py`), the loopback and window-key guard (`guard.py`) |
| Document | `backend/app/doc/` | The collections, undo and redo, records, live events |
| Commands | `backend/app/cmd/` | The registry and runner; one module per area under `commands/` |
| Features | `backend/app/translate/`, `speech/`, `learn/`, `tutor/`, `vision/`, `quests/`, `models/` | The work behind each area |
| Automation | `backend/app/automation/` | MCP server, its resources and prompts, CLI, generated tool forms |
| Window | `frontend/src/` | `io/` talks to the engine, `ui/` is the panels, `dock/` is the shared FormVFX dock, `styles/` the tokens and sheets |
| Shell | `src-tauri/` | Engine discovery and launch (`src/packaged.rs`), window state, macOS traffic lights, the Windows job object that ends the engine with the app; the native menu is built from the window (`frontend/src/ui/native-menu.ts`) |

## The one rule

There is one command catalogue. Every feature is a `@command` in `backend/app/cmd/commands/`, and that one registration drives five front doors:

- the window's command palette and menus;
- its keyboard shortcuts;
- the MCP tools (a `cmd_*` tool per command);
- the CLI (`./formlingo cli run NAME`);
- the skill packs' command reference, written by `./formlingo agents sync`.

A feature added any other way is invisible to at least one of them.

## The document and records

The engine keeps one document: phrasebook, history, decks, words, courses, progress, lessons and settings, plus a revision number. Edits such as saving a phrase are undo steps. Translations, lesson results, progress and words are recorded instead (`RECORDED` in `backend/app/doc/document.py`), and undo leaves them alone: taking back a phrase should never take back a lesson. Model files, your own courses and the Quests state live in the data folder outside the document altogether.

Every change raises the revision and is broadcast on the live websocket. The window patches only the nodes that changed: it never rebuilds a panel, and nothing on screen flashes or shifts.

## Contract for anything new

- New work is a command, a router or a pane, in that order of preference; the harness skill (`skills/formlingo-harness`) shows each.
- No network unless the person asked for it (a model download, or joining formai.quest), and say so in Preferences, Network.
- Every dependency gets a row in `NOTICE.md` with its licence before it lands. Nothing GPL is shipped.
- Decisions go in `backend/HASHOUT_LOG.md` or `frontend/HASHOUT_LOG.md` in the same commit.
