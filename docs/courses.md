# Courses in FormLingo

A course is one JSON file. FormLingo reads its own from `backend/app/learn/courses/` and yours from the `courses` folder inside its data folder; a file there with the same `id` as a built-in course replaces it. Files are checked when they are read, and a file with a mistake is skipped with a sentence that `course.list` reports under `problems`.

## The format

```json
{
  "format": "formlingo-course",
  "version": 1,
  "id": "es-food",
  "language": "es",
  "from": "en",
  "title": "Spanish for cooks",
  "summary": "Kitchen words and recipes.",
  "units": [
    {
      "id": "food-1", "title": "The kitchen", "goal": "Name what is on the counter.",
      "lessons": [
        {
          "id": "food-1-1", "title": "Tools",
          "items": [
            { "id": "cuchillo", "text": "el cuchillo", "meaning": "the knife" },
            { "id": "sarten", "text": "la sartén", "meaning": "the frying pan" },
            { "id": "olla", "text": "la olla", "meaning": "the pot" },
            { "id": "cuchara", "text": "la cuchara", "meaning": "the spoon" }
          ],
          "sentences": [
            { "text": "La sartén está caliente.", "meaning": "The frying pan is hot." }
          ]
        }
      ]
    }
  ]
}
```

| Field | Rule |
| --- | --- |
| `format`, `version` | `formlingo-course` and `1`. |
| `id` | Short and unique among your courses; it prefixes every item (`es-food:cuchillo`), so review cards stay tied to it. Adding a course names its file after the id, so use letters, digits, dashes and underscores; an id that cannot be a file name is refused. |
| `language`, `from` | Language codes FormLingo knows (`languages.list`): the language taught, and the one meanings are written in. |
| `units[].lessons[]` | Lesson ids are unique across every course, so start them with the course id. Lessons unlock in the order they are written. |
| `items` | At least four per lesson, so choice exercises have choices. `text` is in the taught language, `meaning` in the other; `reading` is optional (romaji, pinyin). |
| `sentences` | Optional but recommended: they make the build, listen and speak exercises. Each has `text` and `meaning`, and may have `reading`. |
| `spellings` | Optional, beside `units`: other ways to write words of the course, each with the way the course writes it, for example `{ "私": "わたし" }`. A course written in kana needs it, because Whisper writes what it hears with kanji. Used for speaking only. |

Texts are at most 400 characters. Keep items short: a word or a phrase.

Add a course by putting the file in the data folder's `courses`, by opening or dropping it (as `.json` or `.flpack`), or with `course.import`. Packs FormLingo makes from your own material are courses in this format too, with a `made` field it ignores when reading: see [own-lessons.md](own-lessons.md).

## How a lesson is made from it

New items are introduced with a multiple choice first. Then come, shuffled: choose the right wording for a meaning, type an item, match four pairs, build two sentences from tiles (with two words that do not belong), type a sentence you hear (or, where the computer has no voice for the language, write it from its meaning), and say a sentence aloud. Finishing a lesson adds its items to review, where FSRS-6 brings each back just before you would forget it.

## Checking answers

Punctuation and capitals never count. In an answer you type, a missing accent, a missing space, or one small typo for every eight letters (two swapped letters count as one) passes as "almost" with the right spelling shown. An answer that is another word of the same course is wrong, so "hermana" is not accepted for "hermano". A choice or a built sentence is right or wrong, never "almost".

A mark that makes a different letter or word is not an accent. The voicing marks of Japanese (パン is not ハン), the tones of Vietnamese and Thai, the vowel signs of Hindi, Bengali and Thai, and the Russian й and Ukrainian ї have to be right. Japanese, Chinese and Korean answers get no typo at all, since one character there can be a whole word.

A sentence you say is right when at least 70 percent of its words were heard. Where a language is written without spaces between words, as Japanese, Chinese and Thai are, the characters are compared instead, and the score says how much of the sentence was heard.
