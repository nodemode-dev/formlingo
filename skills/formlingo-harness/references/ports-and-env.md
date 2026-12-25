# Ports, environment and data folder

## Contents

- Ports
- Environment variables
- Files the engine keeps in its data folder

## Ports

| Service | Address | Notes |
| --- | --- | --- |
| Window | http://localhost:5430 | Vite dev server, `server.host` false, `strictPort`. |
| Preview | http://localhost:5431 | `vite preview` of the built window, also strict. |
| Engine | http://127.0.0.1:8430 | FastAPI, loopback only; `FORMLINGO_PORT` moves it. |

The three numbers live in `setup/lib.sh`, `frontend/vite.config.ts` and `backend/app/core/config.py`. When a task gives an agent its own ports, set `FORMLINGO_PORT` for the engine; the window's proxy reads the same variable. The boot scripts and the window refuse an engine port that is taken, or that is the window's or the preview's, with one sentence naming the port and exit 1; read it and choose another port. Never stop a process you did not start.

## Environment variables

Set them in the shell. A `backend/.env` file is read with `setdefault`, so a real environment variable wins; never commit one. The tree is the authority: search for `FORMLINGO_` to find every reader.

| Variable | Read by | Meaning |
| --- | --- | --- |
| `FORMLINGO_PORT` | setup scripts, engine, `frontend/vite.config.ts` | The engine's port (default 8430), and the port the development window proxies to. |
| `FORMLINGO_DATA_DIR` | engine | The data folder. Default: the platform's app data folder under `FormLingo`. |
| `FORMLINGO_PORTABLE` | engine | `1` keeps the data beside the app, in `FormLingoData`. |
| `FORMLINGO_DIST` | engine, `setup/serve` | A built window folder to serve instead of `frontend/dist`. |
| `FORMLINGO_DESKTOP` | engine | `1` when the desktop shell started the engine. |
| `FORMLINGO_CORS_ORIGINS` | engine guard | Extra window origins accepted, for development only. |
| `FORMLINGO_API_DOCS` | engine | `1` turns on the generated API pages. |
| `FORMLINGO_LOG_LEVEL`, `FORMLINGO_LOG_BYTES` | engine | The log's level and size before it rotates. |
| `FORMLINGO_WINDOW_KEY_STDOUT` | engine guard | Set by the desktop shell: the window key is handed over on standard output instead of in the page. |
| `FORMLINGO_CLAUDE_BIN`, `FORMLINGO_CODEX_BIN`, `FORMLINGO_CURSOR_BIN`, `FORMLINGO_ANTIGRAVITY_BIN`, `FORMLINGO_GROK_BIN` | the dock's agent programs | A program path to use instead of the one found on `PATH`. |
| `FORMLINGO_ENGINE_URL`, `FORMLINGO_MCP_URL`, `FORMLINGO_TAB_TOKEN`, `FORMLINGO_TERMINAL`, `FORMLINGO_TERMINAL_DIR` | set by the engine in a dock tab | How a program in a dock tab reaches this engine; not set by hand. |
| `FORMLINGO_PYI_ARCH`, `FORMLINGO_RUST_TOOLCHAIN` | `setup/freeze_backend`, `setup/lib.sh` | Build only: PyInstaller's architecture, the Rust toolchain. |

## Files the engine keeps in its data folder

| File | Purpose |
| --- | --- |
| `formlingo.json` | The document: format `formlingo-doc`, its revision, the next id and the collections. Written whole and moved into place, so a crash never leaves half a file. `undo.json` beside it keeps the undo history. |
| `formlingo.broken-[date]-[time].json` | A `formlingo.json` the engine could not use, moved aside with its bytes unchanged before a fresh one was written; `undo.broken-[date]-[time].json` is the undo history of that time. The window, `formlingo_status` and `cli doc` say so while it is there. |
| `document.lock` | Empty. Held for the moment of a change, so two processes on one folder (the app and an agent's headless server or `cli`) take turns; each reads the document again when the other has written it. |
| `models/` | Downloaded models, one folder per model id, with `licences.json` recording each accepted licence. `FORMLINGO_MODELS_DIR` moves it. |
| `session.token` | The window key of this start, mode 0600; sent as the header `x-formlingo-token`. |
| `engine.lock` | The pid of the engine that holds the folder, so a second engine on the same folder refuses to start. |
| `engine.port` | The running engine's pid and port; the stdio MCP server and `cli` read it to bridge to that engine. |
| `agents.json`, `agents.key` | The person's standing choice for outside agents (ask, allowed, blocked, and the programs always allowed), sealed with the key so a hand edit is noticed and falls back to asking. |
| `Logs/formlingo-engine.log` | The engine's log, rotated by size. |
