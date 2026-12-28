# Troubleshooting

Problems seen while building and testing FormLingo, and what fixes them. Start with `./formlingo doctor`: it checks the toolchain, the installs and the ports, and prints a FAIL line for anything wrong.

| What you see | Why | What to do |
| --- | --- | --- |
| "The engine is running older code than is on disk" in the status bar | The engine started before the code changed | Stop FormLingo and start it again |
| A command says a runtime is missing (CTranslate2, faster-whisper, llama-cpp-python) | The optional runtimes are not installed in a source checkout | `./formlingo install-models`, then restart |
| A lesson ends in "Not saved", or Words stays empty, in a source checkout made before 0.14.0 | The review scheduler (`fsrs`) was one of the optional runtimes until 0.14.0; it is now part of the engine's own install | `./formlingo install` again, then restart |
| Translate says a model is missing | No translation model covers the pair | Models: download M2M100, or the OPUS-MT pair |
| The first tutor reply or image read takes 15 to 30 seconds | The model loads on first use; a 2-core CPU is slow | Later replies are faster; a current laptop is several times faster |
| "The FormLingo engine at 127.0.0.1:8430 serves another data folder" | Another FormLingo runs with a different data folder | Stop it, or give this one its own port with `FORMLINGO_PORT` |
| "Data File Kept Aside", and words, lessons or phrases are missing | `formlingo.json` was damaged, for example by a full disk or another program | Nothing was thrown away: the file is in the data folder as `formlingo.broken-[date]-[time].json`. Close FormLingo, repair that file or take a backup, and put it back as `formlingo.json` |
| "The data file ... was written by a newer FormLingo" | An older FormLingo opened the data of a newer one | Install the newest FormLingo; the file was left as it is |
| Port 5430 or 8430 in use | Another program, or a FormLingo left running | `./formlingo doctor` names the port; stop the other program |
| A panel added in a new version is missing | A layout saved by a version before 0.9.0 | Window, Reset This Workspace (0.9.0 and later add new panels automatically) |
| The desktop bundle fails with "Text file busy" | A FormLingo started from `src-tauri/target` is still running | Close it and build again |
| `cargo build` fails on Linux for missing libraries | WebKitGTK and its development files are not installed | `sudo apt install build-essential pkg-config libwebkit2gtk-4.1-dev libdbus-1-dev` |
| A desktop build cannot hear recordings | It was frozen without faster-whisper's data | Rebuild after `./formlingo install-desktop`; `freeze_backend` collects it since 0.11.0 |
| Quests says formai.quest has not published yet | This build carries no relay key | Expected until formai.quest goes live |
| `llama-cpp-python` will not install on Windows | It compiles from source and needs MSVC | Install the Visual Studio Build Tools with the C++ workload |
| Words read aloud are silent | The computer has no voice for that language | Add the voice in the system's settings; listening exercises become reading ones meanwhile |
| On Android, Translate or hearing says it is not available in FormLingo for Android | CTranslate2, faster-whisper, onnxruntime and llama.cpp have no Android build here | Expected; use the desktop app. The tutor and pictures work through Preferences, Providers or Ollama by its address |
| On Android, the app says saved keys cannot be opened and the engine did not start | The Android Keystore key that wraps the data key is gone or the data key is damaged (for example after a restore to another device) | Nothing was replaced, so the message is safe to read out and report. Clearing the app's data should start it fresh without the old keys (not tried on a device); then enter the provider keys anew |
| On Android, the app shows only `{"detail":"Not Found"}` | 0.15.0 to 0.16.1 did not unpack the window's files | Install v0.17.0 or later |
| On Android, "FormLingo could not start its engine" | The reason stands after it | Try again; if it stays, copy the reason into a report |
| On Android, an exported phrasebook or transcript cannot be found in the file manager | Before v0.17.0 saves went to the app's private storage | Install v0.17.0 or later and export again; the save sheet asks where |
| On Android, the Termux agents tab shows steps instead of agents | Termux is missing, the Run commands permission is not granted, or `allow-external-apps=true` is not set | Do the steps it shows, then Check again |
| The tutor answers "provider" errors | The chosen provider has no model or no key | Preferences, Providers: pick a model (List models) and Keep key; or set Run the tutor to On this computer or In Ollama |
| A key saved by an earlier 0.15 test build says it cannot be opened | Its sealed file could not be moved to the new store | Enter the key again in Preferences, Providers; the old file is kept until then |
| The File menu has no Import item | `file.import` is listed in the menu but no command of that name exists, so it is left out | Use File, Open... or drop the file |
