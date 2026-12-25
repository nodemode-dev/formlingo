# Speech in FormLingo

How FormLingo hears you, how it speaks, and how fast it is.

## Hearing

The window records from the microphone only while its button is pressed, turns the sound into a 16 kHz mono WAV in the window itself, and sends it to the engine on 127.0.0.1, which deletes it after reading it. Files you open (.wav, .mp3, .m4a, .ogg, .opus, .flac, .webm) are read in place. The engine decodes the audio itself (soundfile for WAV, FLAC and Ogg; PyAV for the rest), trims silence, and runs Whisper with faster-whisper on the CPU with int8 weights. One recording may be up to 15 minutes; the window stops a recording after two minutes, and at once, without keeping it, when you skip or leave a speaking exercise or leave Talk.

Which model: the one chosen in Preferences, Speech (stored as the `speech` setting), or the smallest installed when it is set to "Smallest installed" or the chosen one is not installed.

## Speaking

FormLingo speaks with the computer's own voices through the window's speech synthesis: the voices in macOS's Spoken Content, Windows' Narrator and speech settings, or the Linux speech dispatcher. Preferences, Speech lists the voices for each language, lets you choose one and the speed, and says when a language has no voice. Where there is no voice, FormLingo says so and shows the text instead.

Kokoro is in the model list but not used. It turns text into sounds with a phonemizer, and the only phonemizer that covers its languages (espeak-ng, used through `phonemizer` or `espeakng-loader`) is GPL-3.0, which FormLingo does not ship inside its engine. Models and Preferences say this in place of "ready".

## Speed

Measured on 9 December 2026 (EST), on a 2-core Linux machine with 7 GB of memory, CPU only, median of two runs after the first load:

| Model | Size | First load and run | 10.4 s of speech | 13.0 s of speech |
| --- | --- | --- | --- | --- |
| Whisper base | 147 MB | 2.7 s | 1.6 s | 1.7 s |
| Whisper small | 486 MB | 6.7 s | 5.8 s | 5.3 s |

Both wrote the two English test clips word for word. A turn in Conversation adds the translation time from `docs/translation.md`: about 1 to 4 seconds with M2M100 on this machine, less with an OPUS-MT pair.

## Commands

`speech.transcribe {path, language?}` writes down a recording. `speech.turn {path, to, from?}` writes it down and translates it, and keeps the pair in History marked as spoken. `conversation.save {path, text}` runs from the window only. From the shell: `./formlingo cli hear FILE [TO]`.
