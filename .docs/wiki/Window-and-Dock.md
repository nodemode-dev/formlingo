# Window and Dock

The window is vanilla TypeScript built by Vite. It is a set of panels arranged into workspaces by the FormVFX dock, and it renders what the engine says without owning any logic.

| Path | What lives there |
| --- | --- |
| `frontend/src/main.ts` | Imports every panel module once |
| `frontend/src/io/` | The engine client (`api.ts`, `live.ts`) and one module per area: `translate.ts`, `voice.ts`, `learn.ts`, `tutor.ts`, `models.ts`, `quests.ts` |
| `frontend/src/ui/panel-dock.ts` | The dock: the eight workspaces' default layouts (`WORKSPACES`), saving layouts, adding panels that are new since a layout was saved |
| `frontend/src/ui/workspaces.ts` | `registerPanel`, `showWorkspace`, `showPanel` and the workspace commands |
| `frontend/src/ui/*-panel.ts`, `*-panels.ts` | The panels: translate, image, conversation, history and phrasebook, learn (path, lesson, progress, review, mistakes), make and yours, quest, talk, words, models |
| `frontend/src/ui/commands.ts`, `menus.ts`, `command-palette.ts` | The command table, the menu bar (also the macOS global menu) and the palette |
| `frontend/src/ui/titlebar.ts` | The window buttons and resize edges of FormLingo's own titlebar on Linux and Windows, and the Linux setting for the desktop's titlebar |
| `frontend/src/ui/providers-prefs.ts`, `frontend/src/dock-providers.ts` | Preferences, Providers and the dock's Providers tab |
| `frontend/src/ui/android.ts`, `frontend/src/styles/android.css`, `frontend/src/dock-termux.ts`, `frontend/src/dock-ollama.ts` | The form factor on Android, the shared files and text, the Termux agents tab and the Ollama tab (a server by its address) |
| `frontend/src/ui/dom.ts` | `el`, `q`, `patchList` and the `set*` helpers that change one property only when it differs |
| `frontend/src/ui/prefs.ts` | Preferences, with the Network section that says what is sent |
| `frontend/src/dock/` | The shared FormVFX dock module, pinned by hash in `MANIFEST.json`; edit it only through the family |
| `frontend/src/styles/tokens.css` | Every colour, space, size and layer; components use only `var(--...)` |

## Workspaces

| Workspace | Panels |
| --- | --- |
| Home | Home |
| Translate | Translate and Image; History and Phrasebook |
| Conversation | Conversation; Transcript |
| Learn | Path; Lesson, Make and Quests; Progress and Yours |
| Review | Review; Mistakes and Progress |
| Talk | Scenes; Talk |
| Words | Decks; Words |
| Models | Models |

## Contract for anything new

- **No flash, no shift, no rebuild.** Create a panel's structure once and reserve the space for everything it will show. Change single nodes with `patchList` and the `set*` helpers. Check under 4x CPU and network throttling that the layout shift stays 0.
- **Tokens only.** No raw colour and no numeric `z-index`. Icons are hand-written inline SVG in `ui/icons.ts`, with no icon library.
- **A new panel** is registered with `registerPanel` and placed in `WORKSPACES`. Saved layouts gain it automatically through `known`.
- **Every action** is also a command, so the palette, menus, shortcuts and agents reach it.
