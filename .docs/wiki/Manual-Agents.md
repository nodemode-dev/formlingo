# Manual: Agents

AI agent programs can work with FormLingo the way you do: make lessons, translate, check your progress. They reach it through its MCP server and its command catalogue. For the developer side see [[Agents-MCP-and-Skills]].

## The agent dock (desktop)

**Window > Agent Dock** (Ctrl+J, Cmd+J), or the terminal button in the top bar, opens the dock. Its tabs:

| Tab | What it is |
| --- | --- |
| Chat | A chat with Claude Code inside the dock |
| Terminal | A shell (**Window > New Terminal Tab**) |
| Claude Code, Codex, Cursor, Antigravity, Grok Build, OpenCode | Each agent program in its own tab, connected to FormLingo's tools |
| Ollama | `ollama run` with the model chosen for Ollama in Preferences > Providers |
| Providers | The language model services from Preferences > Providers, the chosen one marked, with **Send the tutor to the chosen provider** and **Open Preferences, Providers** |

The dock offers only the programs found on this computer. For one that is missing, **Install Claude Code**, **Install Codex**, **Install Cursor**, **Install Antigravity**, **Install Grok Build**, **Install OpenCode** and **Install Ollama** (in Search Commands) run the maker's install command in a new dock tab, where you see the command and its output; FormLingo opens the program when it is done. Nothing is installed unless you choose it.

## Agents from outside the app

An agent program started anywhere on the computer can use FormLingo once it is registered:

- From a source checkout: `./formlingo agents install` registers the `formlingo` MCP server with the agent programs it finds (`--dry-run` shows what it would write first).
- `./formlingo mcp` runs the server on stdio for a program that starts it itself.

## Approval

A change asked for by an outside agent waits in the window until you allow it, unless you chose to always allow that agent. You can also block outside agents altogether. Reading never waits. Agents in a dock tab act beside you in the window. A model download still needs you to accept its licence, and formai.quest still needs your consent.

## The command line

`./formlingo cli` (`formlingo.bat cli` on Windows) runs the same commands from a shell, for example `./formlingo cli translate es Where is the station?`, `./formlingo cli lesson story.docx` or `./formlingo cli quests`.

## On Android

The dock has Providers, Ollama and Termux agents. Claude Code, Codex, OpenCode and Grok Build run inside Termux; Cursor and Antigravity have no Android build. See [[Manual-Android]].

## Related

[[User-Manual]] · [[Agents-MCP-and-Skills]] · [[Privacy]]
