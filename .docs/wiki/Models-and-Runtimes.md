# Models and Runtimes

FormLingo ships no model weights. Each model is downloaded only when the person presses Download and accepts its licence. Every file is pinned to a revision and a SHA-256, and checked before use.

| Path | What lives there |
| --- | --- |
| `backend/app/models/pins.json` | Repository, revision, licence, and each file's path, size and SHA-256 |
| `backend/app/models/catalog.py` | Each model's id, kind, title, summary, runtime, licence and languages |
| `backend/app/models/download.py`, `store.py` | Resumable downloads with progress events, verification, the models folder, recorded licence acceptances (`models/licences.json`) |
| `backend/app/models/runtimes.py` | Which Python packages each runtime needs, and the sentence to show when they are missing |
| `backend/app/cmd/commands/models.py` | `models.list`, `download` (with `acceptLicence`), `cancel`, `verify`, `remove`; `runtimes.list` |
| `backend/requirements_models.txt` | The optional runtimes, pinned, each with its licence |
| `frontend/src/ui/models-panel.ts`, `models-prefs.ts` | Models (filters for Translate, Speech, Voice, Meaning, Tutor and Images) and Preferences, Models |

## The catalogue

| Kind | Models |
| --- | --- |
| translate | M2M100 418M (MIT); OPUS-MT pairs (Apache-2.0) |
| speech | Whisper base and small (MIT) |
| tutor | Gemma 4 E2B, 4-bit (Apache-2.0) |
| vision | Gemma 4 E2B image reader, mmproj Q8_0 (Apache-2.0) |
| meaning | MiniLM ONNX (upstream Apache-2.0; the mirror's licence is flagged in NOTICE.md) |
| voice | Kokoro: listed, not used (GPL phonemizer) |

Not used, by decision: NLLB-200 (non-commercial), Piper (GPL-3.0), TranslateGemma (owner's choice).

## Contract

- **A new model** is an entry in `pins.json` (revision, and every file's size and SHA-256 read from the source), a catalogue entry, and a row in `NOTICE.md`, all before it can be downloaded.
- **Never download without an accepted licence.** Agents ask the person first (the models sub-skill).
- **Runtimes are optional in a source install** and imported lazily, so the engine starts without them. Desktop builds carry them all.
