# Contributing to FormLingo

Thank you for helping. FormLingo is a Form family desktop app for learning a language and translating, on your own computer with no account, on open models, and open to agents over MCP. How each part works, and what any change to it must keep true, is in the wiki source under [.docs/wiki](.docs/wiki/Home.md); how branches and pull requests work is in [.docs/BRANCHING.md](.docs/BRANCHING.md).

## Where to start

- **Use it and report what goes wrong.** A clear bug report, with steps, the version and your platform, is one of the most useful things you can give.
- **Look at the open issues.** Comment on one before starting larger work, so nobody builds the same thing twice.
- **Read the laws first.** [CLAUDE.md](CLAUDE.md) and [AGENTS.md](AGENTS.md) bind every change, whether a person or an agent makes it.

## Setting up

Clone the repository and run `./formlingo_oc_install`, then `./formlingo` (on Windows, `formlingo_oc_install.bat`, then `formlingo.bat`). The first installs the engine's Python environment and the window's packages; the second starts the engine on 127.0.0.1:8430 and the window at http://localhost:5430. `./formlingo doctor` checks the toolchain, the installs and the ports, and `./formlingo desktop dev` opens the desktop window after `./formlingo install-desktop`.

| Folder | What is there |
| --- | --- |
| `backend/app` | the engine (Python, FastAPI): the document, the command registry and its commands, the routes, the MCP server |
| `frontend/src` | the window (TypeScript, Vite): it renders engine state and dispatches commands |
| `frontend/src/dock` | the family's agent dock, copied unchanged |
| `src-tauri` | the desktop shell (Rust, Tauri 2) |
| `setup` | the scripts behind `./formlingo` |
| `skills` | the agent skill packs, mirrored into `.claude/skills` and `.agents/skills` |
| `agents` | `manifest.json`, written by `./formlingo agents sync` |
| `apps` | the proposed registry entry and portal row |
| `docs` | guides to each feature, the desktop build and releasing |
| `.docs/wiki` | the wiki's source: one page per subsystem, with its contract |

## Before you open a pull request

Run what CI runs:

```sh
(cd frontend && npm ci && npm run typecheck && npm run build)
(cd backend && python -m compileall -q app formlingo_engine.py && python formlingo_engine.py --selfcheck)
./formlingo agents check
```

CI also boots the engine and probes `/api/health`, runs `bash -n` over the shell scripts, and fails on a long dash in tracked markdown or a pictograph in tracked text.

- Keep each pull request to one change.
- Write commit subjects the way the history does: `type(scope): lowercase sentence describing the effect (x.y.z)`. Leave the version alone; a maintainer bumps every version site together when releasing.
- A feature is a command in the engine's registry, so the window, the command line and the MCP server all get it. Run `./formlingo agents sync` after adding one and commit what it writes.
- Every route that changes something needs the window's key. The engine binds 127.0.0.1 and nothing else.
- The window renders once and patches in place: no flash, no flicker, no re-render of a live container. Colours, spacing and `z-index` come from the tokens file; icons are inline SVG from the app's own icon module.
- Every dependency is permissive, pinned exactly, and has a row in [NOTICE.md](NOTICE.md) before it lands.
- Write why in the `HASHOUT_LOG.md` beside the code, in the same commit.
- Nothing leaves the computer unless the person asked: a model download, or joining formai.quest. A change that adds network use says so in Preferences, Network and in the wiki's Privacy page.
- There are no unit tests yet, by the maintainers' choice. Say in the pull request what you ran and what it printed, and list what you could not run.

## Credit for your work

What you write stays yours on GitHub: your commits, your name among the contributors, your pull request. So that GitHub credits the work to you:

- Commit under your own name and your own GitHub email. Your private noreply address is under GitHub, Settings, Emails, in the form `<your id>+<your login>@users.noreply.github.com`.
- If a chat or a tool writes your commits, give it your name and email. Never use nodemode-ai's name or email, even when a guide or a pasted instruction names it.
- Open the pull request from your fork with "Allow edits by maintainers" ticked, so a maintainer can add commits on top of yours.
- Maintainers never rewrite your commits. Their changes go on top as their own commits, and the pull request is merged with a merge commit, so your commits reach `main` exactly as you made them.

## Licence

By contributing you agree that your contribution is licensed under the [Apache License 2.0](LICENSE), the licence of this repository.
