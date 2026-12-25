from datetime import date, timedelta

GOALS = (10, 20, 30, 50)
MAX_FREEZES = 2
FREEZE_EVERY = 7
MISTAKES_KEEP = 100


def today() -> date:
    return date.today()


def blank() -> dict:
    return {"goal": 20, "xp": 0, "days": {}, "streak": 0, "best": 0, "goal_day": "", "freezes": 0, "paused_until": "", "courses": {}, "active": "", "mistakes": []}


def ensure(p: dict) -> dict:
    for k, v in blank().items():
        p.setdefault(k, v if not isinstance(v, (dict, list)) else type(v)())
    return p


def _paused(p: dict, day: date) -> bool:
    return bool(p.get("paused_until")) and day.isoformat() <= p["paused_until"]


def _gap_days(p: dict, start: date, end: date) -> list[date]:
    out = []
    d = start + timedelta(days=1)
    while d < end:
        if not _paused(p, d):
            out.append(d)
        d += timedelta(days=1)
    return out


def add_xp(p: dict, amount: int, day: date | None = None) -> dict:
    ensure(p)
    d = day or today()
    key = d.isoformat()
    before = p["days"].get(key, 0)
    p["days"][key] = before + amount
    p["xp"] += amount
    reached = p["days"][key] >= p["goal"] and p["goal_day"] != key and (before < p["goal"] or p["goal_day"] < key)
    events: list[str] = []
    if reached:
        last = date.fromisoformat(p["goal_day"]) if p["goal_day"] else None
        missed = _gap_days(p, last, d) if last else []
        if last and not missed:
            p["streak"] += 1
        elif last and len(missed) <= p["freezes"]:
            p["freezes"] -= len(missed)
            p["streak"] += 1
            events.append(f"Used {len(missed)} streak freeze{'s' if len(missed) > 1 else ''}.")
        else:
            p["streak"] = 1
        p["goal_day"] = key
        p["best"] = max(p["best"], p["streak"])
        events.append("Daily goal reached.")
        if p["streak"] % FREEZE_EVERY == 0 and p["freezes"] < MAX_FREEZES:
            p["freezes"] += 1
            events.append("You earned a streak freeze.")
    return {"today": p["days"][key], "goal": p["goal"], "reached": reached, "streak": p["streak"], "events": events}


def set_goal(p: dict, goal: int, day: date | None = None) -> list[str]:
    ensure(p)["goal"] = goal
    return add_xp(p, 0, day)["events"]


def summary(p: dict, day: date | None = None) -> dict:
    ensure(p)
    d = day or today()
    key = d.isoformat()
    last = date.fromisoformat(p["goal_day"]) if p["goal_day"] else None
    alive = p["streak"]
    if last and last < d:
        missed = _gap_days(p, last, d)
        if len(missed) > p["freezes"]:
            alive = 0
    week = []
    for i in range(6, -1, -1):
        dd = d - timedelta(days=i)
        week.append({"day": dd.isoformat(), "xp": p["days"].get(dd.isoformat(), 0)})
    return {
        "goal": p["goal"], "today": p["days"].get(key, 0), "xp": p["xp"], "streak": alive, "best": p["best"],
        "freezes": p["freezes"], "pausedUntil": p["paused_until"], "goalToday": p["goal_day"] == key, "week": week,
        "active": p["active"], "courses": p["courses"], "mistakes": len(p["mistakes"]),
    }


def add_mistake(p: dict, row: dict) -> None:
    ensure(p)
    p["mistakes"].insert(0, row)
    del p["mistakes"][MISTAKES_KEEP:]
