---
name: quests
description: Reads the person's daily quests in FormLingo, and helps with formai.quest, the opt-in translation commons, through MCP. Use for quests.today and quest.status, join, leave, refresh, start, answer, send and report, or when the person asks about quests, points, contributing translations or what FormLingo sends online.
---

# Quests

Two things share the name. Both are optional.

## Daily quests (on this computer)

`cmd_quests_today` returns three quests for today. Earn XP is always one; the other two come from finishing lessons, lessons with no mistakes, reviewing words, saying sentences aloud, learning new words, talking to the tutor, making a lesson and (when formai.quest is on) answering quest sentences. Each has `have` and `target`. A finished quest gives 5 XP, and `badges` counts every quest ever finished. The three stay the same all day.

The quests advance by themselves when the person learns; there is nothing to call. When the person asks what to do today, read this and suggest the next open one.

## formai.quest (only if the person chooses)

formai.quest is an open translation commons. People post texts they need translated, agreeing the translations will be public under CC-BY-4.0. Learners who join get sentences from those texts as practice:

- new learners rate a draft (1 wrong, 2 almost, 3 good as it is);
- early learners choose the better of two wordings;
- others correct the draft;
- anyone writes a translation where no draft could be made.

Answers go to formai.quest with an anonymous key made on the computer, and the name the person gave, if any.

Rules for an agent:

1. **Consent first.** `cmd_quest_status` returns `consent`, the text the person must read. Show it in full and wait for an explicit yes before calling `cmd_quest_join {name?}`. Never join on your own initiative, and never pick a name for them.
2. `cmd_quest_refresh` downloads the signed index and packs. It is the only call that fetches from the internet, besides `send` and `report`. An index not signed with FormLingo's own key is refused. Without a key in this build, the sentence says formai.quest has not published yet; pass that on.
3. `cmd_quest_start {limit?}` gives up to eight items: `item`, `kind`, `text` (in the language learned), `draft`, `alt` and `request` (title and who asked). Let the person answer. Do not answer for them: the commons is only worth anything if learners' own judgement goes in.
4. Record each of the person's answers with `cmd_quest_answer {item, kind, text|choice|rating}` (1 XP each). Send them with `cmd_quest_send`; unsent answers stay for next time.
5. `cmd_quest_report {item, reason}` hides a sentence that is personal, offensive or spam until a moderator looks.
6. `cmd_quest_leave {forget?}` switches it off; with `forget`, the key, points and unsent answers are deleted too.
