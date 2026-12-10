import random
import re

from app.learn.course import Course, Item, Lesson

WORD = re.compile(r"[^\s]+")
KINDS = ("choose", "choose_back", "type", "build", "match", "listen", "speak")


def _pool(course: Course, lesson: Lesson) -> list[Item]:
    near = [i for i in course.items.values() if i.lesson != lesson.id]
    return lesson.items + near


def _choices(rng: random.Random, right: str, pool: list[str], n: int = 4) -> list[str]:
    others = [p for p in dict.fromkeys(pool) if p.lower() != right.lower()]
    rng.shuffle(others)
    out = others[: n - 1] + [right]
    rng.shuffle(out)
    return out


def _tiles(rng: random.Random, sentence: str, extra: list[str]) -> list[str]:
    words = WORD.findall(sentence)
    distract = [w for w in dict.fromkeys(extra) if w.lower() not in {x.lower() for x in words}]
    rng.shuffle(distract)
    tiles = words + distract[:2]
    rng.shuffle(tiles)
    return tiles


def build_session(course: Course, lesson: Lesson, seed: int, seen: set[str]) -> list[dict]:
    rng = random.Random(seed)
    pool = _pool(course, lesson)
    texts = [i.text for i in pool]
    meanings = [i.meaning for i in pool]
    words = [w for i in pool for w in WORD.findall(i.text)]
    out: list[dict] = []
    fresh = [i for i in lesson.items if i.id not in seen]
    known = [i for i in lesson.items if i.id in seen]
    for item in fresh:
        out.append({"kind": "choose", "item": item.id, "prompt": item.text, "reading": item.reading, "choices": _choices(rng, item.meaning, meanings), "answer": [item.meaning], "new": True})
    for item in rng.sample(lesson.items, k=min(3, len(lesson.items))):
        out.append({"kind": "choose_back", "item": item.id, "prompt": item.meaning, "choices": _choices(rng, item.text, texts), "answer": [item.text]})
    pairs = rng.sample(lesson.items, k=min(4, len(lesson.items)))
    out.append({"kind": "match", "item": "", "pairs": [{"left": i.text, "right": i.meaning, "item": i.id} for i in pairs], "rights": rng.sample([i.meaning for i in pairs], k=len(pairs))})
    for item in rng.sample(known or lesson.items, k=min(2, len(lesson.items))):
        out.append({"kind": "type", "item": item.id, "prompt": item.meaning, "answer": [item.text]})
    for s in lesson.sentences[:2]:
        out.append({"kind": "build", "item": "", "prompt": s["meaning"], "tiles": _tiles(rng, s["text"], words), "answer": [s["text"]]})
    if lesson.sentences:
        s = rng.choice(lesson.sentences)
        out.append({"kind": "listen", "item": "", "say": s["text"], "prompt": "Type what you hear.", "answer": [s["text"]], "meaning": s["meaning"]})
        s2 = rng.choice(lesson.sentences)
        out.append({"kind": "speak", "item": "", "prompt": s2["text"], "meaning": s2["meaning"], "answer": [s2["text"]]})
    head = [e for e in out if e.get("new")]
    tail = [e for e in out if not e.get("new")]
    rng.shuffle(tail)
    return head + tail


def review_session(course_items: list[tuple[Course, Item]], seed: int) -> list[dict]:
    rng = random.Random(seed)
    out: list[dict] = []
    for course, item in course_items:
        pool = list(course.items.values())
        if rng.random() < 0.5 or len(pool) < 4:
            out.append({"kind": "type", "item": item.id, "prompt": item.meaning, "answer": [item.text], "review": True})
        else:
            out.append({"kind": "choose_back", "item": item.id, "prompt": item.meaning, "choices": _choices(rng, item.text, [i.text for i in pool]), "answer": [item.text], "review": True})
    return out


def public(ex: dict) -> dict:
    hide = {"answer"}
    return {k: v for k, v in ex.items() if k not in hide}
