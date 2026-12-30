# Changelog

Every release of FormLingo, newest first. Each section is the release notes formcompiler publishes: what changed for the person using the app, then what changed for developers.

## 0.17.2

A small fix for building the app.

For developers:

- The desktop app builds on an Intel Mac that has a newer Python beside 3.12. On Intel and AMD processors the install scripts take Python 3.12 when it is there, the one the translation and speech engine is made for.

## 0.17.1

A fix release: your words, lessons and phrases are kept safe in more cases, lessons stay quick as your word list grows, and answers are graded by what each language needs.

For the person using it:

- **Your data:** when FormLingo's data file is damaged, FormLingo keeps it beside the new one and tells you where it is. Before, it started empty without a word and wrote over the file.
- **Your data:** FormLingo and an agent program can work on your data at the same time and keep each other's changes. Before, whichever saved last erased the other's lessons, words and phrases.
- **Lessons:** checking an answer and finishing a lesson stay quick however many words you have learned. Before, every change rewrote an undo file that could reach hundreds of megabytes. What you could undo before this update is not carried over.
- **Daily goal:** lowering the goal below what you earned today counts the day and keeps your streak. Before, the day was lost.
- **Microphone:** it closes as soon as you skip or leave a speaking exercise or leave Talk, and after two minutes at the latest. Before, it could stay on until you closed FormLingo.
- **Speaking:** a sentence said right in Japanese, Chinese or Thai counts as right. Before, nearly every attempt in the Japanese course was scored 0 percent. Talk now shows its corrections for these languages too.
- **Grading:** marks that change a word have to be right: ハン is no longer accepted for パン, and the same goes for the tones of Vietnamese and Thai and the vowel signs of Hindi, Bengali and Thai. A missing accent, as in "mama" for "mamá", still counts as almost right.
- **Grading:** a typed answer may have one small typo for every eight letters, so "cosa" no longer passes for "casa". Japanese, Chinese and Korean answers get none, and a wrong choice or tile is always wrong.
- **Lesson packs:** a pack you add is always saved in your courses folder, and never replaces a different course of yours.
- **Agents:** an agent outside the window waits for your permission before it checks an answer or exports your phrasebook. When it was started before FormLingo, its requests go to the window as soon as you open the app.
- **Privacy:** the Privacy page and Preferences, Network say where your words go when the tutor runs in Ollama on another computer.

For developers:

- `backend/app/doc/document.py`: an undo step holds only the rows it changed; `formlingo.json` has a new field, `undo`, and FormLingo 0.16.1 still opens it. Two processes on one data folder take turns through `document.lock` and read the document again when the other has written it. A file that cannot be read, or that a newer version wrote, is left alone and answered with 503 and a sentence.
- `@command(..., writes=True)` marks a `read_only` command that still writes a row or a file, so the MCP server asks first; such a command carries `answers` in the catalogue.
- A course may carry `spellings`, other ways to write its words, used when a spoken sentence is compared (`docs/courses.md`).
- `CONTRIBUTING.md` says how contributors keep the credit for their commits.
- `install-desktop` builds FFmpeg 8.0.3 (LGPL) and PyAV 18.1.1 from source and needs nasm and pkg-config, on Windows Visual Studio's C++ tools and MSYS2. PyPI's PyAV links GPL encoders FormLingo does not use, and `freeze` refuses it. Each release attaches FFmpeg's source archive.
- The desktop release's CTranslate2 holds none of Intel's libraries on 64-bit Intel and AMD computers. It comes from formai-binaries, `backend/requirements_desktop.txt` names it, and `freeze` refuses an engine that holds them. In a test on Linux it heard the same words, took 15 to 25 percent longer and needed a third less memory.

## 0.17.0

FormLingo opens on Android, and saves files where you choose. The Android changes were checked on a computer that imitates Android, not on a phone or tablet.

For the person using it:

- **Android, start:** the app showed only `{"detail":"Not Found"}` instead of its window. When FormLingo cannot start, the screen now gives the reason and a Try again button.
- **Android, saving:** Export in the Phrasebook, Save in the transcript and Share in Yours open Android's own save sheet. Before, the files stayed inside the app, where nothing else could reach them. "Saved" comes once the file is written, and closing the sheet says nothing.
- **Android, opening:** choosing a file inside FormLingo uses Android's own file chooser.
- **Android, settings:** the theme, the layout and the other window settings stay after a restart.
- **Android, typing and touch:** lists and menus stay open when the keyboard appears, the field you type in stays in view, and buttons and panel edges are larger. On a phone every panel is a tab, so Path, History, Phrasebook, Progress, Decks and Scenes can be reached.
- **Android, privacy:** the usage statistics that Google's web view can send are turned off.
- **Window:** when the link to the engine goes silent, for example after a long time in the background, FormLingo finds out, connects again and shows what it missed. This holds on computers too.

For developers:

