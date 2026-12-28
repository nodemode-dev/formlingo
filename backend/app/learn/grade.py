import re
import unicodedata

PUNCT = re.compile(r"[\s.,;:!?¡¿\"'«»“”„‘’()\[\]\u2010-\u2015…·،؛؟।。！？、，．：；（）「」『』【】《》〈〉・-]+")
HIDDEN = dict.fromkeys([0x200B, 0x200C, 0x200D, 0x200E, 0x200F, 0x2060, 0xFEFF])
UNSPACED = re.compile("[\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\U00020000-\U0003ffff]")
SYLLABLES = re.compile("[\u1100-\u11ff\u3040-\u30ff\u3400-\u9fff\uac00-\ud7a3\uf900-\ufaff\U00020000-\U0003ffff]")


def unspaced(text: str) -> bool:
    return bool(UNSPACED.search(text))


def plain(text: str) -> str:
    out = PUNCT.sub(" ", unicodedata.normalize("NFC", text).translate(HIDDEN).lower()).strip()
    return out.replace(" ", "") if unspaced(out) else out


def _unmarked(text: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", text) if unicodedata.category(c) != "Mn")


def _whole(c: str, language: str) -> bool:
    return language == "vi" or c in "йї" or ("\u0900" <= c <= "\u1cff" and c != "\u093c") or "\u3040" <= c <= "\u30ff"


def bare(text: str, language: str = "") -> str:
    return unicodedata.normalize("NFC", "".join(c if _whole(c, language) else _unmarked(c) for c in plain(text)))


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


def likeness(given: str, want: str) -> float:
    return max(0.0, 1 - distance(given, want) / max(1, len(want)))


def respell(heard: str, want: str, spellings: dict[str, str]) -> list[tuple[str, int]]:
    keys = sorted((k for k in spellings if k not in want), key=len, reverse=True)
    out: list[tuple[str, int]] = []
    i = 0
    while i < len(heard):
        key = next((k for k in keys if heard.startswith(k, i)), "")
        out += [(c, i) for c in (spellings[key] if key else heard[i])]
        i += len(key) or 1
    return out


def spoken(answer: str, want: str, language: str = "", spellings: dict[str, str] | None = None) -> dict:
    if unspaced(want):
        text = plain(want)
        heard = "".join(c for c, _ in respell(plain(answer), text, spellings or {}))
        score, of, missed = likeness(bare(heard, language), bare(text, language)), "sentence", []
    else:
        words, said = bare(want, language).split(), bare(answer, language).split()
        missed = [w for w in words if w not in said]
        score, of = (len(words) - len(missed)) / max(1, len(words)), "words"
    return {"correct": score >= 0.7, "almost": 0.7 <= score < 1, "note": f"FormLingo heard {round(score * 100)} percent of the {of}.", "expected": want, "score": round(score, 2), "missed": missed}


def _slip(given: str, want: str) -> bool:
    if given.replace(" ", "") == want.replace(" ", ""):
        return True
    if SYLLABLES.search(want) or _unmarked(given) == _unmarked(want):
        return False
    return distance(given, want) <= len(want) // 8


def check(answer: str, accepted: list[str], others: list[str] | None = None, language: str = "", typed: bool = True) -> dict:
    given = plain(answer)
    if not given:
        return {"correct": False, "almost": False, "note": "No answer was given.", "expected": accepted[0]}
    for want in accepted:
        if given == plain(want):
            return {"correct": True, "almost": False, "note": "", "expected": want}
    mine = bare(answer, language)
    wanted = {bare(w, language) for w in accepted}
    for other in others or []:
        if plain(other) == given or (bare(other, language) == mine and mine not in wanted):
            return {"correct": False, "almost": False, "note": f"That is {other}, a different word.", "expected": accepted[0]}
    for want in accepted if typed else []:
        if bare(want, language) == mine:
            return {"correct": True, "almost": True, "note": f"Watch the accents: {want}", "expected": want}
    for want in accepted if typed else []:
        if _slip(mine, bare(want, language)):
            return {"correct": True, "almost": True, "note": f"A small typo: {want}", "expected": want}
    return {"correct": False, "almost": False, "note": "", "expected": accepted[0]}
