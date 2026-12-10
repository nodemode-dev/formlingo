# Your Own Lessons

Lesson packs made from the person's own material: pasted text, documents, subtitles, saved web pages, recordings, photos and conversations. A pack is an ordinary course file, so everything in [[Learning-and-Review]] applies to it. What Make picks and its honest limits: `docs/own-lessons.md`.

| Path | What lives there |
| --- | --- |
| `backend/app/learn/maker.py` | `build()`: sentences of 3 to 16 words (long spoken ones split at commas), frequent words that are not function words or names, meanings from the translator, five words a lesson; `save()`, `remove()` |
| `backend/app/cmd/commands/mine.py` | `lesson.make`, `lesson.make_file` (text out of documents, subtitles and pages; recordings through Whisper; images through the reader), `course.import`, `course.import_file`, `course.export`, `course.remove` |
| `frontend/src/ui/make-panel.ts` | Learn, Make (a draft with every meaning editable) and Yours (Open, Share, Remove); drop handling for packs and lesson files |
| `docs/courses.md` | The course format packs follow |

## The flow in the window

1. Paste or choose material. The engine returns a draft without saving it (`save: false`).
2. The person corrects meanings or leaves words out. Save is off while any lesson has fewer than four words.
3. Save and Start sends the edited draft through `course.import`, makes the pack the active course, and opens its first lesson.

## Sharing

A `.flpack` is the course JSON under its own extension. Share writes one; opening or dropping one (or a `.json` course) adds it. Packs live in the data folder's `courses/`.

## Contract

- **Meanings are machine-made one word at a time.** Always show them for checking; never save a draft silently in the window.
- **A saved pack must pass the course loader.** Its lesson ids must not collide with another course's (`save()` refuses).
- **Removing a pack keeps the learner's words and review cards.**
- **Only packs with origin `yours` can be removed or exported;** built-in courses cannot.