- `backend/formlingo_android.py` imports `formlingo_res`, because Chaquopy unpacks a package only when it is imported. `window_script()` puts the kept window settings back.
- `frontend/src/ui/save-file.ts` saves through `FormlingoAndroid.save` and the Outbox (`backend/app/services/outbox.py`).
- `setup/android_start_check` starts the staged engine as the app would, before every APK and in the checks; `setup/no_telemetry.py` fails when a package that reports use is required.

## 0.16.1

A small fix release: right-clicking the window no longer opens the browser's menu.

For the person using it:

- **Window:** right-clicking no longer opens the browser's menu (Back, Refresh, Save as, Print). Text fields and the terminal keep Cut, Copy and Paste.

For developers:

- `frontend/src/ui/browser-menu.ts` is the family's file, called in `main.ts` before the app starts; the splash and the shell's crash page on macOS have one line of their own.

## 0.16.0

The window works the way the other Form apps do, the agent dock's tour shows only once, and one command starts the MCP server.

For the person using it:

- **Menus:** on Linux and Windows, Alt goes to the menu bar, Alt with a letter opens that menu, F10 opens File, and typing jumps to a row.
- **Lists:** every list you pick from, languages first of all, is FormLingo's own, in the theme's colours, and long ones have a search field.
- **Side panel:** drag its edge to make it wider or narrower; FormLingo remembers it. Double-click the edge for the first width. Its new Agents row opens the agent dock.
- **Agent dock:** its tour comes by itself only the first time you open the dock. Done, Skip or closing the dock ends it for good, also after a restart or an update. Preferences, Agents and the Window menu have Show Agent Dock Tour Again.
- **Preferences:** drag it by its title and it opens where you left it. Up, Down, Home and End move through its sections, a narrow window keeps them as icons, and a new section, Agents, has the dock and the outside agents.
- **Preferences:** opening it no longer reads your saved keys from the system keychain, so no password question comes up. A key is read only when it is used.
- **Start:** the splash shows FormLingo's owl. The theme and the side panel's width stay when FormLingo starts on another port.
- **Windows:** two ways a start could hang are closed. The engine no longer asks a Windows service (WMI) that may never answer, and nothing it loads or starts can wait on the pipe to its window, which stopped FormWav on one PC. Neither was reported for FormLingo. When a start takes longer than 30 seconds, the log says at which step.
- **MCP:** `./formlingo run mcp` starts the MCP server, the same words in every Form app, and `./formlingo run mcp --check` says in one line how many tools it offers. `./formlingo mcp` still works.

For developers:

- `backend/engine_start.py` is the family's start file. `agents/manifest.json` has `mcp.launch`, written by `./formlingo agents sync`.
- `backend/app/core/key_index.py` answers key status from `keys.json` (names and last four characters); `backend/app/core/window_flags.py` keeps the tour's mark behind `/api/window/flags`; `src-tauri/src/window_store.rs` keeps the page's storage.
- The menu keys are `frontend/src/ui/menu-keys.ts`, lists `dropdown.ts` (`data-native` keeps a select as the system draws it), the side panel's edge `side-seam.ts`.
- The checks keep pip's downloads between runs.

## 0.15.0

FormLingo for Android, a tutor that can run with the language model service you choose, OpenCode and Ollama in the agent dock, and FormLingo's own titlebar on Linux and Windows.

For the person using it:

- **Android:** FormLingo runs on Android 14 and newer: tablets, Samsung DeX and Chromebooks with the desktop layout on a wide window with a mouse, touch-sized controls on tablets, and phones with the side panel folded to its icons. Lessons, review, words, the phrasebook, quests and your own lessons work as on a computer. Translating, hearing speech and the tutor on the device need programs that do not run on Android, and say so.
- **Android:** the whole menu row is at the top of the window on every device, and scrolls sideways when it does not fit.
- **Android:** open or share a text, Markdown, subtitle, PDF, Word or image file with FormLingo and it opens as it does on a computer; shared text opens in Translate.
- **Providers:** Preferences has a Providers section. Choose OpenCode, OpenCode Go, Anthropic, OpenAI, xAI, Google, OpenRouter, Ollama, LM Studio or a service of your own, pick its model from its list or type it, and keep its API key. Keys are kept in your system keychain; where none answers, they are sealed in a file only you can read with its key kept apart in your user settings folder (on Android, protected by the Android Keystore). They are never written into your lessons. A key saved by an earlier test build moves over by itself; one that cannot be opened says so and is kept until you enter it again.
- **Talk and images:** the tutor and reading text in a photo can run with the provider you chose: pick "With the provider chosen in Providers" in Preferences, Speech, Talk tutor, or leave it on Automatically, which still uses this computer and then Ollama first. Scenes says which one is talking. On Android this is how the tutor runs.
- **Ollama:** its address is set in Preferences, Providers, so an Ollama on another computer on your network works too.
- **Agent dock:** OpenCode and Ollama join Claude Code, Codex, Cursor, Antigravity and Grok, which is now named Grok Build. A Providers tab shows the services, marks the chosen one and sends the tutor to it. On Android the dock has Providers, Ollama (a server reached by its address, in Termux or on another computer, with its models listed) and Termux agents, which starts Claude Code, Codex, OpenCode or Grok Build installed inside Termux, or shows the two steps Termux needs first.
- **Linux and Windows:** FormLingo's top bar is the window's titlebar, with minimise, maximise and close at the right, dragging and double-click to maximise, and resize edges all round.
- **Linux:** Preferences, General, Use the desktop's titlebar gives the window your desktop's frame, with FormLingo's menus in the row under it; the choice is kept for the next start.
- **macOS:** the menus stay in the system menu bar even when it is slow to build; none are drawn in the window.

