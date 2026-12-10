# Translator

Offline translation of text, words, documents, speech and image lines, with History and a Phrasebook. Measured quality and speed are in `docs/translation.md`.

| Path | What lives there |
| --- | --- |
| `backend/app/translate/detect.py` | Language detection: script ranges, common words and greetings per language |
| `backend/app/translate/route.py` | Which models translate a pair: an OPUS-MT direct pair first, then M2M100, then two steps through English |
| `backend/app/translate/segment.py` | Sentence splitting that keeps paragraphs and spacing (`after`), so the output has the input's shape |
| `backend/app/translate/engines.py` | CTranslate2 runners with batching and other wordings |
| `backend/app/translate/service.py` | `translate()`: detect, plan, run, join |
| `backend/app/translate/documents.py` | .txt, .md, .docx and .pdf in, a translated copy beside the original (a PDF comes back as .docx) |
| `backend/app/cmd/commands/translate.py`, `history.py`, `phrasebook.py` | `translate.text`, `translate.word`, `translate.file`, `translate.detect`, `translate.pairs`; History; the Phrasebook and its export |
| `frontend/src/ui/translate-panel.ts`, `entry-list.ts`, `history-panels.ts` | The Translate panel, word cards, History and Phrasebook lists |

## Behaviour worth knowing

- History keeps 500 translations, newest first. A new version of the same text replaces the old one rather than stacking.
- Word cards translate one word with up to four other wordings. Explain hands the clicked sentence to the tutor.
- Make a Lesson from This Text (Translate menu) sends whichever side is in the language being learned to Make.
- Untested in the build environment: Japanese to English with OPUS-MT ja-en, which was pinned but not downloaded there.

## Contract

- **Every translation path goes through `service.translate()`**, so routing, segmentation and model choice stay in one place. That covers documents, speech turns, image lines and lesson meanings.
- **A new model family** is a runner in `engines.py` plus pins in `backend/app/models/pins.json` and a catalogue entry. Never a direct import in a feature module.
- **Text never leaves the computer.** A translator that needs a network service does not belong here.
