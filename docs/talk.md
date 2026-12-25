# Talk in FormLingo

How the tutor works, where it runs, and what it is good and not good at.

## Where it runs

| Choice | What runs | What it needs |
| --- | --- | --- |
| On this computer | Gemma 4 E2B (Google, Apache-2.0), 4-bit GGUF, 2.8 GB, through llama.cpp inside FormLingo's engine | "Gemma 4 E2B tutor" downloaded from Models, the tutor runtime from `./formlingo install-models`, and about 4 GB of free memory |
| In Ollama | Any chat model Ollama has; FormLingo prefers a Gemma model, or the one chosen for Ollama in Preferences, Providers | Ollama answering at the address in Preferences, Providers (127.0.0.1:11434 unless changed, or `FORMLINGO_OLLAMA` before it is), and a model pulled, for example `ollama pull gemma4:e2b` |
| With a provider | The model chosen for the provider picked in Preferences, Providers: OpenCode, OpenCode Go, Anthropic, OpenAI, xAI, Google, OpenRouter, LM Studio, or your own OpenAI-compatible service | Its model and, for a service on the internet, its API key, entered in Preferences, Providers |
| Automatically | This computer when it is ready, otherwise Ollama, otherwise the chosen provider when it has its model and key | |

Choose in Preferences, Speech, Talk tutor (the `tutor` setting). On this computer nothing is sent anywhere. In Ollama, what you say goes to Ollama's address, which is this computer unless you changed it. With a provider, what you say to the tutor goes to that provider's address with its key; keys are kept in the system keychain, or sealed in a file where none answers, and never written into your lessons.

## A chat

A scene gives the tutor a role and a setting (seven built in, or one you describe). The tutor is told your level from how many words of that language you have learned (under 40, under 300, more) and asked to answer in a fixed form: its reply in the language you practise, the meaning in yours, your last sentence with only its mistakes fixed, and one line on why. FormLingo shows the reply as it is written, keeps the meaning behind a button, and shows a fix under your line only when it keeps at least 60 percent of your own words, because a small model sometimes "corrects" a right sentence by rewriting it. Fixes also go to Mistakes. Explain asks the tutor for a short explanation of any sentence in your own language; it is also on a sentence in Translate and on a wrong answer in a lesson (Why?).

## Pronunciation

After a speak exercise, each word of the sentence is shown clear, unclear (heard with low confidence), different (another word was heard) or missed. This comes from the speech model's word timings and confidence, aligned to the sentence you meant; it tells you which words did not come through, not which sound in them was off. Languages written without spaces, such as Japanese, are shown in the parts of the sentence that came through and the parts that did not.

## Speed

Measured on 9 December 2026 (EST) on a 2-core Linux machine with 7 GB of memory, CPU only: about 12 to 14 seconds for the first reply (which also loads the model) and 7 to 9 seconds for each reply after, at about 20 to 40 words a reply. A current laptop with 8 or more cores answers several times faster.

## Honest limits

A 2-billion-parameter model is a patient conversation partner, not a grammar authority. In testing it kept to its scene and its level and recast mistakes naturally ("Dos cafés con leche" after "dos cafe con leche"), but it did not always flag a missing accent, and it once offered a rewrite as a correction (FormLingo now hides those). Lessons check answers exactly; the tutor's corrections are suggestions.
