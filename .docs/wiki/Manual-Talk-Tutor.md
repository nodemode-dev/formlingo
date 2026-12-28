# Manual: The Talk tutor

Role-play conversations in the language you learn, by voice or by text, with a tutor that answers at your level and points out mistakes. Deeper notes: `docs/talk.md` and `docs/speech.md`.

## Before you start

The tutor needs a language model. Choose where it runs in **Preferences > Speech > Talk tutor** (Run the tutor):

| Choice | What runs | What it needs |
| --- | --- | --- |
| Automatically (the default) | This computer when it is ready, otherwise Ollama, otherwise the chosen provider | One of the three below |
| On this computer (Gemma 4 E2B) | Gemma 4 E2B (2.8 GB) inside FormLingo | "Gemma 4 E2B tutor" downloaded in Models, and about 4 GB of free memory |
| In Ollama | A chat model in Ollama, at the address in Preferences > Providers | Ollama running, and a model pulled, for example `ollama pull gemma4:e2b` |
| With the provider chosen in Providers | The model of the provider picked in Preferences > Providers | Its model, and for a service on the internet its API key |

The note under the choice says whether each one is ready. On this computer nothing is sent anywhere. In Ollama, what you say goes to Ollama's address in Preferences > Providers, which is this computer unless you changed it. With a provider, what you say to the tutor goes to that provider. Scenes says which one is talking.

## A chat

1. **Talk** in the side bar (Ctrl+6).
2. Pick a scene in **Scenes** at the left (seven are built in, or describe your own) and press **Play This Scene**, or use **Chat With the Tutor** (Ctrl+Shift+T, in Search Commands) for an easy free chat in the language you translate into.
3. Type and press **Send** (or Enter), or press the microphone and speak.
4. The tutor answers in the language you practise. **Meaning** shows what it said in your language; **Explain** asks it to explain; **Save** keeps a phrase in your Phrasebook.
5. Under your line, the tutor shows it with only its mistakes fixed, and one line on why.

**Practise Due Words** starts a chat that uses the words you are due to review.

The tutor's corrections are suggestions: a small model is a patient partner, not a grammar authority. Lessons check answers exactly.

## Pronunciation

After a speaking exercise in a lesson, each word of the sentence is shown as clear, unclear, different (another word was heard) or missed. It tells you which words did not come through, not which sound in them was off.

## Speed

The first reply also loads the model: on a slow 2-core computer about 12 to 14 seconds, then 7 to 9 seconds a reply. A current laptop is several times faster.

## Related

[[User-Manual]] · [[Talk-Tutor]] · [[Manual-Models-and-Preferences]]
