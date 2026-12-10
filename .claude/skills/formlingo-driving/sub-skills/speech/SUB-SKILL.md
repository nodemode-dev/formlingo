---
name: speech
description: Writes down recordings and translates spoken turns with FormLingo's installed Whisper models, chooses the speech model, and explains why voices come from the computer. Use for speech.transcribe, speech.turn, the speech setting and questions about voices or Kokoro.
---

# Speech

FormLingo hears offline with Whisper (faster-whisper on the CPU). It speaks only in the window, with the computer's own voices, so an agent can transcribe and translate but cannot make FormLingo talk.

## The commands

| Command | Arguments | Notes |
| --- | --- | --- |
| `speech.transcribe` | `path` (absolute), optional `language` | `{text, language, confidence, duration, segments[{start, end, text}], model, ms}`. Formats: .wav, .mp3, .m4a, .ogg, .opus, .flac, .webm. Up to 15 minutes. |
| `speech.turn` | `path`, `to`, optional `from` | `{heard, translation}`; the pair is kept in History with `spoken: true`. `translation` is null when nothing was heard. |
| `settings.set` | `key: "speech"`, `value: "auto" | "whisper-base" | "whisper-small"` | Which model hears. A chosen model that is not installed falls back to the smallest installed. |
| `conversation.save` | `path`, `text` | Window only: an agent is refused at once. |

## Choosing a model

Whisper base (147 MB) answered in about 1.6 s for 10 to 13 s of speech on a 2-core machine; Whisper small (486 MB) in about 5.5 s, with better accents and quiet speech. If neither is installed, every speech command refuses with a sentence naming Whisper base; pass it on and let the person download it from Models.

## Voices and Kokoro

Do not promise Kokoro voices: Kokoro needs a phonemizer, and the only one covering its languages (espeak-ng) is GPL, which FormLingo does not ship. `runtimes.list` reports the voice runtime as not ready with that sentence. The window uses the computer's voices and says when a language has none.

## Recipes

- Transcribe a voice memo and keep the translation: `cmd_speech_turn` with the path and `to`; read `heard.text` and `translation.text`.
- A recording in an unexpected language: pass `language` (or `from` for a turn) when the detected one in the answer is wrong.
