# Learning and Review

Courses as data, lessons built from them, kind grading, FSRS-6 review, and a goal, streak and quests that never punish. Writing a course: `docs/courses.md`.

| Path | What lives there |
| --- | --- |
| `backend/app/learn/courses/` | The six built-in courses: es, fr, de, it, pt and ja |
| `backend/app/learn/course.py` | Loading and checking courses, built-in and the data folder's `courses/` |
| `backend/app/learn/exercises.py` | Building a session: choose, choose back, type, build, match, listen and speak |
| `backend/app/learn/grade.py` | In a typed answer, accents and one typo per eight letters pass as almost (two swapped letters count as one). Marks that change the word (Japanese voicing, Vietnamese and Thai tones, Indic vowel signs) must be right, Japanese, Chinese and Korean get no typo, and another word of the course is wrong |
| `backend/app/learn/review.py` | FSRS-6 through the `fsrs` package, one rating per item per session (its worst), new items capped at good |
| `backend/app/learn/progress.py` | XP, daily goal, streak, freezes earned every 7 days (at most 2), holiday pause, mistakes |
| `backend/app/learn/daily.py` | Today's three quests (see [[Quests-and-formai-quest]]) |
| `backend/app/cmd/commands/learn.py` | Course, lesson, review, progress, goal, words and deck commands |
| `frontend/src/ui/lesson-player.ts`, `learn-panels.ts`, `words-panels.ts` | The player, Path, Progress, Review, Mistakes, Words and Decks |

## Rules the learner feels

- **No lives, no energy, no paywall.** A mistake costs only an earlier review.
- **Lessons unlock in order;** practising a done lesson is always allowed.
- **A streak day counts when the goal is reached.** Missed days use earned freezes before the streak breaks, and a holiday pause stops days counting.

## Contract

- **Course content is data.** A new course or lesson is a JSON file that `course.py` accepts, never code.
- **Lesson ids are unique across every course,** because `find_lesson` takes the first match.
- **Lesson results and words are recorded, never undo steps.**
- **Grading stays kind but honest.** A near miss is shown with the right spelling; a different word is wrong.
