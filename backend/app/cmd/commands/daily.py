import copy

from app.cmd.registry import command
from app.doc import events
from app.learn import daily


def _context(doc) -> tuple[int, bool]:
    from app.quests import state
    return len(doc.data["words"]), state.is_on()


def note(doc, **counts: int) -> list[str]:
    words, on = _context(doc)
    got: list[str] = []

    def change(p: dict) -> None:
        got.extend(daily.bump(p, words, on, **counts))
    doc.put("progress", change)
    if got:
        events.publish({"type": "daily", "events": got})
    return got


@command(
    "quests.today",
    "Today's Quests",
    "Show today's three quests (earn XP, finish lessons, say sentences aloud and so on), how far along each is, and how many quests you have finished in all. Each finished quest gives 5 XP.",
    read_only=True,
)
def today(doc) -> dict:
    words, on = _context(doc)
    p = copy.deepcopy(doc.data["progress"])
    rows = daily.quests(p, words, on)
    return {"quests": rows, "done": sum(1 for q in rows if q["done"]), "badges": p.get("quest_badges", 0), "reward": daily.REWARD_XP}
