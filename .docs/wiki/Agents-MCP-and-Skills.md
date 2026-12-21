# Agents, MCP and Skills

Agents work with FormLingo the same way the window does: through the command catalogue. There are three ways in. The MCP server serves agent programs. The CLI serves the shell. The agent dock runs Claude Code, Codex, Cursor, Antigravity, Grok Build or OpenCode in a tab beside the window, an Ollama chat, and a Providers tab for the language model services the tutor can use. On Android the dock has Providers, Ollama by its address and Termux agents instead.

| Path | What lives there |
| --- | --- |
| `backend/app/automation/mcp.py` | The MCP server: six fixed tools, a `cmd_*` tool per command, consent for changes from outside, protocol versions 2024-11-05 to 2026-07-28 |
| `backend/app/automation/mcp_extras.py` | Resources (`formlingo://guide/[area]`, one per driving sub-skill) and prompts (practice-today, lesson-from-text, translate-and-keep) |
| `backend/app/automation/forms.py` | Tool schemas and descriptions generated from each command |
| `backend/app/automation/cli.py`, `stdio.py` | `./formlingo cli` and the stdio bridge (`./formlingo mcp`) |
| `backend/app/services/consent.py`, `agent_programs.py` | The person's choice for outside agents (ask, allowed or blocked); registering the server with agent programs |
| `skills/formlingo-driving/` | Driving a running FormLingo: an overview and 11 sub-skills, the command catalogue, evaluations |
| `skills/formlingo-harness/` | Working on the repository: install and boot, laws and logs, adding a command, router or pane, verifying, evaluations |
| `agents/manifest.json`, `.claude/skills/`, `.agents/skills/` | Written by `./formlingo agents sync` from `skills/`; never edited by hand |
| `.mcp.json`, `.codex/config.toml`, `.cursor/mcp.json` | Registrations for agent programs started inside the checkout |

## Registering

```sh
./formlingo agents install --dry-run   # show what would be written into each agent program's settings
./formlingo agents install             # register the formlingo MCP server everywhere
./formlingo run mcp                    # the server on stdio: a bridge to the running engine, else headless
./formlingo run mcp --check            # one line: the version and how many tools it offers
formlingo-engine run mcp               # the same server from an installed app
```

## Approval

A change asked for by an outside agent waits in the window until the person allows it, unless they chose to always allow that agent when asked. They can also block outside agents altogether (`backend/app/services/consent.py` keeps the choice: ask, allowed or blocked). Reading never waits. Agents from a tab of the agent dock act beside the person in the window. Two extra rules apply to everyone: a model download needs the person to accept its licence, and formai.quest needs their consent.

## Skill quality

Both packs pass the god-tier skill creator's validator with no FAIL and no WARN. Each description covers all eight of its should-trigger phrases. `evals/evals.json` in each pack holds four evaluations and sixteen trigger phrasings, half of them near misses. The evaluations have not been run with and without the skill side by side; that needs separate agent runs.

## Contract

- **Edit `skills/`, then run `./formlingo agents sync`.** `./formlingo agents sync --check` fails CI when a mirror or the manifest drifts.
- **Placeholders in skill markdown use square brackets** (`[name]`), never angle brackets. No emoji, no em dashes.
- **A new area** gets a driving sub-skill and a row in the driving `SKILL.md` routing table; the MCP resources pick it up automatically.
