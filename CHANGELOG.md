# Changelog

Every release of FormLingo, newest first. Each section is the release notes formcompiler publishes: what changed for the person using the app, then what changed for developers.

## 0.2.0

The window now looks and works like the rest of the Form family.

For the person using it:

- Home: a greeting, the six first courses, Start Learning, Translate and Conversation, today's goal, streak and reviews, and your recent translations.
- Eight workspaces in tabs under the title bar (Home, Translate, Conversation, Learn, Review, Talk, Words, Models), each a layout of panels you can move, tab together, float, resize and maximize; FormLingo remembers each layout, and Window resets one or all. Ctrl or Cmd with 1 to 8 switches between them.
- Workspaces whose feature is still to come say what it will do, what it needs and the version that brings it.
- Thirty appearances from FormVis, Studio Dark by default, with AMOLED Black and nine light ones, an accent colour and its strength, in Preferences. The sun and moon button switches between your dark and your light one.
- Preferences opens with its sections on a floating rail joined to the page by a line, as in FormVis and FormVFX.
- Menus sit under the menu bar, never over it, take at most three quarters of the window, and show a small pill while more items are below. On a Mac, the menus are in the menu bar at the top of the screen.
- Help has Keyboard Shortcuts (Ctrl or Cmd with /) and About.
- File, Open uses your system's Open dialog in the app, and a built-in file browser in a browser; dropping a file on the window says where it will open.

For developers:

- The look and layout are taken from the family, not redrawn: FormVFX's dock, menus, dialogs, Preferences, file picker and tokens, FormVis's appearance table, FormDeck's icons, FormAnything's home page pattern. `spec/PROVENANCE.md` lists each with its commit.
- One menu table (`frontend/src/ui/menus.ts`) feeds the in-window menu bar and the macOS menu.
- `GET /api/fs/roots` and `GET /api/fs/list` serve the built-in file browser; the desktop app may open the system Open and Save dialogs and build the macOS menu, and nothing wider.

## 0.1.0

The first version.

For the person using it:

- A desktop window that keeps a list of notes: add a note, remove one, clear the list. The engine on your computer holds the notes; the window shows them.
- An agent dock in the window, and an MCP server, so an agent program can read and change the same list.
- Nothing is sent over the network.

For developers:

- `./formlingo` boots the engine on 127.0.0.1:8360 and the window on http://localhost:5360; `install`, `install-desktop`, `desktop dev`, `desktop build`, `doctor`, `mcp`, `cli`, `agents`, `build`, `serve`, `freeze`, `clean` and `version` work on macOS, Linux and Windows (`formlingo.bat`).
- One command catalogue in the engine feeds the MCP tools, the command line and the driving skill pack's reference; `./formlingo agents sync` writes `agents/manifest.json` and the mirrors, and `agents check` fails on drift.
- `ci.yml` type-checks and builds the window, compiles, self-checks and probes the engine, checks the scripts and runs `agents check`.
- `apps/formlingo.json` and `apps/products-row.json` propose the registry entry and the portal row.
