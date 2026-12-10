import re
import unicodedata

PUNCT = re.compile(r"[\s.,;:!?¡¿\"'«»“”‘’()\[\]。！？、-]+")


def plain(text: str) -> str:
    return PUNCT.sub(" ", text.lower()).strip()


def bare(text: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", plain(text)) if unicodedata.category(c) != "Mn")


def distance(a: str, b: str) -> int:
    if a == b:
        return 0
    older: list[int] = []
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            best = min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb))
            if i > 1 and j > 1 and ca == b[j - 2] and a[i - 2] == cb:
                best = min(best, older[j - 2] + 1)
            cur.append(best)
        older, prev = prev, cur
    return prev[-1]


def check(answer: str, accepted: list[str], others: list[str] | None = None) -> dict:
    given = plain(answer)
    if not given:
        return {"correct": False, "almost": False, "note": "No answer was given.", "expected": accepted[0]}
    for want in accepted:
        if given == plain(want):
            return {"correct": True, "almost": False, "note": "", "expected": want}
    wanted = {bare(w) for w in accepted}
    for other in others or []:
        if bare(other) == bare(answer) and bare(other) not in wanted:
            return {"correct": False, "almost": False, "note": f"That is {other}, a different word.", "expected": accepted[0]}
    for want in accepted:
        if bare(answer) == bare(want):
            return {"correct": True, "almost": True, "note": f"Watch the accents: {want}", "expected": want}
    for want in accepted:
        b = bare(want)
        allowed = max(1, len(b) // 8)
        if distance(bare(answer), b) <= allowed and len(b) > 3:
            return {"correct": True, "almost": True, "note": f"A small typo: {want}", "expected": want}
    return {"correct": False, "almost": False, "note": "", "expected": accepted[0]}
