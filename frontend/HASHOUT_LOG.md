# FormLingo window · HASHOUT log

Why the window is the way it is. Newest entry first.

## Vite 8.3.8 · 0.17.1 (package.json, package-lock.json)

GHSA-p4f5-76q4-ffq7 (critical, Vite 8.3.0 to 8.3.6) lets a development server that is open to the network run foreign code. This one never is (`server.host` is false), and Vite does not ship in the app, so nobody was at risk. Pinned exactly; the lock file is npm's own and moves nothing but Vite.

## The microphone closes when its exercise or Talk is left · 0.17.1 (src/io/voice.ts, src/ui/lesson-player.ts, src/ui/talk-panels.ts)

Only a second press released the microphone, so Skip, Continue or another workspace left it recording until the window closed, and the two minute limit did nothing where no `onLimit` was set. `Recorder.release()` lets go of it and drops what was recorded; the player calls it on every new exercise, on Check and Skip, again when their answer is there (the microphone can be pressed while it is on its way, and does nothing afterwards), and when its panel is hidden, and Talk when it is hidden and whenever its microphone is locked (a new scene, a typed message). At two minutes both now do what a press does, as Translate and Conversation already did, and a recorder without a handler releases itself.

The system's question for the microphone can stay open for a while. A release during that time is remembered (`turn`), so the microphone is closed again as soon as it opens, and a second press joins the first request instead of opening a second stream that nothing could close. `stop()` is unchanged: it returns the sound.

## Preferences, Network names Ollama's address · 0.17.1 (src/ui/prefs.ts)

Since 0.15.0 Ollama's address is a setting and may be another computer's, but the section spoke only of the chosen provider, and the wiki still said Ollama is this computer. Both now say where the tutor's words go.

## A reply is shown for commands that answer, not only for those that read · 0.17.1 (src/io/catalogue.ts, src/ui/run.ts)

The catalogue no longer calls Check Answer and Export Phrasebook read-only, since they write. `answers` keeps their reply on screen when they are run from the palette.

## A data file kept aside is said in a dialog · 0.17.1 (src/ui/kept-file.ts, src/ui/doc-store.ts, src/ui/status.ts, src/io/api.ts, src/styles/dialogs.css)

The engine sends a `notice` with the document while a data file it could not use lies in the data folder. A toast would be gone before it is read, and this is about lost work, so it is a dialog. Closing it keeps the sentence in `formlingo.keptFileSeen`; the same file is not said twice, a new one is. When the engine refuses because the file cannot be read, the status bar shows the engine's own sentence instead of "it may still be starting".

## A silent link to the engine is found and replaced · 0.17.0 (src/io/live.ts, src/io/api.ts, src/io/learn.ts, src/io/translate.ts, src/ui/doc-store.ts, src/ui/translate-panel.ts, src/ui/status.ts)

After a while in the background a socket can look open and carry nothing. The window asks every 20 seconds while visible, and at once on return; 3 seconds without an answer replaces the socket. `onReopen` lets listeners read again what they missed. The window's own command answers with a revision, which loads the change if no message has shown it within 150 ms. "Connecting to the engine" waits 0.8 seconds, so a replacement does not flash.

Checked with a relay that goes silent, at 1280x800 and 412x915: a missed change showed 3.1 s after `form-resume`, 13.5 s when left alone; before, never. A real freeze on a device and the desktop shell were not run.

## On Android a file is saved with Android's own sheet · 0.17.0 (src/ui/save-file.ts, src/ui/file-dialog.ts, src/ui/android.ts, src/ui/history-panels.ts, src/ui/conversation-panel.ts, src/ui/make-panel.ts, src/ui/translate-panel.ts, src/io/catalogue.ts)

The built-in file dialog listed the app's private folders, where no other app can reach a file. `saveOut` asks the engine for a place in the outbox, lets the command write there and hands the file to the shell's `save`. The notice waits for the answer, however long the sheet is open, and uses the name it gives; closing the sheet says nothing. Phrasebook, transcript and lesson pack use it. `offerFile` does the same for a translated document and, after a cancel, keeps a Save button in the notice. Opening a file uses Android's chooser.

Engine commands that need a typed path are left out of the menus and Search on Android; the panels' buttons remain.

Checked with a stand-in shell at 1280x800 and 412x915: one save each, right name and contents. The real shell was not run.

## Fields keep the keyboard, and fingers reach every control · 0.17.0 (src/ui/typing.ts, src/ui/dropdown.ts, src/ui/popup.ts, src/ui/menubar.ts, src/ui/panel-dock.ts, src/ui/android.ts, src/styles/android.css, src/styles/tokens.css)

Android's keyboard changes only the window's height, and every list and menu closed on a resize, so the language list went away when its search field was tapped. `heightOnly()` tells the two apart: lists and menus are fitted again, `data-keyboard` gives the room to the part being typed in, and the field is scrolled into view. A change of width still closes them, and so does any resize on a desktop.

Buttons and fields are at least 36 px and panel edges 22 px wide to a finger (`--touch-reach`). On a phone `oneColumn` makes every panel a tab of the centre; Path, History, Phrasebook, Progress, Decks and Scenes could not be reached there before.

Checked at 1280x800, 800x1280, 412x915 and 915x412 in the current Chrome and Chrome 113, not on a device.

## Right-click never opens the browser's menu · 0.16.1 (src/ui/browser-menu.ts, src/main.ts, public/splash.html)

The window is a web page, so a right-click opened the browser's menu (Back, Refresh, Save as, Print). `browser-menu.ts` is the family's file, the same bytes in every app: one listener on `document`, in the bubble phase. The splash has no module and carries its own line.

The menu stays only where text is typed. `closest("input")` alone would also keep it on sliders, checkboxes and colour swatches, so the module lists the input types that take no text. The terminal is kept because xterm moves its text box under the pointer, so the menu there is Cut, Copy, Paste. Android is skipped: there a long press selects text and no browser menu exists.

## The menu bar takes the keyboard, and lists are the window's own · 0.16.0 (src/ui/menu-keys.ts, src/ui/menubar.ts, src/ui/popup.ts, src/ui/dropdown.ts, src/styles/dropdown.css, src/styles/family.css, src/app.ts)

`menu-keys.ts` is FormVis's keyboard for the bar: Alt alone, Alt with a letter, F10, arrows, Home, End, typed letters, Tab and Escape, with the focus going back where it was. The popups gained what it needs (`items`, `deepest`, `enter`, `leave`); a bar menu opened with the mouse no longer takes the focus from the text you were in, and a right-click menu gives it back. Every row has the tick column, so labels line up in every menu. Scrolling a menu closes its submenu, resizing the window closes every menu. On a narrow window the bar scrolls sideways and an opened menu's button is brought into view.

`dropdown.ts` shows every `select` as the window's own list, those added later too, with a search field above 15 options (the languages). The `select` stays in the page and stays the truth, so no caller changed: a choice sets its value and fires `change`, and an observer follows options, `disabled` and `hidden` set in code. `data-native` opts a select out.

## The side panel's width, the Agents row and the gear · 0.16.0 (src/ui/side-seam.ts, src/ui/workspaces.ts, src/ui/topbar.ts, src/styles/formlingo.css, index.html)

The panel is beside every workspace, so it folds to icons as before instead of hiding, and now has FormDeck's seam: 180 to 420 px, folding below 120, double click or Enter for 232, arrows, Home and End. The width is `--side-w` on the root, set by the first script of index.html from `formlingo.sideWidth`, so the first frame has it. Agents is the last group, as in the family's Home. Preferences is the last button of the top bar, after the dock's.

## Preferences moves, its rail takes keys, and Agents is a section · 0.16.0 (src/ui/prefs-frame.ts, src/ui/prefs.ts, src/ui/agents-prefs.ts, src/ui/providers-prefs.ts, src/styles/family.css)

The two panels and their wire were there. Added: dragging by the head (`formlingo.dialogSpots`, always reachable), one tab stop on the rail with Up, Down, Home and End, Tab kept inside, and below 900 px the icon rail. Reopening shows the section the rail marks; before, the page was back at the top while the rail marked the last one. The new section Agents holds the dock, its tour and the outside agents. The line about keys said they are sealed in a file; they go to the keychain first, and it says so.

## The agent dock's tour shows once · 0.16.0 (src/dock-tour.ts, src/dock-adapter.ts)

The shared dock keeps its "seen" in the page's storage, and closing the dock during the tour did not set it. The dock module is locked by its manifest, so `dock-tour.ts` closes both gaps from outside: `firstRun` answers from the engine's mark, and an observer on the tour's own node sets the mark whenever a tour ends (Done, Skip, Esc, the dock closed on it). An older window's own "seen" is carried over. Until the mark has been read the tour does not start. "Show Agent Dock Tour Again" clears both, and so does Reset All Preferences.

## The splash shows the owl · 0.16.0 (public/splash.html)

It still drew the template's letter F. It has the mark, FormVis's colours and font list, no font file, and a bar in the mark's colours. The time is still 2.6 seconds, in the page and in the shell.

## The Android dock reaches Ollama by its address · 0.15.0 (src/dock-ollama.ts, src/dock-adapter.ts, src/styles/android.css)

formcel and formfabric give their Android dock an Ollama tab, and FormLingo's had only Providers and Termux agents, so Ollama on Android meant finding the Ollama row in Preferences. The tab (Android only, registered with `addDockTab` before the Termux tab) shows the Ollama provider's address and model. Load Models saves the address with `providers.set` and asks `/api/providers/models/ollama`, so the server answering is the check; choosing a model saves it with `use: true`, making Ollama the chosen provider, and Send the tutor to Ollama sets `tutor` to `provider:ollama`. It paints with `patchList` and `setValue` and repaints only on a settings change, and the address field is left alone while it has focus.

## Scenes names the provider when the tutor runs with one · 0.15.0 (src/ui/talk-panels.ts)

The line under the scenes said where the tutor runs from this computer's and Ollama's state alone, and ignored the `tutor` setting. It now says "The tutor runs with [provider] ([model])" when the setting is `provider` or `provider:ID`, or when it is `auto` and only the chosen provider is ready, and the provider's own sentence when it is chosen but not ready; otherwise it says what it said, and the last fallback adds that a provider can be chosen in Preferences, Providers.

## The window on Android: form factors, the whole menu row, shared files and the Termux tab · 0.15.0 (index.html, src/ui/android.ts, src/styles/android.css, src/styles/tokens.css, src/dock-termux.ts, src/dock-adapter.ts, src/main.ts)

The Android app sets `window.__FORM_PLATFORM__` (`os`, `form`, `keyboard`) before any script of the page, and the boot script in `index.html` turns it into `data-platform="android"` and `data-form` on the root before the first paint, so no layout switches after load; `ui/android.ts` updates the attribute in place when the app fires `form-platform`. Desktop form (a window at least 1024 dp wide with a mouse) is the desktop layout. Tablet and phone take the touch tokens (`--touch-*`, 36 to 52 px) in place of the control sizes, so every control grows from the same variables and nothing else is restyled. Phone keeps the side panel as its icon rail (the boot script already folds it under 900 px), drops the mark's name and keeps only the dock and Preferences among the top bar's buttons; undo, redo, search and the theme switch stay in the menus.

The menu row (contract C4, revised): on Android the full row of top-level menus shows on every form factor, with or without a keyboard; the title column is dropped and the row scrolls sideways inside its column when it does not fit. There is no titlebar class on Android, as there is no Tauri there.

Shared and opened files: the app copies them into the engine's Inbox and calls `__formlingoOpen(path)`, which goes through `openPaths`, the same path as a dropped file, so every opener (Translate, Make, Images) decides as on the desktop; an empty path means the copy failed and a toast says what FormLingo opens. Shared text calls `__formlingoShare`, which opens Translate with it.

The dock on Android offers no built-in kinds (there is no shell, no claude program and no terminal library), so it opens on its app tabs: Providers, and Termux agents, which asks the app's bridge (`FormlingoAndroid`) which agents Termux has and lists only those, each with a Start button, or shows the two setup steps. Rows and steps are patched by key. New Terminal Tab and the Install commands are disabled on Android, so no menu item there does nothing.

## The top bar is the titlebar on Linux and Windows; macOS never draws menus in the window · 0.15.0 (index.html, src/app.ts, src/ui/titlebar.ts, src/ui/prefs.ts, src/ui/native-menu.ts, src/styles/formlingo.css, src/styles/tokens.css)

