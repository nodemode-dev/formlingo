---
name: images
description: Reads the text in a photo or screenshot through FormLingo's MCP and translates it line by line, on the person's own computer. Use for image.read, reading a menu, sign, page or screenshot, or questions about the Gemma image reader and Ollama for images.
---

# Images

FormLingo reads an image with Gemma 4 E2B and its image projector through llama.cpp, or with a running Ollama model that sees images, then translates the lines with its own translator. Nothing leaves the computer.

## Reading

`cmd_image_read {path, to?, from?}` takes the image's full path (.png, .jpg, .webp, .gif, .bmp, up to 20 MB). It returns `{lines: [{text, translation}], text, language, detected, translated, to, models, readMs, note?}`.

- Leave out `to` to only read the text. With `to`, each line carries its translation, and the reading is kept in History marked Image.
- `from` forces the language of the text; by default FormLingo detects it.
- `note` is set when the text was read but could not be translated (for example a missing language pair); pass it on.

Reading takes about 30 seconds on a slow machine and a few seconds on a current laptop; the first call also loads the model. Use a long timeout.

## When it cannot read

The error says what is missing. Pass it on: the person downloads "Gemma 4 E2B tutor" and "Gemma 4 E2B image reader" in Models (and installs the runtime with `./formlingo install-models` if asked), or starts Ollama with a model that sees images.

## Honest limits

Printed text reads well; handwriting, tiny or angled print and dense pages less so, and a long page may be cut short. Say so when the person relies on a reading for anything that matters, such as allergens or a dose, and suggest checking the picture.
