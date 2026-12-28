# FormLingo command catalogue

Written by `./formlingo agents sync` from the engine's command catalogue; never edit it by hand. `./formlingo agents check` fails when it differs from the catalogue.

## Contents

- MCP tools: the 71 tools an agent sees, each with whether it only reads.
- Commands: the 65 catalogue commands with their titles, parameters and summaries, in name order.

## MCP tools

| Tool | Reads only | What it does |
| --- | --- | --- |
| `formlingo_execute` | no | Run any command by name with a JSON object of its parameters, for example {command: 'phrase.save', params: {source: 'thank you', target: 'gracias', from: 'en', to: 'es'}}. formlingo_list_commands gives the names and parameters. Returns {ok, command, result, revision}. |
| `formlingo_get_doc` | yes | Read the document: {data: {phrasebook, history, decks, words, courses, progress, lessons, settings}, revision}. The revision rises by one with every change, undo and redo included. |
| `formlingo_list_commands` | yes | List the command catalogue: each command's name, title, one-sentence summary, typed parameters, whether it only reads, and the cmd_* tool that runs it. An optional filter keeps the commands whose name, title or summary contains the word. |
| `formlingo_redo` | no | Redo changes that formlingo_undo took back, one step each. A new change after an undo empties what can be redone. Returns {revision, labels, label}. |
| `formlingo_status` | yes | Read what this FormLingo is: its version, the document's revision and the size of each collection, how many commands there are, its data folder, whether the window's engine is running, and the person's standing choice for outside agents (ask, allowed or blocked). A notice is there when a data file that could not be used was kept aside: tell the person. Call it first. |
| `formlingo_undo` | no | Undo the last changes, one step per command. Returns {revision, labels, label}: the new revision and the titles of the commands taken back, newest first. Nothing to undo answers an empty labels list. |
| `cmd_conversation_save` | no | Write a conversation's transcript to a .txt file the person chose in the window. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_course_export` | no | Write one of your courses as a .flpack file (the formlingo-course format) to share: another FormLingo adds it by opening the file. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_course_import` | no | Add a course or lesson pack written in the formlingo-course format (docs/courses.md), as JSON text. It is checked first; a course with the same id as one of yours replaces it. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_course_import_file` | no | Add a course or lesson pack from a .json or .flpack file in the formlingo-course format. It is checked first and copied into your courses. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_course_list` | yes | List the courses on this computer, built in and your own, with how far you are in each. Only reads. |
| `cmd_course_path` | yes | Show a course's units and lessons in order, which are done, which is next and which are still locked. Only reads. |
| `cmd_course_remove` | no | Remove one of your own courses (one you made or added). FormLingo's built-in courses cannot be removed. Words you learned from it stay in Words. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_course_start` | no | Make a course the one you are learning now. Your place in every other course is kept. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_deck_from_phrasebook` | no | Add every phrasebook entry not yet studied to the phrasebook deck, so it comes back in Review. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_deck_list` | yes | List your decks: one per course you are learning, and the phrasebook deck, with how many words each has and how many are due. Only reads. |
| `cmd_goal_set` | no | Choose the daily XP goal: 10 (casual), 20 (regular), 30 (serious) or 50 (intense). Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_history_clear` | no | Remove every translation from History. This cannot be undone. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_history_list` | yes | List past translations, newest first, optionally only those containing some words. Only reads. |
| `cmd_history_remove` | no | Remove one translation from History by its id. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_image_read` | no | Read the text in a photo or screenshot (.png, .jpg, .webp, .gif, .bmp) on this computer, line by line, and translate each line when to is given. Kept in History when translated. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_languages_list` | yes | List the languages FormLingo offers, and the first courses. Only reads. |
| `cmd_lesson_answer` | no | Check one answer of an open lesson or review. For match, send the pairs as left=right lines; for speak, the words FormLingo heard. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_lesson_finish` | no | Finish an open lesson or review: earn XP, add its words to review, move the course on, and update the streak. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_lesson_make` | no | Make a lesson pack from your own text in the language you are learning: its useful sentences, the words that matter in them and their meanings. Saved as one of your courses unless save is false, which returns a draft to edit and pass to course.import. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_lesson_make_file` | no | Make a lesson pack from a document (.txt, .md, .docx, .pdf), subtitles (.srt, .vtt), a saved web page (.html), a recording (.wav, .mp3, .m4a, .flac, .ogg, .webm), which is written down first, or an image, which is read first. Saved as one of your courses unless save is false. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_lesson_start` | yes | Open a lesson and get its exercises, new words first. Answers are checked with lesson.answer. Only reads. |
| `cmd_mistakes_list` | yes | List your recent wrong answers, newest first, to practise again. Only reads. |
| `cmd_models_cancel` | no | Stop a model's download. What arrived is kept, so the next download goes on from there. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_models_download` | no | Download a model from the address the catalogue pins, check every file against its SHA-256, and install it. Its licence must be accepted first. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_models_list` | yes | List every model FormLingo can use: what it does, its size, its licence, and whether it is installed. Only reads. |
| `cmd_models_remove` | no | Delete a model's files from this computer. It can be downloaded again later. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_models_verify` | yes | Check every file of an installed model against its pinned SHA-256. Only reads. |
| `cmd_phrase_clear` | no | Remove every phrase from the phrasebook. Changes the document; one undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_phrase_export` | no | Write the phrasebook to a CSV file (source, translation, from, to) that spreadsheets and flashcard apps open. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_phrase_list` | yes | List the phrasebook, optionally only rows that contain some text. Only reads. |
| `cmd_phrase_remove` | no | Remove a phrase from the phrasebook by its id. Changes the document; one undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_phrase_save` | no | Save a phrase and its translation to the phrasebook. Changes the document; one undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_progress_get` | yes | Show today's XP against your goal, the streak, freezes, the last seven days, courses and how many words are due. Only reads. |
| `cmd_providers_list` | yes | List the language model providers FormLingo can use for the Talk tutor and for reading images: the presets, your own, which one is chosen, its model, and whether a key is kept (never the key itself). Only reads. |
| `cmd_providers_remove` | no | Remove a provider of your own, and forget its key. The presets stay. Changes the document; one undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_providers_set` | no | Change a provider's model or address, add one of your own (an OpenAI-compatible service) with id new, or choose which provider the tutor uses. A changed address forgets that provider's key. Changes the document; one undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_quest_answer` | no | Keep one answer to send to formai.quest (1 XP each): kind rate (rating 1 to 3, 3 is good as it is), choose (choice 0 for the draft or 1 for the other wording), fix or write (text). Answers are sent with quest.send. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_quest_join` | no | Switch Quests on after the person has read and accepted the consent text in quest.status. Makes an anonymous contributor key on this computer. name is optional and is credited publicly. Only call this when the person has said yes. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_quest_leave` | no | Switch Quests off. With forget, also delete the contributor key, points and any answers not yet sent. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_quest_refresh` | no | Download the relay's signed index and the packs for your languages, checked against formai.quest's key and their fingerprints. Needs Quests on and the internet. Without force, the index is fetched only when the copy here is an hour old. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_quest_report` | no | Tell formai.quest a sentence should not be there (personal, offensive, spam or nonsense). It is hidden until a moderator looks. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_quest_send` | no | Send the answers waiting on this computer to formai.quest. Needs the internet; answers that cannot be sent stay and go next time. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_quest_start` | yes | Take up to eight sentences people asked to have translated, at your level, from the packs already downloaded: new learners rate a draft, early learners choose between two wordings, others correct the draft. Only reads. |
| `cmd_quest_status` | yes | Show whether Quests (formai.quest contributions) is on, the consent text, your points, what waits to be sent, and whether the relay has packs for your languages. Only reads. |
| `cmd_quests_today` | yes | Show today's three quests (earn XP, finish lessons, say sentences aloud and so on), how far along each is, and how many quests you have finished in all. Each finished quest gives 5 XP. Only reads. |
| `cmd_review_start` | yes | Open a review of the words that are due, timed by FSRS to come back just before you would forget them. Only reads. |
| `cmd_runtimes_list` | yes | List the model runtimes (translation, speech, voice, meaning) and which Python packages each still needs. Only reads. |
| `cmd_settings_get` | yes | Show FormLingo's settings kept with your data: the language you speak and the one you translate into. Only reads. |
| `cmd_settings_set` | no | Change one of FormLingo's settings: native (the language you speak), target (the default translation language) or speech (the speech model). Changes the document; one undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_speech_pronounce` | no | Compare a recording with the sentence it should say: each word comes back clear, unclear, different or missed, with a score and what to try again. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_speech_transcribe` | no | Turn a recording on this computer into text with the installed speech model, with timings for each phrase. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_speech_turn` | no | Transcribe a recording, then translate what was said: one turn of a conversation. Kept in History. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_streak_pause` | no | Pause the streak for a holiday: days off until then do not break it. 0 days ends a pause. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_talk_explain` | no | Ask the tutor to explain a sentence or a word: its meaning, its grammar, and one more example, in your own language. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_talk_practice` | no | Start a free chat in which the tutor works in words that are due for review in that language. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_talk_say` | no | Say something to the tutor in an open chat and get its reply, the meaning in your language, and a gentle correction when there is one. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_talk_scenes` | yes | List the role-play scenes the tutor can play, and whether a tutor is ready on this computer, in Ollama or with the chosen provider. Only reads. |
| `cmd_talk_start` | no | Start a role play with the local tutor in a language, and get its first line. The tutor stays in the scene, speaks at your level and corrects you gently. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_translate_detect` | yes | Say which language a text is written in, with how sure FormLingo is and the next likeliest. Only reads. |
| `cmd_translate_file` | no | Translate a .txt, .md, .docx or .pdf file and save the translation beside it (a .pdf becomes a .docx). Runs in the background; progress comes as live events. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_translate_files` | yes | List the documents being translated or translated since FormLingo started. Only reads. |
| `cmd_translate_pairs` | yes | List which languages and pairs the installed models translate. Only reads. |
| `cmd_translate_text` | no | Translate text on this computer. from may be auto to detect the language. Kept in History. Changes the document; kept as a record, not an undo step. An outside agent waits for the person to allow it in the window. |
| `cmd_translate_word` | yes | Translate one word or short phrase with up to four other wordings, for a word card. Only reads. |
| `cmd_words_list` | yes | List the words you have met, with their meaning, memory strength and when each comes back. Only reads. |

