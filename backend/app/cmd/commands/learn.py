import threading
import time
from datetime import date, timedelta

from app.cmd.commands import daily as daily_cmd
from app.cmd.registry import CommandError, Param, command
from app.doc import events
from app.learn import course as courses
from app.learn import exercises, grade, progress, review
from app.learn.course import CourseError

XP_PER_LESSON = 10
XP_PERFECT = 5
SESSION_KEEP = 20
_sessions: dict[str, dict] = {}
_lock = threading.Lock()


def _course(cid: str):
    try:
        return courses.get(cid)
    except CourseError as err:
        raise CommandError(str(err)) from None


def _progress(doc) -> dict:
    return progress.ensure(doc.data["progress"])


def _path(doc, c) -> dict:
    done = set(_progress(doc)["courses"].get(c.id, {}).get("done", []))
    order = c.order()
    nxt = next((lid for lid in order if lid not in done), "")
    units = []
    for u in c.units:
        lessons = []
        for lid in u["lessons"]:
            les = c.lessons[lid]
            state = "done" if lid in done else ("next" if lid == nxt else ("open" if order.index(lid) < order.index(nxt or order[-1]) else "locked"))
            lessons.append({"id": lid, "title": les.title, "state": state, "items": len(les.items)})
        units.append({"id": u["id"], "title": u["title"], "goal": u["goal"], "lessons": lessons, "done": all(x["state"] == "done" for x in lessons)})
    return {"course": c.entry(), "units": units, "next": nxt, "done": len(done), "total": len(order)}


@command("course.list", "List Courses", "List the courses on this computer, built in and your own, with how far you are in each.", read_only=True)
def list_courses(doc) -> dict:
    p = _progress(doc)
    out = []
    for c in courses.courses().values():
        done = len(p["courses"].get(c.id, {}).get("done", []))
        out.append({**c.entry(), "done": done})
    return {"courses": out, "active": p["active"], "problems": courses.problems()}


@command(
    "course.path",
    "Course Path",
    "Show a course's units and lessons in order, which are done, which is next and which are still locked.",
    params=(Param("course", "string", "The course id, for example es.", True, 40),),
    read_only=True,
)
def course_path(doc, course: str) -> dict:
    return _path(doc, _course(course))


@command(
    "course.start",
    "Start Course",
    "Make a course the one you are learning now. Your place in every other course is kept.",
    params=(Param("course", "string", "The course id.", True, 40),),
    undoable=False,
)
def start_course(doc, course: str) -> dict:
    c = _course(course)

    def change(p: dict) -> None:
        progress.ensure(p)
        p["active"] = c.id
        p["courses"].setdefault(c.id, {"done": [], "started": date.today().isoformat()})
    doc.put("progress", change)
    return _path(doc, c)


def _new_session(kind: str, cid: str, lesson: str, items: list[dict]) -> dict:
    sid = f"s{int(time.time() * 1000)}"
    s = {"id": sid, "kind": kind, "course": cid, "lesson": lesson, "exercises": items, "results": {}, "started": time.time()}
    with _lock:
        _sessions[sid] = s
        for old in sorted(_sessions, key=lambda k: _sessions[k]["started"])[:-SESSION_KEEP]:
            _sessions.pop(old, None)
    return s


def _session(sid: str) -> dict:
    with _lock:
        s = _sessions.get(sid)
    if s is None:
        raise CommandError("That lesson is no longer open. Start it again.")
    return s


@command(
    "lesson.start",
    "Start Lesson",
    "Open a lesson and get its exercises, new words first. Answers are checked with lesson.answer.",
    params=(Param("lesson", "string", "The lesson id from course.path.", True, 60),),
    read_only=True,
)
def start_lesson(doc, lesson: str) -> dict:
    try:
        c, les = courses.find_lesson(lesson)
    except CourseError as err:
        raise CommandError(str(err)) from None
    if _path(doc, c)["units"] and lesson not in {x["id"] for u in _path(doc, c)["units"] for x in u["lessons"] if x["state"] != "locked"}:
        raise CommandError("That lesson is still locked; finish the ones before it first.")
    seen = {r["item"] for r in doc.data["words"]}
    items = exercises.build_session(c, les, int(time.time()), seen)
    s = _new_session("lesson", c.id, les.id, items)
    return {"session": s["id"], "lesson": {"id": les.id, "title": les.title}, "course": c.id, "language": c.language, "from": c.source, "exercises": [exercises.public(e) for e in items]}


