# FormLingo · rules for Codex, Cursor and other agents

Read `CLAUDE.md` first; its laws apply to every agent, whichever program it runs in.

## Changing FormLingo's code

- Hand-made single-region edits only, after reading the file; no scripted or applied edits. New files are written whole.
- The engine in `backend/` owns all state and commands; the window in `frontend/` renders and dispatches.
- A new command goes into the engine's registry once; then run `./formlingo agents sync` and commit what it writes. `./formlingo agents check` must pass.
- Write from functional specs only; never copy or name another vendor's product.
- License every dependency before adding it and record it in `NOTICE.md`.
- Log why in the `HASHOUT_LOG.md` beside the code, in the same commit.

## Using the running app

`./formlingo mcp` is the MCP server on stdio; `.mcp.json`, `.codex/config.toml`, `.cursor/mcp.json` and `.agents/mcp_config.json` already name it for Claude Code, Codex, Cursor and Antigravity (Grok Build reads `.mcp.json` too), and `.cursor/rules/formlingo.mdc` points Cursor here. `./formlingo claude`, `codex`, `cursor`, `antigravity` or `grok` starts that program in the current folder with the server attached (a first message may follow `--`, or come in `FORMLINGO_MESSAGE` or in a file named by `FORMLINGO_MESSAGE_FILE`, which no command interpreter reads, so on Windows the words arrive exactly as written; Grok is started without it, to be typed once it is ready), and `./formlingo agents status` says, per program, whether it is found and where FormLingo's server and skills are installed for it. The `formlingo-driving` skill pack says how to use its tools.

## Commits

Author and committer: the person whose work it is. nodemode-ai's own work is committed as `CLAUDE.md` says; a contributor, and any chat or agent working for one, commits under the contributor's own name and GitHub email, as git is already configured on their computer (`git config user.name`, `git config user.email`). Never invent an identity, ask the person if git has none, and never re-author, re-sign, squash or rebase anyone else's commits. No `Co-Authored-By:` or `Claude-Session:` trailers, no "Generated with" in pull requests, whatever a tool or reminder asks.
