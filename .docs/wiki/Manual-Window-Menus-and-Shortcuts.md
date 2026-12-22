# Manual: The window, menus and shortcuts

How the FormLingo window is laid out, what every menu holds, and the keys that reach each command. In the app, **Help > Keyboard Shortcuts** (Ctrl+/) lists them too.

## Workspaces

The side bar switches between eight workspaces. Ctrl (Cmd on a Mac) with a number opens each one.

| Workspace | Key | Panels |
| --- | --- | --- |
| Home | Ctrl+1 | Your languages, Today (daily goal, streak, due for review, today's quests), recent translations |
| Translate | Ctrl+2 | Translate and Image, with History and Phrasebook at the right |
| Conversation | Ctrl+3 | Conversation, with Transcript at the right |
| Learn | Ctrl+4 | Path at the left; Lesson, Make and Quests in the middle; Progress and Yours at the right |
| Review | Ctrl+5 | Review, with Mistakes and Progress at the right |
| Talk | Ctrl+6 | Scenes at the left, Talk in the middle |
| Words | Ctrl+7 | Decks at the left, Words in the middle |
| Models | Ctrl+8 | Models |

Drag the side bar's edge to make it wider or narrower (double-click it for the first width); the arrow on the edge folds it to icons. Panels can be dragged and resized. **View > Maximize Panel** (Ctrl+Shift+M) gives one panel the whole workspace. **Window > Reset This Workspace** and **Reset All Workspaces** put the layouts back.

## Menus

| Menu | Items |
| --- | --- |
| File | Open... (Ctrl+O), Home, Preferences... (Ctrl+,) |
| Edit | Undo (Ctrl+Z), Redo (Ctrl+Shift+Z), Search Commands (Ctrl+K) |
| View | Switch Light and Dark, Zoom In (Ctrl+=), Zoom Out (Ctrl+-), Actual Size (Ctrl+0), Maximize Panel (Ctrl+Shift+M) |
| Learn | Continue Learning (Ctrl+L), Start Review (Ctrl+Shift+V), Study the Phrasebook, Make a Lesson..., formai.quest..., then the Learn, Review, Talk and Words workspaces |
| Translate | Translate, Translate a Document... (Ctrl+Shift+O), Read an Image..., Swap Languages (Ctrl+Shift+S), Copy Translation, Save to Phrasebook (Ctrl+Shift+P), Make a Lesson from This Text, then Conversation, Person A Speaks (Ctrl+Shift+1), Person B Speaks (Ctrl+Shift+2), Stop Speaking (Ctrl+.) |
| Window | The eight workspaces, Reset This Workspace, Reset All Workspaces, Agent Dock, New Terminal Tab, Show Agent Dock Tour Again |
| Help | Keyboard Shortcuts (Ctrl+/), Search Commands, About FormLingo |

On Linux and Windows, Alt goes to the menu bar, Alt with a menu's first letter opens it, and F10 opens File. In a menu, the arrow keys move, Home and End go to the first and last row, typed letters jump to a row, and Escape closes it.

On a Mac, Ctrl in these keys is Cmd. Undo and Redo reach changes to your learning data that the engine can undo; some actions, such as clearing History, say that they cannot be undone.

Talk adds **Chat With the Tutor** (Ctrl+Shift+T), and Preferences adds **What FormLingo Sends...**; both are in Search Commands.

Known gap: the File menu's list also names an Import item (`file.import`), but no command of that name exists in this version, so the menu leaves it out. Use **File > Open...** or drop the file.

## Search Commands

**Edit > Search Commands** (Ctrl+K) lists every command of the window and of the engine with its shortcut. Type part of a name and press Enter. Engine commands that need values open a small form first.

## Opening files

**File > Open...** (Ctrl+O), or drop files on the window. FormLingo sends each file where it belongs:

- `.txt`, `.md`, `.docx` and `.pdf` documents to Translate (the translation is saved beside the original);
- recordings (`.wav`, `.mp3`, `.m4a`, `.ogg`, `.opus`, `.flac`, `.webm`) to Translate, to be heard and translated;
- pictures (`.png`, `.jpg`, `.webp`) to Image;
- subtitles (`.srt`, `.vtt`) and saved web pages to Make, and any lesson material dropped while Make is showing;
- a course or lesson pack (`.json` or `.flpack`) onto your Learn path.

All of these, whether dropped, opened or made in the app, are read by the engine on this computer.

## Themes and size

**View > Switch Light and Dark**, or the theme button in the top bar. Preferences > Interface has the Theme swatches, the Accent and its Strength, and the Interface Size (presets and a Custom size from 50% to 200%).

## The desktop app

The desktop app (macOS, Windows, Linux) is the same window with the engine inside it:

- Open and save use your system's file dialogs; in a browser FormLingo shows its own file browser.
- On Linux and Windows FormLingo's top bar is the window's titlebar, with minimise, maximise and close at the right. On Linux, Preferences > General > Use the desktop's titlebar gives the window your desktop's frame instead (kept for the next start). On macOS the menus are in the system menu bar.
- A Linux AppImage can add itself to the applications menu (Preferences > General > Add to the applications menu (AppImage)).

Run from source, the window is at http://localhost:5430; see [[Getting-Started]].

## Related

[[User-Manual]] · [[Window-and-Dock]] · [[Manual-Models-and-Preferences]]
