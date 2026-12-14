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
| Port 5430 or 8430 in use | Another program, or a FormLingo left running | `./formlingo doctor` names the port; stop the other program |
| A panel added in a new version is missing | A layout saved by a version before 0.9.0 | Window, Reset This Workspace (0.9.0 and later add new panels automatically) |
| The desktop bundle fails with "Text file busy" | A FormLingo started from `src-tauri/target` is still running | Close it and build again |
| `cargo build` fails on Linux for missing libraries | WebKitGTK and its development files are not installed | `sudo apt install build-essential pkg-config libwebkit2gtk-4.1-dev libdbus-1-dev` |
| A desktop build cannot hear recordings | It was frozen without faster-whisper's data | Rebuild after `./formlingo install-desktop`; `freeze_backend` collects it since 0.11.0 |
| Quests says formai.quest has not published yet | This build carries no relay key | Expected until formai.quest goes live |
| `llama-cpp-python` will not install on Windows | It compiles from source and needs MSVC | Install the Visual Studio Build Tools with the C++ workload |
| Words read aloud are silent | The computer has no voice for that language | Add the voice in the system's settings; listening exercises become reading ones meanwhile |
