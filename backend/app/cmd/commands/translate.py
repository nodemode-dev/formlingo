import threading
import time
from pathlib import Path

from app.cmd.registry import CommandError, Param, command
from app.core import config
from app.doc import events
from app.translate import detect, documents, route
from app.translate.service import MAX_TEXT, TranslateError, translate

HISTORY_KEEP = 500


def _run(text: str, src: str, tgt: str, alternatives: int = 1, model: str = "") -> dict:
    try:
        return translate(text, src, tgt, alternatives, model)
    except TranslateError as err:
        raise CommandError(str(err)) from None


@command(
    "translate.text",
    "Translate Text",
    "Translate text on this computer. from may be auto to detect the language. Kept in History.",
    params=(
        Param("text", "string", "The text to translate, up to 20000 characters; lines and paragraphs are kept.", True, MAX_TEXT),
        Param("to", "string", "Language code to translate into, for example en or es.", True, 8),
        Param("from", "string", "Language code of the text, or auto (the default) to detect it.", False, 8),
        Param("alternatives", "integer", "How many other wordings to give per sentence, 0 to 4.", False),
        Param("model", "string", "A model id from models.list to use when it covers the pair.", False, 60),
        Param("keep", "boolean", "False to leave this translation out of History.", False),
    ),
    undoable=False,
)
def translate_text(doc, text: str, to: str, alternatives: int = 0, model: str = "", keep: bool = True, **rest) -> dict:
    out = _run(text, rest.get("from", "auto"), to, alternatives + 1, model)
    if keep and not out.get("same"):
        doc.record("history", {
            "id": doc.new_id("h"), "at": int(time.time()), "from": out["from"], "to": out["to"],
            "source": text, "target": out["text"], "models": out["models"],
        }, HISTORY_KEEP, lambda r: r["source"] == text and r["from"] == out["from"] and r["to"] == out["to"])
    return out


_files: dict[str, dict] = {}
_files_lock = threading.Lock()


def _file_job(job: dict, path: str, to: str, src: str) -> None:
    def progress(done: int, total: int) -> None:
        job.update(done=done, total=total)
        events.publish({"type": "translate-file", **job})
    try:
        out = documents.translate_file(path, to, src, progress)
        job.update(state="done", output=out["output"], message=f"{'Translated' if config.is_android() else 'Saved'} {Path(out['output']).name}.")
    except TranslateError as err:
        job.update(state="failed", message=str(err))
    except Exception as err:
        job.update(state="failed", message=f"The document could not be translated: {err}")
    events.publish({"type": "translate-file", **job})


@command(
    "translate.file",
    "Translate Document",
    "Translate a .txt, .md, .docx or .pdf file and save the translation beside it (a .pdf becomes a .docx). Runs in the background; progress comes as live events.",
    params=(
        Param("path", "string", "The document's full path on this computer.", True, 2000),
        Param("to", "string", "Language code to translate into.", True, 8),
        Param("from", "string", "Language code of the document, or auto.", False, 8),
    ),
    undoable=False,
)
def translate_document(doc, path: str, to: str, **rest) -> dict:
    p = Path(path).expanduser()
    if not p.is_file():
        raise CommandError(f"There is no file at {path}.")
    if p.suffix.lower() not in documents.KINDS:
        raise CommandError(f"FormLingo translates .txt, .md, .docx and .pdf files; {p.name} is not one of them.")
    job = {"id": f"f{int(time.time() * 1000)}", "name": p.name, "state": "running", "done": 0, "total": 0, "output": "", "message": ""}
    with _files_lock:
        _files[job["id"]] = job
    threading.Thread(target=_file_job, args=(job, str(p), to, rest.get("from", "auto")), daemon=True).start()
    return {"job": job, "said": f"Translating {p.name}."}


@command("translate.files", "Document Jobs", "List the documents being translated or translated since FormLingo started.", read_only=True)
def file_jobs(doc) -> dict:
    with _files_lock:
        return {"jobs": list(_files.values())}


@command(
    "translate.detect",
    "Detect Language",
    "Say which language a text is written in, with how sure FormLingo is and the next likeliest.",
    params=(Param("text", "string", "The text to look at.", True, MAX_TEXT),),
    read_only=True,
)
def detect_language(doc, text: str) -> dict:
    return detect.detect(text)


@command("translate.pairs", "Offline Languages", "List which languages and pairs the installed models translate.", read_only=True)
def offline_pairs(doc) -> dict:
    return route.pairs()


@command(
    "translate.word",
    "Look Up Word",
    "Translate one word or short phrase with up to four other wordings, for a word card.",
    params=(
        Param("word", "string", "The word or short phrase.", True, 120),
        Param("from", "string", "Its language code.", True, 8),
        Param("to", "string", "The language to give meanings in.", True, 8),
    ),
    read_only=True,
)
def look_up(doc, word: str, to: str, **rest) -> dict:
    out = _run(word.strip(), rest.get("from", ""), to, 5)
    first = out["sentences"][0] if out["sentences"] else {"target": out["text"], "alternatives": []}
    meanings: list[str] = []
    seen: set[str] = set()
    for m in [first["target"], *first["alternatives"]]:
        clean = m.strip().rstrip(".!?。")
        if clean and word.strip()[:1].islower():
            clean = clean[:1].lower() + clean[1:]
        if clean and clean.lower() not in seen:
            seen.add(clean.lower())
            meanings.append(clean)
    return {"word": word.strip(), "from": out["from"], "to": out["to"], "meanings": meanings}