For developers:

- `backend/app/tutor/providers.py`, the existing language model path, holds the family's provider setting (contract C2): nine presets, custom entries, `active`, stored in the document's settings as `providers` and migrated from the old `tutor` value and `FORMLINGO_OLLAMA`. The OpenCode preset is `https://opencode.ai/inference/openai/v1`, its model list `https://opencode.ai/inference/v1/models`, and Anthropic-native models go to `https://opencode.ai/inference/anthropic/v1/messages`; a stored `/zen/v1` entry loads at the new base and keeps its model and key. New commands `providers.list`, `providers.set` and `providers.remove`; keys and model lists are routes (`PUT /api/providers/key`, `GET /api/providers/models/{id}`), never commands. A changed address forgets its key. The `tutor` setting takes `provider` and `provider:ID`.
- Keys go through the family's shared store (`backend/app/core/form_secrets.py`, copied unchanged, behind `backend/app/core/keys.py`): the system keychain through `keyring`, otherwise `secrets.sealed` (AES-GCM, mode 600) in the data folder with its key in the user config folder; on Android the data key comes from the shared `SecretKey.kt` and reaches the engine in the process. `cryptography` 51.0.1 and `keyring` 25.7.0 are required in `requirements.txt`; `cryptography` 42.0.8 with `cffi` 1.17.1 in `requirements_android.txt`. Keys an earlier 0.15 build sealed in `provider-keys.sealed` move at engine start. Android takes shared files only from `content:` addresses, and its dock has an Ollama tab (`frontend/src/dock-ollama.ts`).
- Agent dock (contract C3): OpenCode and Ollama are registered at run time through `agent_lookup.register`, the dock module stays at 2.3.1 and unedited, and the window offers only the kinds `/api/terminal/contract` lists. An OpenCode tab gets the tab's MCP server through a private `OPENCODE_CONFIG` file; an Ollama tab runs `ollama run` with the chosen model.
- Titlebar (contract C4): `src-tauri/src/titlebar.rs` builds the main window without a frame on Linux and Windows, reads the Linux setting from `titlebar.json` in the data folder when the window is built, and tells the page through `window.__FORMLINGO_TITLEBAR` before its scripts run; the boot script sets `has-own-titlebar` or `has-desktop-titlebar` before the first paint, never on macOS.
- Android (contracts C5 and C9): `android/` is FormPDF's shell with FormLingo's names (`ai.nodemode.formlingo`, minSdk 34, arm64-v8a), the family's `Termux.kt` and `EngineProvider.kt` unchanged but for the package line, and `backend/formlingo_android.py` with `backend/requirements_android.txt`. `setup/build_android [version]` writes `release-dist/formlingo-[version]-android-arm64.apk`. The window reads `window.__FORM_PLATFORM__` before the first paint.
- Skills: a `providers-and-android` sub-skill in the driving pack and an `android-providers-menus` sub-skill in the harness pack, mirrored by `agents sync`.
- Checked: `npm ci` and `npm run build`; `cargo check --locked`; the engine's `--selfcheck` and MCP `initialize` and `tools/list` over stdio; the Android engine entry started with only the Android packages; `./gradlew help` in `android/`. Not run: the APK, a device, the desktop titlebar on a real Linux or Windows desktop, the macOS menu bar on a Mac, and live provider calls.

## 0.14.1

On a Mac the window can be moved again, its buttons keep their place, and the top bar's buttons are back at the right.

For the person using it:

- **macOS:** the window drags by its top bar, anywhere that is not a button, and a double click there zooms it. Before, almost nothing in the bar moved the window.
- **macOS:** the close, minimize and zoom buttons no longer jump when the window is resized, clicked or brought to the front.
- **macOS:** Undo, Redo, Search, the theme and Preferences are at the right of the top bar. They were drawn at the left, beside the name.
- **macOS:** the menus are in the system menu bar from the first moment; the Windows and Linux menu row never shows in the window, also after a start where the system menu was slow to come.

For developers:

