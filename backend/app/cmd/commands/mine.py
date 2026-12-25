import json
import re
from html.parser import HTMLParser
from pathlib import Path

from app.cmd.commands.daily import note
from app.cmd.registry import CommandError, Param, command
from app.learn import maker
from app.learn.course import CourseError

DOCS = {".txt": "text", ".md": "text", ".docx": "word", ".pdf": "pdf"}
AUDIO = {".wav", ".mp3", ".m4a", ".flac", ".ogg", ".opus", ".webm", ".aac"}
IMAGES = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"}
SUBS = {".srt", ".vtt"}
PAGES = {".html", ".htm"}
PACKS = {".json", ".flpack"}
MAX_JSON = 400000
MAX_FILE = 50 * 1024 * 1024


def _native(doc) -> str:
    v = doc.data["settings"].get("native")
    return v if isinstance(v, str) and v else "en"


def _finish(data: dict, save: bool) -> dict:
    out = {"preview": maker.preview(data), "summary": data["summary"], "language": data["language"], "from": data["from"], "title": data["title"]}
    if save:
        try:
            out["course"] = maker.save(data)
        except maker.MakeError as err:
            raise CommandError(str(err)) from None
        out["said"] = f"Made {data['title']}: {data['summary'][data['summary'].index(':') + 2:]} It is on the Learn path."
    else:
        out["draft"] = data
    return out


def make_from(doc, text: str, origin: str, title: str = "", language: str = "", save: bool = True) -> dict:
    try:
        data = maker.build(text, language or "auto", _native(doc), title, origin)
    except maker.MakeError as err:
        raise CommandError(str(err)) from None
    out = _finish(data, save)
    if save:
        note(doc, made=1)
    return out


@command(
    "lesson.make",
    "Make a Lesson",
    "Make a lesson pack from your own text in the language you are learning: its useful sentences, the words that matter in them and their meanings. Saved as one of your courses unless save is false, which returns a draft to edit and pass to course.import.",
    params=(
        Param("text", "string", "The text, in the language you are learning.", True, 20000),
        Param("title", "string", "A title for the pack.", False, 80),
        Param("language", "string", "The text's language code, or auto.", False, 8),
        Param("save", "boolean", "Save it now (true, the default) or return a draft.", False),
    ),
    undoable=False,
)
def make_lesson(doc, text: str, title: str = "", language: str = "", save: bool = True) -> dict:
    return make_from(doc, text, "your text", title, language, save)


def _subtitles(raw: str) -> str:
    out: list[str] = []
    for line in raw.splitlines():
        s = line.strip()
        if not s or s.isdigit() or "-->" in s or s.upper().startswith(("WEBVTT", "NOTE", "STYLE", "REGION")):
            continue
        s = re.sub(r"<[^>]+>|\{[^}]*\}", "", s).strip()
        if s and (not out or out[-1] != s):
            out.append(s)
    return "\n".join(out)


class _Page(HTMLParser):
    SKIP = {"head", "script", "style", "noscript", "nav", "header", "footer", "aside", "svg"}
    BLOCK = {"p", "div", "li", "h1", "h2", "h3", "h4", "h5", "h6", "br", "tr", "section", "article", "blockquote"}

    def __init__(self) -> None:
        super().__init__()
        self.parts: list[str] = []
        self.skip = 0

    def handle_starttag(self, tag, attrs):
        if tag in self.SKIP:
            self.skip += 1
        elif tag in self.BLOCK:
            self.parts.append("\n")

    def handle_endtag(self, tag):
        if tag in self.SKIP and self.skip:
            self.skip -= 1
        elif tag in self.BLOCK:
            self.parts.append("\n")

    def handle_data(self, data):
        if not self.skip:
            self.parts.append(data)


def _page(raw: str) -> str:
    p = _Page()
    p.feed(raw)
    return "\n".join(" ".join(line.split()) for line in "".join(p.parts).splitlines() if line.strip())


def text_of(path: Path, language: str = "") -> tuple[str, str]:
    ext = path.suffix.lower()
    if path.stat().st_size > MAX_FILE:
        raise CommandError(f"{path.name} is larger than 50 MB.")
    if ext in SUBS:
        return _subtitles(path.read_text(encoding="utf-8", errors="replace")), language
    if ext in PAGES:
        return _page(path.read_text(encoding="utf-8", errors="replace")), language
    if ext in DOCS:
        from app.translate.documents import _text_of
        return "\n".join(_text_of(path, DOCS[ext])), language
    if ext in AUDIO:
        from app.speech import stt
        try:
            heard = stt.transcribe(str(path), language)
        except stt.SpeechError as err:
            raise CommandError(str(err)) from None
        return "\n".join(s["text"] for s in heard["segments"] if s["text"]), language or heard["language"]
    if ext in IMAGES:
        from app.vision.read import ImageError, read
        try:
            seen = read(str(path))
        except ImageError as err:
            raise CommandError(str(err)) from None
        return seen["text"], language or seen["language"]
    raise CommandError(f"FormLingo makes lessons from .txt, .md, .docx, .pdf, subtitles (.srt, .vtt), web pages (.html), recordings and images; {path.name} is none of those.")


