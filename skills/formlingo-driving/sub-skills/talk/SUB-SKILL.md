---
name: talk
description: "Runs FormLingo's local Talk tutor and pronunciation check through MCP: scenes, a chat in the language practised, explanations and the tutor setting. Use for talk.scenes, talk.start, talk.say, talk.explain, talk.practice and speech.pronounce, or questions about Gemma, Ollama and the tutor's corrections."
---

# Talk

The tutor is a small language model on the person's computer: Gemma 4 E2B (4-bit GGUF, about 2.8 GB) through llama.cpp, or any model in a running Ollama, and then nothing leaves the computer. It can also run with a provider the person chose in Preferences, Providers; then the chat goes to that provider (see `providers-and-android`). Replies take a few seconds on a laptop and longer on a slow machine; the first reply also loads the model.

## Before starting

`cmd_talk_scenes` lists the scenes and `tutor`: whether this computer and Ollama are ready, each with a sentence when not. If neither is ready, pass the sentence on: the person downloads "Gemma 4 E2B tutor" in Models (and installs the runtime with `./formlingo install-models` if asked), or starts Ollama and runs `ollama pull gemma4:e2b`. The `tutor` setting (`settings.set`) chooses `auto`, `local`, `ollama`, `ollama:MODEL`, `provider` or `provider:ID`; `tutor` also reports the chosen provider's state.

## A chat

1. `cmd_talk_start {language, scene?, describe?}` returns `{chat, scene, level, reply, meaning, correction, explain, by, ms}`. `scene` is an id from `talk.scenes`, or `custom` with `describe`. The level (`new`, `early`, `growing`) comes from how many words of that language the person has learned.
2. `cmd_talk_say {chat, text}` returns the next reply. `correction` is the person's own sentence with only its mistakes fixed, or empty; FormLingo drops a "correction" that is really a rewrite (less than 60 percent of the person's words). Corrections also go to Mistakes.
3. `cmd_talk_explain {text, language}` explains a sentence or word in the person's language.
4. `cmd_talk_practice {language}` starts a chat that works in the words due for review.

A chat lives in engine memory (eight at most) and ends when FormLingo closes.

## Pronunciation

`cmd_speech_pronounce {path, expected, language}` compares a recording with the sentence meant: each word is `clear`, `unclear` (heard, but with low confidence), `different` (another word was heard) or `missed`, with a score and the words to try again. It uses the speech model's word timings and confidence, not an acoustic phoneme model, so it tells "that came through" from "that did not", not which sound was off.

## Honest limits

A 2-billion-parameter model sometimes misses a mistake, especially accents, and sometimes calls a right sentence wrong. Say so if the person relies on its corrections; the lessons' answer checking is exact, the tutor's is not.
