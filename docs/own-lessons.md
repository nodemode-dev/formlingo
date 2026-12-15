# Your own lessons

FormLingo turns your own material into lessons: a news story, a recipe, a message from a friend, the subtitles of a show, a saved web page, a voice memo, a photo of a menu or a conversation you just had. The result is a lesson pack, one of your courses, on the Learn path beside FormLingo's own, with review timed by FSRS like everything else.

## Making one

Learn, Make takes a text pasted in, or a file chosen with From a File... or dropped on the panel:

| Material | How FormLingo gets the text |
| --- | --- |
| .txt, .md, .docx, .pdf | Read as text, as Translate reads documents |
| .srt, .vtt subtitles | The spoken lines, without numbers, timings or tags |
| .html saved web page | The page's text, without its head, menus, scripts and footer |
| .wav, .mp3, .m4a, .flac, .ogg, .opus, .webm, .aac | Written down by Whisper on this computer |
| .png, .jpg, .webp, .gif, .bmp | Read by Gemma 4 E2B with its image reader on this computer |

You can also start from where the text already is. Image has Make a Lesson for the lines it read. The Conversation transcript has Make a Lesson for what was said in the language you are learning. Translate, Make a Lesson from This Text uses whichever side is in that language.

Subtitles and web pages dropped anywhere in the window go to Make. So does any of the files above when dropped while Make is showing.

## What FormLingo picks

- Sentences of three to sixteen words; long spoken sentences are split at commas. Duplicates are left out, and at most forty are taken.
- The words that matter in them: the most frequent words that are at least three letters, not function words (FormLingo has short lists for Spanish, French, German, Italian, Portuguese and English) and not names (words that are only ever capitalised mid-sentence).
- Five words make a lesson, at most eight lessons. Each lesson gets two to four sentences, preferring ones that use its words.
- Meanings come from the offline translator, one word at a time, so some are wrong out of context: in testing, "plaza" came back as "position" and "estaba" as "I was". Make shows every meaning in an editable field. Fix them, or leave a word out with its cross, before Save and Start.

Japanese and other languages written without spaces have no word list yet. Their lessons are made from short sentences instead.

It took about a second for a paragraph of Spanish on a 2-core machine with OPUS-MT installed. A recording or a photo adds the time it takes to hear or read it.

## Sharing

Yours, beside Progress, lists your packs. Each has Open, Share (writes a `.flpack` file) and Remove.

A `.flpack` is the course format in a file of its own. Opening or dropping one, or a `.json` course, adds it to another FormLingo. Removing a pack keeps the words already learned in Words, with their review cards.

## With an agent

In the agent dock, Claude Code, Codex, Cursor, Antigravity, Grok Build or OpenCode can call `lesson.make` and `lesson.make_file`. With `save: false`, they get a draft to correct before `course.import`. They can also write a pack by hand in the format of [courses.md](courses.md), with meanings in context and readings, and add it with `course.import` or `course.import_file`. The driving skill's own-lessons sub-skill tells them how.

From the shell: `./formlingo cli lesson FILE [TITLE]`.