def _others(cid: str) -> list[str]:
    try:
        return [i.text for i in courses.get(cid).items.values()]
    except CourseError:
        return []


def _language(doc, cid: str, item: str = "") -> str:
    if cid == "pb":
        row = next((p for p in doc.data["phrasebook"] if f"pb:{p['id']}" == item), {})
        return row.get("to" if row.get("to") != _native(doc) else "from", "")
    try:
        return courses.get(cid).language
    except CourseError:
        return ""


@command(
    "lesson.answer",
    "Check Answer",
    "Check one answer of an open lesson or review. For match, send the pairs as left=right lines; for speak, the words FormLingo heard.",
    params=(
        Param("session", "string", "The session id lesson.start or review.start gave.", True, 40),
        Param("index", "integer", "The exercise's position, from 0.", True),
        Param("answer", "string", "The answer as typed, chosen, built or heard.", True, 2000),
        Param("ms", "integer", "How long the answer took, in milliseconds.", False),
        Param("skipped", "boolean", "True to skip a speaking or listening exercise, for when you cannot speak or listen now: it is left out of the score and is not a mistake.", False),
    ),
    read_only=True,
    writes=True,
)
def answer(doc, session: str, index: int, answer: str, ms: int = 0, skipped: bool = False) -> dict:
    s = _session(session)
    if not 0 <= index < len(s["exercises"]):
        raise CommandError("There is no exercise %d in this session." % index)
    ex = s["exercises"][index]
    if skipped:
        if ex["kind"] not in ("speak", "listen"):
            raise CommandError("Only a speaking or listening exercise can be skipped.")
        result = {"correct": False, "almost": False, "skipped": True, "note": "Skipped, so it is not counted.", "expected": ex["answer"][0]}
        s["results"].setdefault(index, {**result, "ms": ms, "given": ""})
        return result
    if ex["kind"] == "match":
        given = dict(line.split("=", 1) for line in answer.splitlines() if "=" in line)
        wrong = [p for p in ex["pairs"] if grade.plain(given.get(p["left"], "")) != grade.plain(p["right"])]
        result = {"correct": not wrong, "almost": False, "note": "" if not wrong else "Not all pairs matched.", "expected": "; ".join(f"{p['left']} = {p['right']}" for p in ex["pairs"]), "missed": [p["left"] for p in wrong]}
    elif ex["kind"] == "speak":
        heard, want = grade.bare(answer).split(), grade.bare(ex["answer"][0]).split()
        hit = sum(1 for w in want if w in heard)
        score = hit / max(1, len(want))
        result = {"correct": score >= 0.7, "almost": 0.7 <= score < 1, "note": f"FormLingo heard {round(score * 100)} percent of the words.", "expected": ex["answer"][0], "score": round(score, 2), "missed": [w for w in want if w not in heard]}
    else:
        cid = ex["item"].partition(":")[0] or s["course"]
        result = grade.check(answer, ex["answer"], _others(cid), _language(doc, cid, ex["item"]), typed=ex["kind"] in ("type", "listen"))
    first = index not in s["results"]
    if first:
        s["results"][index] = {**result, "ms": ms, "given": answer}
    if not result["correct"] and first:
        doc.put("progress", lambda p: progress.add_mistake(p, {"course": s["course"], "item": ex.get("item", ""), "kind": ex["kind"], "prompt": ex.get("prompt", ""), "expected": result["expected"], "given": answer, "at": int(time.time())}))
    return result


