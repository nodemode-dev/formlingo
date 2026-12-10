from app.core import config

PACK = "formlingo-driving"
SCHEME = "formlingo://guide/"


def _guides() -> dict[str, tuple[str, object]]:
    root = config.PACKS_DIR / PACK
    out: dict[str, tuple[str, object]] = {}
    main = root / "SKILL.md"
    if main.is_file():
        out["overview"] = ("How to drive FormLingo through this server: the first call, the tools, approval and refusals.", main)
    subs = root / "sub-skills"
    if subs.is_dir():
        for folder in sorted(p for p in subs.iterdir() if p.is_dir()):
            f = folder / "SUB-SKILL.md"
            if f.is_file():
                out[folder.name] = (_summary(f), f)
    return out


def _summary(path) -> str:
    for line in path.read_text(encoding="utf-8").splitlines()[1:8]:
        if line.startswith("description:"):
            return line.split(":", 1)[1].strip().strip('"')[:300]
    return ""


def resources() -> list[dict]:
    return [{"uri": SCHEME + name, "name": name, "title": f"FormLingo guide: {name.replace('-', ' ')}", "description": summary, "mimeType": "text/markdown"} for name, (summary, _) in _guides().items()]


def read(uri: str) -> dict | None:
    if not isinstance(uri, str) or not uri.startswith(SCHEME):
        return None
    found = _guides().get(uri[len(SCHEME):])
    if found is None:
        return None
    text = found[1].read_text(encoding="utf-8")
    return {"contents": [{"uri": uri, "mimeType": "text/markdown", "text": text}]}


PROMPTS = {
    "practice-today": {
        "title": "Plan today's practice",
        "description": "Look at today's goal, quests and due words, and suggest what to do next in FormLingo.",
        "arguments": [],
        "text": (
            "Call formlingo_status, then cmd_progress_get and cmd_quests_today. Tell me in a few lines how far I am from today's goal, "
            "which quests are still open, and how many words are due. Then suggest the single next thing to do (a review, the next lesson "
            "on the path, a Talk scene, or making a lesson) and why. Do not start anything until I say so."
        ),
    },
    "lesson-from-text": {
        "title": "Make a lesson from a text",
        "description": "Turn a text in the language being learned into a FormLingo lesson pack, with meanings checked before saving.",
        "arguments": [{"name": "text", "description": "The text, in the language being learned.", "required": True}, {"name": "title", "description": "A title for the pack.", "required": False}],
        "text": (
            "Read the formlingo://guide/own-lessons resource. Call cmd_lesson_make with the text below, my title if I gave one, and save false. "
            "Show me each lesson's words with their meanings, and point out any meaning that looks wrong in this text's context, with a better one. "
            "After I agree, pass the corrected draft to cmd_course_import and tell me where to find it.\n\nTitle: {title}\n\nText:\n{text}"
        ),
    },
    "translate-and-keep": {
        "title": "Translate and keep in the phrasebook",
        "description": "Translate a phrase offline and save it to the phrasebook.",
        "arguments": [{"name": "text", "description": "The phrase.", "required": True}, {"name": "to", "description": "Language code to translate into, such as es.", "required": True}],
        "text": "Call cmd_translate_text with text and to below, show me the translation and one other wording if there is one, then save the pair with cmd_phrase_save.\n\nto: {to}\ntext: {text}",
    },
}


def prompts() -> list[dict]:
    return [{"name": k, "title": v["title"], "description": v["description"], "arguments": v["arguments"]} for k, v in PROMPTS.items()]


def get_prompt(name: str, args: dict) -> dict | None:
    p = PROMPTS.get(name)
    if p is None:
        return None
    values = {a["name"]: str((args or {}).get(a["name"], "") or "") for a in p["arguments"]}
    missing = [a["name"] for a in p["arguments"] if a.get("required") and not values[a["name"]].strip()]
    if missing:
        raise ValueError("Missing argument: " + ", ".join(missing))
    return {"description": p["description"], "messages": [{"role": "user", "content": {"type": "text", "text": p["text"].format(**values)}}]}
