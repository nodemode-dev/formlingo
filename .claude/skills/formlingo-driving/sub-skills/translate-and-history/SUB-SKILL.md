---
name: translate-and-history
description: Translates text, words and documents offline with FormLingo's installed models, detects languages, and reads or tidies History. Use for translate.text, translate.word, translate.detect, translate.pairs, translate.file, translate.files and the history commands.
---

# Translate and History

Everything here runs on this computer with the models installed from Models. Nothing is sent anywhere. Check what can run before you promise a translation.

## First, what can run

`cmd_translate_pairs` answers `{models, any, pairs}`: `any` lists the languages an any-to-any model (M2M100) covers, `pairs` the single directions of installed OPUS-MT models. FormLingo picks a direct pair first, then M2M100, then a chain through English. When nothing covers a pair, `translate.text` refuses with a sentence naming the model to download; say that sentence to the person and do not start a download yourself unless they ask (`models.download` needs `acceptLicence: true`, which is theirs to give).

## The commands

| Command | Arguments | Notes |
| --- | --- | --- |
| `translate.text` | `text` (at most 20000 characters), `to`, optional `from` (`auto` by default), `alternatives` (0 to 4), `model`, `keep` | Answers `{text, from, to, detected, models, sentences[{source, target, alternatives, after}], ms}`. Lines and paragraphs are kept. Kept in History unless `keep` is false. Not an undo step. |
| `translate.word` | `word`, `from`, `to` | Up to five meanings for a word card, duplicates folded. Read only. |
| `translate.detect` | `text` | `{language, confidence, candidates}`. A guess from script, letters and common words: below 0.3, ask the person or pass `from`. |
| `translate.file` | `path` (absolute), `to`, optional `from` | Starts a background job for a .txt, .md, .docx or .pdf; the result is saved beside the original as `name.[to].ext` (a PDF becomes .docx). Poll `translate.files` for `state` and `output`. |
| `history.list` | optional `filter`, `limit` | Newest first. Read only. |
| `history.remove`, `history.clear` | `id`, or nothing | Not undo steps: say so before clearing. |

The same text translated again moves its History row to the top; it does not add another.

## Recipes

- Translate and keep a phrase: `cmd_translate_text` with `to`, then `cmd_phrase_save` with the source, the `text` answered, and the `from` and `to` answered (use the detected `from`, never `auto`).
- A document: `cmd_translate_file` with the absolute path, then `cmd_translate_files` until the job's `state` is `done` or `failed`; report `output` or `message`.
- Unsure of the language: `cmd_translate_detect` first; pass the language explicitly when confidence is low.

## Traps

- `from` is a parameter name; through `formlingo_execute` pass it as a key in `params`, as with any other.
- Very long text is refused; split it, or save it to a file and use `translate.file`.
- Undo does not take back History. It takes back phrasebook changes.