def _finish(doc, s: dict) -> dict:
    exs, res = s["exercises"], s["results"]
    counted = [i for i in range(len(exs)) if not res.get(i, {}).get("skipped")]
    right = sum(1 for i in counted if res.get(i, {}).get("correct"))
    perfect = bool(counted) and right == len(counted)
    combo = run = 0
    for i in counted:
        run = run + 1 if res.get(i, {}).get("correct") else 0
        combo = max(combo, run)
    order = ["again", "hard", "good", "easy"]
    worst: dict[str, str] = {}
    fresh: set[str] = set()
    for i, ex in enumerate(exs):
        item = ex.get("item")
        if not item or i not in res:
            continue
        r = res[i]
        rating = review.rating_for(r["correct"], r.get("almost", False), r.get("ms", 0))
        if ex.get("new"):
            fresh.add(item)
        if item not in worst or order.index(rating) < order.index(worst[item]):
            worst[item] = rating
    for item, rating in worst.items():
        if item in fresh and rating == "easy":
            rating = "good"
        review.rate(doc, item, rating)
    return {"right": right, "total": len(counted), "perfect": perfect, "combo": combo, "skipped": len(exs) - len(counted)}


@command(
    "lesson.finish",
    "Finish Lesson",
    "Finish an open lesson or review: earn XP, add its words to review, move the course on, and update the streak.",
    params=(Param("session", "string", "The session id.", True, 40),),
    undoable=False,
)
def finish(doc, session: str) -> dict:
    s = _session(session)
    if s["kind"] == "lesson":
        c, les = courses.find_lesson(s["lesson"])
        review.add(doc, [(i.id, c.id, i.text, i.meaning) for i in les.items])
    score = _finish(doc, s)
    xp = (XP_PER_LESSON if s["kind"] == "lesson" else max(2, score["right"])) + score["right"] // 2 + (XP_PERFECT if score["perfect"] else 0) + (score["combo"] // 5) * 2
    state: dict = {}

    def change(p: dict) -> None:
        progress.ensure(p)
        if s["kind"] == "lesson":
            done = p["courses"].setdefault(s["course"], {"done": [], "started": date.today().isoformat()})["done"]
            if s["lesson"] not in done:
                done.append(s["lesson"])
            p["active"] = p["active"] or s["course"]
        state.update(progress.add_xp(p, xp))
    doc.put("progress", change)
    with _lock:
        _sessions.pop(session, None)
    exs, res = s["exercises"], s["results"]
    spoken = sum(1 for i, ex in enumerate(exs) if ex.get("kind") == "speak" and res.get(i, {}).get("correct"))
    fresh = len({ex.get("item") for ex in exs if ex.get("new")})
    lesson = s["kind"] == "lesson"
    quest_events = daily_cmd.note(doc, lessons=int(lesson), perfect=int(lesson and score["perfect"]), reviewed=0 if lesson else score["total"], spoken=spoken, new=fresh)
    state["events"] = [*state.get("events", []), *quest_events]
    return {**score, "xp": xp, **state}


@command(
    "review.start",
    "Start Review",
    "Open a review of the words that are due, timed by FSRS to come back just before you would forget them.",
    params=(
        Param("course", "string", "Only this course's words; all courses when left out.", False, 40),
        Param("limit", "integer", "At most this many words; 15 when left out.", False),
    ),
    read_only=True,
)
def start_review(doc, course: str = "", limit: int = 15) -> dict:
    rows = review.due(doc.data["words"], course=course)[: max(1, min(50, limit))]
    if not rows:
        return {"session": "", "exercises": [], "said": "Nothing is due. Come back later, or learn a new lesson."}
    pairs = []
    for r in rows:
        try:
            pairs.append(courses.find_item(r["item"]))
        except CourseError:
            pairs.append((_loose_course(doc, r["course"]), courses.Item(r["item"], r["text"], r["meaning"])))
    s = _new_session("review", course or (pairs[0][0].id if pairs else ""), "", exercises.review_session(pairs, int(time.time())))
    return {"session": s["id"], "exercises": [exercises.public(e) for e in s["exercises"]], "due": len(review.due(doc.data["words"], course=course))}


def _loose_course(doc, name: str):
    rows = [r for r in doc.data["words"] if r["course"] == name]
    items = {r["item"]: courses.Item(r["item"], r["text"], r["meaning"]) for r in rows}
    return courses.Course(name, "", "", name, "", [], {}, items, "yours")


