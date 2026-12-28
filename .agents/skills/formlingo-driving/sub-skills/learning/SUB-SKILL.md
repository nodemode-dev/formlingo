---
name: learning
description: Runs FormLingo's courses, lessons, reviews and progress through MCP, and writes new courses in its JSON format. Use for course.list, course.path, course.start, lesson.start, lesson.answer, lesson.finish, review.start, progress.get, goal.set, streak.pause, mistakes.list, words.list, deck.list and deck.from_phrasebook, or when asked to make a course or lesson.
---

# Learning

Courses are JSON files (`docs/courses.md` in the repository has the format). Progress, review cards and history are recorded, not undone: Edit, Undo never takes back a finished lesson.

## A lesson, step by step

1. `cmd_course_path {course}` lists units and lessons with `state`: `done`, `next`, `open` (done before, can be practised) or `locked`. `next` is the one to start.
2. `cmd_lesson_start {lesson}` answers `{session, exercises[]}`. Exercises never carry their answers.
3. For each exercise, in order, `cmd_lesson_answer {session, index, answer, ms}`:
   - `choose`, `choose_back`: the chosen text.
   - `type`, `listen`: the typed text. `listen` has `say`, the sentence the window speaks.
   - `build`: the tiles in order, joined by spaces.
   - `match`: one `left=right` line per pair.
   - `speak`: the words heard (from `speech.transcribe`); at least 70 percent of the words must be there, or of the characters in a language written without spaces.
   The answer is `{correct, almost, note, expected}`. Only the first answer to an exercise counts. A wrong one goes to the person's Mistakes, so an agent outside the window waits for their permission at each answer unless they always allow it.
4. `cmd_lesson_finish {session}`: XP, words added to review, the course moves on, the streak updates. The answer lists `events` such as "Daily goal reached."

Do not answer a learner's lesson for them. Running a lesson end to end is for testing on a throwaway data folder (`--settings-dir ''`), or when the person asks you to explain an exercise.

## Review and progress

- `cmd_review_start {course?, limit?}` opens the due words; same answer and finish calls. An empty `session` means nothing is due.
- `cmd_progress_get`: today's XP and goal, streak, best, freezes (one earned per seven-day streak, at most two), the last seven days, words and how many are due.
- `cmd_goal_set {xp}` takes 10, 20, 30 or 50. `cmd_streak_pause {days}` (0 to 30) protects the streak for a holiday; 0 ends a pause.
- `cmd_deck_from_phrasebook` turns saved phrases into review cards.

## Writing a course for someone

Write a file to the `courses` folder of FormLingo's data folder (the data folder is in `formlingo_status`). Give it a new `id`, at least four items per lesson, two or three short sentences per lesson, and meanings in the learner's language (`settings.get` names it as `native`). Then `cmd_course_list` and check `problems` is empty.
