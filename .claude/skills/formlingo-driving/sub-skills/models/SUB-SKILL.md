---
name: models
description: "Manages FormLingo's local models through MCP: list what each does, download one after its licence is accepted, follow or stop a download, check files against their pinned SHA-256, remove one, and see which runtimes are missing. Use for models.list, models.download, models.cancel, models.verify, models.remove and runtimes.list, or when a translation, speech, tutor or image command says a model is missing."
---

# Models

FormLingo ships no model weights. Each model is downloaded only when asked, from the address its catalogue entry pins, and every file is checked against a pinned SHA-256 before it is used. Everything then runs on the person's computer.

## What there is

`cmd_models_list` returns each model with `id`, `kind`, `title`, `summary`, `size`, `licence` and `licenceUrl`, `accepted`, `installed`, `runtimeReady` with `runtimeNote`, `recommended`, and `job` while it is downloading. The kinds:

| kind | Used for | Examples |
| --- | --- | --- |
| translate | Translate, documents, word cards, lesson meanings | M2M100 418M (any to any, recommended first), OPUS-MT pairs (small and fast, one direction) |
| speech | Hearing recordings, speaking instead of typing, pronunciation | Whisper base, Whisper small |
| tutor | Talk, Explain, Why? | Gemma 4 E2B (2.8 GB) |
| vision | Reading images | Gemma 4 E2B image reader (0.56 GB, needs the tutor) |
| meaning | Matching by meaning | MiniLM (licence flagged in NOTICE.md) |
| voice | Listed, not used: Kokoro needs a GPL phonemizer FormLingo cannot ship, so it speaks with the computer's own voices | Kokoro |

When a command fails because a model is missing, its sentence names which. Suggest the smallest model that does the job, and say its size.

## Downloading

1. Show the person the model's title, size and licence from `models.list`, and ask. A download uses their disk and their connection, and the licence is theirs to accept.
2. Only after a yes, call `cmd_models_download {id, acceptLicence: true}`. Without `acceptLicence` the first time, the engine refuses and says the licence must be accepted. That acceptance is recorded once per model in the data folder's `models/licences.json`.
3. The download runs in the background. Read `models.list` again and follow its `job`; `cmd_models_cancel {id}` stops it and keeps what arrived, so a later download continues.
4. A file whose SHA-256 does not match is refused. Say so; do not work around it.

## Checking and removing

- `cmd_models_verify {id}` re-checks an installed model's files against their fingerprints. Use it when a model behaves strangely.
- `cmd_models_remove {id}` deletes the files. Ask first, and say the size it frees. It can be downloaded again.

## Runtimes

The models need Python packages that are optional in a source install: CTranslate2, faster-whisper, ONNX Runtime and llama-cpp-python. `cmd_runtimes_list` says which are missing. The person installs them with `./formlingo install-models`, then restarts FormLingo. Desktop builds carry them already.

Model commands are records, not undo steps.