@command(
    "lesson.make_file",
    "Make a Lesson from a File",
    "Make a lesson pack from a document (.txt, .md, .docx, .pdf), subtitles (.srt, .vtt), a saved web page (.html), a recording (.wav, .mp3, .m4a, .flac, .ogg, .webm), which is written down first, or an image, which is read first. Saved as one of your courses unless save is false.",
    params=(
        Param("path", "string", "The file's full path.", True, 2000),
        Param("title", "string", "A title; the file's name by default.", False, 80),
        Param("language", "string", "The language of the file's text or speech, or auto.", False, 8),
        Param("save", "boolean", "Save it now (true, the default) or return a draft.", False),
    ),
    undoable=False,
)
def make_lesson_file(doc, path: str, title: str = "", language: str = "", save: bool = True) -> dict:
    p = Path(path).expanduser()
    if not p.is_absolute() or not p.is_file():
        raise CommandError(f"There is no file at {path}; give its full path.")
    text, lang = text_of(p, "" if language in ("", "auto") else language)
    return make_from(doc, text, p.name, title or p.stem.replace("_", " ").replace("-", " "), lang, save)


@command(
    "course.import",
    "Add a Course",
    "Add a course or lesson pack written in the formlingo-course format (docs/courses.md), as JSON text. It is checked first; a course with the same id as one of yours replaces it.",
    params=(Param("course", "string", "The course as JSON text.", True, MAX_JSON),),
    undoable=False,
)
def import_course(doc, course: str) -> dict:
    try:
        data = json.loads(course)
    except ValueError as err:
        raise CommandError(f"That is not JSON: {err}") from None
    if isinstance(data, dict) and str(data.get("id")).strip() in _built_in():
        raise CommandError(f"{str(data['id']).strip()} is the id of one of FormLingo's own courses; choose another id.")
    try:
        saved = maker.save(data)
    except maker.MakeError as err:
        raise CommandError(str(err)) from None
    if data.get("made"):
        note(doc, made=1)
    return {"course": saved}


@command(
    "course.import_file",
    "Add a Course from a File",
    "Add a course or lesson pack from a .json or .flpack file in the formlingo-course format. It is checked first and copied into your courses.",
    params=(Param("path", "string", "The file's full path.", True, 2000),),
    undoable=False,
)
def import_course_file(doc, path: str) -> dict:
    p = Path(path).expanduser()
    if not p.is_absolute() or not p.is_file():
        raise CommandError(f"There is no file at {path}; give its full path.")
    if p.suffix.lower() not in PACKS:
        raise CommandError(f"Courses come as .json or .flpack files; {p.name} is not one.")
    if p.stat().st_size > MAX_JSON:
        raise CommandError(f"{p.name} is larger than a course can be (400 KB).")
    return import_course(doc, p.read_text(encoding="utf-8", errors="replace"))


@command(
    "course.export",
    "Export a Course",
    "Write one of your courses as a .flpack file (the formlingo-course format) to share: another FormLingo adds it by opening the file.",
    params=(
        Param("id", "string", "The course id.", True, 40),
        Param("path", "string", "Where to write it: a full path ending in .flpack.", True, 2000),
    ),
    undoable=False,
)
def export_course(doc, id: str, path: str) -> dict:
    from app.core import config
    from app.learn import course as courses
    try:
        c = courses.get(id)
    except CourseError as err:
        raise CommandError(str(err)) from None
    if c.origin != "yours":
        raise CommandError(f"{c.title} is one of FormLingo's own courses; every FormLingo has it already.")
    out = Path(path).expanduser()
    if not out.is_absolute() or out.suffix.lower() != ".flpack":
        raise CommandError("Give a full path ending in .flpack.")
    if not out.parent.is_dir():
        raise CommandError(f"There is no folder {out.parent}.")
    for p in (config.data_dir() / "courses").glob("*.json"):
        try:
            data = json.loads(p.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        if data.get("id") == id:
            out.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
            return {"path": str(out), "said": f"Wrote {c.title} to {out.name}."}
    raise CommandError(f"The file for {c.title} could not be found.")


def _built_in() -> set[str]:
    from app.learn import course as courses
    return {c.id for c in courses.courses().values() if c.origin == "built-in"}


@command(
    "course.remove",
    "Remove a Course",
    "Remove one of your own courses (one you made or added). FormLingo's built-in courses cannot be removed. Words you learned from it stay in Words.",
    params=(Param("id", "string", "The course id.", True, 40),),
    undoable=False,
)
def remove_course(doc, id: str) -> dict:
    try:
        return maker.remove(id)
    except (maker.MakeError, CourseError) as err:
        raise CommandError(str(err)) from None
