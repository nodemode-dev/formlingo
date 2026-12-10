import json
from pathlib import Path

from app.cmd.registry import CommandError, Param, command
from app.learn import maker
from app.learn.course import CourseError

DOCS = {".txt": "text", ".md": "text", ".docx": "word", ".pdf": "pdf"}
AUDIO = {".wav", ".mp3", ".m4a", ".flac", ".ogg", ".opus", ".webm", ".aac"}
IMAGES = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"}
MAX_JSON = 400000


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
    return _finish(data, save)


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


def text_of(path: Path, language: str = "") -> tuple[str, str]:
    ext = path.suffix.lower()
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
    raise CommandError(f"FormLingo makes lessons from .txt, .md, .docx, .pdf, recordings and images; {path.name} is none of those.")


@command(
    "lesson.make_file",
    "Make a Lesson from a File",
    "Make a lesson pack from a document (.txt, .md, .docx, .pdf), a recording (.wav, .mp3, .m4a, .flac, .ogg, .webm), which is written down first, or an image, which is read first. Saved as one of your courses unless save is false.",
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
    if isinstance(data, dict) and data.get("id") in _built_in():
        raise CommandError(f"{data['id']} is the id of one of FormLingo's own courses; choose another id.")
    try:
        return {"course": maker.save(data)}
    except maker.MakeError as err:
        raise CommandError(str(err)) from None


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
