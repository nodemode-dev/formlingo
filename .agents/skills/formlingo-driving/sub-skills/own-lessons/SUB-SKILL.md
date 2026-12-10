---
name: own-lessons
description: Makes FormLingo lessons from the person's own material through MCP, or writes a lesson pack by hand in the formlingo-course format and adds it. Use for lesson.make, lesson.make_file, course.import, course.import_file, course.export and course.remove, or when the person asks for lessons from a text, document, subtitles, web page, recording, photo or conversation.
---

# Your own lessons

Two ways to give the person lessons from their own material. Both end as one of their courses, on the Learn path, with review timed by FSRS like every other lesson.

## Let FormLingo make it

- `cmd_lesson_make {text, title?, language?, save?}` takes text in the language being learned.
- `cmd_lesson_make_file {path, title?, language?, save?}` takes a .txt, .md, .docx, .pdf, .srt, .vtt or .html file, a recording (written down first with Whisper) or an image (read first with Gemma).

FormLingo picks sentences of three to sixteen words, splitting long spoken ones at commas, and the most frequent words in them that are not function words or names. Five words make a lesson, at most eight lessons. The meanings come from the offline translator one word at a time, so some are wrong out of context ("plaza" as "position").

With `save: false` the result has `draft`, the whole course, and `preview`. Fix the meanings in `draft.units[0].lessons[*].items[*].meaning`, then pass the draft as JSON text to `cmd_course_import`. Without it the pack is saved at once; say that the meanings were machine-made.

Refusals to pass on: the text is in the person's own language (`native` setting); no sentence of a useful length; fewer than four words or phrases.

## Write it yourself

You can write a better pack than the maker: choose the words that matter, write meanings in context, add `reading` for Japanese, and pick sentences that use the words. Write the formlingo-course format from `docs/courses.md` and add it with `cmd_course_import {course}` (JSON text), or save a `.json` or `.flpack` file and call `cmd_course_import_file {path}`.

Rules the engine checks:

- `format` is `formlingo-course` and `version` is 1.
- `id` is at most 40 characters, starts with something like `mine-`, and is not a built-in course id (`es`, `fr`, `de`, `it`, `pt`, `ja`).
- `language` and `from` are codes from `cmd_languages_list`.
- Every lesson id is unique across all courses: start them with the course id (`mine-trip-1`).
- Every lesson has at least four items, each with `id`, `text` (the language learned) and `meaning`.
- Texts are at most 400 characters; keep items to a word or a phrase.
- Sentences (`text`, `meaning`) are optional but make the build, listen and speak exercises.

A course with the same id as one of the person's replaces it.

## Keep and share

- `cmd_course_list` shows every course with `origin` set to `yours` or `built-in`.
- `cmd_course_export {id, path}` writes one of theirs to a `.flpack` file for a friend, whose FormLingo adds it when the file is opened or dropped.
- `cmd_course_remove {id}` removes one of theirs. Words already learned stay in Words, and their review cards stay too.

Lesson making and adding are records, not undo steps.
