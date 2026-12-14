# Provenance

Where FormLingo's parts come from. Every file taken from a family app keeps its behaviour and its look, and is listed here with the repository, the commit, the date and the licence. Everything else in FormLingo was written for it.

## Taken from the Form family

| Part | From | Commit, date | Licence | In FormLingo |
| --- | --- | --- | --- | --- |
| App skeleton: launcher, setup scripts, engine entry, command registry, agent dock, MCP server, skill packs, check workflow | nodemode-dev/formanything `kit/template` (FormCAD's skeleton) | 492a0e7, 9 Dec 2026 | Apache-2.0 | the whole tree at 0.1.0 |
| Appearance table (30 profiles, Studio Dark default, AMOLED Black), theme applier and the inline boot script | nodemode-dev/formvfx `frontend/src/ui/themes.ts`, `frontend/index.html` (the same table as nodemode-dev/formvis 5bf447b) | cd97027, 9 Dec 2026 | Apache-2.0 | `frontend/src/ui/themes.ts`, `frontend/index.html` |
| Design tokens, z-index scale, liquid glass | nodemode-dev/formvfx `frontend/src/styles/tokens.css` | cd97027, 9 Dec 2026 | Apache-2.0 | `frontend/src/styles/tokens.css` |
| Icon set (215 glyphs), verbatim | nodemode-dev/formdeck `frontend/src/ui/icons.ts` | c63af80, 9 Dec 2026 | Apache-2.0 | `frontend/src/ui/deck-icons.ts` |
| Panel dock with groups, tabs, splitters, floating panels, maximize and named workspaces | nodemode-dev/formvfx `frontend/src/ui/dock.ts` | cd97027, 9 Dec 2026 | Apache-2.0 | `frontend/src/ui/panel-dock.ts` |
| Popup menus with FORM-MENU-OVERLAP-FIX 1.2.0 (floor, 75% cap, more-below hint, Home and End) | nodemode-dev/formvfx `frontend/src/ui/popup.ts` | cd97027, 9 Dec 2026 | Apache-2.0 | `frontend/src/ui/popup.ts` |
| Menu bar and the macOS global menu builder | nodemode-dev/formvfx `frontend/src/ui/menubar.ts`, `native-menu.ts` | cd97027, 9 Dec 2026 | Apache-2.0 | `frontend/src/ui/menubar.ts`, `native-menu.ts` (fed from one window table, `menus.ts`) |
| Dialogs, confirm and prompt | nodemode-dev/formvfx `frontend/src/ui/dialogs.ts` | cd97027, 9 Dec 2026 | Apache-2.0 | `frontend/src/ui/dialogs.ts` |
| Preferences: the section rail, floating cards, fold, scroll spy and wire connector | nodemode-dev/formvfx `frontend/src/ui/prefs.ts` (the same design as nodemode-dev/formvis `app-dialogs.ts`) | cd97027, 9 Dec 2026 | Apache-2.0 | `frontend/src/ui/prefs.ts` |
| File picker (system dialogs in the app, the in-window browser elsewhere) and its engine routes | nodemode-dev/formvfx `frontend/src/ui/file-dialog.ts`, `backend/app/routers/files.py` | cd97027, 9 Dec 2026 | Apache-2.0 | `frontend/src/ui/file-dialog.ts`, `backend/app/routers/files.py` |
| Toasts | nodemode-dev/formvfx `frontend/src/ui/toast.ts` | cd97027, 9 Dec 2026 | Apache-2.0 | `frontend/src/ui/toast.ts` |
| Shell, dock, menu, dialog, Preferences and file browser rules | nodemode-dev/formvfx `frontend/src/styles/shell.css`, `panels.css`, `dialogs.css`, `vfx.css` | cd97027, 9 Dec 2026 | Apache-2.0 | `frontend/src/styles/family.css` |
| Home page pattern: greeting, hero card with white call to action, sections | nodemode-dev/formanything `frontend/src/panes` (the layout, rewritten for FormLingo) | 492a0e7, 9 Dec 2026 | Apache-2.0 | `frontend/src/ui/home.ts`, `frontend/src/styles/formlingo.css` |
| Workspace side panel and minirail (0.13.0, in place of the tab strip) | nodemode-dev/formdeck Home side panel (`ui/home.ts`, `styles/shell.css`: the brand, items, badges, section titles and the hide handle; the look, rewritten) | d3b0167, 14 Dec 2026 | Apache-2.0 | `frontend/src/app.ts`, `frontend/src/ui/workspaces.ts`, `frontend/src/styles/formlingo.css`, `frontend/index.html` |

## Functional study (clean room)

What a language learner and a translator need was worked out from public product pages, help centres and reporting only; no app was decompiled and no text, course content, artwork or name was copied. The study and its sources are in the planning sidecar's `RESEARCH.md`, section 5.
