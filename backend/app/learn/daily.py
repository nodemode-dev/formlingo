import hashlib
from datetime import date

from app.learn import progress

REWARD_XP = 5
COUNTERS = ("lessons", "perfect", "reviewed", "spoken", "new", "talk", "made", "contributed")

POOL = {
    "lessons": ("Finish {n} lessons", 2),
    "perfect": ("Finish a lesson with no mistakes", 1),
    "reviewed": ("Review {n} words", 10),
    "spoken": ("Say {n} sentences aloud in lessons", 5),
    "new": ("Learn {n} new words", 8),
    "talk": ("Say {n} things to the tutor in Talk", 3),
    "made": ("Make a lesson from your own text", 1),
    "contributed": ("Answer {n} sentences for formai.quest", 5),
}


def _day(p: dict, today: str) -> dict:
    d = p.get("daily")
    if not isinstance(d, dict) or d.get("day") != today:
        d = {"day": today, "counts": {k: 0 for k in COUNTERS}, "done": []}
        p["daily"] = d
    for k in COUNTERS:
        d["counts"].setdefault(k, 0)
    p.setdefault("quest_badges", 0)
    return d


def pick(today: str, eligible: list[str]) -> list[str]:
    seed = int(hashlib.sha256(today.encode()).hexdigest(), 16)
    rest = sorted(eligible, key=lambda k: hashlib.sha256(f"{seed}:{k}".encode()).hexdigest())
    return ["xp"] + rest[:2]


def eligible(p: dict, words: int, quests_on: bool) -> list[str]:
    out = ["lessons", "perfect", "spoken", "new", "talk", "made"]
    if words >= 15:
        out.append("reviewed")
    if quests_on:
        out.append("contributed")
    return out


def quests(p: dict, words: int = 0, quests_on: bool = False, day: date | None = None) -> list[dict]:
    progress.ensure(p)
    today = (day or progress.today()).isoformat()
    d = _day(p, today)
    chosen = d.get("chosen") or pick(today, eligible(p, words, quests_on))
    d["chosen"] = chosen
    out = []
    for qid in chosen:
        if qid == "xp":
            target = p["goal"] + 10
            title, have = f"Earn {target} XP today", p["days"].get(today, 0)
        else:
            text, target = POOL[qid]
            title, have = text.format(n=target), d["counts"].get(qid, 0)
        out.append({"id": qid, "title": title, "have": min(have, target), "target": target, "done": qid in d["done"] or have >= target})
    return out


def bump(p: dict, words: int = 0, quests_on: bool = False, **counts: int) -> list[str]:
    progress.ensure(p)
    today = progress.today().isoformat()
    d = _day(p, today)
    for k, v in counts.items():
        if k in COUNTERS and v:
            d["counts"][k] += v
    events: list[str] = []
    for q in quests(p, words, quests_on):
        if q["done"] and q["id"] not in d["done"]:
            d["done"].append(q["id"])
            p["quest_badges"] += 1
            progress.add_xp(p, REWARD_XP)
            events.append(f"Quest done: {q['title']} (+{REWARD_XP} XP).")
    if len(d["done"]) == len(d.get("chosen", [])) and "all" not in d["done"]:
        d["done"].append("all")
        events.append("All of today's quests are done.")
    return events
