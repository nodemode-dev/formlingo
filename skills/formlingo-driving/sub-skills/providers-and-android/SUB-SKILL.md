---
name: providers-and-android
description: Explains FormLingo's language model providers (the OpenCode, OpenCode Go, Anthropic, OpenAI, xAI, Google, OpenRouter, Ollama and LM Studio presets and the person's own), where the Talk tutor and image reading run, the agent dock's programs and tabs, the menus, and what FormLingo for Android can and cannot do. Use when asked to choose or change a provider or its model, send the tutor to a provider, or when a call answers that something is not available on Android.
---

# Providers, the dock and Android

## Providers

The Talk tutor, Explain and reading text in images run on a language model: Gemma 4 E2B on this computer, Ollama, or a provider from the list in Preferences, Providers. Translation itself never uses a provider; it runs on the translation models.

| Command | What it does |
| --- | --- |
| `providers.list` | Every provider: id, name, address, model, whether it runs locally, whether a key is kept (with its last four characters), and which one is chosen (`active`). Read only. |
| `providers.set` | `{id, name?, address?, model?, use?}`. Changes a provider, or adds one of the person's own with id `new` (an OpenAI-compatible service). `use: true` makes it the chosen one. Only Ollama, LM Studio and the person's own can change their address; a changed address forgets that provider's key. |
| `providers.remove` | `{id}`. Removes one of the person's own and forgets its key. Presets stay. |
| `settings.set` | `{key: "tutor", value}` with `auto`, `local`, `ollama`, `ollama:MODEL`, `provider` (the chosen one) or `provider:ID`. |

Rules:

1. Never ask the person for an API key in the conversation and never try to set one: keys are entered only in Preferences, Providers, sealed on the device, and no command or tool reads or writes them.
2. A provider is usable when it has a model and, for a service on the internet, a key. `talk.scenes` says per place (this computer, Ollama, the chosen provider) whether it is ready and why not.
3. `auto` uses this computer first, then Ollama, then the chosen provider only when it is ready. Say so when the person cares where their words go: with a provider, what they say to the tutor and the images they ask it to read go to that provider's address.
4. The model list is in Preferences (List models); name a model the provider has, as the provider spells it.

## The agent dock's programs

Claude Code, Codex, Cursor, Antigravity, Grok Build, OpenCode and Ollama, each with a button when it is on the computer and an install line in More agents when it is not, plus the Providers tab (choose the provider, send the tutor to it, open Preferences). An OpenCode tab reaches FormLingo through the same `formlingo_tab` server as the others. An Ollama tab is the `ollama run` chat with the Ollama model chosen in Providers; it has no FormLingo tools.

## Menus

The menus are File, Edit, View, Learn, Translate, Window and Help, built from one command list that also feeds the shortcuts and the command palette. On macOS they are in the system menu bar only; on Linux and Windows they are in FormLingo's own titlebar (on Linux the desktop's titlebar is a choice in Preferences, General). On Android the whole row shows at the top of the window.

## Android

FormLingo for Android runs the same engine inside the app. Lessons, review, words, the phrasebook, quests, made lessons, and the Talk tutor and image reading through a provider or Ollama by its address work. Translating text and documents, hearing speech and the tutor on the device need runtimes that do not run on Android; those calls answer with a sentence saying so. Report that sentence; do not retry. Exports there end in Android's save sheet, which only the person can answer: use the Export, Save or Share button in the panel, because a path given to a command lands in the app's private storage. On Android the dock has Providers and Termux agents (Claude Code, Codex, OpenCode and Grok Build installed inside Termux), and no terminal tabs.
