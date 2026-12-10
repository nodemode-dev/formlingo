from pathlib import Path

from app.cmd.registry import CommandError, Param, command
from app.speech.stt import SpeechError, transcribe
from app.translate.service import TranslateError, translate

AUDIO = {".wav", ".mp3", ".m4a", ".ogg", ".oga", ".opus", ".flac", ".webm", ".mp4", ".aac"}


def _check(path: str) -> str:
    p = Path(path).expanduser()
    if not p.is_absolute() or not p.is_file():
        raise CommandError(f"There is no recording at {path}; give its full path.")
    if p.suffix.lower() not in AUDIO:
        raise CommandError(f"FormLingo hears .wav, .mp3, .m4a, .ogg, .opus, .flac and .webm recordings; {p.name} is not one of them.")
    return str(p)


def _preferred() -> str:
    from app.cmd.commands.settings import current
    from app.doc.document import document
    from app.models import store
    from app.models.catalog import get
    chosen = current(document()).get("speech", "auto")
    m = get(chosen) if chosen != "auto" else None
    return chosen if m is not None and store.installed(m) else ""


def hear(path: str, language: str = "") -> dict:
    try:
        return transcribe(path, (language or "").strip().lower(), _preferred())
    except SpeechError as err:
        raise CommandError(str(err)) from None


@command(
    "speech.transcribe",
    "Transcribe Recording",
    "Turn a recording on this computer into text with the installed speech model, with timings for each phrase.",
    params=(
        Param("path", "string", "The recording's full path.", True, 2000),
        Param("language", "string", "Its language code, or leave out to have it detected.", False, 8),
    ),
    undoable=False,
)
def transcribe_recording(doc, path: str, language: str = "") -> dict:
    return hear(_check(path), language)


def turn(doc, path: str, src: str, to: str, keep: bool = True) -> dict:
    heard = hear(path, src)
    if not heard["text"]:
        return {"heard": heard, "translation": None, "said": "Nothing was heard in that recording."}
    try:
        out = translate(heard["text"], heard["language"] if not src else src, to)
    except TranslateError as err:
        raise CommandError(str(err)) from None
    if keep and not out.get("same"):
        import time
        doc.record("history", {
            "id": doc.new_id("h"), "at": int(time.time()), "from": out["from"], "to": out["to"],
            "source": heard["text"], "target": out["text"], "models": [heard["model"], *out["models"]], "spoken": True,
        }, 500, lambda r: r["source"] == heard["text"] and r["to"] == out["to"])
    return {"heard": heard, "translation": out}


def pronounce(path: str, expected: str, language: str) -> dict:
    from app.speech import pronounce as pr
    try:
        return pr.check(path, expected, (language or "").strip().lower())
    except SpeechError as err:
        raise CommandError(str(err)) from None


@command(
    "speech.pronounce",
    "Check Pronunciation",
    "Compare a recording with the sentence it should say: each word comes back clear, unclear, different or missed, with a score and what to try again.",
    params=(
        Param("path", "string", "The recording's full path.", True, 2000),
        Param("expected", "string", "The sentence the speaker meant to say.", True, 500),
        Param("language", "string", "Its language code.", True, 8),
    ),
    undoable=False,
)
def check_pronunciation(doc, path: str, expected: str, language: str) -> dict:
    return pronounce(_check(path), expected, language)


@command(
    "conversation.save",
    "Save Transcript",
    "Write a conversation's transcript to a .txt file the person chose in the window.",
    params=(
        Param("path", "string", "Full path of the .txt file; an existing file is replaced.", True, 2000),
        Param("text", "string", "The transcript.", True, 500000),
    ),
    undoable=False,
    window_only=True,
)
def save_transcript(doc, path: str, text: str) -> dict:
    p = Path(path).expanduser()
    if not p.is_absolute() or p.suffix.lower() != ".txt":
        raise CommandError("Give the full path of a .txt file to write.")
    if not p.parent.is_dir():
        raise CommandError(f"There is no folder {p.parent}.")
    p.write_text(text + "\n", encoding="utf-8")
    return {"path": str(p), "said": f"Saved the transcript to {p.name}."}


@command(
    "speech.turn",
    "Hear and Translate",
    "Transcribe a recording, then translate what was said: one turn of a conversation. Kept in History.",
    params=(
        Param("path", "string", "The recording's full path.", True, 2000),
        Param("to", "string", "Language code to translate into.", True, 8),
        Param("from", "string", "Language code the speaker uses, or leave out to detect it.", False, 8),
    ),
    undoable=False,
)
def hear_and_translate(doc, path: str, to: str, **rest) -> dict:
    return turn(doc, _check(path), rest.get("from", ""), to)
