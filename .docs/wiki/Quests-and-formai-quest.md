# Quests and formai.quest

Two features with one name. Daily quests are three small goals a day, kept on the computer. formai.quest is an open translation commons that learners can choose to help. Exactly what is sent, and when: `docs/quests.md`.

| Path | What lives there |
| --- | --- |
| `backend/app/learn/daily.py` | Picking today's three by the date (earn XP is always one), counters in `progress.daily`, 5 XP per finished quest, the badge count |
| `backend/app/cmd/commands/daily.py` | `quests.today`, and `note()`, which lessons, Talk, Make and quest answers call to count |
| `backend/app/quests/state.py` | Consent, the anonymous device key, the outbox and answered ids, in `quests/state.json` (mode 0600), outside undo |
| `backend/app/quests/relay.py` | Reading the formlingo-relay: an Ed25519-signed index checked against `RELAY_KEYS`, and packs fetched by their SHA-256 and cached |
| `backend/app/quests/ed25519.py` | A pure-Python Ed25519 verifier written from RFC 8032 |
| `backend/app/quests/client.py` | Sending answers in batches, and reports |
| `backend/app/cmd/commands/quests.py` | `quest.status` (with the consent text), `join`, `leave`, `refresh`, `start`, `answer`, `send`, `report` |
| `frontend/src/ui/quest-panel.ts`, `learn-panels.ts`, `home.ts` | Learn, Quests; today's quests in Progress and on Home |

The server side is its own repository, `nodemode-dev/formai.quest` (Go and SQLite). In that repository's docs folder, RELAY.md is the relay design and API.md lists the routes FormLingo calls.

## Status

FormLingo carries no relay key yet: formai.quest has not published its first packs, and the production key, the `formlingo-relay` repository and the contribution licence (CC-BY-4.0 proposed, or CC0) wait for the owner. `FORMLINGO_RELAY`, `FORMLINGO_RELAY_KEY` and `FORMLINGO_QUEST_SERVER` point FormLingo at a test relay and server. That is how the whole flow was run.

## Contract

- **Consent first, in plain words.** Nothing is fetched or sent before Join, and Preferences, Network says what is.
- **Trust only FormLingo's own key.** A key named inside the index is never trusted, and a pack that does not match its fingerprint in the signed index is refused.
- **The learner answers.** Agents present the items; they never answer for the person (see the quests sub-skill).
- **Daily quests do not change during the day,** and reading them never writes.