- The top bar's four parts have named grid places, so hiding `.fl-menubar-host` moves nothing. The bar's drag mark is `data-tauri-drag-region="deep"`.
- The first-paint script adds `has-native-menus` with `data-shell="mac"`, and `NativeMenus.build` puts the class back after a build that worked.
- The shell passes `traffic_light_position` to the window builder and no longer moves the buttons itself; `traffic_lights.rs` keeps `set_window_title` and the two numbers.
- Checked with `cargo check` for Linux and for `aarch64-apple-darwin`, and in the built window presented as macOS with Tauri's own drag script. Not run on a Mac.

## 0.14.0

Lessons you can play from the keyboard, a window that keeps the lesson in view at any size, and pairs you can take back.

For the person using it:

- **Window size:** the lesson, the translation and the conversation keep their room when the window is small. The panels beside them narrow first, then step aside, and come back when you widen the window; at 900 pixels and under the side panel folds to its icons by itself. Before, the lesson was a narrow strip at the window's starting size and was not shown at all in a small window.
- **Lessons, keyboard:** press 1 to 4 to pick an answer and Enter to check it, from the first exercise to the last. Enter also checks a sentence you built or pairs you matched.
- **Lessons, matching pairs:** each pair you make shows the same number on both sides, and choosing either side again takes the pair back. After Check, each pair is marked right or wrong, and the footer names the ones to learn.
- **Lessons, Skip:** skipping a speaking or listening exercise, for when you cannot speak or listen right now, is no longer a wrong answer. It is left out of your score, does not end a run of right answers, and does not appear under Mistakes.
- **Lessons:** the question no longer jumps when your answer is judged, and Check and Continue stay in one place.
- **Translate and Conversation:** the two halves sit side by side only when there is room for both, so Save to Phrasebook and the language lists are never cut off.
- **Talk:** each scene says what you will do ("Order a drink and something to eat, then ask for the bill."), the box for a scene of your own shows its whole hint, and the message box says to choose a scene first.
- **Mistakes:** each row says what kind of exercise it was in plain words, and a matching answer is shown as pairs.
- Fixed: Start Review did nothing after the Review panel had been closed.
- Fixed: a recording with no sound left "Listening..." on screen.

For developers:

- **Source installs:** a lesson ended in "Not saved, Internal Server Error" in a checkout installed with `./formlingo install` alone, because the review scheduler `fsrs` was pinned with the optional model runtimes. It is in `backend/requirements.txt` now; run `./formlingo install` again in an older checkout. `setup/freeze_backend` asks for `ctranslate2` to tell whether the model runtimes are installed.
- `POST /api/commands/run` answers a command's `RuntimeError` as 503 with its sentence, and logs the traceback, where it answered a bare 500.
- `lesson.answer` takes an optional boolean `skipped` (speaking and listening exercises only); `lesson.finish` returns `skipped`, and `total` no longer counts skipped exercises. A match answer returns `missed`, the left side of each wrong pair. `talk.scenes` returns `about` for each scene.
- The dock fits its side areas to its own width (`fitSides` in `ui/panel-dock.ts`) without changing the saved layout, and watches its box with a `ResizeObserver`. `.fl-tr`, `.fl-cv` and `.fl-play` are size containers; their one-column rules are container queries.
- Models groups the runtimes that lack packages into one notice. `frontend/package.json` describes FormLingo, not the template.
- `CLAUDE.md` names the app's own code where it named the template's notes, and states the commit identity agents use here.

## 0.13.1

The Intel Mac build again.

For the person using it:

- **Intel Macs:** FormLingo 0.13.0 has no Intel Mac download, because its build stopped while installing the model runtimes. 0.13.1 is built for Intel Macs as well, with onnxruntime 1.31.0 there (the meaning matcher and the voices work as on other computers).

For developers:

- `backend/requirements_models.txt` pins onnxruntime with environment markers: 1.31.0 on `darwin` `x86_64`, where PyPI has no wheel and formcompiler's Intel wheel set carries 1.31.0 for Python 3.14, and 1.32.0 everywhere else.

## 0.13.0

The family's Home, a side panel and the family's Preferences.

For the person using it:

- **Side panel:** the workspaces (Home, Translate, Conversation, Learn, Review, Talk, Words, Models) are in a side panel at the left, as in FormDeck, instead of a row of tabs under the menu bar. Review shows how many words are due and Words how many you have learned. Local only and Preferences are at its foot. The handle on its edge folds it to a minirail of icons, and FormLingo remembers which you chose.
- **Home:** laid out as FormDeck's: the greeting with Translate a Document and Make a Lesson beside it, the Learn a language card with the six courses and Continue Learning, then today's goal, streak, review and quests, and your recent translations as cards.
- **Preferences:** Appearance is now Interface, as in the other Form apps. Themes are swatches in the family's order, with the name of the one you chose below; the accent has ten swatches and a custom colour; the interface size is one row of presets with a custom size below. The themes are now the family's 26: Ember, Violet Haze, Slate, Mono Ink, Deep Ocean, Rose Noir, Terminal Green and High Contrast are back, and Graphite, Dusk, Fjord, Aurora and Cocoa are new. A theme you chose that is no longer listed still applies. GitHub Dark is called Harbor Dark.