## Commands

| Command | Title | Reads only | Parameters | What it does |
| --- | --- | --- | --- | --- |
| `conversation.save` | Save Transcript | no | `path` (string), `text` (string) | Write a conversation's transcript to a .txt file the person chose in the window. |
| `course.export` | Export a Course | no | `id` (string), `path` (string) | Write one of your courses as a .flpack file (the formlingo-course format) to share: another FormLingo adds it by opening the file. |
| `course.import` | Add a Course | no | `course` (string) | Add a course or lesson pack written in the formlingo-course format (docs/courses.md), as JSON text. It is checked first; a course with the same id as one of yours replaces it. |
| `course.import_file` | Add a Course from a File | no | `path` (string) | Add a course or lesson pack from a .json or .flpack file in the formlingo-course format. It is checked first and copied into your courses. |
| `course.list` | List Courses | yes | none | List the courses on this computer, built in and your own, with how far you are in each. |
| `course.path` | Course Path | yes | `course` (string) | Show a course's units and lessons in order, which are done, which is next and which are still locked. |
| `course.remove` | Remove a Course | no | `id` (string) | Remove one of your own courses (one you made or added). FormLingo's built-in courses cannot be removed. Words you learned from it stay in Words. |
| `course.start` | Start Course | no | `course` (string) | Make a course the one you are learning now. Your place in every other course is kept. |
| `deck.from_phrasebook` | Study the Phrasebook | no | none | Add every phrasebook entry not yet studied to the phrasebook deck, so it comes back in Review. |
| `deck.list` | List Decks | yes | none | List your decks: one per course you are learning, and the phrasebook deck, with how many words each has and how many are due. |
| `goal.set` | Set Daily Goal | no | `xp` (integer) | Choose the daily XP goal: 10 (casual), 20 (regular), 30 (serious) or 50 (intense). |
| `history.clear` | Clear History | no | none | Remove every translation from History. This cannot be undone. |
| `history.list` | List History | yes | `filter` (string, optional), `limit` (integer, optional) | List past translations, newest first, optionally only those containing some words. |
| `history.remove` | Remove From History | no | `id` (string) | Remove one translation from History by its id. |
| `image.read` | Read Image | no | `path` (string), `to` (string, optional), `from` (string, optional) | Read the text in a photo or screenshot (.png, .jpg, .webp, .gif, .bmp) on this computer, line by line, and translate each line when to is given. Kept in History when translated. |
| `languages.list` | List Languages | yes | none | List the languages FormLingo offers, and the first courses. |
| `lesson.answer` | Check Answer | no | `session` (string), `index` (integer), `answer` (string), `ms` (integer, optional), `skipped` (boolean, optional) | Check one answer of an open lesson or review. For match, send the pairs as left=right lines; for speak, the words FormLingo heard. |
| `lesson.finish` | Finish Lesson | no | `session` (string) | Finish an open lesson or review: earn XP, add its words to review, move the course on, and update the streak. |
| `lesson.make` | Make a Lesson | no | `text` (string), `title` (string, optional), `language` (string, optional), `save` (boolean, optional) | Make a lesson pack from your own text in the language you are learning: its useful sentences, the words that matter in them and their meanings. Saved as one of your courses unless save is false, which returns a draft to edit and pass to course.import. |
| `lesson.make_file` | Make a Lesson from a File | no | `path` (string), `title` (string, optional), `language` (string, optional), `save` (boolean, optional) | Make a lesson pack from a document (.txt, .md, .docx, .pdf), subtitles (.srt, .vtt), a saved web page (.html), a recording (.wav, .mp3, .m4a, .flac, .ogg, .webm), which is written down first, or an image, which is read first. Saved as one of your courses unless save is false. |
| `lesson.start` | Start Lesson | yes | `lesson` (string) | Open a lesson and get its exercises, new words first. Answers are checked with lesson.answer. |
| `mistakes.list` | List Mistakes | yes | `limit` (integer, optional) | List your recent wrong answers, newest first, to practise again. |
| `models.cancel` | Stop Download | no | `id` (string) | Stop a model's download. What arrived is kept, so the next download goes on from there. |
| `models.download` | Download Model | no | `id` (string), `acceptLicence` (boolean, optional) | Download a model from the address the catalogue pins, check every file against its SHA-256, and install it. Its licence must be accepted first. |
| `models.list` | List Models | yes | none | List every model FormLingo can use: what it does, its size, its licence, and whether it is installed. |
| `models.remove` | Remove Model | no | `id` (string) | Delete a model's files from this computer. It can be downloaded again later. |
| `models.verify` | Check Model | yes | `id` (string) | Check every file of an installed model against its pinned SHA-256. |
| `phrase.clear` | Clear Phrasebook | no | none | Remove every phrase from the phrasebook. |
| `phrase.export` | Export Phrasebook | no | `path` (string) | Write the phrasebook to a CSV file (source, translation, from, to) that spreadsheets and flashcard apps open. |
| `phrase.list` | List Phrases | yes | `filter` (string, optional) | List the phrasebook, optionally only rows that contain some text. |
| `phrase.remove` | Remove Phrase | no | `id` (string) | Remove a phrase from the phrasebook by its id. |
| `phrase.save` | Save Phrase | no | `source` (string), `target` (string), `from` (string), `to` (string) | Save a phrase and its translation to the phrasebook. |
| `progress.get` | Show Progress | yes | none | Show today's XP against your goal, the streak, freezes, the last seven days, courses and how many words are due. |
| `providers.list` | List Providers | yes | none | List the language model providers FormLingo can use for the Talk tutor and for reading images: the presets, your own, which one is chosen, its model, and whether a key is kept (never the key itself). |
| `providers.remove` | Remove Provider | no | `id` (string) | Remove a provider of your own, and forget its key. The presets stay. |
| `providers.set` | Change Provider | no | `id` (string), `name` (string, optional), `address` (string, optional), `model` (string, optional), `use` (boolean, optional) | Change a provider's model or address, add one of your own (an OpenAI-compatible service) with id new, or choose which provider the tutor uses. A changed address forgets that provider's key. |
| `quest.answer` | Answer a Quest Sentence | no | `item` (string), `kind` (string), `text` (string, optional), `choice` (integer, optional), `rating` (integer, optional) | Keep one answer to send to formai.quest (1 XP each): kind rate (rating 1 to 3, 3 is good as it is), choose (choice 0 for the draft or 1 for the other wording), fix or write (text). Answers are sent with quest.send. |
| `quest.join` | Join Quests | no | `name` (string, optional) | Switch Quests on after the person has read and accepted the consent text in quest.status. Makes an anonymous contributor key on this computer. name is optional and is credited publicly. Only call this when the person has said yes. |
| `quest.leave` | Leave Quests | no | `forget` (boolean, optional) | Switch Quests off. With forget, also delete the contributor key, points and any answers not yet sent. |
| `quest.refresh` | Check for Quest Sentences | no | `force` (boolean, optional) | Download the relay's signed index and the packs for your languages, checked against formai.quest's key and their fingerprints. Needs Quests on and the internet. Without force, the index is fetched only when the copy here is an hour old. |
| `quest.report` | Report a Quest Sentence | no | `item` (string), `reason` (string, optional) | Tell formai.quest a sentence should not be there (personal, offensive, spam or nonsense). It is hidden until a moderator looks. |
| `quest.send` | Send Quest Answers | no | none | Send the answers waiting on this computer to formai.quest. Needs the internet; answers that cannot be sent stay and go next time. |
| `quest.start` | Start a Quest Round | yes | `limit` (integer, optional) | Take up to eight sentences people asked to have translated, at your level, from the packs already downloaded: new learners rate a draft, early learners choose between two wordings, others correct the draft. |
| `quest.status` | Quests Status | yes | none | Show whether Quests (formai.quest contributions) is on, the consent text, your points, what waits to be sent, and whether the relay has packs for your languages. |
| `quests.today` | Today's Quests | yes | none | Show today's three quests (earn XP, finish lessons, say sentences aloud and so on), how far along each is, and how many quests you have finished in all. Each finished quest gives 5 XP. |
| `review.start` | Start Review | yes | `course` (string, optional), `limit` (integer, optional) | Open a review of the words that are due, timed by FSRS to come back just before you would forget them. |
| `runtimes.list` | List Runtimes | yes | none | List the model runtimes (translation, speech, voice, meaning) and which Python packages each still needs. |
| `settings.get` | Show Settings | yes | none | Show FormLingo's settings kept with your data: the language you speak and the one you translate into. |
| `settings.set` | Change Setting | no | `key` (string), `value` (string) | Change one of FormLingo's settings: native (the language you speak), target (the default translation language) or speech (the speech model). |
| `speech.pronounce` | Check Pronunciation | no | `path` (string), `expected` (string), `language` (string) | Compare a recording with the sentence it should say: each word comes back clear, unclear, different or missed, with a score and what to try again. |
| `speech.transcribe` | Transcribe Recording | no | `path` (string), `language` (string, optional) | Turn a recording on this computer into text with the installed speech model, with timings for each phrase. |
| `speech.turn` | Hear and Translate | no | `path` (string), `to` (string), `from` (string, optional) | Transcribe a recording, then translate what was said: one turn of a conversation. Kept in History. |
| `streak.pause` | Pause Streak | no | `days` (integer) | Pause the streak for a holiday: days off until then do not break it. 0 days ends a pause. |
| `talk.explain` | Explain | no | `text` (string), `language` (string) | Ask the tutor to explain a sentence or a word: its meaning, its grammar, and one more example, in your own language. |
| `talk.practice` | Practise Due Words | no | `language` (string) | Start a free chat in which the tutor works in words that are due for review in that language. |
| `talk.say` | Say to Tutor | no | `chat` (string), `text` (string) | Say something to the tutor in an open chat and get its reply, the meaning in your language, and a gentle correction when there is one. |
| `talk.scenes` | List Scenes | yes | none | List the role-play scenes the tutor can play, and whether a tutor is ready on this computer, in Ollama or with the chosen provider. |
| `talk.start` | Start Talking | no | `language` (string), `scene` (string, optional), `describe` (string, optional) | Start a role play with the local tutor in a language, and get its first line. The tutor stays in the scene, speaks at your level and corrects you gently. |
| `translate.detect` | Detect Language | yes | `text` (string) | Say which language a text is written in, with how sure FormLingo is and the next likeliest. |
| `translate.file` | Translate Document | no | `path` (string), `to` (string), `from` (string, optional) | Translate a .txt, .md, .docx or .pdf file and save the translation beside it (a .pdf becomes a .docx). Runs in the background; progress comes as live events. |
| `translate.files` | Document Jobs | yes | none | List the documents being translated or translated since FormLingo started. |
| `translate.pairs` | Offline Languages | yes | none | List which languages and pairs the installed models translate. |
| `translate.text` | Translate Text | no | `text` (string), `to` (string), `from` (string, optional), `alternatives` (integer, optional), `model` (string, optional), `keep` (boolean, optional) | Translate text on this computer. from may be auto to detect the language. Kept in History. |
| `translate.word` | Look Up Word | yes | `word` (string), `from` (string), `to` (string) | Translate one word or short phrase with up to four other wordings, for a word card. |
| `words.list` | List Words | yes | `course` (string, optional), `filter` (string, optional) | List the words you have met, with their meaning, memory strength and when each comes back. |
