# Speech and Voices

Hearing with Whisper on the CPU, speaking with the computer's own voices, a two-person Conversation view, and pronunciation feedback. How and how fast: `docs/speech.md`.

| Path | What lives there |
| --- | --- |
| `backend/app/speech/audio.py` | FormLingo's own audio decoding (soundfile, then PyAV) to 16 kHz mono; faster-whisper's decoder is not used because it broke on PyAV 19 |
| `backend/app/speech/stt.py` | Model choice and `transcribe()`, with voice-activity filtering and a 15-minute limit |
| `backend/app/speech/pronounce.py` | Word timings and confidence aligned to the sentence meant: clear, unclear, different or missed |
| `backend/app/cmd/commands/speech.py`, `backend/app/routers/speech.py` | `speech.transcribe`, `speech.turn`, `speech.pronounce`, `conversation.save`; uploads from the window, deleted after |
| `frontend/src/io/voice.ts` | Recording to 16 kHz WAV in the window, and system voices through speech synthesis |
| `frontend/src/ui/conversation-panel.ts`, `speech-prefs.ts` | Conversation and Transcript; Preferences, Speech |

## Voices

FormLingo speaks with the operating system's voices, so nothing is shipped and nothing is downloaded. Kokoro is in the catalogue but not used: its phonemizers (espeak-ng, `phonemizer`) are GPL-3.0, which FormLingo cannot ship. A separate helper repository for such tools is written up in the planning notes (FORMAI-BINARIES-LP) and waits for the owner. Where the computer has no voice for a language, listening exercises become reading exercises.

## Contract

- **Recordings are temporary.** Uploads are written to a temp file and deleted when the command ends; only text is kept.
- **Audio goes through `audio.load()`.** Never hand a path to a model's own decoder.
- **Pronunciation feedback says only what the speech model can know** (which words came through), never which sound was off.
