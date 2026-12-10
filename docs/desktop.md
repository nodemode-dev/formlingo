# The desktop app

How to build FormLingo as a desktop app on your own computer, what goes into it, and what has been checked. Releases for everyone come from formcompiler (see [RELEASE.md](RELEASE.md)); this page is for building and testing one yourself.

## Build it

```sh
./formlingo_oc_install        # the engine's venv and the window's packages
./formlingo install-desktop   # PyInstaller, the model runtimes, and a check of Rust and the Tauri toolchain
./formlingo desktop build     # build the window, freeze the engine, bundle the app
```

On Windows use `formlingo_oc_install.bat`, `formlingo.bat install-desktop` and `formlingo.bat desktop build`. `./formlingo desktop dev` runs the shell against the source tree instead.

| Needs | macOS | Windows | Linux |
| --- | --- | --- | --- |
| Rust | from rustup.rs | from rustup.rs | from rustup.rs |
| System libraries | Xcode command line tools | WebView2 (built into Windows 11) | `libwebkit2gtk-4.1-dev`, `libdbus-1-dev`, `build-essential`, `pkg-config` |

Pass bundler options after `build`. For example, `./formlingo desktop build --bundles deb` makes only the Debian package. AppImage bundling downloads linuxdeploy from GitHub on first use.

## What is inside

- **The shell:** Tauri 2. It starts the frozen engine on a free loopback port and shows the window. The engine stops when the window closes.
- **The engine:** `formlingo-engine`, frozen by PyInstaller with the window's built files, the skill packs, the courses and the model pins inside it. It also carries the model runtimes:
  - CTranslate2, with its binaries, for the translators and Whisper;
  - faster-whisper, with its voice-activity model;
  - ONNX Runtime;
  - llama-cpp-python, with llama.cpp's libraries, for the tutor and the image reader;
  - fsrs, pypdf, python-docx, soundfile and PyAV, for reviews, documents and audio.
- **No model weights.** They are downloaded from Models after the app is installed, exactly as in a source install.
- **Licences:** LICENSE and NOTICE.md travel in every bundle. PyAV's FFmpeg libraries are LGPL and ship as separate shared files (NOTICE.md).

`install-desktop` installs the model runtimes (`requirements_models.txt`) because a desktop build without them could not translate, hear, read images or schedule reviews. If they are missing anyway, `freeze_backend` says so.

## Checked on Linux, 10 December 2026 (EST)

On Ubuntu 24.04 (x86-64, 2 cores, no GPU), building 0.10.0:

- `freeze_backend` built a 401 MB engine folder in about 30 seconds, and its selfcheck passed: 11 routers, 62 commands, 68 tools.
- The frozen engine, run on its own, did each of these with the real models:
  - translated Spanish to English with OPUS-MT;
  - wrote down an English recording with Whisper;
  - read and translated the menu photo with Gemma 4 E2B and its image reader (about 28 seconds);
  - played a 16-exercise lesson to the end through its HTTP API, with XP added, six words scheduled by fsrs, and daily quests counted.
- `cargo build --release` of the shell took 4 minutes.
- `./formlingo desktop build --bundles deb` produced `FormLingo_0.10.0_amd64.deb` (215 MB; package `form-lingo`, 656 MB installed; depends on `libwebkit2gtk-4.1-0` and `libgtk-3-0`).
- After `dpkg -i`, the installed `formlingo` started its engine from `/usr/lib/FormLingo/engine` under a virtual display. The window connected and showed the data folder's progress, words due and quests at 0.10.0.

Found and fixed while checking:

- The frozen engine lacked Whisper's voice-activity model, so speech failed. llama.cpp's libraries and CTranslate2's binaries were not collected for certain.
- `install-desktop` did not install the model runtimes.
- llama.cpp raised an error while closing at exit.

Not checked here: macOS and Windows builds, signing and notarization, AppImage and RPM bundles, and a real display (the window ran under Xvfb). Close a running FormLingo before rebuilding: the bundler copies the engine into `src-tauri/target`, and a running engine there makes it fail with "Text file busy".