For developers:

- `ShellHosts` loses `tabs` and `tabsSide` and gains `side`, `sideList`, `sideFoot` and `sideFold`; the side panel sits in the shell's panel column. `data-side="rail"` on the root, set by the first-paint script from `formlingo.side`, folds it. The command `window.preferences.network` opens Preferences at Network.
- `FAMILY_THEMES` in `ui/themes.ts` is the picker's list; the first-paint table in `index.html` has the five new themes.
- The README's screens are new.

## 0.12.2

The README reads as every Form app's does.

For developers:

- **README:** the family's structure: the centred header with the Download link, the four highlights, Features with the screens, Everything in the box, Built for agents, Under the hood, the network section, Download, Run it from source, Repository, Maintainers and License, as FormCel, FormPDF and FormCAD have them. The words are kept; a trademark line follows the License. Nothing in the app changed.

## 0.12.1

A fix for lessons on FORM-DARK, and the README shows the app.

For the person using it:

- **Lessons:** after a right answer the Continue button no longer disappears on FORM-DARK. Any button under the pointer kept its black text on a near-black background; it now keeps the theme's text colour.

For developers:

- **README:** screens taken from the window: a Spanish lesson as the hero, and Translate, Words, Home and Models below it (`docs/images/`).
- **Registry:** `apps/formlingo.json` says `live` and `apps/products-row.json` says `available`, with the kind `language` instead of the template's `starter`.

## 0.12.0

The FormAI suite release: Grok as the fifth agent, Install buttons, safe program starts on Windows, the AppImage on Wayland and in the applications menu, interface size, and 26 themes with FORM-DARK.

For the person using it:

