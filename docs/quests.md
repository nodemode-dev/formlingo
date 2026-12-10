# Quests in FormLingo

Two features share the name. Daily quests are small goals on your own computer. formai.quest is an open translation commons you can choose to help.

## Daily quests

Every day has three quests, shown in Learn, Progress and on Home. One is always to earn your daily goal plus 10 XP. The other two are picked by the date from:

| Quest | Target |
| --- | --- |
| Finish lessons | 2 |
| Finish a lesson with no mistakes | 1 |
| Review words (once you have 15 or more) | 10 |
| Say sentences aloud in lessons | 5 |
| Learn new words | 8 |
| Say things to the tutor in Talk | 3 |
| Make a lesson from your own text | 1 |
| Answer sentences for formai.quest (only when you have joined) | 5 |

The three stay the same all day. A finished quest gives 5 XP, and a note appears when it happens. The count of quests finished in all is the separate badge track the plan calls for. Nothing here leaves the computer. `quests.today` and `./formlingo cli quests` show them.

## formai.quest

People post texts they need translated, such as a notice, a letter or a page, and agree that the translations will be public under CC-BY-4.0. The server splits each text into sentences, drafts them with the same open models FormLingo uses, and publishes them as signed packs. Learners who join get those sentences as practice at their level:

| Your level (words learned in the language) | What you do |
| --- | --- |
| Under 40 | Rate the draft: wrong, almost, or good as it is |
| Under 300 | Choose the better of two wordings |
| 300 or more | Correct the draft |
| Any, when there is no draft | Write the translation |

When enough learners agree on a wording, the sentence is finished. It goes back to the person who asked, and into a public corpus that credits everyone who gave a name. Each answer earns 1 XP here and a point on formai.quest.

### What is sent, and when

Nothing, until you press Join Quests in Learn, Quests after reading the consent text there. After that:

- FormLingo downloads the relay's `index.json`, checks its Ed25519 signature against the key FormLingo carries, and downloads the packs for your two languages. Each pack is checked against the fingerprint in the signed index. This happens when you press Check for Sentences, and when you open Quests if the last check was over an hour ago.
- At the end of a round, FormLingo sends that round's answers, with an anonymous key made on your computer and the name you chose, if any. Answers that cannot be sent wait and go next time.
- Report sends the sentence's id and your reason.

Nothing else about you, your lessons or your translations is sent. Leave stops both. `quest.leave` with `forget` also deletes the key and your points. Preferences, Network says the same.

### Where it connects

| Setting | Default | Override |
| --- | --- | --- |
| Relay | `https://raw.githubusercontent.com/nodemode-dev/formlingo-relay/main/` | `FORMLINGO_RELAY`: a URL or a local folder |
| Relay key | none yet | `FORMLINGO_RELAY_KEY`: a base64 Ed25519 public key, for testing |
| Server | the `server` named in the signed index, else `https://formai.quest` | `FORMLINGO_QUEST_SERVER` |

This build carries no relay key, because formai.quest has not published its first packs. Until a release adds the key, Check for Sentences says so and nothing is fetched. The relay's layout and formats are in formai.quest's `docs/RELAY.md`.

The signature check is a small Ed25519 verifier written for FormLingo from RFC 8032 (`backend/app/quests/ed25519.py`), so nothing new is installed. It was checked against signatures made by Go's standard library: genuine ones pass; a changed index, a changed signature or another key fail.
