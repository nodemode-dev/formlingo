# Images in FormLingo

How FormLingo reads the text in a photo or screenshot, where that runs, and what it is good and not good at.

## Where it runs

| Choice | What runs | What it needs |
| --- | --- | --- |
| On this computer | Gemma 4 E2B (Google, Apache-2.0) with its image projector (mmproj Q8_0, about 0.5 GB), through llama.cpp inside FormLingo's engine | "Gemma 4 E2B tutor" and "Gemma 4 E2B image reader" downloaded from Models, and the tutor runtime from `./formlingo install-models` |
| In Ollama | The Ollama model the tutor would use, when it can see images (for example `gemma4:e2b`) | Ollama answering at the address in Preferences, Providers |
| With a provider | The model chosen for the provider picked in Preferences, Providers, when it can see images | Its model and, for a service on the internet, its API key |

This computer is used when both Gemma files are installed; otherwise Ollama, when it answers; otherwise the chosen provider, when it has its model and key. On this computer nothing is sent anywhere; in Ollama the image goes to Ollama's address, which is this computer unless you changed it; with a provider the image goes to that provider's address. The image reader and the tutor share one loaded model, so reading an image does not hold a second copy in memory.

## Reading an image

Translate, Image takes a picture three ways: Choose Image, pasting a screenshot (Ctrl or Cmd+V while the panel shows), or dropping a photo on the panel or anywhere in the window. FormLingo asks the model to copy every line of text in reading order, then detects the language and translates the lines together with the translator (OPUS-MT or M2M100, as in Translate), so each line keeps its own translation beside it. Each line can be heard in a voice on this computer and saved to the phrasebook; Copy and Save All work on every line at once. A translated image is kept in History, marked Image.

Formats: PNG, JPEG, WebP, GIF (first frame) and BMP, up to 20 MB.

## Speed

Measured on 10 December 2026 (EST) on a 2-core Linux machine with 7 GB of memory, CPU only: 27 to 30 seconds for a six-line cafe menu, including translation, with the model already loaded. A current laptop with 8 or more cores reads the same image several times faster.

## Honest limits

A 2-billion-parameter model reads printed text well: the test menu came back exact, accents and prices included. Handwriting, very small print, text at a steep angle and dense pages are less reliable, and a long page may be cut short (the reader writes at most about 600 tokens). Dotted leaders on a menu are kept as written, so the translation keeps them too. Check anything that matters, such as an allergy note, against the picture.

## From the command line and agents

`./formlingo cli read IMAGE [TO]` prints the lines and their translations. Agents call `image.read {path, to?, from?}` (MCP tool `cmd_image_read`); the window posts the picture's bytes to `POST /api/image/read?to=` instead of a path.
