# Translation in FormLingo

How the offline translator works, which model it picks, and how fast it is.

## The path of a translation

1. **Language.** With `from` set to `auto`, `app/translate/detect.py` guesses from the writing system first (Japanese, Chinese, Korean, Greek, Hebrew, Thai, Devanagari, Bengali, Cyrillic, Arabic), then for Latin-script text from letters only one language uses and its most common words. It is a guess: the answer carries a confidence, and the window lets the person pick the language instead.
2. **Model.** `app/translate/route.py` uses, in order: an installed OPUS-MT model for that exact direction, then M2M100 (any of its 41 FormLingo languages to any other), then two steps through English with whatever covers each step. If nothing covers the pair, the refusal names the model to download.
3. **Sentences.** `app/translate/segment.py` cuts the text into sentences, keeping every line break, blank line and leading indent, and cuts any sentence over 400 characters at a comma or a space. Sentences go to the model in batches of 16.
4. **Engine.** `app/translate/engines.py` runs CTranslate2 on the CPU with int8 weights, and keeps the two most recently used models loaded. M2M100 is told the source and target language with its `__xx__` tokens; OPUS-MT uses its own source and target SentencePiece models.
5. **Result.** Each sentence comes back with up to four other wordings (from the beam's other hypotheses) and the exact text that followed it, so the window can lay out paragraphs exactly.

## Documents

`translate.file` takes a `.txt`, `.md`, `.docx` or `.pdf`, translates it in a background job and saves `name.<to>.<ext>` beside the original (a PDF becomes a Word file, since its layout cannot be rebuilt). Word files keep their paragraphs, headings and table cells; within a paragraph the text lands in its first run, so bold or italic inside a sentence is not kept.

## Speed

Measured on 9 December 2026 (EST), on a 2-core Linux machine with 7 GB of memory, CPU only, translating the same eight-sentence paragraph three times after one warm-up sentence (median shown):

| Model | Direction | First load | Eight sentences |
| --- | --- | --- | --- |
| OPUS-MT es-en | Spanish to English | 0.46 s | 0.19 s |
| M2M100 418M | Spanish to English | 2.21 s | 1.08 s |
| M2M100 418M | English to Spanish | 2.17 s | 1.22 s |
| M2M100 418M | English to German | 1.93 s | 1.60 s |
| M2M100 418M | English to Japanese | 2.30 s | 1.69 s |

A single-direction OPUS-MT model is about five times faster than M2M100 and, for its pair, usually reads more naturally; M2M100 covers every pair from one download. Both run comfortably on a laptop; more cores make both faster.

## Quality notes

Read side by side on the paragraph above: OPUS-MT es-en and M2M100 es-en, en-es and en-de keep the meaning of every sentence. M2M100 en-ja is understandable but slips on rarer words ("tapas", "cathedral"), which is why the Talk tutor (0.7.0) and outside agents are offered as a second opinion for hard sentences.
