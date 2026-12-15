import threading
import time

from app.cmd.registry import CommandError, Param, command
from app.doc import events
from app.learn import review
from app.models.languages import LANGUAGES
from app.tutor import providers, scenes
from app.tutor.session import Chat, level_for

KEEP = 8
_chats: dict[str, Chat] = {}
_lock = threading.Lock()


def _setting(doc, key: str, default: str) -> str:
    v = doc.data["settings"].get(key)
    return v if isinstance(v, str) and v else default


def _stream(cid: str):
    def send(delta: str) -> None:
        events.publish({"type": "tutor", "chat": cid, "delta": delta})
    return send


def _run(chat: Chat, text: str) -> dict:
    try:
        out = chat.say(text, _stream(chat.id))
    except providers.TutorError as err:
        raise CommandError(str(err)) from None
    events.publish({"type": "tutor", "chat": chat.id, "done": True})
    return out


@command("talk.scenes", "List Scenes", "List the role-play scenes the tutor can play, and whether a tutor is ready on this computer, in Ollama or with the chosen provider.", read_only=True)
def list_scenes(doc) -> dict:
    return {"scenes": [{"id": s["id"], "title": s["title"], "setting": s["setting"], "about": scenes.ABOUT.get(s["id"], "")} for s in scenes.SCENES], "tutor": providers.status(), "choice": _setting(doc, "tutor", "auto")}


@command(
    "talk.start",
    "Start Talking",
    "Start a role play with the local tutor in a language, and get its first line. The tutor stays in the scene, speaks at your level and corrects you gently.",
    params=(
        Param("language", "string", "The language to practise, for example es.", True, 8),
        Param("scene", "string", "A scene id from talk.scenes, or custom.", False, 20),
        Param("describe", "string", "For a custom scene: who the tutor is and what happens.", False, 300),
    ),
    undoable=False,
)
def start(doc, language: str, scene: str = "free", describe: str = "") -> dict:
    lang = language.strip().lower()
    if lang not in LANGUAGES:
        raise CommandError(f"FormLingo does not know the language code {language}.")
    if scene == "custom":
        if not describe.strip():
            raise CommandError("Describe the scene you want, for example: buying train tickets to Seville.")
        sc = scenes.custom(describe)
    elif scene in scenes.BY_ID:
        sc = scenes.BY_ID[scene]
    else:
        raise CommandError(f"There is no scene {scene}. talk.scenes lists them.")
    words = len([r for r in doc.data["words"] if r["item"].startswith(f"{lang}:")])
    chat = Chat(f"t{int(time.time() * 1000)}", sc, lang, _setting(doc, "native", "en"), level_for(words), _setting(doc, "tutor", "auto"))
    with _lock:
        _chats[chat.id] = chat
        for old in sorted(_chats, key=lambda k: _chats[k].started)[:-KEEP]:
            _chats.pop(old, None)
    first = _run(chat, "")
    return {"chat": chat.id, "scene": {"id": sc["id"], "title": sc["title"]}, "level": chat.level, **first}


@command(
    "talk.say",
    "Say to Tutor",
    "Say something to the tutor in an open chat and get its reply, the meaning in your language, and a gentle correction when there is one.",
    params=(
        Param("chat", "string", "The chat id from talk.start.", True, 40),
        Param("text", "string", "What you say, in the language you practise.", True, 1000),
    ),
    undoable=False,
)
def say(doc, chat: str, text: str) -> dict:
    with _lock:
        c = _chats.get(chat)
    if c is None:
        raise CommandError("That conversation has ended. Start a new one.")
    if not text.strip():
        raise CommandError("Say something first.")
    out = _run(c, text.strip())
    if out.get("correction"):
        def keep(p: dict) -> None:
            from app.learn import progress
            progress.add_mistake(p, {"course": c.lang, "item": "", "kind": "talk", "prompt": c.scene["title"], "expected": out["correction"], "given": text.strip(), "at": int(time.time())})
        doc.put("progress", keep)
    from app.cmd.commands.daily import note
    note(doc, talk=1)
    return out


@command(
    "talk.explain",
    "Explain",
    "Ask the tutor to explain a sentence or a word: its meaning, its grammar, and one more example, in your own language.",
    params=(
        Param("text", "string", "The sentence or word to explain.", True, 500),
        Param("language", "string", "Its language code.", True, 8),
    ),
    undoable=False,
)
def explain(doc, text: str, language: str) -> dict:
    lang = language.strip().lower()
    if lang not in LANGUAGES:
        raise CommandError(f"FormLingo does not know the language code {language}.")
    native = LANGUAGES[_setting(doc, "native", "en")][0]
    msgs = [
        {"role": "system", "content": f"You are a patient {LANGUAGES[lang][0]} teacher. Answer in {native}, in at most five short lines: what it means, how it is built (the grammar a learner needs), and one more example sentence with its meaning."},
        {"role": "user", "content": text.strip()},
    ]
    p = providers.provider(_setting(doc, "tutor", "auto"))
    started = time.perf_counter()
    try:
        answer = p.chat(msgs, _stream("explain"), max_tokens=260, temperature=0.3)
    except providers.TutorError as err:
        raise CommandError(str(err)) from None
    events.publish({"type": "tutor", "chat": "explain", "done": True})
    return {"text": text.strip(), "explanation": answer, "by": p.label(), "ms": round((time.perf_counter() - started) * 1000)}


@command(
    "talk.practice",
    "Practise Due Words",
    "Start a free chat in which the tutor works in words that are due for review in that language.",
    params=(Param("language", "string", "The language code.", True, 8),),
    undoable=False,
)
def practice(doc, language: str) -> dict:
    lang = language.strip().lower()
    due = [r["text"] for r in review.due(doc.data["words"], course=lang)][:8]
    if not due:
        raise CommandError("No words are due in that language right now. Just chat instead.")
    out = start(doc, lang, "custom", f"a friendly chat in which you naturally use these words the learner is reviewing: {', '.join(due)}")
    return {**out, "words": due}
