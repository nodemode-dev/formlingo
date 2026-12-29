# Notices

FormLingo
Copyright 2026 NodeAgentc, Inc.
https://github.com/nodemode-dev/formlingo

This product is licensed under the Apache License 2.0 (see `LICENSE`).

## Third-party works

Every dependency, binary, font or asset gets a row here before it lands, with its licence and where it is used.

### Adapted from the Form family

FormLingo was made from FormAnything's app template, which is FormCAD's skeleton with everything about drafting and modelling taken out. Every file it adapts comes from an Apache-2.0 family app.

| Work | Licence | Where |
| --- | --- | --- |
| FormCAD 0.31.0 (nodemode-dev/formCAD): the launcher, the setup scripts and their batch twins, the agents kit (`setup/agents.py`), the check workflow, the engine's entry, core layout and command registry, the root documents | Apache-2.0, Copyright 2026 NodeAgentc, Inc. | `formlingo`, `formlingo.bat`, `formlingo_oc_install`, `build_app`, `setup/`, `.github/workflows/ci.yml`, `backend/`, the root `.md` files |
| FormVis (nodemode-dev/formvis): the design tokens, theme boot, shell, splash and window state | Apache-2.0, Copyright 2026 NodeAgentc, Inc. | `frontend/`, `src-tauri/` |
| The family's shared agent dock module, copied unchanged and listed file by file in its `MANIFEST.json` | Apache-2.0, Copyright 2026 NodeAgentc, Inc. | `frontend/src/dock/` |
| FormVFX (nodemode-dev/formvfx, cd97027): the appearance table and boot script, tokens, the panel dock, popup menus with the overlap fix, the menu bar and macOS menu builder, dialogs, Preferences with its rail and wire, the file picker and its routes, toasts, and the shell rules in `family.css` | Apache-2.0, Copyright 2026 NodeAgentc, Inc. | `frontend/src/ui/`, `frontend/src/styles/`, `frontend/index.html`, `backend/app/routers/files.py`; listed in `spec/PROVENANCE.md` |
| FormDeck (nodemode-dev/formdeck, c63af80): the icon set, verbatim | Apache-2.0, Copyright 2026 NodeAgentc, Inc. | `frontend/src/ui/deck-icons.ts` |
| The FormLingo app icon (the owner's artwork) and the sizes made from it | Apache-2.0, Copyright 2026 NodeAgentc, Inc. | `assets/app-icon/`, `src-tauri/icons/`, `frontend/public/favicon.png`, `frontend/public/brand-mark.png` |

### Course content

The courses in `backend/app/learn/courses/` (Spanish, French, German, Italian, Portuguese and Japanese) are original FormLingo content, written for this app, under the repository's Apache-2.0 licence. No words, sentences or course structure were copied from another course or app. Review is scheduled with FSRS-6 through the `fsrs` package (MIT, listed under the model runtimes).

### Window (frontend)

| Work | Licence | Where |
| --- | --- | --- |
| @fontsource/inter 5.3.0, @fontsource/jetbrains-mono 5.3.0 | OFL-1.1 (fonts), MIT (package) | `frontend/package.json` |
| @tauri-apps/api 2.12.5 | Apache-2.0 OR MIT | `frontend/package.json` |
| @tauri-apps/plugin-dialog 2.8.1 | Apache-2.0 OR MIT; the system Open and Save dialogs in the desktop app | `frontend/package.json` |
| @xterm/xterm 6.0.0, @xterm/addon-fit 0.11.0 | MIT, Copyright (c) 2017-2019 The xterm.js authors and others; the agent dock's terminal, loaded only when a tab opens | `frontend/package.json` |
| @tauri-apps/cli 2.12.5, typescript 7.0.2, vite 8.3.8 | Apache-2.0 OR MIT, Apache-2.0, MIT | build tools, not shipped |

### Engine (backend)

| Work | Licence | Where |
| --- | --- | --- |
| fastapi 0.141.1 (with starlette and pydantic) | MIT (fastapi, pydantic), BSD-3-Clause (starlette) | `backend/requirements.txt` |
| uvicorn 0.53.0 with its standard extra (uvloop, httptools, watchfiles, websockets, python-dotenv, PyYAML) | BSD-3-Clause (uvicorn, websockets, python-dotenv), MIT OR Apache-2.0 (uvloop), MIT (httptools, watchfiles, PyYAML) | `backend/requirements.txt` |
| ptyprocess 0.7.0 | ISC; pure Python, the agent dock's pseudo-terminals on macOS and Linux | `backend/requirements.txt` (macOS and Linux only) |
| pywinpty 3.0.5 | MIT; the agent dock's pseudo-terminals on Windows | `backend/requirements.txt` (Windows only) |
| fsrs 6.3.4 (with typing-extensions) | MIT (fsrs), PSF-2.0 (typing-extensions); pure Python, review scheduling, which finishing a lesson needs | `backend/requirements.txt` |
| cryptography 51.0.1 (with cffi and pycparser) | Apache-2.0 OR BSD-3-Clause (cryptography), MIT-0 (cffi), BSD-3-Clause (pycparser); required, AES-GCM for the sealed file that keeps provider keys when no keychain answers (`backend/app/core/form_secrets.py`) | `backend/requirements.txt` |
| keyring 25.7.0 (with jaraco.classes, jaraco.context, jaraco.functools, more-itertools; jeepney and SecretStorage on Linux; pywin32-ctypes on Windows) | MIT (keyring, jaraco, more-itertools, jeepney), BSD-3-Clause (SecretStorage, pywin32-ctypes); required, provider keys in the system keychain (`backend/app/core/form_secrets.py`) | `backend/requirements.txt` |
| PyInstaller 6.22.3 | GPL-2.0-or-later with the bootloader exception | build tool only; the exception covers the bootloader inside the frozen engine |

### Model runtimes (engine, optional)

Installed by `./formlingo install-models` from `backend/requirements_models.txt`. The engine runs without them; each model names the runtime it needs.

| Work | Licence | Where |
| --- | --- | --- |
| ctranslate2 4.9.2. The desktop release takes formai-binaries' build (https://github.com/nodemode-dev/formai-binaries, `ctranslate2-wheels/`) for 64-bit Intel and AMD computers, which holds none of Intel's libraries and carries its licence texts; Macs with Apple silicon take the project's own wheel | MIT; oneDNN inside it is Apache-2.0; beside it on Linux libgomp (GPL-3.0 with the GCC Runtime Library Exception), on Windows Microsoft's `vcomp140.dll` (its redistributable terms), both unmodified; inside it on Intel Macs LLVM's OpenMP (Apache-2.0 with LLVM exceptions) | translation and speech models on the CPU |
| sentencepiece 0.2.3, tokenizers 0.23.3 | Apache-2.0 | the translation and meaning models' tokenizers |
| faster-whisper 1.2.1 | MIT | speech to text |
| PyAV 18.1.1 (`av`), built from source by `setup/build_lgpl_av` | BSD-3-Clause | reads recordings that are not WAV. The desktop release does not use PyPI's wheel, which links GPL x264 and x265 |
| FFmpeg 8.0.3 libraries (libavcodec, libavformat, libavutil, libavfilter, libavdevice, libswscale, libswresample), the unmodified release `https://ffmpeg.org/releases/ffmpeg-8.0.3.tar.xz` (SHA-256 `6136812ea6d4e68bdba27e33c2a94382711cdf4f8602ffef056ff792bd6f9818`), configured with `--disable-gpl --disable-nonfree --disable-version3 --disable-autodetect` and no external libraries, as shared libraries PyAV loads at run time | LGPL-2.1-or-later | see "FFmpeg source offer" below |
| onnxruntime 1.32.0 (1.31.0 on Intel Macs) | MIT | the meaning matcher and the voices |
| numpy 2.5.5, pypdf 7.3.1, soundfile 0.14.0 | BSD-3-Clause; soundfile's wheels carry libsndfile (LGPL-2.1) as a separate shared file | arrays, PDF text, WAV audio |
| python-docx 1.2.0 | MIT | Word files |
| llama-cpp-python 0.3.38 (with the llama.cpp and ggml sources it builds) | MIT | the Talk tutor's model on this computer |

#### FFmpeg source offer

The FFmpeg libraries in FormLingo's desktop release are the unmodified 8.0.3 release named above, built by `setup/build_lgpl_av` (Linux and macOS) or `setup/build_lgpl_av.bat` (Windows) with the configure line written there. Every GitHub release attaches that exact source archive beside the installers (`setup/ffmpeg_source`). The libraries stay separate shared files inside the engine, so a person can build the engine against their own FFmpeg: set `LGPL_FFMPEG_PREFIX` to it before `./formlingo install-desktop` and `./build_app`.

### Models (downloaded on request, never shipped)

FormLingo ships no model weights. Each is downloaded only when the person presses Download in Models and accepts its licence there; the acceptance is recorded in the data folder's `models/licences.json`. Every file is pinned to a revision and a SHA-256 in `backend/app/models/pins.json`.

| Work | Licence | Source |
| --- | --- | --- |
| M2M100 418M (CTranslate2 int8 conversion) | MIT | facebook/m2m100_418M, as converted in michaelfeil/ct2fast-m2m100_418M |
| OPUS-MT pairs es-en, fr-en, de-en, en-de, it-en, ja-en (CTranslate2 conversions) | Apache-2.0 (Helsinki-NLP, University of Helsinki) | gaudi/opus-mt-*-ctranslate2 |
| Whisper base and small (faster-whisper conversions) | MIT (OpenAI) | Systran/faster-whisper-base, Systran/faster-whisper-small |
| Kokoro 82M ONNX (q8f16) and eleven voices | Apache-2.0 (hexgrad) | onnx-community/Kokoro-82M-v1.0-ONNX |
| Gemma 4 E2B instruction-tuned, Q4_0 GGUF | Apache-2.0 (Google; the model card at google/gemma-4-E2B-it states Apache-2.0 and links ai.google.dev/gemma/docs/gemma_4_license) | ggml-org/gemma-4-E2B-it-GGUF |
| Gemma 4 E2B image projector, mmproj Q8_0 GGUF | Apache-2.0 (Google, as above; the repository is tagged apache-2.0) | ggml-org/gemma-4-E2B-it-GGUF |
| paraphrase-multilingual-MiniLM-L12-v2 ONNX int8 | Apache-2.0 upstream (sentence-transformers); the ONNX mirror pinned in `pins.json` carries no licence tag of its own, so this row is flagged until the mirror states one or FormLingo converts the upstream model itself | Xenova/paraphrase-multilingual-MiniLM-L12-v2 |

Quest packs that FormLingo downloads from the formlingo-relay, after the person joins formai.quest, are texts and drafts published under CC-BY-4.0 by formai.quest. FormLingo shows each request's title and the name of the person who asked, which is the credit that licence requires. It ships none of them.

Not used, by decision: NLLB-200 (CC-BY-NC-4.0, non-commercial), the Piper engine (GPL-3.0), TranslateGemma (owner's choice), and espeak-ng (GPL-3.0) inside the frozen engine. Because of the last, `kokoro-onnx` (which requires `espeakng-loader` and `phonemizer`, GPL-3.0) and misaki's English extra (which requires `phonemizer`) are not installed, and the Kokoro model is listed but not used; FormLingo speaks with the operating system's own voices through the window's speech synthesis, which ships nothing.

### Desktop shell

| Work | Licence | Where |
| --- | --- | --- |
| tauri 2, tauri-plugin-shell, tauri-plugin-dialog, tauri-plugin-single-instance, regex, serde, serde_json | MIT OR Apache-2.0 | `src-tauri/Cargo.toml`, exact versions in `src-tauri/Cargo.lock` |
| tauri-build 2 | MIT OR Apache-2.0; build tool only, run by `src-tauri/build.rs` | `src-tauri/Cargo.toml` (`build-dependencies`), exact version in `src-tauri/Cargo.lock` |
| windows-sys 0.61.2 (Windows) | MIT OR Apache-2.0 | `src-tauri/Cargo.toml` |
| objc2, objc2-app-kit (macOS) | MIT OR Apache-2.0 OR Zlib | `src-tauri/Cargo.toml` |

### Android app

The APK carries `THIRD-PARTY-NOTICES.txt`, written by `setup/notices_android.py` from the packages actually installed, beside `LICENSE` and this file.

| Work | Licence | Where |
| --- | --- | --- |
| FormPDF's Android shell (nodemode-dev/formPDF), as FormAnything carries it: the Kotlin app, the Gradle files and wrapper, `setup/build_android`, `setup/android_wheels.py`, `setup/notices_android.py` | Apache-2.0, Copyright 2026 NodeAgentc, Inc. | `android/`, `setup/` |
| The family's shared `Termux.kt`, `EngineProvider.kt` and `SecretKey.kt`, copied unchanged but for the package line, and its key store `backend/app/core/form_secrets.py`, copied unchanged | Apache-2.0, Copyright 2026 NodeAgentc, Inc. | `android/app/src/main/java/ai/nodemode/formlingo/` |
| Chaquopy 17.2.0 (the Gradle plugin and the runtime it embeds), with CPython 3.13 and the libraries it links (OpenSSL, SQLite, bzip2, xz, libffi) | MIT (Chaquopy), PSF-2.0 (CPython), Apache-2.0 (OpenSSL), public domain (SQLite), bzip2-1.0.6, 0BSD, MIT | inside the APK |
| AndroidX AppCompat 1.7.1, Activity 1.10.1, WebKit 1.14.0, the Kotlin standard library 2.2.21 | Apache-2.0 | `android/app/build.gradle.kts` |
| The engine's packages for Android (`backend/requirements_android.txt`): fastapi, starlette, pydantic and pydantic-core, uvicorn, click, h11, wsproto, anyio, idna, the typing packages, fsrs, pypdf, python-docx, lxml 5.3.0, cryptography 42.0.8 with cffi 1.17.1 and pycparser (AES-GCM for the sealed provider keys) | MIT, BSD-3-Clause, Apache-2.0, PSF-2.0 and BSD-3-Clause (lxml, with libxml2 and libxslt under MIT), Apache-2.0 OR BSD-3-Clause (cryptography, with OpenSSL under Apache-2.0), MIT-0 (cffi) as each package states | inside the APK |
| Android Gradle Plugin 8.13.2, Kotlin Gradle plugin 2.2.21, Gradle 8.14.3 | Apache-2.0 | build tools only |
