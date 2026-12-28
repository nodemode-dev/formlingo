import json
import re
import threading
from dataclasses import dataclass, field
from pathlib import Path

from app.core import config
from app.models.languages import LANGUAGES

FORMAT = "formlingo-course"
BUILT_IN = Path(__file__).resolve().parent / "courses"
UNSAFE = re.compile(r'[<>:"/\\|?*\x00-\x1f\x7f\ud800-\udfff]|^\.|\.\.')
DEVICE = re.compile(r"(con|prn|aux|nul|com\d|lpt\d)(\..*)?", re.I)
_lock = threading.Lock()
_cache: dict = {"stamp": None, "courses": {}}


class CourseError(ValueError):
    pass


def file_name(course_id: str) -> str:
    if UNSAFE.search(course_id) or DEVICE.fullmatch(course_id):
        raise CourseError("This course's id cannot be used as a file name. An id is made of letters, digits, dashes and underscores, for example es-food.")
    return f"{course_id}.json"


@dataclass
class Item:
    id: str
    text: str
    meaning: str
    reading: str = ""
    lesson: str = ""


@dataclass
class Lesson:
    id: str
    title: str
    unit: str
    items: list[Item] = field(default_factory=list)
    sentences: list[dict] = field(default_factory=list)


@dataclass
class Course:
    id: str
    language: str
    source: str
    title: str
    summary: str
    units: list[dict]
    lessons: dict[str, Lesson]
    items: dict[str, Item]
    origin: str
    spellings: dict[str, str] = field(default_factory=dict)

    def order(self) -> list[str]:
        return [lid for u in self.units for lid in u["lessons"]]

    def entry(self) -> dict:
        return {
            "id": self.id, "language": self.language, "from": self.source, "title": self.title, "summary": self.summary,
            "origin": self.origin, "units": len(self.units), "lessons": len(self.lessons), "items": len(self.items),
        }


def _text(obj: dict, key: str, where: str, limit: int = 400) -> str:
    v = obj.get(key)
    if not isinstance(v, str) or not v.strip():
        raise CourseError(f"{where} needs a non-empty {key}.")
    if len(v) > limit:
        raise CourseError(f"{where}'s {key} is longer than {limit} characters.")
    return v.strip()


def parse(data: dict, origin: str) -> Course:
    if not isinstance(data, dict) or data.get("format") != FORMAT:
        raise CourseError(f"Not a FormLingo course (format must be {FORMAT}).")
    cid = _text(data, "id", "The course", 40)
    lang = _text(data, "language", "The course", 8)
    src = _text(data, "from", "The course", 8)
    for code in (lang, src):
        if code not in LANGUAGES:
            raise CourseError(f"The course uses the unknown language code {code}.")
    units_in = data.get("units")
    if not isinstance(units_in, list) or not units_in:
        raise CourseError("The course needs at least one unit.")
    lessons: dict[str, Lesson] = {}
    items: dict[str, Item] = {}
    units: list[dict] = []
    for u in units_in:
        uid = _text(u, "id", "A unit", 60)
        unit = {"id": uid, "title": _text(u, "title", f"Unit {uid}", 80), "goal": str(u.get("goal") or ""), "lessons": []}
        for lz in u.get("lessons") or []:
            lid = _text(lz, "id", f"A lesson of {uid}", 60)
            if lid in lessons:
                raise CourseError(f"The lesson id {lid} is used twice.")
            lesson = Lesson(lid, _text(lz, "title", f"Lesson {lid}", 80), uid)
            for it in lz.get("items") or []:
                iid = f"{cid}:{_text(it, 'id', f'An item of {lid}', 60)}"
                if iid in items:
                    raise CourseError(f"The item id {iid} is used twice.")
                item = Item(iid, _text(it, "text", iid), _text(it, "meaning", iid), str(it.get("reading") or ""), lid)
                items[iid] = item
                lesson.items.append(item)
            for s in lz.get("sentences") or []:
                lesson.sentences.append({"text": _text(s, "text", f"A sentence of {lid}"), "meaning": _text(s, "meaning", f"A sentence of {lid}"), "reading": str(s.get("reading") or "")})
            if len(lesson.items) < 4:
                raise CourseError(f"Lesson {lid} needs at least four items, so exercises have choices.")
            lessons[lid] = lesson
            unit["lessons"].append(lid)
        if not unit["lessons"]:
            raise CourseError(f"Unit {uid} has no lessons.")
        units.append(unit)
    spellings = data.get("spellings")
    spelled = {k: v for k, v in spellings.items() if k and isinstance(v, str)} if isinstance(spellings, dict) else {}
    return Course(cid, lang, src, _text(data, "title", "The course", 80), str(data.get("summary") or ""), units, lessons, items, origin, spelled)


def _folders() -> list[tuple[Path, str]]:
    return [(BUILT_IN, "built-in"), (config.data_dir() / "courses", "yours")]


def _stamp() -> tuple:
    out = []
    for folder, _ in _folders():
        if folder.is_dir():
            out.extend((str(p), p.stat().st_mtime_ns) for p in sorted(folder.glob("*.json")))
    return tuple(out)


def courses() -> dict[str, Course]:
    with _lock:
        stamp = _stamp()
        if stamp != _cache["stamp"]:
            found: dict[str, Course] = {}
            problems: list[str] = []
            for folder, origin in _folders():
                if not folder.is_dir():
                    continue
                for p in sorted(folder.glob("*.json")):
                    try:
                        c = parse(json.loads(p.read_text(encoding="utf-8")), origin)
                    except (OSError, ValueError) as err:
                        problems.append(f"{p.name}: {err}")
                        continue
                    found[c.id] = c
            _cache.update(stamp=stamp, courses=found, problems=problems)
        return _cache["courses"]


def problems() -> list[str]:
    courses()
    return list(_cache.get("problems", []))


def get(course_id: str) -> Course:
    c = courses().get(course_id)
    if c is None:
        raise CourseError(f"There is no course {course_id}. course.list names them.")
    return c


def spellings(language: str) -> dict[str, str]:
    out: dict[str, str] = {}
    for c in courses().values():
        if c.language == language:
            out.update(c.spellings)
    return out


def find_lesson(lesson_id: str) -> tuple[Course, Lesson]:
    for c in courses().values():
        if lesson_id in c.lessons:
            return c, c.lessons[lesson_id]
    raise CourseError(f"There is no lesson {lesson_id}.")


def find_item(item_id: str) -> tuple[Course, Item]:
    c = get(item_id.split(":", 1)[0])
    if item_id not in c.items:
        raise CourseError(f"There is no item {item_id}.")
    return c, c.items[item_id]
