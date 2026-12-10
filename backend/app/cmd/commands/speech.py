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


def hear(path: str, language: str = "") -> dict:
    try:
        return transcribe(path, (language or "").strip().lower())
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
