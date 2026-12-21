# Manual: Models and Preferences

FormLingo ships no model weights. You download each model once, after reading its licence, and from then on it works offline. This page covers the Models workspace and every section of Preferences. Deeper notes: [[Models-and-Runtimes]] and [[Privacy]].

## Models

**Models** in the side bar (Ctrl+8) lists the models by what they are for: Translate, Speech, Tutor, Images and Voice. Each row shows the Model, where it comes From, its Size and its Licence, and whether it is Installed and ready or Not on this computer. **Recommended** marks a good first choice.

| Button | What it does |
| --- | --- |
| **Download** | Shows the model's licence; **Accept and Download** starts it |
| **Stop**, **Resume** | Pause and continue a download |
| **Check** | Verifies an installed model's files (the engine's `models.verify`) |
| **Remove** (Remove Model) | Deletes the model from this computer |

Good first downloads: M2M100 (any language to any, 973 MB) or an OPUS-MT pair to translate, Whisper base to hear speech, and Gemma 4 E2B (2.8 GB) for the tutor and reading pictures. In a source checkout the runtimes that use them come from `./formlingo install-models`; the desktop app carries them.

## Preferences

**File > Preferences...** (Ctrl+, or Cmd+,), or the Preferences button at the right of the top bar. **Done** closes it; changes apply at once.

| Section | Groups and settings |
| --- | --- |
| General | Home: Show Home when FormLingo starts; Add to the applications menu (AppImage), on a Linux AppImage; Use the desktop's titlebar, on Linux. Reset: **Reset All Preferences...** clears the appearance, the panel layout and every setting this window keeps; your courses, words, history and models are kept |
| Interface | Theme: the theme swatches, Accent and its Strength. Interface Size: Size presets and a Custom size from 50% to 200% |
| Languages | Your languages: I speak, and Translate into (the language you learn) |
| Speech | Voices: your computer's own voices for each language, with **Test**, and Speaking speed. Hearing: the Speech model (Smallest installed by default) and **Try**. Talk tutor: Run the tutor (Automatically, On this computer (Gemma 4 E2B), In Ollama, With the provider chosen in Providers). Microphone |
| Agents | Agent dock: **Show or Hide**, and **Show Agent Dock Tour Again** (by itself the short tour comes only the first time the dock is opened). Outside agents: what a program outside the window may change |
| Providers | Language model provider: Provider, Model (**List models**, or type it), API key (**Keep key**, **Forget key**), and **Add your own provider** (Name, Address) |
| Models | Where models live: the Folder and its Free space, **Open Models**. Runtimes: which model runtimes are ready |
| Network | What FormLingo sends: nothing unless you ask; the model downloads; the provider, only when the tutor uses it; formai.quest, only if you join |

**Edit > Search Commands**, then **What FormLingo Sends...**, opens Preferences at Network.

## Providers and keys

The providers are OpenCode, OpenCode Go, Anthropic, OpenAI, xAI, Google, OpenRouter, Ollama, LM Studio, or your own OpenAI-compatible service. The chosen one is used by the tutor and by reading pictures when Preferences > Speech > Talk tutor says so (or Automatically finds nothing ready on this computer or in Ollama). Ollama's address is set here too, so an Ollama on another computer on your network works.

Keys are kept in your system keychain. Where none answers, they are sealed in a file only you can read, with its key kept apart in your user settings folder; on Android, protected by the Android Keystore. Keys are never written into your lessons. No live provider call was run for v0.15.0.

## Where your data lives

Everything is in one data folder: your learning document (`formlingo.json`), the models, your courses and the quest state. By default it is the system's application data folder (on Android, the app's private storage). Preferences > Models shows the models folder and its free space.

## Related

[[User-Manual]] · [[Manual-Talk-Tutor]] · [[Privacy]]
