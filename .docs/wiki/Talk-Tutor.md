# Talk Tutor

Role play with a small language model on the person's computer (Gemma 4 E2B through llama.cpp) or in a running Ollama. It stays in the scene, speaks at the learner's level, and corrects gently. The same model explains sentences and reads images. Measured speeds and honest limits: `docs/talk.md`.

| Path | What lives there |
| --- | --- |
| `backend/app/tutor/providers.py` | `Local` (llama-cpp-python, with the image projector attached when installed) and `Ollama` (its address in Preferences, Providers; 127.0.0.1:11434 or `FORMLINGO_OLLAMA` until it is changed); `provider()` follows the `tutor` setting, and `reader()` picks who reads images |
| `backend/app/tutor/scenes.py` | Seven scenes, from just chatting to the pharmacy, plus custom scenes the person describes |
| `backend/app/tutor/session.py` | The chat: level from words learned, the labelled answer form (REPLY, MEANING, CORRECTION, EXPLAIN), and the fix filter |
| `backend/app/cmd/commands/talk.py` | `talk.scenes`, `talk.start`, `talk.say`, `talk.explain`, `talk.practice`; tokens stream as `tutor` live events |
| `frontend/src/io/tutor.ts`, `frontend/src/ui/talk-panels.ts` | Scenes and the chat, with meaning, explain, listen, save, and speaking instead of typing |

## Why corrections are filtered

A 2-billion-parameter model sometimes "corrects" a right sentence by rewriting it. A correction is shown only when at least 60 percent of the learner's words survive, both ways round. Corrections also go to Mistakes.

## Contract

- **The tutor's own model never leaves the computer.** Ollama and the providers answer at the address set in Preferences, Providers, which may be another computer; see [[Privacy]].
- **One model in memory.** The tutor, Explain and the image reader share one llama.cpp instance, and it is closed at exit.
- **Slow calls stream.** The window waits with `SLOW_MS` (300 seconds) on tutor commands, never the default 30.
- **The tutor's corrections are suggestions.** Lessons check answers exactly; the tutor does not grade.
- Untested in the build environment: the Ollama provider (its binary could not be fetched there).
