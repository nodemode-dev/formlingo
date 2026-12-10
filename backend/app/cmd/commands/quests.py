import time

from app.cmd.commands.daily import note
from app.cmd.registry import CommandError, Param, command
from app.learn import progress
from app.models.languages import LANGUAGES
from app.quests import client, relay, state
from app.tutor.session import level_for

KINDS = ("rate", "choose", "fix", "write")
XP_PER_ANSWER = 1
LEVELS = ("new", "early", "growing")
ROUND = 8

CONSENT = (
    "formai.quest is an open translation commons. People post texts they need translated and agree that the translations "
    "will be public under CC-BY-4.0. When Quests is on, FormLingo downloads sentences from those texts (signed by formai.quest) "
    "and offers them as an optional practice: rate a draft, choose the better of two, or correct it. Your answers are real "
    "help for a real person. They are sent to formai.quest with an anonymous key made on this computer, together with the "
    "name you give, if any, which is credited in the public corpus. Nothing else about you or your other learning is sent. "
    "You can stop at any time, and forget the key."
)


def _pair(doc) -> tuple[str, str]:
    s = doc.data["settings"]
    return (s.get("target") or "es"), (s.get("native") or "en")


def _level(doc, lang: str) -> str:
    return level_for(len([r for r in doc.data["words"] if r["item"].startswith(f"{lang}:")]))


@command(
    "quest.status",
    "Quests Status",
    "Show whether Quests (formai.quest contributions) is on, the consent text, your points, what waits to be sent, and whether the relay has packs for your languages.",
    read_only=True,
)
def status(doc) -> dict:
    d = state.load()
    src, dst = _pair(doc)
    idx = relay.cached_index()
    available = sum(e.get("items", 0) for e in relay.packs_for(idx, src, dst)) if idx else 0
    return {**state.public(d), "consent": CONSENT, "pair": {"from": src, "to": dst}, "level": _level(doc, src), "relay": {"fetched": (idx or {}).get("_fetched", 0), "updated": (idx or {}).get("updated", 0), "items": available, "keyed": bool(relay.keys())}, "server": relay.server_url(idx)}


@command(
    "quest.join",
    "Join Quests",
    "Switch Quests on after the person has read and accepted the consent text in quest.status. Makes an anonymous contributor key on this computer. name is optional and is credited publicly. Only call this when the person has said yes.",
    params=(Param("name", "string", "A name to be credited with, or empty to stay anonymous.", False, 60),),
    undoable=False,
)
def join(doc, name: str = "") -> dict:
    return state.public(state.join(" ".join(name.split())))


@command(
    "quest.leave",
    "Leave Quests",
    "Switch Quests off. With forget, also delete the contributor key, points and any answers not yet sent.",
    params=(Param("forget", "boolean", "Also forget the key and unsent answers.", False),),
    undoable=False,
)
def leave(doc, forget: bool = False) -> dict:
    return state.public(state.leave(forget))


@command(
    "quest.refresh",
    "Check for Quest Sentences",
    "Download the relay's signed index and the packs for your languages, checked against formai.quest's key and their fingerprints. Needs Quests on and the internet. Without force, the index is fetched only when the copy here is an hour old.",
    params=(Param("force", "boolean", "Fetch the index even if it was fetched in the last hour; true when left out.", False),),
    undoable=False,
)
def refresh(doc, force: bool = True) -> dict:
    if not state.is_on():
        raise CommandError("Quests is off. quest.status has the consent text; quest.join switches it on.")
    src, dst = _pair(doc)
    try:
        idx = relay.refresh(force=force)
        entries = relay.packs_for(idx, src, dst)
        for e in entries:
            relay.pack(e)
        relay.prune(idx)
    except relay.RelayError as err:
        raise CommandError(str(err)) from None
    items = sum(e.get("items", 0) for e in entries)
    return {"packs": len(entries), "items": items, "said": f"{items} sentence{'s' if items != 1 else ''} from {LANGUAGES[src][0]} to {LANGUAGES[dst][0]} are waiting." if items else f"No sentences from {LANGUAGES[src][0]} to {LANGUAGES[dst][0]} are waiting yet."}


def _kind(level: str, item: dict) -> str:
    if not item.get("draft"):
        return "write"
    if level == "new":
        return "rate"
    if level == "early":
        return "choose" if item.get("alt") else "rate"
    return "fix"