- **Agents:** Grok (xAI's `grok`, Grok Build) is the fifth program in the agent dock, beside Claude Code, Codex, Cursor and Antigravity, with FormLingo connected through its own `.mcp.json` for each tab. The dock opens on Claude Code when it is installed. A program that is not installed has an Install button that runs its maker's install command in a dock tab, where you see it, and opens the program when it is done; the command palette has Install Claude Code, Codex, Cursor, Antigravity and Grok too.
- **Themes:** 26 themes, with FORM-DARK, a true black AMOLED Black (every background and panel `#000000`), and 13 light themes including the new Paper, Mist, Sage and Blossom. New people start on FORM-DARK with a yellow green accent (`#9af04c`). If you already chose a theme or an accent, you keep it, even a theme that is no longer in the list (Ember, Violet Haze, Slate, Mono Ink, Deep Ocean, Rose Noir, Terminal Green, High Contrast), and you can switch to any of the new ones in Preferences, Appearance. Text on the accent colour turns black or white by contrast, so it stays readable whatever accent you pick, and accent-tinted words are darker on light themes.
- **Interface size:** Preferences, Appearance has presets of 75, 90, 100, 110, 125 and 150% and a custom size from 50 to 200%. The View menu has Zoom In, Zoom Out and Actual Size, with Ctrl or Cmd and `+`, `-` and `0`. The desktop app keeps the size and uses the window's own zoom, so text stays sharp and it opens at your size.
- **Home:** Home starts with the FormLingo mark, its name and "by nodemode.ai". About shows the version.
- **Linux:** the AppImage adds itself to your applications menu with its icon the first time it starts, and says so once with a Remove button; Preferences, General has "Add to the applications menu (AppImage)" to turn it off or on at any time.
- Fixed: Linux AppImage no longer crashes at start on Wayland desktops; it uses the system's Wayland libraries when present; FORMLINGO_BUNDLED_WAYLAND=1 keeps the AppImage's own copies; deb, rpm and Flatpak are not affected.
- Fixed: on Windows, installing or uninstalling over a running FormLingo no longer stops at "Error opening file for writing": the installer ends `formlingo-engine.exe` first.
- Fixed: on Windows, closing FormLingo and starting it again no longer refuses with "already running (engine process ...)". The engine now ends with its window, and a start takes over an engine whose window has closed.
- Fixed: on Windows, Claude Code, Codex, Cursor, Antigravity and Grok start from the dock and Chat without the command interpreter changing or refusing their words: connection settings and FormLingo's note go in private files, a first message the interpreter would change is typed into the tab once it is ready, and paths with spaces use their short names. The terminal tab starts your own shell (or PowerShell) in its folder.

For developers:

- **Shared code:** the family finder `agent_lookup.py` 1.2.0 (byte for byte; `batch_words.py` is gone, as 1.2.0 does its job) and the shared dock 2.3.1; the engine's contract version is 2.3.1. `POST /api/agents/install {kind, cols, rows}` opens an install tab. `./formlingo grok` starts Grok in the current folder, and `./formlingo agents install` registers FormLingo's server for Grok in `~/.grok/config.toml`, as for the other four.
- **Desktop shell:** `src-tauri/windows/hooks.nsh`, `system_wayland.rs`, `desktop_entry.rs` (`desktop_entry_status`, `desktop_entry_set`) and `ui_scale.rs` (`ui_scale_get`, `ui_scale_set`), each allowed in the capability; `engine.lock` records the engine's and the shell's creation times.
- **README:** the family's green `Live - v0.12.0` status badge, now one of the release's version sites with the Status line and the wiki home's version.
- Changed: the window now serves on 5430 (its preview on 5431), was 5360 and 5361, and the engine listens on 8430, was 8360, so FormLingo and FormTools can run at the same time. The desktop app picks a free port at start and is not affected; `FORMLINGO_PORT` still moves the engine. FormLingo's MCP entries run `./formlingo mcp` over stdio and name no port, so nothing saved by `agents install` needs rewriting.

## 0.11.1

- Fixed: the engine failed to start where the optional model runtimes are not installed, which is how CI builds it. `fsrs` and `numpy` were imported when the engine loaded. They now load when a review or a recording first needs them, and a missing `fsrs` says to run `./formlingo install-models`. The backend selfcheck and the agents check pass again.

## 0.11.0

Ready to build and test: desktop builds that carry everything they need, agents with better guidance, and documentation for every part.

For the person using it:

- **Desktop:** a desktop build now carries every runtime it needs, and all of their files. Before, it could not hear recordings: Whisper's voice-activity model was missing, and `install-desktop` did not install the runtimes at all. A Linux `.deb` was built, installed and started.
- **Docs:** the README's front page shows what FormLingo does, with a guide for each part. It says exactly what is sent over the network, now that formai.quest exists.
- **Help:** `SUPPORT.md`, issue forms for bugs and ideas (security reports stay private), and the wiki (source in `.docs/wiki`): Getting Started, Architecture, Privacy and Troubleshooting, and a page for each part of the app.

For developers:

- **MCP:** the server lists resources (`formlingo://guide/[area]`, the driving skill's guides) and three prompts (practice-today, lesson-from-text, translate-and-keep). Its instructions now say which changes are records rather than undo steps, and name the two consents.
- **Skills:** both packs pass the god-tier skill creator's validator with no failures or warnings. The fixes: square-bracket placeholders, valid frontmatter, and descriptions that cover every phrase in their trigger sets.
  - A models sub-skill: the licence is accepted only after the person says yes.
  - `evals/evals.json` in each pack: four evaluations and sixteen trigger phrasings.
- **Desktop:** `freeze_backend` collects faster-whisper's data, llama.cpp's libraries and CTranslate2's binaries. `install-desktop` installs the model runtimes. `apps/formlingo.json` turns on MSVC for the Windows build. The local model is closed at exit. `docs/desktop.md` covers building, what is inside, and what was checked.
- **Process:** `.docs/BRANCHING.md`, a pull-request template, and CONTRIBUTING and SECURITY brought up to date.

## 0.10.0

Quests: three a day from what you are learning, and formai.quest, the open translation commons you can choose to help.

For the person using it:

- Today's quests: three small goals each day, such as earn your goal plus 10 XP, finish two lessons, say five sentences aloud or learn eight new words. Shown in Progress and on Home. Each finished quest gives 5 XP, and a running count is kept.
- Learn, Quests (formai.quest): read in plain words what it is and what would be sent, then join, with a name for credit if you want one. Rounds of up to eight real sentences people asked to have translated, at your level: rate a draft, choose the better of two, or correct it. Answers earn 1 XP each and go to formai.quest when the round ends. Report anything that should not be there. Leave at any time.
- Preferences, Network, Home and About say exactly what Quests sends and fetches, and that nothing is sent unless you join.

For developers:

- Daily quests: `backend/app/learn/daily.py`, `quests.today`, a `daily` live event; `./formlingo cli quests`.
- formai.quest client: `backend/app/quests/` (consent and outbox state outside undo, the relay reader, the sender, a pure-Python Ed25519 verifier) and `quest.status`, `join`, `leave`, `refresh`, `start`, `answer`, `send` and `report`. `FORMLINGO_RELAY`, `FORMLINGO_RELAY_KEY` and `FORMLINGO_QUEST_SERVER` point it at a test relay and server.
- The formai.quest server (separate repository, 0.1.0) and the formlingo-relay design (its `docs/RELAY.md`) were built alongside, and the client was run end to end against them.
- The driving skill has a quests sub-skill (consent first; the learner answers, not the agent). `docs/quests.md`.

## 0.9.0

Your own lessons: from a text, a document, subtitles, a web page, a recording, a photo or a conversation.

For the person using it:

- Learn, Make: paste a text or choose a file. FormLingo picks its useful sentences and the words that matter in them, with their meanings, and shows a draft where every meaning can be corrected and any word left out. Save and Start puts the pack on your Learn path and opens its first lesson.
- Make a Lesson from Image, the Conversation transcript, Translate (Make a Lesson from This Text) and Home.
- Subtitles (.srt, .vtt) and saved web pages dropped on the window become lessons; .json and .flpack packs are added as courses.
- Yours, beside Progress, lists your packs with Open, Share (a .flpack file for a friend) and Remove.
- Fixed: Models now lists the Gemma image reader (0.8.0 left it out) and filters by Tutor and Images. Panels added in a new version, such as Image, now appear in layouts saved by an older one; a panel you closed stays closed. An opened lesson comes to the front. Home says "Best: 1 day".

For developers:

- New commands `lesson.make`, `lesson.make_file`, `course.import`, `course.import_file`, `course.export`, `course.remove`; `save: false` returns an editable draft. `backend/app/learn/maker.py` picks sentences and words by rule and glosses them with the translator.
- A course whose lesson ids another course uses is refused. Lesson ids are unique across courses (`docs/courses.md`).
- `./formlingo cli lesson FILE [TITLE]`. The driving skill has an own-lessons sub-skill; `docs/own-lessons.md`.
- Saved dock layouts record the default panels they knew (`known`).

## 0.8.0

Images: read a menu, a sign or a screenshot, and translate it line by line.

For the person using it:

- Translate, Image: choose a picture, paste a screenshot or drop a photo, and FormLingo reads its text on this computer, line by line as it goes, then shows each line's translation beside it. Listen to any line, save one or all of them to the phrasebook, or copy them. A translated image is kept in History, marked Image.
- Models offers the Gemma 4 E2B image reader (about 0.5 GB, Apache-2.0), which works with the tutor's Gemma model; without it, FormLingo reads images through Ollama when it is running.
- Dropping a picture anywhere in the window opens it in Image; Translate, Read an Image... does the same from the menu and the command palette.

For developers:

- New command `image.read {path, to?, from?}`, `POST /api/image/read` for bytes and `GET /api/image/file` for showing a chosen picture; each read line streams as an `image` live event.
- `backend/app/vision/read.py` reads with the local Gemma plus its projector (`Gemma4ChatHandler`) or Ollama, and translates with the usual translator. `docs/images.md` has measured speed and honest limits.
- `./formlingo cli read IMAGE [TO]`. The driving skill has an images sub-skill.
- MCP tool descriptions no longer claim an undo step for commands that keep a record instead.

## 0.7.0

Talk: a tutor on your own computer, and feedback on how you sound.

For the person using it:

- Talk: role play with a tutor that runs on this computer (Gemma 4 E2B) or in Ollama. Seven scenes, from just chatting to the pharmacy, or describe your own. The tutor stays in the scene, speaks at your level, answers as you watch, and shows a gentle fix under your line when you made a mistake. Every tutor line can be heard, explained, shown in your language and saved to your phrasebook. Type or speak.
- Practise Due Words starts a chat that works in the words you are reviewing.
- Speak exercises show each word clear, unclear or missed, and Why? on a wrong answer asks the tutor to explain. Translate gains Explain for the sentence you clicked.
- Models offers the Gemma 4 E2B tutor (2.8 GB, Apache-2.0); Preferences, Speech chooses where the tutor runs and says whether this computer and Ollama are ready.

For developers:

- New commands: `talk.scenes`, `talk.start`, `talk.say`, `talk.explain`, `talk.practice`, `speech.pronounce`; the `tutor` setting; `POST /api/speech/pronounce`.
- `backend/app/tutor/`: the local and Ollama providers, scenes, and the chat. Tutor tokens stream as `tutor` live events.
- `llama-cpp-python` 0.3.38 joins the optional runtimes. `docs/talk.md` has measured speeds and honest limits.
- The window's `api.run` takes a timeout for known slow commands.
- The driving skill has a talk sub-skill.

## 0.6.0

Learn: courses, lessons, review on time, and a streak that is kind.

For the person using it:

- Six courses written for FormLingo: Spanish (six units, from hello to a day out), and starters in French, German, Italian, Portuguese and Japanese (with romaji). Pick one on the path or on Home.
- Lessons mix seven kinds of exercise: what does this mean, how do you say this, typing, building a sentence from tiles, matching pairs, typing what you hear, and saying a sentence aloud. New words come first. Answers are checked kindly: punctuation and capitals never count, and a missing accent or small typo passes with the right spelling shown.
- Review brings each word back just before you would forget it (FSRS-6). Words shows every word with how well you know it and when it comes back. Your phrasebook can become a deck to study.
- Progress: a daily XP goal (10, 20, 30 or 50), a streak that counts the days you reach it, freezes you earn every seven days (never bought), a holiday pause, the last seven days, and your recent mistakes. Answers in a row build a combo, and long runs earn bonus XP.
- Home shows today's goal, streak and due words; Continue Learning (Ctrl or Cmd with L) and Start Review are in the Learn menu.

For developers:

- New commands: `course.list`, `course.path`, `course.start`, `lesson.start`, `lesson.answer`, `lesson.finish`, `review.start`, `progress.get`, `goal.set`, `streak.pause`, `mistakes.list`, `words.list`, `deck.list`, `deck.from_phrasebook`.
- `docs/courses.md`: the course format. Courses in the data folder's `courses` folder load next to the built-in ones.
- `progress` and `words` are recorded collections like `history`: lessons are never undone.
- The frozen engine now carries the model pins and the courses as data files.
- The driving skill has a learning sub-skill.

## 0.5.0

Voice: speak instead of typing, hear translations aloud, and talk across two languages.

For the person using it:

- Conversation: two halves, one per person, each with its own language and microphone. Press the microphone, speak, press again: the other person reads your words in their language and hears them spoken. Transcript beside it keeps both sides, to copy or save as a text file. Ctrl or Cmd with Shift and 1 or 2 is each person's microphone.
- Translate: speak instead of typing, and listen to either side.
- Open or drop a recording (.wav, .mp3, .m4a, .ogg, .opus, .flac, .webm) to have it written down and translated.
- Preferences, Speech: the speech model, a voice and a speed for each language, and a microphone test that shows what it heard.
- History marks the translations you spoke.
- Speech is heard on this computer with Whisper (base by default, small for harder accents) and spoken with your computer's own voices. Kokoro voices are not used yet; Models and Preferences say why.

For developers:

- New commands: `speech.transcribe`, `speech.turn`, `conversation.save` (window only); the `speech` setting.
- `POST /api/speech/transcribe` and `/api/speech/turn` take WAV bytes from the window, behind the window key.
- `backend/app/speech/`: FormLingo decodes audio itself (soundfile, then PyAV) because faster-whisper 1.2.1's decoder breaks on PyAV 19.
- `./formlingo cli hear FILE [TO]`.
- The Mac app declares its microphone use (`Info.plist`) and carries the audio-input entitlement.
- `docs/speech.md` with measured speeds; the driving skill has a speech sub-skill.

## 0.4.0

Translate: an offline translator for text and documents, with history and a phrasebook.

For the person using it:

- Translate: type or paste on the left, read the translation on the right. FormLingo detects the language, keeps your paragraphs, and translates as you pause (Ctrl or Cmd with Enter goes at once).
- Click a word in the translation for its meanings, and save it to your phrasebook. Click a sentence for other ways to say it.
- Swap languages, copy the translation, save it to your phrasebook, or translate a whole .txt, .md, .docx or .pdf file: the translation is saved beside the original. Dropping a document on the window does the same.
- History keeps every translation, newest first, searchable; the same text translated again moves to the top. Phrasebook keeps what you save, searchable, and exports to a CSV file for spreadsheets and flashcard apps.
- Home shows your three most recent translations.
- Preferences has a Languages section: the language you speak and the one you translate into.
- A single-direction OPUS-MT model is used when you have it (about five times faster); M2M100 covers every other pair, and two models can be chained through English.

For developers:

- New commands: `translate.text`, `translate.word`, `translate.detect`, `translate.pairs`, `translate.file`, `translate.files`, `history.list`, `history.remove`, `history.clear`, `phrase.export`, `settings.get`, `settings.set`.
- `backend/app/translate/`: detection, routing, segmentation, CTranslate2 engines, the service and documents. `docs/translation.md` explains each step and has the measured speeds.
- Recorded collections: `Document.record` adds to `history` without an undo step, and undo and redo leave history as it is.
- `./formlingo cli translate TO TEXT` (or `-` for standard input).
- The driving skill has a translate-and-history sub-skill.

## 0.3.0

Models: FormLingo can now fetch the open models it runs on your computer.

For the person using it:

- Models lists every model FormLingo can use, by kind (translation, speech, voice, meaning), with its size, its licence and what languages it covers. The recommended ones are marked.
- Download shows the model's licence and where it comes from before anything is fetched. Progress shows in the row and in the status bar wherever you are; Stop keeps what arrived and Resume carries on from there.
- Every file is checked against a fingerprint fixed in FormLingo before it is used. Check runs that again on an installed model; Remove gives the space back.
- Preferences has a Models section: where models live, the free space, what is installed and whether each runtime is ready.
- Home says when offline translation is ready.
- The phrasebook is FormLingo's first collection: agents and the command line can save, list and remove phrases now; its panel arrives with Translate in 0.4.0.

For developers:

- The document is a dict of collections (`formlingo.json`, format `formlingo-doc`); the template's notes example is gone.
- New commands: `models.list`, `models.download`, `models.cancel`, `models.remove`, `models.verify`, `runtimes.list`, `languages.list`, `phrase.save`, `phrase.list`, `phrase.remove`, `phrase.clear`. Model commands are not undo steps (`undoable=False`).
- `backend/app/models/pins.json` pins each model to a Hugging Face revision and a SHA-256 per file; downloads resume and are checked before they are moved into place.
- `./formlingo install-models` installs the optional runtimes from `backend/requirements_models.txt`; `FORMLINGO_MODELS_DIR` moves the model folder.
- The skill packs speak of the phrasebook and models; `mcp_smoke.py` saves a phrase and undoes it.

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
