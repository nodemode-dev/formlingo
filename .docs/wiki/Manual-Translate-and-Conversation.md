# Manual: Translate and Conversation

Translating text, documents, recordings and pictures offline, keeping what you translate, and letting two people talk across two languages. Deeper notes: `docs/translation.md`, `docs/speech.md` and `docs/images.md`.

Translation needs a translation model: in **Models**, download M2M100 (any language to any) or the OPUS-MT model for your pair. Until one is installed, Translate offers **Open Models**.

## Translate text

1. **Translate** in the side bar (Ctrl+2).
2. Pick **Translate from** (or **Detect language**) and **Translate into**.
3. Type or paste. The placeholder says it: Ctrl or Cmd with Enter translates at once.
4. **Swap languages** (Ctrl+Shift+S) swaps the two and carries the translation over as the new text.

Under the translation:

| Button | What it does |
| --- | --- |
| **Copy** (Translate > Copy Translation) | Copies the translation |
| **Save to Phrasebook** (Ctrl+Shift+P) | Keeps the pair in your Phrasebook |
| **Explain** | Asks the tutor to explain the sentence you clicked (needs a tutor model or provider) |
| **Listen to the text**, **Listen to the translation** | Reads it aloud with your system's voice |
| **Speak** (the microphone under the text) | Say it instead of typing: press, speak, press again; FormLingo writes it down (needs Whisper) |
| **Clear** | Empties the text |
| Translate > **Make a Lesson from This Text** | Makes a lesson from whichever side is in the language you learn |

Click a word to see its word card, with its meanings and **Save to Phrasebook**.

## Translate a document

**Translate a Document...** (Ctrl+Shift+O), or drop the file on the window. It takes `.txt`, `.md`, `.docx` and `.pdf`, and saves the translation beside the original. On Android a document you open is first copied into FormLingo's own storage, so its translation is saved there too (see [[Manual-Android]]).

## Read an image

**Translate > Read an Image...**, or the Image tab beside Translate, or drop a picture. **Choose Image...** picks one. Gemma 4 E2B with its image reader (downloaded in Models) reads the lines on this computer, or Ollama or your chosen provider if you set that in Preferences > Speech > Talk tutor. Then **Translate into**, **Copy**, **Save All** to the Phrasebook, or **Make a Lesson**.

## History and Phrasebook

At the right of Translate:

- **History** lists past translations, newest first, with **Search history** and **Clear**. Clearing cannot be undone.
- **Phrasebook** holds what you saved, with **Search phrasebook**, **Export** (Export Phrasebook, to a `.csv` file) and **Clear**. **Learn > Study the Phrasebook** turns it into practice.

## Conversation

For two people who do not share a language, one device between them.

1. **Conversation** in the side bar (Ctrl+3).
2. Set the language of person A and of person B.
3. Person A presses **Speak** (or Ctrl+Shift+1) and talks; FormLingo writes it down and translates it for person B. Person B uses Ctrl+Shift+2.
4. With **Speak translations aloud** on, each translation is read out. **Stop Speaking** (Ctrl+.) cuts it short.

The **Transcript** at the right keeps both sides. **Copy**, **Save** (Save Transcript, to a `.txt` file) or **Make a Lesson** from what was said in the language you are learning.

Hearing needs a Whisper model; speaking uses your system's voices (Preferences > Speech > Voices).

## Related

[[User-Manual]] · [[Translator]] · [[Speech-and-Voices]] · [[Images]]