@command("deck.list", "List Decks", "List your decks: one per course you are learning, and the phrasebook deck, with how many words each has and how many are due.", read_only=True)
def list_decks(doc) -> dict:
    out: dict[str, dict] = {}
    due = {r["item"] for r in review.due(doc.data["words"])}
    for r in doc.data["words"]:
        d = out.setdefault(r["course"], {"id": r["course"], "words": 0, "due": 0})
        d["words"] += 1
        d["due"] += r["item"] in due
    for d in out.values():
        try:
            d["title"] = courses.get(d["id"]).title
        except CourseError:
            d["title"] = "Phrasebook" if d["id"] == "phrasebook" else d["id"]
    return {"decks": sorted(out.values(), key=lambda d: d["title"])}


@command(
    "deck.from_phrasebook",
    "Study the Phrasebook",
    "Add every phrasebook entry not yet studied to the phrasebook deck, so it comes back in Review.",
    undoable=False,
)
def deck_from_phrasebook(doc) -> dict:
    rows = [(f"pb:{p['id']}", "phrasebook", p["target"] if p["to"] != _native(doc) else p["source"], p["source"] if p["to"] != _native(doc) else p["target"]) for p in doc.data["phrasebook"] if len(p["source"]) <= 200 and len(p["target"]) <= 200]
    added = review.add(doc, rows)
    return {"added": added, "said": f"Added {added} phrase{'' if added == 1 else 's'} to your phrasebook deck." if added else "Every phrase is already in your phrasebook deck."}


def _native(doc) -> str:
    v = doc.data["settings"].get("native")
    return v if isinstance(v, str) else "en"


@command("progress.get", "Show Progress", "Show today's XP against your goal, the streak, freezes, the last seven days, courses and how many words are due.", read_only=True)
def get_progress(doc) -> dict:
    out = progress.summary(doc.data["progress"])
    out["due"] = len(review.due(doc.data["words"]))
    out["words"] = len(doc.data["words"])
    return out


@command(
    "goal.set",
    "Set Daily Goal",
    "Choose the daily XP goal: 10 (casual), 20 (regular), 30 (serious) or 50 (intense).",
    params=(Param("xp", "integer", "10, 20, 30 or 50.", True),),
    undoable=False,
)
def set_goal(doc, xp: int) -> dict:
    if xp not in progress.GOALS:
        raise CommandError("The daily goal is one of 10, 20, 30 or 50 XP.")
    got = doc.put("progress", lambda p: progress.set_goal(p, xp))
    if got:
        events.publish({"type": "daily", "events": got})
    return progress.summary(doc.data["progress"])


@command(
    "streak.pause",
    "Pause Streak",
    "Pause the streak for a holiday: days off until then do not break it. 0 days ends a pause.",
    params=(Param("days", "integer", "How many days from today, 0 to 30.", True),),
    undoable=False,
)
def pause(doc, days: int) -> dict:
    if not 0 <= days <= 30:
        raise CommandError("A pause lasts 0 to 30 days.")
    until = (date.today() + timedelta(days=days)).isoformat() if days else ""
    doc.put("progress", lambda p: progress.ensure(p).update(paused_until=until))
    return progress.summary(doc.data["progress"])


@command(
    "mistakes.list",
    "List Mistakes",
    "List your recent wrong answers, newest first, to practise again.",
    params=(Param("limit", "integer", "At most this many; 30 when left out.", False),),
    read_only=True,
)
def list_mistakes(doc, limit: int = 30) -> dict:
    return {"mistakes": progress.ensure(doc.data["progress"])["mistakes"][: max(1, min(100, limit))]}


@command(
    "words.list",
    "List Words",
    "List the words you have met, with their meaning, memory strength and when each comes back.",
    params=(
        Param("course", "string", "Only this course.", False, 40),
        Param("filter", "string", "Words to look for.", False, 100),
    ),
    read_only=True,
)
def list_words(doc, course: str = "", filter: str = "") -> dict:
    word = filter.strip().lower()
    rows = [r for r in doc.data["words"] if (not course or r["course"] == course) and (not word or word in r["text"].lower() or word in r["meaning"].lower())]
    return {"words": [{"item": r["item"], "course": r["course"], "text": r["text"], "meaning": r["meaning"], "due": r["card"]["due"], "strength": review.strength(r), "reviews": r.get("reviews", 0), "lapses": r.get("lapses", 0)} for r in rows], "count": len(rows)}
