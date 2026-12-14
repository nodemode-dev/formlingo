from datetime import datetime, timezone

_state: dict = {}


def _fsrs():
    if "mod" not in _state:
        try:
            import fsrs
        except ImportError:
            raise RuntimeError("Lessons and reviews need the fsrs package, which is not installed: run ./formlingo install, then start FormLingo again.") from None
        _state["mod"] = fsrs
        _state["scheduler"] = fsrs.Scheduler(desired_retention=0.9, enable_fuzzing=True)
    return _state["mod"], _state["scheduler"]


def _rating(name: str):
    f, _ = _fsrs()
    return {"again": f.Rating.Again, "hard": f.Rating.Hard, "good": f.Rating.Good, "easy": f.Rating.Easy}[name]


def now() -> datetime:
    return datetime.now(timezone.utc)


def _find(rows: list, item: str) -> dict | None:
    for r in rows:
        if r["item"] == item:
            return r
    return None


def add(doc, items: list[tuple[str, str, str, str]]) -> int:
    Card = _fsrs()[0].Card

    def change(rows: list) -> int:
        made = 0
        for item, course, text, meaning in items:
            if _find(rows, item) is None:
                rows.append({"item": item, "course": course, "text": text, "meaning": meaning, "card": Card().to_dict(), "seen": now().isoformat(), "lapses": 0, "reviews": 0})
                made += 1
        return made
    return doc.put("words", change)


def rate(doc, item: str, rating: str) -> dict | None:
    f, scheduler = _fsrs()
    grade = _rating(rating)

    def change(rows: list):
        row = _find(rows, item)
        if row is None:
            return None
        card, _ = scheduler.review_card(f.Card.from_dict(row["card"]), grade, now())
        row["card"] = card.to_dict()
        row["reviews"] = row.get("reviews", 0) + 1
        if grade == f.Rating.Again:
            row["lapses"] = row.get("lapses", 0) + 1
        return {"item": item, "due": card.due.isoformat(), "state": int(card.state)}
    return doc.put("words", change)


def due(rows: list, at: datetime | None = None, course: str = "") -> list[dict]:
    t = at or now()
    out = [r for r in rows if (not course or r["course"] == course) and datetime.fromisoformat(r["card"]["due"]) <= t]
    return sorted(out, key=lambda r: r["card"]["due"])


def strength(row: dict, at: datetime | None = None) -> float:
    f, scheduler = _fsrs()
    card = f.Card.from_dict(row["card"])
    if card.last_review is None:
        return 0.0
    return round(float(scheduler.get_card_retrievability(card, at or now())), 2)


def rating_for(correct: bool, almost: bool, ms: int) -> str:
    if not correct:
        return "again"
    if almost:
        return "hard"
    return "easy" if ms and ms < 4000 else "good"