@command(
    "quest.start",
    "Start a Quest Round",
    "Take up to eight sentences people asked to have translated, at your level, from the packs already downloaded: new learners rate a draft, early learners choose between two wordings, others correct the draft.",
    params=(Param("limit", "integer", "How many sentences; 8 when left out.", False),),
    read_only=True,
)
def start(doc, limit: int = ROUND) -> dict:
    d = state.load()
    if not d["on"]:
        raise CommandError("Quests is off. quest.status has the consent text; quest.join switches it on.")
    idx = relay.cached_index()
    if not idx:
        raise CommandError("Nothing has been downloaded yet; run quest.refresh.")
    src, dst = _pair(doc)
    level = _level(doc, src)
    seen = set(d["answered"]) | {a["item"] for a in d["outbox"]}
    order = {lv: abs(LEVELS.index(lv) - LEVELS.index(level)) for lv in LEVELS}
    entries = sorted(relay.packs_for(idx, src, dst), key=lambda e: (order.get(e.get("level"), 9), e.get("created", 0)))
    out: list[dict] = []
    for e in entries:
        try:
            p = relay.pack(e)
        except relay.RelayError:
            continue
        titles = {r["id"]: r for r in p.get("requests", [])}
        for it in p.get("items", []):
            if it["id"] in seen or (level == "new" and not it.get("draft")):
                continue
            kind = _kind(level, it)
            req = titles.get(it.get("request"), {})
            out.append({"item": it["id"], "kind": kind, "text": it["text"], "draft": it.get("draft", ""), "alt": it.get("alt", ""), "request": {"title": req.get("title", ""), "by": req.get("by", "")}, "pack": p["id"], "licence": p.get("licence", "")})
            seen.add(it["id"])
            if len(out) >= max(1, min(20, limit)):
                break
        if len(out) >= max(1, min(20, limit)):
            break
    return {"items": out, "from": src, "to": dst, "level": level, "said": "" if out else "You have answered every sentence downloaded so far. Check again later."}


@command(
    "quest.answer",
    "Answer a Quest Sentence",
    "Keep one answer to send to formai.quest (1 XP each): kind rate (rating 1 to 3, 3 is good as it is), choose (choice 0 for the draft or 1 for the other wording), fix or write (text). Answers are sent with quest.send.",
    params=(
        Param("item", "string", "The sentence id from quest.start.", True, 40),
        Param("kind", "string", "rate, choose, fix or write.", True, 10),
        Param("text", "string", "For fix and write: the translation.", False, 600),
        Param("choice", "integer", "For choose: 0 or 1.", False),
        Param("rating", "integer", "For rate: 1, 2 or 3.", False),
    ),
    undoable=False,
)
def answer(doc, item: str, kind: str, text: str = "", choice: int = -1, rating: int = 0) -> dict:
    if not state.is_on():
        raise CommandError("Quests is off.")
    if kind not in KINDS:
        raise CommandError("kind must be rate, choose, fix or write.")
    row: dict = {"item": item, "kind": kind, "at": int(time.time())}
    if kind == "rate":
        if rating not in (1, 2, 3):
            raise CommandError("rating must be 1, 2 or 3.")
        row["rating"] = rating
    elif kind == "choose":
        if choice not in (0, 1):
            raise CommandError("choice must be 0 or 1.")
        row["choice"] = choice
    else:
        t = " ".join(text.split())
        if not t:
            raise CommandError("Write the translation first.")
        row["text"] = t

    def fn(d: dict) -> None:
        d["outbox"] = [a for a in d["outbox"] if not (a["item"] == item and a["kind"] == kind)] + [row]
        if item not in d["answered"]:
            d["answered"].append(item)
    d = state.change(fn)
    doc.put("progress", lambda p: progress.add_xp(p, XP_PER_ANSWER))
    note(doc, contributed=1)
    return {"waiting": len(d["outbox"]), "xp": XP_PER_ANSWER}


@command(
    "quest.send",
    "Send Quest Answers",
    "Send the answers waiting on this computer to formai.quest. Needs the internet; answers that cannot be sent stay and go next time.",
    undoable=False,
)
def send(doc) -> dict:
    try:
        return client.send()
    except client.SendError as err:
        raise CommandError(str(err)) from None


@command(
    "quest.report",
    "Report a Quest Sentence",
    "Tell formai.quest a sentence should not be there (personal, offensive, spam or nonsense). It is hidden until a moderator looks.",
    params=(
        Param("item", "string", "The sentence id.", True, 40),
        Param("reason", "string", "A few words on why.", False, 300),
    ),
    undoable=False,
)
def report(doc, item: str, reason: str = "") -> dict:
    try:
        out = client.report(item, reason or "no reason given")
    except client.SendError as err:
        raise CommandError(str(err)) from None

    def fn(d: dict) -> None:
        if item not in d["answered"]:
            d["answered"].append(item)
    state.change(fn)
    return {"said": out.get("said", "Reported.")}