FormLingo's top bar was already one row with the mark, the menus, the centred title and the tools, under the system's frame. With the frame gone on Linux and Windows (contract C4) it is the titlebar: it gains minimise, maximise or restore and close at the far right (`.fl-caption`), the whole bar is a deep drag region (double-click maximises, as Tauri's drag region does), and eight thin grips (`.fl-edges`) start a resize from each side and corner. The boot script in `index.html` sets `has-own-titlebar` or `has-desktop-titlebar` from what the shell told the page, before the first paint; on a Mac it sets neither, so a Mac window never has caption buttons or edges, not even for a frame. The caption and edges exist in the shell markup from the start and are shown by those classes only.

Linux: General, Use the desktop's titlebar. On, the desktop draws the frame and FormLingo's bar, with its menus, is the row under it; the choice is kept by the shell and applied when the window is built.

macOS: a native menu bar that fails to build used to take `has-native-menus` away, which drew the menus inside the window. The rule is that a Mac window never has them, so the failure is logged and the class stays.

## The dock offers OpenCode, Ollama and Providers, and Grok is Grok Build · 0.15.0 (src/dock-adapter.ts, src/dock-providers.ts, src/io/terminal-api.ts, src/styles/dock-tokens.css)

`src/dock/` is the family's module, held to its `MANIFEST.json` hashes, so nothing in it changes. OpenCode and Ollama are extra kinds in the adapter's `builtin` list, which the module turns into buttons and More agents rows with the label the engine's status gives; Grok's label comes from the adapter's `strings` override. Missing programs keep the module's own More agents rows with their install line and button; the module has no "Not found" heading to add without editing it. The Install commands gain OpenCode and Ollama.

Providers is an app tab (`tabs().own`): the provider list with the chosen one marked, a row to choose another, a button that sends the tutor to it and one that opens Preferences at Providers. Rows are patched by id; the pane is a fixed grid so the list scrolls inside it.

## Preferences, Providers · 0.15.0 (src/ui/providers-prefs.ts, src/ui/speech-prefs.ts, src/io/tutor.ts, src/ui/prefs.ts, src/ui/workspaces.ts)

The engine's tutor path now takes the family's providers (contract C2), so Preferences gains a Providers section: one select for the provider (choosing one makes it the active one, as the engine's `active` is the one the person edits and uses), its name for a provider of your own, its address (read-only for the fixed presets), its model with a list filled by List models, its key and the add and remove buttons. Every row exists from the first paint and is filled in place; the select's options are patched by id; the line under the buttons reserves two lines so a key's state or a model count never moves the rows below. The key box is a password field that is cleared after Keep key and never filled from the engine, which returns only whether a key is kept and its last four characters.

Speech, Talk tutor gains "With the provider chosen in Providers", and its note names the provider's state beside this computer's and Ollama's. Network and the side panel's Local only line now say that the tutor's words and images go to a provider's address when it is the one used.

## On a Mac the window can be dragged by its top bar, and its buttons stay at the right · 0.14.1 (src/styles/formlingo.css, src/app.ts, index.html, src/ui/native-menu.ts)

The owner reported that on macOS the window could not be moved at all. The top bar is a grid of four columns: the brand, the in-window menus, the title (the one column that stretches) and the buttons. On a Mac the menus are the system's, so `.fl-menubar-host` is `display: none`, and a grid skips an item that is not displayed: the title moved into the menus' column and the buttons' box into the stretching one. The box then covered the bar from the brand to the right edge, with its buttons drawn at its left beside the brand. A click on that box is a click on a child of the bar, and the bar's drag mark was the bare `data-tauri-drag-region`, which Tauri honours only for a click on the marked element itself. So nothing in the bar dragged the window but the strip under the window buttons and the title's own few pixels.

- Each of the four has its place by name (`grid-area: 1 / 1` to `1 / 4`), so hiding the menus leaves the others where they are.
- The bar's mark is `data-tauri-drag-region="deep"`: any click in the bar that is not on a button drags the window, and a double click zooms it. Tauri's own rule keeps buttons, links and anything with a tab stop out of it, so the brand, the tools and, when they show, the menus still take their clicks. The removed line marked the bar and the title: `for (const part of ['.ui-topbar', '.fl-doc-title']) q(root, part).setAttribute('data-tauri-drag-region', '');`. The title needs no mark of its own; it lets clicks through to the bar.
- The first-paint script adds `has-native-menus` with `data-shell="mac"`, so the in-window menus are hidden from the first frame on a Mac and not only once the shell has mounted. `NativeMenus.build` puts the class back after a build that worked: before, one failed first try took the class away for good, and the in-window menus stayed beside the system's for the rest of the session. A build that fails still shows them, so nobody is left without menus.

Measured in the built window presented as macOS (a stand-in for Tauri's bridge and Tauri 2.12.5's own drag script, taken from the crate), a press every 12 pixels along the bar at 1200 wide: before, 14 of 100 started a drag, all under the window buttons or within 72 pixels beside the brand, and the first tool button was at x 261; after, 76 of 100, unbroken from x 186 to 978, and the first tool button is at x 980. With the system menu refused, the in-window menus show and the bar still drags from x 546 to 978. Verified under throttling (processor slowed four times, slow network) at 1200 and 720 wide: no layout shift, and no frame in which the in-window menus showed.

Not run: a Mac. The measurements are of the same page and the same drag script in Chrome on Linux.

## Models says once which runtimes are missing, and the package describes this app · 0.14.0 (src/ui/models-panel.ts, package.json)

In a checkout without `install-models`, Models opened under five warnings, one per runtime, each ending in the same "Run ./formlingo install-models, then restart FormLingo.", which pushed the first model below the middle of the window. The runtimes that lack packages are now named in one notice with their packages listed once ("The translation, speech, meaning, voice and tutor runtimes need packages that are not installed (...)."). A runtime the engine reports with a sentence of its own (a blocked one) keeps its own line, as before.

`package.json` still described the template: "the smallest real Form app, a list of notes". It carries the app's own summary.

Removed lines, quoted:

```
    patchList(runtimes, missing, {
      key: (r) => r.id,
      create: () => el(`<p class="fl-models-runtime">${icon('warning', 14)}<span class="fl-models-runtime-text"></span></p>`),
      update: (n, r) => setText(q(n, '.fl-models-runtime-text'), r.missing.some((m) => m.includes(' ')) ? r.missing.join(' ') : `${r.title} needs ${r.missing.join(', ')}. Run ./formlingo install-models, then restart FormLingo.`),
    });
```

```
  "description": "FormLingo · the smallest real Form app, a list of notes",
```

## Talk's scenes speak to the person, and its two text boxes say what they are for · 0.14.0 (src/ui/talk-panels.ts, src/io/tutor.ts, src/styles/formlingo.css)

Each scene's button showed the engine's `setting`, the clause the tutor's instructions are built from: "the learner orders a drink and something to eat, then asks for the bill". The person reading it is the learner. The engine now sends `about` beside it, a sentence written to the person ("Order a drink and something to eat, then ask for the bill."), and the button shows that, falling back to `setting` for an engine that sends none.

The box for a scene of your own is a `textarea` with three rows, but it carries `.cv-input`, whose fixed height showed one row and cut its placeholder in half. It is 64 px tall at least, with its own padding and line height, and still resizes.

The message box is disabled until a scene starts and was empty, beside a sentence saying "or just chat": nothing said why typing did nothing. It reads "Choose a scene to start talking" until then, and has a label for screen readers. The empty state names the Scenes panel and the Just chat scene instead of "on the left", which was only true at one layout.

The custom scene box, Practise Due Words and the note under them stay hidden until the scene list has arrived, so they no longer start at the top of the panel and drop by seven rows. `.fl-scenes` and `.fl-img` got their one-column rule here (see the window-fit entry).

Removed lines, quoted:

```
      update: (b, s) => { setText(q(b, 'strong'), s.title); setText(q(b, 'span'), s.setting); },
```

```
.fl-scenes-custom textarea { resize: vertical; font: inherit; font-size: var(--fs-12); }
```

Verified under throttling (as the entries below): switching to Talk reports no layout shift inside the Scenes panel, where 0.13.1 reported one of 0.028 from the custom box and the button under it.

## Every workspace keeps its main panel at any window size · 0.14.0 (src/ui/panel-dock.ts, src/ui/workspaces.ts, index.html, src/styles/formlingo.css)

The dock gave its left and right areas the widths the layout names, in pixels, whatever the window's width, and the centre took what was left. The centre is where the work is: the lesson, the translation, the conversation. Measured before this change, in Learn (Path 300, Progress 300, side panel 232):

| Window | Lesson panel |
| --- | --- |
| 1440 wide | 590 px |
| 1200 wide, the default | about 360 px |
| 1000 wide | about 150 px, the idle sentence one word to a line |
| 820 wide | none; Progress ran off the right edge |
| 720 wide, the smallest the desktop app allows | none |

Translate at 820 showed the text box, and History where the translation should be.

Three changes.

- **The sides yield.** `fitSides(width, left, right)` in `panel-dock.ts` decides what the two areas get. While the centre has 520 px (`CENTER_MIN`) they keep their widths. Below that both shrink in proportion, no further than 220 px each (`SIDE_MIN`). When even that does not leave 520, the right area goes and the left keeps what room there is (the right when there is no left); the last side goes only when the centre would fall under 400 px (`CENTER_LEAST`). The layout's own widths, the ones the splitters set and the ones saved, are never changed: only the two CSS variables and the `no-left` and `no-right` classes are written, so widening the window brings everything back. The dock watches its own box with a `ResizeObserver` where it listened for the window's `resize`, since folding the side panel changes its width without a window resize; panels still get `resized()` from it.
- **The side panel folds itself.** At 900 px and under, the first-paint script in `index.html` sets `data-side="rail"`, and a `matchMedia` listener in `workspaces.ts` does the same when the window crosses that width, without saving it: widening restores what the person chose. The fold button still works at any width and still saves.
- **Panels are as wide as their group, not as their widest row.** `.fl-tr`, `.fl-cv`, `.fl-talk` (and, landed with their neighbours' commits, `.fl-play`, `.fl-path`, `.fl-scenes` and `.fl-img`) are grids with no column given, so the one implicit column took the minimum width of its widest child. Translate's bar, two 200 px selects and a button that do not wrap, is about 650 px, so in a narrower group the whole panel was 650 wide and its right side was cut off. Each now has `grid-template-columns: minmax(0, 1fr)`. Translate's bar wraps, with selects that shrink to 120 px; the list panels' bars wrap (Transcript's three buttons); and Conversation's two halves, stacked under 760 px, are each at least 300 px tall and the panel scrolls, where the first half's microphone used to sit on top of the second half's heading.

- **Panels arrange themselves by their own width, not the window's.** Translate's two panes, Conversation's two halves and a lesson's two columns of choices went to one column under a window width of 760 px. But a panel's width is the window's less the side panel and the dock's side areas, so at a 1000 px window Translate's panes were 254 px each, side by side, with Save to Phrasebook cut off, and Conversation's halves were wider than their panel. `.fl-tr`, `.fl-cv` and `.fl-play` are now size containers (`container: [name] / inline-size`), and the three rules are container queries: Translate stacks under 760 px of panel, Conversation under 620, a lesson's choices under 460 and its pairs under 380. Conversation's language selects shrink to 120 px. Progress is a one-column grid like the others, and its holiday button cuts its label with an ellipsis instead of widening the panel.

After, in Learn: 1200 wide gives Path 224, Lesson 504, Progress 224; 1000 gives Path 248 and Lesson 508; 720 gives the rail, Path 220 and Lesson 432. Translate at 720: the rail, both panes stacked at full width, History 220.

Measured after the last change, the production build, eight workspaces at 1440 by 900, 1200 by 800, 1000 by 640, 900 by 600 and 720 by 480: in all forty no panel is wider than its group, no button, select or text box reaches past its panel's edge, the centre is at least 400 px wide (432 at the smallest), and the page has no sideways scroll. Before the container queries six of the forty failed (Translate at three sizes, Conversation at two, Progress at one).

Removed lines, quoted:

```
@media (max-width: 760px) { .fl-ex-choices, .fl-ex-match { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 760px) { .fl-cv-halves { grid-template-columns: minmax(0, 1fr); } .fl-cv-half[data-side="b"] { border-left: 0; border-top: var(--line-w) solid var(--line-0); } }
@media (max-width: 760px) { .fl-tr-panes { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) minmax(0, 1fr); } .fl-tr-pane.is-out { border-left: 0; border-top: var(--line-w) solid var(--line-0); } }
```

Removed lines, quoted:

```
    window.addEventListener('resize', () => this.resized());
```

```
    const l = this.groups.left.length ? this.layout.leftW : 0;
    const r = this.groups.right.length ? this.layout.rightW : 0;
    this.el.style.setProperty('--fx-left', `${l}px`);
    this.el.style.setProperty('--fx-right', `${r}px`);
    setClass(this.el, 'no-left', !l);
    setClass(this.el, 'no-right', !r);
```

```
  try { if (localStorage.getItem('formlingo.side') === 'rail') root.dataset.side = 'rail'; } catch (e) {}
```

Verified under throttling (processor four times slower, 400 kbit/s, the production build, hard load, at 1200 by 800): no layout shift at first paint; switching workspace reports only the dock's own areas changing, on the click. Looked at, without throttling, every workspace at 1440 by 900, 1200 by 800, 1000 by 640 and 720 by 480. Not looked at: the desktop app's own window (WebKit on macOS and Linux, WebView2 on Windows); `ResizeObserver` and `matchMedia` are in all three.

## A lesson plays from the keyboard, pairs can be undone, and nothing moves at the verdict · 0.14.0 (src/ui/lesson-player.ts, src/ui/learn-panels.ts, src/io/learn.ts, src/styles/formlingo.css)

Found by playing lessons in a headless browser at 1200 by 800, the window's default size, with the keyboard and then the mouse.

- **Keys.** Each choice shows a number, but the digit keys did nothing after a lesson was started from the path: the player listens for keys on its own node, and focus was still on the path's lesson button. After Check the focus went to the footer button, which the next exercise disabled, and from then on no key reached the player at all. Enter never checked a choice, since only the text box listened for it. Now each exercise that has no text box puts the focus on the stage (`tabindex="-1"`, no outline, and never while the person is typing in a field outside the lesson or while the panel is hidden), digits 1 to 9 pick a choice, and Enter anywhere inside the stage presses Check when it is enabled. Space still activates a focused tile or pair. Digits and Enter with Ctrl, Cmd or Alt are left to the window's own shortcuts (Mod with 1 to 8 switches workspace). A sentence tile is moved between its two rows with `appendChild`, which drops the focus; the tile takes it back, so Enter after building a sentence checks it.
- **Match.** A pair once made could not be undone: both buttons went to 35 percent and ignored clicks, so one slip cost the exercise, and all eight looked the same, with nothing to say which went with which. A made pair now carries the same number on both buttons (a `::before` badge reading `data-pair`, absolutely placed in padding the button always has, so text does not shift), keeps full contrast, and is undone by choosing either of its buttons again. After Check each pair is marked right or wrong from the engine's `missed`, and the footer names only the pairs that were wrong, with what they go with.
- **The verdict moved the exercise.** The footer had `min-height: 84px` and grew when the verdict had a second line, and the stage centres its content, so the question and the choices jumped up by about 11 pixels at the moment the answer was judged. The footer is 108 pixels tall whatever it says; a long note (the tutor's Why) scrolls inside three lines. Why, Skip and the main button each have their own column, so the main button no longer moves by 12 or 24 pixels as the other two hide and show. Measured: the button's left edge is the same in every state of a sixteen-exercise lesson.
- **Skip.** A skip is sent as `skipped`, shown in the idle tone as "Skipped", does not end the run of right answers and is not read aloud. The finish line says how many were skipped and that they were not counted (see the engine's log).
- **Small things.** The progress bar is hidden while no lesson is open (the head keeps its height); it carries `aria-valuenow`. Review's empty state shows Review's icon, not Learn's. A recording that produced no audio says so instead of leaving "Listening..." on screen, and the line shown after the microphone stops says what is happening ("Checking what you said..."). The finish screen says "A streak starts at your goal" where it said "0 day streak". Start Review opens the Review panel as well as the workspace, so it works after the panel was closed. Mistakes names the kind of exercise in words (Meaning, How to say, Written, Sentence, Pairs, Heard, Spoken) where it showed the engine's names (`choose back`), and writes a match answer as pairs. The path's head and lessons, and the course chips' row, stay hidden until the first answer arrives, so the lesson list no longer drops as the title fills in.

Removed lines, quoted:

```
  node.addEventListener('keydown', (e) => {
    if (!session || checked || !/^[1-4]$/.test(e.key) || (e.target as HTMLElement).tagName === 'INPUT') return;
    (stage.querySelectorAll<HTMLButtonElement>('.fl-ex-choice')[Number(e.key) - 1])?.click();
  });
```

```
          if (checked || b.classList.contains('is-made')) return;
          if (side === 'l') {
            left = text;
            for (const x of Array.from(L.children)) setAttr(x, 'aria-pressed', String(x === b));
            speak(text, lang);
            return;
          }
          if (!left) return;
          made.set(left, text);
          const lb = Array.from(L.children).find((x) => (x as HTMLElement).dataset.v === left) as HTMLElement;
          lb.classList.add('is-made'); b.classList.add('is-made');
          setAttr(lb, 'aria-pressed', 'false');
          left = '';
          refreshGo();
```

```
.fl-ex-pair.is-made { opacity: 0.35; cursor: default; }
```

```
          setText(q(n, '.fl-entry-langs'), `${m.kind.replace('_', ' ')} · ${m.prompt}`);
          setText(q(n, '.fl-entry-src'), m.given ? `You: ${m.given}` : 'Skipped');
```

Verified under throttling: the production build through `vite preview`, the processor slowed four times and the network to 400 kbit/s with 150 ms latency, a hard load, then a whole lesson played with the keyboard only (digits and Enter, Skip for the speaking exercise). No layout shift is reported at first paint or when the lesson starts; the exercise's box and the footer have the same rectangle before and after every verdict; the lesson ends on "Lesson complete". The same run on 0.13.1 stopped at the last exercise with "Not saved" (the engine's log says why).

## The sheens and the button glow are tokens · 0.13.0 (src/styles/tokens.css, src/styles/formlingo.css)

The side panel's current item, the hero's icon tile and Continue Learning carry FormDeck's faint white top edge and glow. Written as raw `rgba()` in `formlingo.css` they broke contract clause 4.16 (no raw colour outside a custom property); they are `--fl-sheen`, `--fl-sheen-tile` and `--fl-cta-glow` in `tokens.css`, with the same values.

## Home is FormDeck's Home: the greeting with actions, a hero card with its icon, and sections of cards · 0.13.0 (src/ui/home.ts, src/styles/formlingo.css)

Home takes FormDeck's Start page layout and sizes. The head has the greeting (26px, weight 500) and one line under it, with Translate a Document and Make a Lesson at the right. The hero is FormDeck's dashed card: a 56px icon tile, the title, the text, the six courses as small chips (code and name) where FormDeck lists its file formats, and at the right Continue Learning (the one filled button), Translate, Conversation and Models for offline use. Today's four figures and the recent translations are cards in FormDeck's grid (at least 208px, 16px apart), lifted on hover; with no translations the grid shows one empty card that opens Translate, as FormDeck shows "No decks yet". The brand line at the top is gone, since the side panel carries it. The hooks the script paints (`data-k`, `data-n`, `.fl-courses`, the first `.fl-recent`, `.fl-recent-empty`, `.fl-link-text`) are unchanged, so nothing but text and the two lists' visibility is written after the first paint; the hover lift is off for reduced motion and narrow windows.

## The workspaces move from a tab row under the menu bar to a side panel that folds to a minirail · 0.13.0 (src/app.ts, src/ui/workspaces.ts, src/ui/prefs.ts, src/styles/formlingo.css, src/styles/tokens.css, index.html)

The tab row sat right under the menu bar, so two rows of words stacked at the top and the workspaces read as more menus. The workspaces are now FormDeck's Home side panel at the left, in the shell's panel column (`--panel-w`, 232px): the brand (mark, FormLingo, by nodemode.ai), Home, Translate and Conversation, a Learn group (Learn, Review, Talk, Words), a This computer group (Models), and at the foot Local only (Preferences at Network) and Preferences. Review and Words carry counts (words due, words learned) from `learn.progress()`, refreshed when progress or words change; a zero hides its badge. The current workspace has `aria-current="page"` and the family's raised look.

The handle on the panel's edge folds it to a minirail of 56px: icons only, the groups as short rules, the counts as small badges on the icons, every item's name in its tooltip and `aria-label`. The choice is kept in `formlingo.side` and set on the root as `data-side="rail"` by the first-paint script in `index.html`, before the shell is written, so a window that opens folded never shows the full panel first; only the root attribute and the handle's label change when it folds. `--fl-tabs-h` is gone with the row.

## Preferences, Interface: the family's 26 themes as swatches, accent swatches and the size as a segmented control · 0.13.0 (src/ui/prefs.ts, src/ui/themes.ts, index.html, src/styles/family.css)

Preferences was already the family's two floating panels joined by a wire; what differed from FormDeck was its look section. It is now called Interface, as in FormDeck, with the same rows: label at the left (30%, at least 110px), control at the right. The theme is a grid of 32px swatches in the family's order, each drawn in its own `--bg-secondary` and bordered with the accent when chosen, with the chosen theme's name below; the accent is ten swatches (FormLingo's yellow green first) and a dashed custom picker; the interface size is a segmented control of the six presets with the custom percent below. Accent strength stays, as FormLingo's own extra.

0.12.0's picker showed every profile in `THEMES`, and the 26 there were not the family's: it had moved Ember, Violet Haze, Slate, Mono Ink, Deep Ocean, Rose Noir, Terminal Green and High Contrast to `RETIRED` and kept 90s, Duck, the Pro greys, Classic, Solarized, Adwaita, Breeze and the Soft pair. The picker now reads `FAMILY_THEMES`, the family's 26 ids in FormDeck's order, from either table; the five the family has that FormLingo lacked (Graphite, Dusk, Fjord, Aurora, Cocoa) are added to `THEMES` and to the first-paint table in `index.html`, so choosing one never flashes. The other profiles stay defined, so a look saved with one still applies. `github-dark` keeps its id and is labelled Harbor Dark, so no product's name is shown.

## A button under the pointer keeps readable text · 0.12.1 (src/styles/family.css)

`family.css` declares `.cv-btn` and `.cv-btn:hover` twice. The second pair (surface-2 at rest, surface-raised on hover, from the family title bar of 0.2.0) comes after `.cv-btn-primary`, so a primary button already rests in the surface colour with the theme's text. On hover, though, the second rule set only the background, and `.cv-btn-primary:hover` still won the text colour with `--text-on-accent`, black on FORM-DARK: black text on a near-black button. A lesson's Continue appears exactly where Check was clicked, under the pointer, so it vanished on every right answer. The second hover rule now sets the text colour too, so every button looks the same under the pointer as at rest, only raised. Seen in Chromium on FORM-DARK in the Spanish lesson Directions, before and after.

## Accent-tinted words stay readable on light themes · 0.12.0 (src/styles/tokens.css, src/styles/family.css)

Preferences' group titles (Home, Reset, Theme, Interface size and the rest) were drawn in the bare accent colour, and `--accent-ink`, the accent-tinted text colour badges, active tabs and pressed tools use, was 80% accent on every theme. On a light theme a light accent then gave about 2:1 against the page with the old orange and less with the new yellow green. Under `body.theme-light` `--accent-ink` now mixes 45% accent into the theme's text colour (about 5:1 on Paper with the default accent), dark themes keep 80%, and the group titles use `--accent-ink` instead of the raw accent. Accent strength still scales both. Seen in Chrome on Paper with Preferences open, before and after.

## Home opens with the FormLingo mark, its name and by nodemode.ai · 0.12.0 (src/ui/home.ts, src/styles/formlingo.css)

The family's home screens start with FormDeck's brand header (`fd-home-brand`): the app's mark, its name and "by nodemode.ai". FormLingo's Home is one centred column with no side panel, so the header is the column's first row, above the greeting: `brand-mark.png` (the owl, the same picture About shows) at 26 px with its size in the markup, "FormLingo" and a muted "by nodemode.ai" marked `translate="no"`. It is in the markup from the first paint, so nothing moves in, and it holds at least 36 px and wraps instead of clipping, so the words stay whole at 150% in a narrow window. About already showed the version from `VERSION` (`src/version.ts`), so it is unchanged. Checked in Chrome at 75%, 100% and 150% at 1280 px and at 150% at 1000 px.

## 26 themes with FORM-DARK, a true black AMOLED, and readable text on the accent · 0.12.0 (src/ui/themes.ts, index.html, src/styles/tokens.css, src/styles/formlingo.css)

FormLingo offered 29 themes: the family's first 16 and 13 of its own (90s, Duck, Pro Dark, Pro Medium Gray, Pro Light Gray, Pro Light, Classic, Solarized Dark, Adwaita Light, Adwaita Dark, Breeze Dark, Soft Light, Soft Dark). The family rule is exactly 26 per app with the app's own kept, so the picker is now its 13 plus 13 of the family's set: FORM-DARK (first, OLED), Studio Dark, NodeMode Dark, Light, GitHub Dark, Midnight Blue, Forest, Sand, AMOLED Black, Paper, Mist, Sage and Blossom. That is 13 light themes, FORM-DARK and AMOLED always in. The room came from the family's dark themes at the end of the list: Ember, Violet Haze, Slate, Mono Ink, Deep Ocean, Rose Noir, Terminal Green and High Contrast are out of the picker but kept in `RETIRED`, and `themeProfile` reads both maps, so anyone who saved one keeps it exactly; Graphite, Dusk, Fjord, Aurora and Cocoa were never here, so nobody can have saved them. AMOLED Black is `#000000` for every background and panel (`--bg-tertiary` too, and `--surface-raised` under `data-oled`, so menus and dialogs are black), with borders, hover and the accent still showing. New people start on FORM-DARK with the accent `#9af04c`, a yellow green: FormLingo is not in the portal's `app-hues.json`, and this hue sits in the largest free gap of the family's colour wheel. Saved choices are untouched: the storage key and `APPEARANCE` stay as they were, a saved theme and accent are read as before, and only what someone who never chose gets is new; the Light and Dark switch goes back to FORM-DARK when it has no dark theme to return to. `accentInk` (black or white by contrast) is set as `--accent-contrast`, since `--accent-ink` already names the accent-tinted text colour here, and `--text-on-accent` and `--fl-on-accent`, which every primary button, open menu item, active Preferences tab, pressed microphone, listen button and drop label use, now follow it, as does a finished quest's mark; the head script works it out too, so the first paint already has it. The head script's tables follow the picker and the retired list, so no saved choice flashes the default first.

## Interface size in Preferences, the View menu and the keys · 0.12.0 (src/ui/prefs.ts, src/ui/interface-size.ts, src/ui/menus.ts, src/main.ts, src/styles/family.css)

Preferences, Appearance gets an "Interface size" group under the theme: six preset chips (75, 90, 100, 110, 125, 150%) in one fixed six-column row, so nothing moves when one is chosen, and a Custom number field from 50 to 200% in steps of 5 that applies on change. Both follow `formai:ui-scale`, so a change from the menu or the keys shows at once in an open Preferences; only the chips' `is-active` class and the field's value are written. The View menu (and the command palette) gains Zoom In, Zoom Out and Actual Size, `view.zoomIn`, `view.zoomOut` and `view.actualSize`, listed with Ctrl or Cmd `=`, `-` and `0`; those keys were free here (FormLingo has no canvas that zooms). A capture-phase listener on the document hands each keydown to the module's `scaleChord`, which also takes `+` and `_`, and prevents the default, so the browser's own zoom never adds to it and the window's shortcut handler, which skips a handled key, never runs it twice; in the macOS menu bar the same items carry the accelerators. The window has no translation tables, so the new words are English like the rest.

## Interface size: the family's scale module, booted first · 0.12.0 (src/ui/ui-scale.ts, src/ui/boot-scale.ts, src/main.ts)

`ui-scale.ts` is the family's module, unchanged. `boot-scale.ts` calls `bootScale()` and is the entry's first import, so in a browser the kept scale is set as CSS `zoom` on the root before any other module runs or anything paints; in the desktop app it does nothing, since the shell's page zoom is already on. FormLingo had no size setting of its own, so there is nothing to carry over.

## The applications menu notice and its switch · 0.12.0 (src/ui/desktop-entry.ts, src/ui/toast.ts, src/ui/prefs.ts, src/main.ts, src/styles/family.css)

When the window starts in the desktop app it asks the shell `desktop_entry_status`; when the outcome is `added` (the AppImage has just put itself in the applications menu) it shows one toast, "FormLingo was added to your applications menu. You can remove it now or turn this off at any time in Settings.", with a Remove button that calls `desktop_entry_set(false)`. The toast is FormLingo's own (FormVFX's toast with its optional action, the same 12 s and the same `has-action` row), appended to `#toast-root` like every toast, which is not hidden from assistive technology; no new overlay. Preferences, General, Home gets a switch "Add to the applications menu (AppImage)" only when the status says the window runs from an AppImage. `desktop_entry_set` answers an outcome on Linux and a status elsewhere, so after a change the window asks the status again instead of keeping that answer; a failed change says so in an error toast. In a browser tab nothing is asked.

## Install buttons and Install commands · 0.12.0 (src/dock-adapter.ts, src/io/terminal-api.ts)

The adapter gives the module `install(kind, {cols, rows})`, which posts to `/api/agents/install` and hands back the tab's record, so the dock shows an Install button on a missing program's More agents row and on Claude Code's not-installed note, runs the maker's line in a new tab and opens the program when the tab ends. The command palette gains Install Claude Code, Install Codex, Install Cursor, Install Antigravity and Install Grok (group Window), which open the dock without a new tab when it is hidden and call the module's own `install`, so the module's one-install-at-a-time rule holds for them too.

## Grok in the adapter · 0.12.0 (src/dock-adapter.ts, src/io/terminal-api.ts)

`Extra` is `'antigravity' | 'grok'`, `ALL` lists Grok last, and `engineOffers()` offers it only from an engine on contract 2.3 or later (Antigravity from 2.2, as before), so a window against an older engine never shows a tab the engine would refuse.

## The shared dock is 2.3.1 · 0.12.0 (src/dock/)

The family's dock module is copied whole at 2.3.1, `MANIFEST.json` and `CONTRACT.md` included, and checked by `./formlingo agents check` against its hashes as before. 2.3.0 adds Grok to the module's own list, an Install button for a missing program when the adapter gives `install`, and Claude Code as the tab the dock opens on when there is no tab and Chat was not last; 2.3.1 gives both Install buttons the base button class, so they draw as buttons here too (`ui-btn ui-btn-primary`). The engine says `2.3.1` on the contract routes and `setup/agents.py` lists `grok` among the dock's tabs. An adapter written for 2.2.x behaves as before apart from the first tab, so this commit changes nothing else in the window; Grok and the Install buttons are wired in the commits that follow. The window has no translation tables (the adapter's `t` returns the module's English), so the module's new and changed sentences need nothing here.

## Quests: today's three, and the formai.quest panel · 0.10.0 (src/io/quests.ts, src/ui/quest-panel.ts, src/ui/learn-panels.ts, src/ui/home.ts, src/ui/help.ts, src/ui/prefs.ts, src/ui/panel-dock.ts, src/ui/menus.ts, src/main.ts, src/styles/formlingo.css)

Today's quests sit in Progress between the week chart and the goal. Their list has three fixed 44 px rows (`grid-template-rows: repeat(3, 44px)`), so the goal and pause controls below never move when quests load. The progress bar is a `scaleX` transform (no layout), and it stops animating under reduced motion. Home gained a fourth "Today" card whose initial text ("0 of 3") already takes its final shape. A `daily` live event toasts each finished quest and reloads Progress.

The formai.quest panel is a Learn tab beside Make, not a Preference, because joining is a choice the person makes where they will use it. The consent text comes from the engine (`quest.status`), so the panel, agents and docs say one thing. Before joining, the panel shows only that text, a name field and Join. Once joined, the stats line, three actions and a status line (with its height reserved) sit above one card. The card has a minimum height and holds the idle message and the player. The player has its three exercise blocks (rate, choose, text) always in the DOM and shows one by toggling `hidden`, each block with a minimum height, so moving between kinds never rebuilds or reflows the card. Choice order is shuffled per item, and the button maps back to the server's 0 or 1, so the draft is not favoured by position. Answers are kept as they are given; the round is sent when it ends; Send Now covers rounds that failed to send. Opening the panel checks for new sentences without `force`, so the engine fetches at most hourly. Preferences, Network, Home and About now say that nothing is sent unless you join.

## Make and Yours, and layouts that learn new panels · 0.9.0 (src/ui/make-panel.ts, src/ui/panel-dock.ts, src/ui/workspaces.ts, src/ui/learn-panels.ts, src/ui/image-panel.ts, src/ui/conversation-panel.ts, src/ui/translate-panel.ts, src/ui/home.ts, src/ui/menus.ts, src/ui/drop.ts, src/io/learn.ts, src/styles/formlingo.css)

Make is a tab beside Lesson, because making and doing a lesson are the same place in the person's head; Yours is a tab beside Progress. The draft section is the last thing in Make's scroll column, so showing it moves nothing above it (CLS 0 under throttling). Its rows are keyed by the word, the meaning inputs are written only when not focused, and leaving a word out patches that lesson's rows alone. Save is disabled, with a sentence, while any lesson has fewer than four words, since the loader would refuse it. Saving posts the edited draft through `course.import`, makes it the active course, then opens its first lesson. `openLesson` now calls `showPanel('lesson')`, because with Make in front a started lesson played out of sight. The path's course tabs name your packs ("ES · Market") and follow the engine's active course, which is the truth after a pack is made. Image, the Conversation transcript and Translate hand their text to Make through `makeLessonFrom`; the transcript passes only lines in the target language, and Translate whichever side is in it. Drop: `.srt`, `.vtt`, `.html` and `.htm` always go to Make, any lesson-able file goes there while Make shows, and `.json` or `.flpack` are added as courses. Saved dock layouts now record the default panels they were saved against (`known`). On load, any default panel that is new since then is added to its area's first group. A panel the person closed stays closed, and a layout saved before `known` existed gains every missing default once. That is how 0.8.0's Image tab reaches people with older layouts.

## The Image panel · 0.8.0 (src/ui/image-panel.ts, src/ui/panel-dock.ts, src/ui/drop.ts, src/ui/menus.ts, src/ui/entry-list.ts, src/styles/formlingo.css)

Image is a tab beside Translate in the Translate workspace, not a workspace of its own, because reading a menu is a kind of translating. A picture comes three ways: Choose Image (a path, read with `image.read`, and the picture fetched back from `/api/image/file` as a blob so the window never needs file access), paste (only while the panel is on screen, checked with `offsetParent`) and drop (bytes posted to `/api/image/read`). Both use a 300 s timeout because a slow machine takes half a minute. The preview `img` is shown only from its `onload`, so the empty-state art never blinks to a broken image. Rows are keyed `index:text`, so the lines that arrive one by one as `image` live events are the same nodes the final result fills with translations: nothing is rebuilt, the translation column only gains text. The row's handlers read the current line from `last` by index, because a row made while streaming would otherwise keep the line it was made with, without its translation. Copy and Save All are always present and only toggle `disabled`, so the bar never moves. The target language is remembered in `formlingo.image.to`, defaulting to the person's own language. History marks these rows "Image".

## Talk, and the tutor in Translate and lessons · 0.7.0 (src/io/tutor.ts, src/io/api.ts, src/ui/talk-panels.ts, src/ui/translate-panel.ts, src/ui/lesson-player.ts, src/ui/speech-prefs.ts, src/styles/formlingo.css)

The Talk panel has fixed rows: a 48-pixel header, the log, the input row and a 28-pixel status line. A message is a bubble whose meaning, fix and tools are present from creation and shown with `hidden`, so opening the meaning grows only that bubble. While the tutor writes, its pending bubble's text is replaced with what follows "REPLY:" in the streamed tokens, one `setText` per event; the final reply replaces it once. The first send threw because the empty-state node was looked up with `q()`, which throws when the node is gone; it uses `querySelector` now. Every tutor call waits up to five minutes (`call(..., timeout)`), because the first reply on a slow computer loads 2.8 GB and the default 30 seconds aborted it while the engine kept working. The speak exercise now shows the sentence word by word, coloured by the pronunciation check; Why? on a wrong answer and Explain in Translate ask the same tutor. In the build sandbox the engine first reported the tutor runtime missing although it was installed: the copied venv's `activate` pointed PATH at an older venv. That is a property of the sandbox, not the repository, and was fixed there.

## Learn, Review and Words · 0.6.0 (src/io/learn.ts, src/ui/lesson-player.ts, src/ui/learn-panels.ts, src/ui/words-panels.ts, src/ui/home.ts, src/ui/menus.ts, src/styles/formlingo.css)

One player (`lesson-player.ts`) runs lessons and reviews. Its frame is built once with fixed rows: a 52-pixel header with the progress bar (a width variable), the stage, and a footer at least 84 pixels high whose tone, title, note and button label are patched. Each exercise replaces only the stage's children, which is the stage's purpose, and the stage centres its content so a short exercise and a tall one sit in the same place. Choices answer to the number keys 1 to 4. A listen exercise with no voice for the language becomes "write this from its meaning" rather than a silent speaker button; a speak exercise records with the same recorder as Conversation and sends what Whisper heard. The player first waited on nothing and wrote "ES" for Spanish; it now loads the language names before the first exercise. Panels talk through `io/learn.ts`: `startSession` hands a session to the Lesson panel, and `learnChanged` tells Path, Progress, Mistakes, Words, Decks and Home to reload after a lesson. The Path opens on your translate-into language when no course is active, instead of the first file name. The Words list has a header row, so it overrides the shared list grid's rows; its rows first sat at the bottom of the panel. The progress ring is an SVG circle whose dash offset is a CSS variable; the week is seven bars whose height is a variable. Home's goal, streak and due cards update from `progress.get`, the due card starts a review, and the course chips start that course.

## Voice: recording to WAV in the window, system voices, Conversation · 0.5.0 (src/io/voice.ts, src/ui/translate-panel.ts, src/ui/conversation-panel.ts, src/ui/speech-prefs.ts, src/ui/drop.ts, src/ui/menus.ts, src/styles/formlingo.css)

The recorder takes raw samples from a `ScriptProcessorNode` and writes a 16 kHz mono 16-bit WAV itself, rather than `MediaRecorder`, because MediaRecorder's container differs per engine (WebM in Chromium, MP4 in WebKit) and the engine would need a decoder for each; WAV needs none. ScriptProcessor is deprecated, but it works in every webview Tauri uses, and an AudioWorklet would need a separate module file served to the window. A recording stops itself after two minutes. The level drives a CSS variable (`--fl-level`) on the mic button, so the meter is a transform, never a layout change. Speech comes from `speechSynthesis` with the voice and speed chosen in Preferences (kept in local storage, since voices differ per computer); when a language has no voice the window says so in place. Conversation is built once: two halves with fixed rows (head, incoming text, what was heard, the foot with a 72-pixel mic), so a long translation scrolls inside its row and nothing moves. Only one microphone runs at a time; the other is disabled while one records or waits. Transcript turns live in a module list shared by the two panels, kept until the window closes, and are patched by id. The Translate panes became `min-width: 0` grids with hidden overflow after a long status line pushed Save to Phrasebook out of the pane. The speech model select is patched by id; a hard-coded "Smallest installed" option first showed twice because `patchList` ignores children without a key. Audio files opened or dropped go to `speech.transcribe` and load into Translate. Conversation's keys are Ctrl or Cmd with Shift and 1 or 2 for each person, and Ctrl or Cmd with a full stop to stop the voice.

## Translate, History, Phrasebook and Home's recent translations · 0.4.0 (src/io/translate.ts, src/ui/translate-panel.ts, src/ui/entry-list.ts, src/ui/history-panels.ts, src/ui/home.ts, src/ui/menus.ts, src/styles/formlingo.css)

The Translate panel is built once; the language selects are filled once when `languages.list` arrives and have a fixed width, so filling them moves nothing. The output pane patches one span per sentence keyed by index, and each span's word markup is rebuilt by `setHtml` only when that sentence's text and following gap change, so retranslating after a one-word edit touches only the sentences that changed. The first build appended a space after every sentence and lost paragraph breaks; the engine's `after` field fixed that. Typing waits 700 ms before translating, Ctrl or Cmd with Enter goes at once, and a sequence number drops answers that arrive after a newer request. The status line, the other-wordings strip and the footer have fixed heights. The word card is one node in the overlay root at `--z-context`, moved with two style variables and shown with `hidden`; its list keeps a reserved height and says "Looking up..." while M2M100 loads (about two seconds the first time), because an empty card read as broken. A click on a word also shows its sentence's other wordings. History and Phrasebook share `entry-list.ts`: rows keyed by id through `patchList`, search hides rows instead of rebuilding, and the list repaints once when the language names arrive. Their clear buttons say only "Clear" because "Clear History" overflowed the 320-pixel sidebar. Home's recent translations sit in a box of the same 140-pixel height as the empty message, so the swap does not move the page. The Translate menu's commands press the panel's own buttons after switching to the workspace, so the menu and the panel cannot behave differently. Copy has no shortcut because Ctrl+Shift+C opens the browser's inspector.

## Models: one store, rows made once, downloads patch three nodes · 0.3.0 (src/io/models.ts, src/ui/models-panel.ts, src/ui/models-prefs.ts, src/ui/status.ts, src/ui/home.ts, src/styles/formlingo.css, src/styles/status.css)

`io/models.ts` reads `models.list` and `runtimes.list` once (when the link opens, or when Models or Preferences is shown) and then lives on the engine's `model` events: each event updates one row in memory and tells `onRow` listeners, and a terminal state (installed, failed, cancelled) refreshes the list so sizes on disk are exact. The Models panel builds a section per kind at once and its rows with `patchList` keyed by model id, so the first load fills reserved sections and a later event writes only the row's status text, its `--fl-progress` variable and its buttons' labels and `hidden`. The progress track is always in the row and fades in with `opacity`, so a download starting moves nothing. `.cv-btn` sets `display`, which beat the `hidden` attribute; `.fl-model [hidden]` puts it back. The kind headings first used `.fl-models-sec-title span` and so overwrote the icon's own span with the label; labels now have their own class. The licence dialog is a `Dialog` made once and refilled per model; Accept sends `models.download` with `acceptLicence`. Remove asks with the danger confirm. Check shows `models.verify`'s sentence as a toast rather than the read-only answer dialog. The status bar's download chip sits in its own grid column (3), with the revision and version pinned to columns 4 and 5, so the chip appearing never moves them or wraps the bar. Home's Models link says how ready offline use is once the list arrives; the text sits on the link's one line.

## The doc store reports which collections changed · 0.3.0 (src/ui/doc-store.ts, src/io/api.ts)

The template's store compared notes by id and text. FormLingo's document is a dict of collections, so the store keeps the JSON text it last saw for each collection and hands listeners the set of collection names that changed; a panel subscribes to its own collection and ignores the rest. Types: `LingoDoc`, `DocData`, `Collection`, `Phrase`.

## The window is the family's, taken rather than drawn · 0.2.0 (src/ui, src/styles, index.html)

The template's window (two themes, a dozen glyphs, one side panel, a hamburger menu, no file picker, no Help) is below the family, as the FormAnything pitfalls doc says, so its look and layout were replaced with the family's own files, listed in `spec/PROVENANCE.md`. What was adapted, and why:

- `themes.ts` and the boot script carry FormVis's 30 profiles through FormVFX's copy. `applyTheme` now removes every variable the last profile set that the next does not (a switch from a profile with `--bg-node` to one without left the old colour), sets `data-theme` for the template's light rules, and keeps its choice under `formlingo.appearance` so it never shares a key with another family app opened in the same browser.
- `panel-dock.ts` is FormVFX's dock with FormLingo's eight workspaces, its own storage key and drag type, and one placement rule (a work panel goes to the centre, anything else to the right). A workspace switch moves panels between groups and hides them; a panel is made the first time it is shown and never rebuilt.
- `menubar.ts` and `native-menu.ts` read one table, `menus.ts`, resolved against the window's commands and the engine's catalogue. FormVFX asked its engine for menus; FormLingo's menus are the window's, so the in-window bar and the macOS global menu cannot disagree. The macOS builder adds only the app menu and the system's edit and window items.
- `popup.ts` is FormVFX's verbatim: it already carries FORM-MENU-OVERLAP-FIX 1.2.0. Checked at 1871x1080, 1280x720, 1000x480 and 800x320 with the Window menu: top at 38 under the bar's 33.5, height at most 75% of the window, inside it, the hint only when cut off, End clearing it.
- `prefs.ts` keeps FormVFX's rail, floating section cards, fold, scroll spy and wire unchanged; its sections are FormLingo's (General, Appearance, Network, and any a feature adds with `addPrefSection`). The engine-held pages FormVFX loaded are left out until FormLingo's engine has settings to hold.
- `dialogs.ts` replaced the template's, so the palette, the parameter form, the answer and outside agents now open in the same dialog as Preferences and the file picker; their two style-name arguments became widths.
- `icons.ts` is a map onto FormDeck's glyphs (`deck-icons.ts`, verbatim). Names FormDeck has no glyph for point at the closest one it has (home to layout, learn to slides, review to refresh, words to textBox); no glyph was drawn here.
- `family.css` holds only the rules the taken modules use, copied byte for byte from FormVFX's four sheets; `formlingo.css` is FormLingo's own layout (title bar, workspace tabs, Home, planned panels, shortcuts, About), from tokens only.
- The Home page follows FormAnything's: a greeting, a hero card with the white call to action, then sections. Workspaces without their feature yet show what they will do, what they need and the version that brings it, never a blank panel.
- A dropped or opened file is named back with the workspace and version that will take it, rather than doing nothing (pitfall B4.2).

## A command that only reads shows its answer · 0.9.0 (src/ui/answer.ts, src/ui/run.ts, src/styles/dialogs.css)

Run from the palette or the commands column, a read-only command went to the engine and its answer was dropped: nothing changed in the window, so the person saw nothing at all, as a made app's overlap check showed. `runCommand` now hands the reply of a command the catalogue marks `readOnly` to `showAnswer`, which opens one dialog, made once and kept, titled with the command, its sentence, and the result written as plain indented lines (`count: 1`, a list numbered), up to 400 lines in a box that scrolls; it opens on the next task so a parameter form closes first and focus returns where it was. A command that changes something is untouched: the document shows its effect. Checked in an app made by `new` with a stand-in read-only command in its scratch copy, under a 4x slower processor and a slow network: typing its name in the palette and Enter opened "Count Notes" with `count: 1`, `first: hello` and the ids; no layout shift without input (screenshot read).

## The status bar says when the engine runs old code, and a question says what will run · 0.9.0 (src/ui/status.ts, src/styles/status.css, src/io/api.ts, src/io/outside-agents.ts)

Every 15 seconds while the engine is connected, and at each reconnect, the status bar reads `/api/health`; when `restart` is true its message says, in the warning colour, that the engine is running older code than is on disk and to restart the app. The sentence stays until the engine runs the new code; a passing notice may cover it for its six seconds and then gives the line back, and an error is never replaced by it. The message is the existing `minmax(0, 1fr)` column, so text arriving there moves nothing.

An outside agent's question now shows the engine's `what` (`run Add Note (note.add)`) and its `lines`, one per argument, through the dock's existing `notes` slot; with neither, the old wording stays. Checked in an app made by `new`, served by its engine under a 4x slower processor: one engine file touched while the page was open brought the sentence within 18 seconds, with no layout shift; a question from the MCP bridge showed "It asked to run Add Note (note.add)." and "text: Call the plumber on Monday" (screenshot read).

## On a Mac the top bar keeps the window buttons' corner free from the first paint · 0.9.0 (index.html, src/app.ts, src/styles/topbar.css, src/styles/tokens.css)

The desktop shell gives the Mac window an overlay title bar with its title hidden, and places the close, minimise and zoom buttons inside the window's top row, 14 pixels from the left. Nothing in the window knew they were there, so they sat on top of the menu button and the app's name, as a made app's first Mac build showed. The page's first script, which already sets the theme before anything paints, now marks the root `data-shell="mac"` when the shell's own script is present (`__TAURI_INTERNALS__`, which the shell adds before the page's scripts run) and the system is a Mac; the top bar then starts `--mac-buttons-w` (78 pixels) from the left, so the space is held at the first paint and nothing moves later.

In a browser, or in the shell on Windows and Linux, which keep their own title bars, nothing changes. With the system title bar gone the window could not be dragged on a Mac, so the top bar and the name carry `data-tauri-drag-region` there (the capability already allows `start-dragging`). Checked in an app made by `new`, built and served by its engine on a lane port, in headless Chrome told it is a Mac (a Mac user agent, `navigator.platform` MacIntel and the shell's marker) and, for comparison, as a plain browser, both under a 4x slower processor and a slow network on a hard reload: the menu button at 78 pixels with the marker and 8 without, three circles drawn where the shell puts the buttons clear of it, and no layout shift in either. Not run on a Mac: no Mac is available here.

## Command stands where Ctrl does, and keys are written in the Mac's own order · 0.7.0 (src/ui/dom.ts, src/ui/commands.ts, src/ui/dock-focus.ts, src/dock-adapter.ts, the harness pack)

The window already mapped `Mod` to Command on a Mac, but by halves: Control held on a Mac and the Super key held elsewhere were ignored, so Ctrl+K on a Mac and Super+Ctrl+K on Linux ran the palette; the key was read from the character typed, which Option changes on a Mac; Option was written "Alt" and the words came in the order Ctrl, Alt, Shift on every system; a held key repeated the command; and inside a dock terminal no window key reached the window on a Mac, where a terminal never sends a Command chord to its program. Written from FormAnything's design in words for its own window, in this template's words. The Mac is decided once, at load, in `ui/dom.ts`: the client hints platform where the browser gives one, else the platform property (Mac, iPhone, iPad, iPod), else the user agent; the desktop shell's system webview on macOS answers through the same rule. `comboOf` reads letters and digits by key code, adds a part no command uses when the other system's modifier is held, and gives nothing for a repeat or while an input method composes. `keyLabel` writes Ctrl, Alt, Shift and the key on Linux and Windows, unchanged, and Option, Shift, Cmd and the key on a Mac (`Shift+Cmd+Z`). `commands.add` refuses the keys the system or text editing owns (Mod+Q, W, H, Alt+H, M, Tab, the backquote, Space, C, V, X, A and Shift+3 to 5), keeping the command without its key and saying so in the console; the template's `Mod+Z` and `Mod+Shift+Z` stay, because the shortcut listener already leaves them to a text field. The dock adapter gives the module its chord test and its label from the same two functions, and on a Mac passes a Cmd chord of a window command without Option or Shift out of a terminal or the dock's chat; elsewhere nothing leaves a terminal but the dock's key, as before. The focus keeper uses the same chord test. Checked in an app made by `new`, its window built and served on 9110, in headless Chrome told it is a Mac (platform MacIntel, client hints macOS, a Mac user agent) and with no override, under 4x CPU and a slow network: as a Mac, Cmd+K opened the palette and Ctrl+K did not, the palette and the top bar read Cmd+K, Cmd+Z and Shift+Cmd+Z, Cmd+J opened and closed the dock with its hide button reading Cmd+J, Cmd+K opened the palette from the dock's chat and from a shell tab while Ctrl+K in the shell did not, Cmd+Z outside a field undid and Ctrl+Z did nothing; with no override, Ctrl+K and Ctrl+J worked, Meta+K did nothing and every label read Ctrl as in 0.6.0. Layout shift without recent input 0 in both runs. Not run: a Mac, its keyboard and the system webview.

## The dock no longer takes the focus the person put on the page · 0.6.0 (src/ui/dock-focus.ts, src/dock-adapter.ts)

With a terminal tab open when the window loads, the family's dock module focuses the terminal once its emulator has loaded, which on a slow computer is a second or more after the page is usable. A person who had already clicked into the note field found their typing going to the shell. The module is not edited, so `ui/dock-focus.ts` keeps the page's focus: the last gesture decides whether the dock was asked for (a pointer press inside the dock or on a control whose command starts with `dock.`, Tab, the dock's own Cmd or Ctrl+J, a key typed inside the dock, or the two dock commands run from the palette, which call `invite`); when focus enters the dock without that, it goes back to the last element focused on the page, or leaves the dock's element when there is none. The consent card and the first-run guide are outside the dock's element and are not held back. Checked in an app made by New and run from FormAnything's Build pane, under 4x CPU and a slow network: with a terminal tab open and the note field clicked at load, the focus stayed in the note field for 16 seconds (before: in the terminal after one second); Cmd or Ctrl+J, the dock's New Terminal, the top bar's dock button and Tab still reached the dock.

## A note that comes back late slides the others down instead of shifting them · 0.6.0 (src/ui/notes-view.ts, src/styles/notes.css)

Undo of a removed note puts it back in its place, and the notes below it move down. When the engine answered within half a second of the key, the browser counted that as caused by the key; when it answered later, it counted a layout shift of about 0.007 with nothing to excuse it. The list now records where each row was before it is patched, and every row that the patch moved is drawn at its old place by a `transform`, then let go two frames later, so it slides to its new place over `--transition-fast` (at once with reduced motion). A row's place in the layout changes in the same frame as before, but what is drawn does not jump, and a change of `transform` is not a layout shift. Checked in an app made by New, run by FormAnything's Build pane on 9174 and 9176, under 4x CPU and a slow network with every `/api` answer held back 1.5 s: add, remove, Ctrl+Z, Clear and Ctrl+Z gave no layout shift (before: 0.007 at the undo), and the same with no delay.

## The notes column keeps its place when the dock at the right comes and goes · 0.6.0 (src/styles/notes.css, src/styles/tokens.css)

With the dock at the right, hiding or showing it changed the width of the notes column, so its right-hand buttons (Clear, Add) jumped by the dock's width in one frame: a layout shift with input of 0.0039 at 1280 by 800 and 0.0013 at 1920 by 1080. FormAnything's window lane found the same fault in its own panes this version. The dock module is never edited, so the column now has a largest width, `--main-max-w` (960 pixels), and sits at the left of the main area: wherever the window leaves that much beside the commands column and an open dock, nothing in it moves when the dock is toggled. On a narrower window the column still narrows, in one frame, since there is no room to keep. Checked in an app made by `new`, served on a lane port, in headless Chrome under a 4x slower processor and a slow network: at 1920 by 1080 hiding and showing the right-hand dock recorded no layout shift at all (screenshot read); at 1280 by 800 one shift with input of 0.0039 on hiding, as before; a full walk (load, reload, notes, palette, dock at the bottom and the right) had layout shift 0 without input and no console error.

## An empty icon until the app has its own · 0.6.0 (index.html, ../docs/NEW_APP.md)

The template carries no icon, since an app's icons are its owner's art, so every page load asked the engine for `/favicon.ico` and the console of every made app opened on a 404. The page now names an empty icon (`<link rel="icon" href="data:,">`), which the browser takes without a request, and `docs/NEW_APP.md` says to replace it with the app's own favicon when it has one. Checked in an app made by `new`, built and served on a lane port, loaded in headless Chrome under a 4x slower processor and a slow network: no request for `/favicon.ico` in the engine's log and no console error.

## The revision in the status bar has its width before it grows · 0.6.0 (src/styles/status.css, src/styles/tokens.css)

The status bar's revision is right-aligned in an `auto` column, so the first change that took it from one digit to two (an undo from revision 9) moved its left edge, a layout shift without input that the walk of a made app measured at 0.000005. The column now holds `--status-rev-w`, 15 characters, which fits "Revision 99999", and the text sits at its right. Checked in an app made by `new`, served on a lane port, in headless Chrome: setting the revision to 9, 10, 100 and 99999 kept its box at the same left edge and width and recorded no layout shift; the strip screenshotted and read.

## The dock at the right is wide enough for its chat bar, and its guide waits for a dialog · 0.6.0 (src/dock-adapter.ts)

At its old 440 pixels the right-hand dock cut its chat bar (mode, Stop, Continue in Claude Code, New Chat) at the window's edge, and the first-run guide could start over an open dialog. The dock module is never edited, so the adapter asks for what an app made from this template already asked for: at least 520 pixels at the right and 560 by default, keeping 640 for the commands column and the notes (a window under 1,160 pixels docks at the bottom), and `firstRun()` answers false while any of the window's dialogs is open. Checked in an app made by `new`, served on a lane port, in headless Chrome at 1280 by 800 under a 4x slower processor and a slow network: the dock moved to the right is 560 pixels with the whole chat bar, screenshot read; the type check passes; layout shift without input 0 across opening, moving and hiding the dock.

## The palette's right column shows its words whole · 0.6.0 (src/styles/palette.css)

A made app's palette cut every row's right column to a few letters ("no...", "Wind...") with room to spare: the column was an `auto` grid track holding an item with `max-width: 40%`, a percentage of the very track it sizes, which the browser settles small. The column is now `minmax(0, max-content)` and the item has no percentage, so the command's name, group and keys show whole and the title takes what is left, still ending in an ellipsis when it must. Checked in an app made by `new`, built and served on a lane port, in headless Chrome at 1280 by 800 under a 4x slower processor and a 400 kbps network with 400 ms latency: every right column whole (its scroll width within its width), the screenshot read; layout shift 0 without input, two shifts of 0.0007 and 0.0003 with input as the palette opened and filtered.

## The Tauri packages follow the shell's crate · 0.6.0 (package.json, package-lock.json, ../NOTICE.md)

The window pinned `@tauri-apps/api` 2.12.4 and `@tauri-apps/cli` 2.11.4 while `src-tauri/Cargo.lock` holds the `tauri` crate 2.12.5, so the command line that bundles the app was one minor line behind the shell it bundles, and the api one patch behind the crate it talks to. Both are now 2.12.5, the crate's own version, exact as every pin. The lock was written by `npm install --save-exact --package-lock-only` in a made app under a scratch folder and carried back by hand: it differs from npm's only in the app's name. `npm ci` there installed it and `npx tauri --version` printed `tauri-cli 2.12.5`. An app made from this template has run these two pins through its own desktop build.

## A hairline space token · 0.2.0 (src/styles/tokens.css, controls.css, panel.css, palette.css)

The focus ring, the panel list and the palette list wrote 2px and 1px as literals, against the rule that spacing comes from tokens. `--space-hair` (2px) joins the spacing scale; the ring uses it with `--line-w` as its offset, and the two lists use it as their gap.

## One name for the engine's port · 0.2.0 (vite.config.ts, ../setup/boot_frontend, ../setup/boot_frontend.bat, the harness skill)

The Vite config read `FORMLINGO_BACKEND_PORT` while every script and the engine use `FORMLINGO_PORT`, and `boot_frontend` copied one into the other. The config now reads `FORMLINGO_PORT` itself, the copy is gone from both boot scripts, and the harness skill names the one variable. The Vite config entry further down speaks of the old name.

## The first page and the scroll bars are written for the starter · 0.2.0 (index.html, src/styles/scrollbars.css)

A provenance review found the page's first style block, its theme script and the scroll bar rules matching FormAnything's GPL-3.0-only window, which this Apache-2.0 template may not take from. Both are written again: the ground colour sits on `:root` for each theme, the script only switches to light when that was the kept choice (the page starts dark), and the scroll bars are thin, on the line colour, with no border literal.

## A parameter's length limit reaches its field · 0.1.0 (src/io/catalogue.ts, src/ui/param-form.ts)

The engine's catalogue gives each parameter as `{name, type, summary, required}` and, for text with a limit, `maxLength`. The reader keeps it and the parameter form sets it on the field, so a person cannot type past what the engine will accept and then read a refusal; a field reused for a parameter without a limit has the attribute removed. The engine still checks, since the command line and agents do not go through this form.

## The dock gains Chat and the outside-agent questions · 0.1.0 (src/dock-adapter.ts)

This replaces two sentences of the adapter entry below. The engine lane did port a Chat service and a consent service, both at FormVis's paths, so the adapter now gives the module three more members, written as FormVis's adapter writes them: `chat` (status, start, send, stop, answer, the three modes, and a subscription that opens the stream socket, hands each JSON message to the module as an event and reports open and close; a status call that fails is `null`, which the module reads as not reachable), `consent` and `storedChoice`, both from `outside-agents.ts`. Chat is the first tab in `tabs().builtin`, as in FormVis, because it is the one a person who has never opened a terminal can use. Without a standing choice the module shows the Outside agents entry in its menu, where the person can allow or block every agent.

## Outside agents are asked in the window, FormVis's way at the starter's size · 0.1.0 (src/io/outside-agents.ts)

The engine lane made outside agents wait for the person (dock contract clause 15) with FormVis's routes, so this is FormVis's `outsideAgents` without its window preferences and legacy keys. A question arrives on the live channel as `consent` with `{id, tool, client, wait}` and becomes the dock's request: "It asked to use cmd note add", the agent's name, deny, once or always (always for this agent, or for every agent when it gave no name), Escape as deny, and the engine's remaining wait as the expiry. `consent_done` (answered elsewhere, timed out, refused because the engine stopped) withdraws it. When the dock subscribes, and whenever the live channel reopens, the module asks `GET /api/mcp/bridge/questions` what is still waiting, shows what is new and withdraws what is gone, which covers a reload of the window. An answer posts `{id, result: {allowed, once}}`; always is `once: false`, which the engine stores as a standing yes for the agent by name. The standing choice (ask, allowed, blocked) is the engine's: read from `GET /api/agents` with its broken seal flag, set with `POST /api/agents/choice`, so FormVis's local fallback for a blocked state is not needed.

## The Chat client uses FormVis's paths, where the engine lane put them · 0.1.0 (src/io/chat-api.ts)

FormCAD has no Chat, so the engine lane ported FormVis's Claude Code service, at FormVis's paths under `/api/agent/claude`: `GET status`, `POST start {mode, fresh}`, `POST send {text}`, `POST stop`, `POST permission {id, allow}`, and the WebSocket `stream` with the key in its query. This client is those six calls and nothing else; the dock module draws the conversation from the events the stream sends (dock contract clause 12). The modes are FormVis's three, ask, auto-edits and plan.

## The live channel carries the engine's other events by name · 0.1.0 (src/io/live.ts)

The engine also uses `/api/live` to tell the window that an outside agent is waiting for an answer (`{"type": "consent", ...}`) and that a question ended (`{"type": "consent_done", ...}`). Rather than a typed method per event, `live.on(type, fn)` hands any message other than `doc` to the modules that asked for that type, as the parsed object; the module checks the fields it needs. `doc` keeps its own typed path because the document store depends on the revision being a number. An event no module asked for is dropped, as before.

## The window ignores its own installed and built folders · 0.1.0 (.gitignore)

`node_modules/` and `dist/` are ignored by a `.gitignore` beside `package.json`, so the window's folder stays clean wherever it is copied: inside FormAnything's `kit/`, where the repository's own ignore list names only its root `frontend/dist/`, and in a new app before its root ignore list exists. The contract checker skips both folders by name; `kit/tools/kit_hashes.py` at 0.1.0 skips only `__pycache__`, so until it learns these two names the folders must be absent when the kit's hash list is written.

## The splash is FormCAD's, with a plain placeholder mark · 0.1.0 (public/splash.html)

The desktop shell opens a small hidden splash window first (contract 4.9) and shows the main window once it has painted. The page is FormCAD's splash: a rounded card, the mark, "Starting FormLingo" and a bar that runs to 92 percent on its own and is finished by `window.formlingoSplashDone()`, which the shell may call just before it closes the splash. The family's apps show their icon here; the owner is drawing the icons and no app may invent or borrow one, so the mark is an inline SVG of a plain rounded square with the letter F in Inter, to be replaced by the app's own icon when it exists. The bar is one flat accent colour rather than FormCAD's four-colour gradient, which belongs to the family's marks. The page is static and self-contained: its colours are the dark theme's tokens written out, because it loads no stylesheet, and it reads the Inter face from `public/fonts` by a relative path so it works from the dev server and from the built folder.

## The dock adapter is FormCAD's, with the starter's words · 0.1.0 (src/dock-adapter.ts, src/main.ts)

The adapter is the only place the dock module meets this app (contract 6.15). It follows FormCAD's `agent-dock.ts` member for member: the dock places itself (`own` placement, kept under `formlingo.agentDock`, 280 pixels high or 440 wide by default), offers a shell, Claude Code, Codex, Cursor and Antigravity, opens each through the terminal client, streams each tab over its WebSocket as JSON `input` and `resize` frames out and text (or a binary `{"type":"exit"}` frame) in, and reads the agent programs' status in one request with the engine's `contract` field dropped. Errors map to the module's kinds from the engine's fixed `code` when it sends one (`refused`, `unreachable`, `not_installed`, `old_engine`, `busy`) and from the HTTP status otherwise, as FormCAD does. The dock's buttons and fields use the window's control classes, its sentences get the app's name, noun and start command, and it repaints its terminal colours when the theme changes. There is no Chat member: FormCAD's engine has no chat service to port, so the module hides Chat (dock contract clause 12 lets an adapter leave it out); an app that adds one gives `chat` here. No consent member either: outside agents reach the starter only through its MCP route. The module mounts before the status bar; the adapter adds `dock.toggle` and `dock.terminal` window commands and a top bar button that lights while the dock is open. `Mod+J` itself belongs to the module, so the window command carries no key, only the label.

## The terminal routes are FormCAD's, path for path · 0.1.0 (src/io/terminal-api.ts)

The engine lane ports FormCAD's terminal and agent services under the same paths, so this client is FormCAD's `io/terminal-api.ts` with the starter's key: `GET /api/terminal` lists the caller's tabs as `{terminals}`, `POST /api/terminal` opens a shell with `{cols, rows}`, `POST /api/terminal/agent` opens an agent program with `{kind, cols, rows}` and an optional `prompt` or `resume`, `POST /api/terminal/{id}/restart` restarts one, `DELETE /api/terminal/{id}` closes one, `GET /api/agents/status` reports the agent programs (and the dock contract version under `contract`), and each tab streams over the WebSocket `/api/terminal/{id}/stream` with the key in its query. Antigravity is listed beside Claude Code, Codex and Cursor because the 2.2 module knows it and FormCAD offers it.

## The dock is themed and placed by one file outside its folder · 0.1.0 (src/styles/dock-tokens.css, index.html)

As in FormVis's `dock-tokens.css` and FormCAD's `agent-dock.css`, the dock module reads only `--dock-*` properties and this file sets every one it needs from the window's tokens, on `:root` and on `.ft-dock`, so the dock follows the theme with nothing written in the module. The sizes the module would otherwise default (control height, icons) are set from the window's control and icon tokens too. Placement: the module writes `data-ft-dock`, `data-ft-dock-side` and `--ft-dock-size` or `--ft-dock-wsize` on `<html>`, and this file turns them into the shell grid's dock row (under the panel and the main area, at most 70 percent of the height) or dock column (beside them, at most 60 percent of the width). The track is zero while the dock is closed, so a closed dock takes no space and opening it resizes the grid rather than covering the notes. `dock.css` and this file are linked last so they win over the shell's rules where they meet.

## The shared dock module 2.2.1, copied byte for byte · 0.1.0 (src/dock/)

The family's agent dock (Terminal, Claude Code, Codex, Cursor, Antigravity, and Chat where an engine offers it) is one module that every Form app carries unchanged, so `src/dock/` is FormVis's folder copied with `cp`: sixteen files, `MANIFEST.json` naming module `dock`, version 2.2.1, and the SHA-256 of the other fifteen. All fifteen were hashed after the copy and match, with none missing and none extra, which is what contract 6.14 checks. The folder is never edited here; the app reaches it only through `src/dock-adapter.ts` and themes it only through `src/styles/dock-tokens.css`, and a new module version is taken by copying the folder again. The owner confirmed on 26 November 2026 that the module may travel in this Apache-2.0 template with attribution. The folder compiles under this window's strict options as it is.

## Thin scrollbars in the theme's line colour · 0.1.0 (src/styles/scrollbars.css)

FormCAD hides every scrollbar; the starter keeps them, thin and in `--line-2`, because its lists (the notes, the panel, the menu) are the kind a person scrolls with a mouse and should see the end of. Both the standard properties and the WebKit pseudo-elements are set, since the desktop shell renders with WebKit on two of its three systems. `transparent` is a colour keyword, not a raw colour, and every visible colour comes from the tokens.

## The status bar says whether the engine is there, and the last thing worth saying · 0.1.0 (src/ui/status.ts, src/styles/status.css)

Four cells in a fixed grid: the live channel's state as a dot and a sentence (connecting, connected, not reachable), the latest notice, the document's revision and the app's name and version from `version.ts`. Every cell is created at mount and only its text or a data attribute changes, so a stream of revisions repaints one cell. A notice clears itself after six seconds unless it is an error; an error stays until the next notice or until the engine is reached again, so a person who looked away still sees why their note did not appear. The message cell is a polite live region so a screen reader hears refusals too. The dock places its own controls before this bar.

## A restarted engine may repeat a revision number · 0.1.0 (src/ui/doc-store.ts)

The store first skipped any fetched document whose revision equalled the one shown. An engine that restarts counts revisions from the start again, so after a restart and three edits it can report the same number the window last saw for a different list, and the window would keep showing the old notes. The store now compares the notes themselves (texts by id, removals and order) and skips only when the revision and all of those match; listeners are still called only on a real difference.

## The notes view patches only the rows that changed · 0.1.0 (src/ui/notes-view.ts, src/styles/notes.css)

The main area is the starter's one document: a head with the title, the count and Clear, a field to add a note, and the list. All of it is written once at mount. When the document store reports a revision, `patchList` keeps every row by note id: a new id gets a new row, a removed id loses its row, and the text of a row is written only when the store named that id as changed, so a note added by an agent does not touch the other rows, and a person's text selection in an untouched row survives. The count, the empty line and the Clear button are compare-before-write. Add sends `note.add {text}`, the cross on a row sends `note.remove {id}`, Clear sends `note.clear`; the window shows the result only when the revision comes back (`run.ts`). The field is emptied only if the engine accepted the note and the person has not typed something else meanwhile. The remove button appears on hover and on keyboard focus so it is reachable without a mouse. Note text keeps its line breaks and wraps long words.

## The left panel shows the catalogue as a list a person can click · 0.1.0 (src/ui/side-panel.ts, src/styles/panel.css)

The starter's left panel is the third reader of the catalogue, beside the palette and the menu: every engine command with its title, its name in the monospace face and its sentence as the tooltip, run with one click (or its parameter form). It makes the loop of contract 5.1 visible in the first window an author sees: add a command to the engine, restart it, and it appears here. An app replaces this panel with its own (a layers list, a file tree) by changing this one module. Rows are patched by command name; until the engine answers, one line says the panel is waiting.

## The menu is made from the same two lists as the palette · 0.1.0 (src/ui/menu.ts, src/styles/menu.css)

One menu under the menu button, in two groups: the engine's catalogue, then the window's commands with their keys. Both groups are patched with `patchList` from the catalogue and the window registry, so the menu cannot list a command the palette does not, and a command the engine adds shows in both. A catalogue command that takes parameters ends in three dots and opens the parameter form. The menu's nodes are created once inside the shell's markup and shown by `hidden`; it closes on Escape (focus back to the button), on a click outside, and after a choice. Arrow keys move between items. It asks the engine for the catalogue again each time it opens. FormCAD builds a menu bar from a hand-written `menu-spec.ts`; the starter has no such spec because the catalogue is the spec (contract 5.1).

## The top bar holds the menu, the name and four tools · 0.1.0 (src/ui/topbar.ts, src/styles/topbar.css)

Left to right: the menu button, the app's name, then undo, redo, search and the theme switch. The module registers the window commands behind those buttons (`palette.open` on `Mod+K`, `edit.undo` on `Mod+Z`, `edit.redo` on `Mod+Shift+Z`) and draws each button from its command, so a button's tooltip always names the same title and key the palette shows. The buttons carry `data-cmd`, so the shell's one click handler runs them. The theme button shows the theme it switches to (the sun in the dark theme) and is the only node the module changes after mount. The palette is built on first use, not at start. The top bar sits on the chrome layer so the menu that hangs from it covers the panels below.

## index.html decides the theme, then loads the styles, then the code · 0.1.0 (index.html, src/main.ts)

The order in the head is the zero flash law written out. A small inline style paints the page background in the chosen theme's colour and keeps `#app` hidden; the inline script sets `data-theme` from local storage (contract 4.8 asks for it before the module script); the stylesheets are plain links, which block the first paint until they load, so no node is ever painted unstyled; the module script comes last. The two background colours in the inline style repeat `--bg-primary` of each theme because the tokens file has not loaded when that rule is needed; they are the only colours outside the tokens file and they are not under `src/`. `#overlay-root` is a sibling of `#app` so dialogs and menus never sit inside the grid. `main.ts` imports `app.ts` and then each feature module, whose import is how it registers itself, and calls `startApp`. Checked with `npm run build`: the built page keeps the inline script before the module script.

## The theme is one attribute on <html>, chosen before the first paint · 0.1.0 (src/ui/themes.ts)

The choice is `dark` or `light`, kept in local storage under `formlingo.theme`. `index.html` reads it in an inline script before any stylesheet or module loads and sets `data-theme` on `<html>`, so the first paint is already in the right theme (contract 4.8); `themes.ts` changes the same attribute later and tells its listeners, which is how the dock repaints its terminal colours. FormCAD's thirty named profiles, accent picker and intensity are left out: a starter carries the mechanism, and an app adds profiles as further `[data-theme]` blocks in the tokens file. The window command `theme.toggle` switches between the two.

## app.ts mounts the shell once and lets features find it · 0.1.0 (src/app.ts)

The composition root, after FormCAD's. `startApp` writes the shell's markup into `#app` once (it refuses a second time, so nothing can rebuild it), collects the hosts each feature fills (the menu, the top bar's tools, the left panel, the main area, the status bar), then calls every `onShellMounted` hook a feature module registered when `main.ts` imported it. A feature is therefore one module and one import line; `app.ts` does not know the features (contract 4.12). After the hooks it starts the engine side: the catalogue, the document store and the live channel, and fetches the catalogue again whenever the channel reopens, because a restarted engine may have new commands. Clicks on any `[data-cmd]` button run that window command, and window keys run from one listener that stands aside while a dialog is open, ignores plain keys while a field has focus, and leaves `Mod+Z` inside a field to the field's own undo. `#app` stays hidden until the fonts are ready or 2.5 seconds pass, then `revealApp` shows the finished window in one paint.

## The shell is one grid whose tracks never change shape · 0.1.0 (src/styles/shell.css)

Four rows (top bar, the work area, the dock, the status bar) and three columns (left panel, main area, a right dock), each sized from a token or a custom property, so the layout is known before any script runs and nothing a script does later can push a region sideways: filling the panel, the notes or the status line writes inside a box whose size is already fixed. The dock's row and column are `--ui-dock-h` and `--ui-dock-w`, zero until the dock is open; `dock-tokens.css` sets them from the dock module's own attributes, the way FormCAD's `agent-dock.css` does. Below 720 pixels the left panel's track closes and the panel is hidden rather than squeezed. The window is not selectable as text except inside fields and notes, as in the other Form apps.

## The palette lists the engine's catalogue first, then the window's own commands · 0.1.0 (src/ui/command-palette.ts, src/styles/palette.css)

FormCAD's palette, with its fuzzy scorer copied unchanged in substance (word starts and camel humps score higher, gaps cost, long titles cost a little) and made safe for `noUncheckedIndexedAccess`. It searches each catalogue command by title and by name, and each window command by title and group, puts recently run ones first while the query is empty, and runs the choice through `invoke`, so a command with parameters opens its form. The twelve result rows are built once and filled in place; the list keeps the height of twelve rows whatever the count, so typing never moves the dialog. The palette asks the engine for the catalogue again each time it opens and repaints if the answer changed while it is open, so a command added to a running engine shows without a reload. Opened with `Mod+K`.

## Every change is a request; the window waits for the revision · 0.1.0 (src/ui/run.ts)

`runCommand(name, params)` posts `{name, params}` to `/api/commands/run`; `undo` and `redo` post to `/api/undo` and `/api/redo`. None of them changes what the window shows. The engine applies the change, bumps the document's revision and says so on the live channel, and the document store fetches and the view patches. One path for every change means a note added from the window, from the command line or by an agent through MCP arrives the same way, and the window can never show a change the engine refused. A refusal goes to the status bar in the engine's words. `invoke(cmd)` is what the palette, the menu and the left panel call: it runs a command with no parameters at once and opens the parameter form otherwise.

## A command with parameters asks for them in a form made from the catalogue · 0.1.0 (src/ui/param-form.ts)

The palette and the menu can run any command in the catalogue, including ones the window has no special view for, so a command that takes parameters opens one form whose fields are read from its `params`: the name as the label, the summary under it, a number field for numeric types and a text field otherwise, `required` when the catalogue says so. Field rows are kept and reused, more are added only when a command needs more than any before it, and the unused ones are hidden; the form is not rebuilt per command. Empty optional fields are left out of the request so the engine applies its own defaults. The form closes only when the engine accepted the command; a refusal leaves the typed values in place and the engine's sentence in the status bar.

## Five control classes, and the dock borrows them · 0.1.0 (src/styles/controls.css)

`ui-btn`, `ui-btn-primary`, `ui-icon-btn`, `ui-input` and `ui-note` are every control the starter draws, sized by the control tokens and coloured by the theme tokens. They are also the classes the dock adapter hands the shared dock module (`classes` in its adapter), so the dock's buttons and fields look like the window's without the module knowing any of this app's names. `ui-icon` sizes every inline icon from `--icon`. Focus is drawn with the accent line on `:focus-visible` only, so a click does not leave a ring and a key press always does.

## Messages go through one notice channel to the status bar · 0.1.0 (src/ui/notice.ts)

Any module can say one sentence to the person (`notice(text, tone)`) without knowing where it is shown; the status bar listens and shows the latest. An engine refusal is shown in the engine's own words, because the engine knows why it said no. The starter has no toast stack: one line in a bar that is always there cannot push the layout, and a template should not carry a second way to say the same thing.

## One dialog frame, built once and shown by the hidden attribute · 0.1.0 (src/ui/dialogs.ts, src/styles/dialogs.css)

A smaller form of FormCAD's `Dialog`: a scrim, a frame with a head, a body and a foot, a close button, Escape and a click on the scrim to close, and focus given back to where it was. Each dialog builds its nodes once, hidden, in `#overlay-root`, and opening or closing it flips `hidden`; nothing is rebuilt, so opening the palette twice shows the same nodes. FormCAD's dragging, remembered positions and translation hooks are left out because the starter has two dialogs and no languages. Keys pressed inside a dialog stop at its scrim, so the window's shortcuts do not fire while someone types in one. `anyDialogOpen()` lets the shortcut handler stand aside too.

## Window commands are a short second list, for what only the window can do · 0.1.0 (src/ui/commands.ts)

Opening the palette, switching the theme, showing the dock, undo and redo are not work on the document, so they are not in the engine's catalogue; they are registered here by the module that owns them, with a title, a sentence, an icon, a group and an optional key. The palette and the menu list them after the engine's commands, so a person finds both in one place. Keys are written `Mod+K`, `Mod+Shift+Z`, where `Mod` is Command on a Mac and Control elsewhere, and are shown that way. A module that registers an id already taken replaces it, so an app can change a starter command without editing this file.

## The document store mirrors the engine and names what changed · 0.1.0 (src/ui/doc-store.ts)

The starter's one document is a list of notes the engine owns; the window keeps a copy only to know what to repaint. The store fetches `GET /api/doc` at start, whenever the live channel reports a revision other than the one shown, and whenever the channel reopens (a restarted engine may have a different document and sends nothing until the next change). It compares the new notes with the old by id and tells its listeners which ids are new or edited and which left, so the view patches those rows and leaves the rest alone. Fetches never overlap: a revision that arrives during a fetch sets a flag and the store fetches once more when the first one lands, so a burst of edits from an agent costs at most two requests. Nothing in the window writes to the store; every change goes to the engine as a command and comes back as a revision.

## The window keeps no command list of its own: it reads the engine's · 0.1.0 (src/io/catalogue.ts)

Contract 5.1 asks for one catalogue that the palette, the MCP tools, the command line and the skills are all made from. In the starter it lives in the engine, so the window asks `GET /api/commands` and builds its palette, its menu and its left panel from the answer; adding a command to the engine adds it to all three with no change here. Each entry is `{name, title, summary, params}`. The reader is lenient about two things another lane decides: the answer may be the list itself or `{"commands": [...]}`, and `params` may be a list of names, a list of `{name, type, summary}` objects, a name to type or object map, or a JSON Schema object with `properties` and `required`; all of them become one list of `{name, type, summary, required}`. A `read_only` flag is kept when the engine sends one. Listeners are told only when the list really changed, so a refresh that finds the same catalogue repaints nothing.

## The live channel is one WebSocket that says only which revision is current · 0.1.0 (src/io/live.ts)

After FormCAD's events client, cut down to the one event the starter has. The window opens `/api/live` as a WebSocket with the key in its query and listens for `{"type":"doc","revision":n}`; anything else is ignored, so an engine that adds events later breaks nothing here. The event carries no notes on purpose: the window fetches the document when the revision is newer than the one it shows, so a missed message costs nothing and a burst of changes costs one fetch. A dropped socket reconnects after 0.5 seconds, doubling up to 10 seconds with a quarter of jitter, so a restarted engine is found again without a reload and several windows do not knock at once. The link state (`connecting`, `open`, `closed`) feeds the status bar.

## One fetch wrapper carries the window key to every route · 0.1.0 (src/io/api.ts)

After FormCAD's `io/api.ts`. The engine refuses a write without the window key (contract 4.14), so `call` sends `X-FormLingo-Token` on every request, reads and writes alike, and `socketUrl` puts the same key in the `token` query of a WebSocket address, because a browser cannot set headers on a socket. The key is found in this order: `window.__FORMLINGO_TOKEN` (set by the desktop shell before the page loads, then deleted so no other script reads it), the `formlingo-token` meta tag the dev server writes, and the copy kept in session storage, which survives a reload of the same tab. A failed request becomes an `ApiError` with the HTTP status, the engine's sentence (FastAPI's `detail`, or `message`) and its fixed `code` when it gives one, which the dock adapter maps to the dock's error kinds. Every request gives up after 30 seconds with its own sentence. The routes are the starter's whole surface: health, the command catalogue, the notes document, running a command by name, undo and redo.

## The DOM helpers only write when the value changes · 0.1.0 (src/ui/dom.ts)

A subset of FormCAD's `ui/dom.ts`. Every setter compares before it writes, so a refresh that changes nothing touches no node and the browser has nothing to repaint; this is how the window keeps the zero flash law while the engine pushes revisions at it. `patchList` matches children by `data-key`, updates the ones it finds in place, creates only the new ones, moves nodes only when the order changed and removes the ones that left; it skips leading children without a key, so a list may keep a fixed header or an empty-state line as its first child. `revealApp` adds `app-ready` to the body two frames after it is called and, inside the desktop shell, then tells the shell through `app_ready` that the main window may be shown and the splash closed.

## Icons are a dozen inline strokes in src/ui/icons.ts · 0.1.0 (src/ui/icons.ts)

The module sits where contract 4.10 says an app's icon module should be, and where FormCAD keeps its own, rather than at `src/icons.ts`. Each icon is a 24 unit stroke path drawn with `currentColor`, so it takes the colour of the text around it in either theme. Twelve of the fourteen paths are FormCAD's (menu, search, undo, redo, add, delete, the eraser used for clear, close, sun, moon, terminal, info); `command` and `note` were drawn for the starter. `icon(name)` returns a span with the class `ui-icon` and no inline size: the size comes from `--icon` in the tokens, and a control that wants another size sets it in CSS. An unknown name draws `info` instead of nothing, so a typo shows in the window rather than leaving a hole.

## The fonts are served from public/, not from node_modules · 0.1.0 (public/fonts, src/styles/fonts.css)

FormCAD imports the Fontsource CSS and preloads `/node_modules/@fontsource/...` paths from `index.html`; those paths exist only under the dev server, so the built window preloads nothing. The template copies the five Latin files it uses (Inter 400, 500 and 600, JetBrains Mono 400 and 700) and each family's OFL-1.1 licence from the pinned Fontsource packages into `public/fonts/`, declares them in `fonts.css`, and preloads the same URLs in dev and in the build. `font-display: block` because the window stays hidden until its fonts settle (or 2.5 seconds pass), so a fallback face would never be seen and a swap would only be a reflow. Other scripts fall back to the system face. The two Fontsource packages stay pinned as the source the files are refreshed from.

## One tokens file, dark first, light by attribute · 0.1.0 (src/styles/tokens.css)

Every colour, space, size, radius, type size and layer the window uses is a custom property here, so the rest of the CSS writes no raw colour (contract 4.16) and no numeric `z-index` (4.7). The dark palette is FormCAD's Studio profile and sits on `:root` itself, so the window is dark when no theme was chosen at all; the light theme overrides only the colours, under `:root[data-theme="light"]`, and the mixed tokens (`--accent-line`, `--surface-raised` and so on) follow because they are written as `color-mix()` of the base tokens. Sizes and layers sit in a third block because a theme never changes them. The layer scale is short on purpose: base, raised, chrome, menu, modal, toast and overlay, with `--z-raised` and `--z-overlay` the two the shared dock asks for. An app that needs a new layer adds a step here between two existing ones and nowhere else.

## Vite on 5360 and 5361, the engine on 8360 behind one proxy · 0.1.0 (vite.config.ts)

Written after FormCAD's config. The window serves on 5360 and its preview on 5361, both with `host: false` and `strictPort: true`, so the dev server never listens beyond this computer and never drifts to another port when one is taken (contract 4.4 reads exactly these keys). `/api` and its WebSockets go to the engine on `127.0.0.1:8360`, or the port in `FORMLINGO_BACKEND_PORT`. The proxy reads the engine's window key from `session.token` in the data folder (`FORMLINGO_DATA_DIR`, else the system's application data folder under `FormLingo`) on every request and stamps it as `X-FormLingo-Token`; in dev it also puts the key into a `formlingo-token` meta tag so the window's own WebSockets can pass it. The key is read per request because the engine writes a new one each time it starts. The build keeps one entry, `index.html`: the splash is a static page in `public/`.

## A strict compiler from the first commit · 0.1.0 (tsconfig.json)

The options are FormCAD's (ES2022, bundler resolution, `strict`, `isolatedModules`, no emit, `vite/client` types) plus four the shared dock module is already compiled with before each of its versions is cut: `noImplicitReturns`, `noImplicitOverride`, `noUnusedLocals` and `noUnusedParameters`. A new app starts small, so it is cheapest to start strict; the dock folder passes them unchanged, so turning them on costs the template nothing.

## The window's dependencies are FormCAD's, minus everything about CAD · 0.1.0 (package.json, package-lock.json)

The template pins the eight packages the brief names at the versions FormCAD 0.31.0 pins: Vite 8.3.5, TypeScript 7.0.2, the Tauri 2 API 2.12.4 and command line 2.11.4, Inter and JetBrains Mono 5.3.0 from Fontsource, and xterm 6.0.0 with its fit addon 0.11.0, which the shared dock's terminal needs. Nothing else: no test runner (the family writes no tests until the owner asks), no dialog plugin (the starter opens no files), no icon library. The lock file was written by `npm install` with Node 22. Every installed package is MIT, ISC, BSD, 0BSD, Apache-2.0 or OFL-1.1 for the fonts, except `lightningcss`, which Vite pulls in as its CSS minifier: it is MPL-2.0, used unedited at build time and never shipped in the window.
