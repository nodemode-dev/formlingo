import json
import re
import time
import unicodedata
from pathlib import Path

from app.core import config
from app.learn import course as courses
from app.translate import segment
from app.translate.service import TranslateError, resolve_source, translate

PER_LESSON = 5
MAX_LESSONS = 8
MAX_SENTENCES = 40
MAX_TEXT = 20000
WORD = re.compile(r"[^\W\d_]+(?:['’-][^\W\d_]+)*", re.UNICODE)
UNSPACED = {"ja", "zh", "th", "lo", "km", "my"}

STOP = {
    "es": "a al algo como con de del el ella ellas ellos en era es esa ese eso esta este esto fue ha hay la las le les lo los mas me mi mis muy no nos o para pero por que se si sin su sus te tu un una uno unos y ya yo tambien porque cuando donde estan esta",
    "fr": "a au aux avec ce ces cette dans de des du elle elles en est et il ils je la le les leur lui ma mais me mes moi mon ne nous on ou par pas pour qu que qui sa se ses son sur ta te tes toi ton tu un une vos votre vous y suis sont etait",
    "de": "aber als am an auch auf aus bei bin bis das dass dem den der des die du ein eine einem einen einer es fur hat ich ihr im in ist ja mit nicht noch nur oder sein sich sie sind so um und uns von war was wie wir zu zum zur",
    "it": "a ai al alla alle che chi ci come con da dal del della delle di e ed gli ha ho i il in io la le lei lo loro lui ma mi ne nel nella noi non o per piu se si sono su sua suo ti tu un una uno",
    "pt": "a ao aos as com como da das de do dos e ela ele eles em entre era esta este eu foi ha isso isto mais mas me meu minha na nao nas no nos o os ou para pela pelo por que se sem seu sua tem um uma voce",
    "en": "a about an and are as at be but by can do for from had has have he her his i if in is it its me my not of on or our she so that the their them they this to was we were what when which who will with you your",
}


class MakeError(ValueError):
    pass


def _plain(word: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", word.lower()) if unicodedata.category(c) != "Mn")


def _slug(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", _plain(text)).strip("-")
    return s[:24] or "lesson"


def _clean(meaning: str, word: str) -> str:
    m = meaning.strip().rstrip(".!?。").strip()
    if m and word[:1].islower() and not re.match(r"I\b", m):
        m = m[:1].lower() + m[1:]
    return m


def _pick_sentences(text: str, unspaced: bool, loose: bool = False) -> list[str]:
    out: list[str] = []
    seen: set[str] = set()
    low, high = (4, 40) if unspaced else (3, 16)
    if loose:
        high *= 2
    measure = len if unspaced else (lambda x: len(x.split()))
    for line in text.split("\n"):
        pieces = []
        for s in segment.sentences(line):
            s = " ".join(s.split())
            pieces.extend([s] if measure(s) <= high else [c.strip() for c in re.split(r"(?<=[,;:，、；])\s*", s)])
        for s in pieces:
            if low <= measure(s) <= high and len(s) <= 200 and s.lower() not in seen:
                seen.add(s.lower())
                out.append(s)
            if len(out) >= MAX_SENTENCES:
                return out
    return out


def _pick_words(sentences: list[str], lang: str, want: int) -> list[str]:
    stop = {_plain(w) for w in STOP.get(lang, "").split()}
    count: dict[str, int] = {}
    first: dict[str, int] = {}
    shape: dict[str, str] = {}
    named: dict[str, bool] = {}
    n = 0
    for s in sentences:
        for i, m in enumerate(WORD.finditer(s)):
            w = m.group(0)
            key = w.lower()
            if len(key) < 3 or _plain(key) in stop:
                continue
            capital = w[:1].isupper()
            named[key] = named.get(key, True) and capital and i > 0
            if not capital or key not in shape:
                shape[key] = key if capital and i == 0 else w
            count[key] = count.get(key, 0) + 1
            first.setdefault(key, n)
            n += 1
    ranked = sorted((k for k in count if not named.get(k)), key=lambda k: (-count[k], first[k]))
    return [shape[k] for k in ranked[:want]]


def _gloss(lines: list[str], lang: str, native: str) -> list[str]:
    if not lines:
        return []
    out = translate("\n".join(lines), lang, native)
    got = [s["target"] for s in out["sentences"]]
    return got + [""] * (len(lines) - len(got))


def _course_id(title: str) -> str:
    base = f"mine-{_slug(title)}"
    have = set(courses.courses())
    cid, n = base, 2
    while cid in have:
        cid = f"{base}-{n}"
        n += 1
    return cid


def build(text: str, lang: str, native: str, title: str, origin: str) -> dict:
    text = (text or "").strip()
    if not text:
        raise MakeError("There is no text to make a lesson from.")
    if len(text) > MAX_TEXT:
        text = text[:MAX_TEXT]
    try:
        lang, _ = resolve_source(text, lang or "auto")
    except TranslateError as err:
        raise MakeError(str(err)) from None
    if lang == native:
        raise MakeError("That text is in your own language. Make lessons from text in the language you are learning, or change your language in Preferences.")
    unspaced = lang in UNSPACED
    chosen = _pick_sentences(text, unspaced) or _pick_sentences(text, unspaced, loose=True)
    if not chosen:
        raise MakeError("There are no whole sentences of a useful length in that text (three to thirty-two words).")
    try:
        meanings = _gloss(chosen, lang, native)
        words = [] if unspaced else _pick_words(chosen, lang, PER_LESSON * MAX_LESSONS)
        glosses = _gloss(words, lang, native)
    except TranslateError as err:
        raise MakeError(str(err)) from None
    sentences = [{"text": s, "meaning": m.strip()} for s, m in zip(chosen, meanings) if m.strip() and m.strip().lower() != s.lower()]
    items = []
    for w, g in zip(words, glosses):
        g = _clean(g, w)
        if g and _plain(g) != _plain(w) and len(g) <= 80:
            items.append({"text": w, "meaning": g})
    if len(items) < 4:
        short = [s for s in sentences if len(s["text"]) <= 60]
        items += [{"text": s["text"].rstrip(".!?。"), "meaning": s["meaning"].rstrip(".!?。")} for s in short[: max(0, 8 - len(items))]]
    if len(items) < 4:
        raise MakeError("That text gives fewer than four words or phrases to learn. Try a longer text.")
    groups = [items[i:i + PER_LESSON] for i in range(0, len(items), PER_LESSON)][:MAX_LESSONS]
    if len(groups) > 1 and len(groups[-1]) < 4:
        tail = groups.pop()
        groups[-1].extend(tail)
    title = " ".join((title or "").split())[:80] or f"From {origin}"
    cid = _course_id(title)
    lessons = []
    used: dict[int, int] = {}
    share = max(2, min(4, -(-len(sentences) // len(groups))))
    for n, group in enumerate(groups, 1):
        keys = {_plain(i["text"]) for i in group}
        has = [k for k, s in enumerate(sentences) if any(w in keys for w in (_plain(x) for x in WORD.findall(s["text"])))]
        order = sorted(range(len(sentences)), key=lambda k: (used.get(k, 0), k not in has, k))
        mine = order[:min(share, len(sentences))]
        for k in mine:
            used[k] = used.get(k, 0) + 1
        lessons.append({
            "id": f"{cid}-{n}",
            "title": f"{group[0]['text']}, {group[1]['text']} and more" if len(group) > 1 else group[0]["text"],
            "items": [{"id": f"w{n}-{k}", **it} for k, it in enumerate(group, 1)],
            "sentences": [sentences[k] for k in mine],
        })
    data = {
        "format": courses.FORMAT, "version": 1, "id": cid, "language": lang, "from": native, "title": title[:80],
        "summary": f"Made from {origin}: {len(items)} words and {len(sentences)} {'sentence' if len(sentences) == 1 else 'sentences'}.",
        "made": {"from": origin, "at": int(time.time())},
        "units": [{"id": f"{cid}-u", "title": title[:80], "goal": "Learn the words of your own text.", "lessons": lessons}],
    }
    return data


def _file(folder: Path, course_id: str) -> Path:
    for p in sorted(folder.glob("*.json"), reverse=True):
        try:
            held = json.loads(p.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        if isinstance(held, dict) and str(held.get("id")).strip() == course_id:
            return p
    name = courses.file_name(course_id)
    path, n = folder / name, 2
    while path.exists():
        path = folder / f"{course_id}-{n}.json"
        n += 1
    return path


def save(data: dict) -> dict:
    try:
        c = courses.parse(data, "yours")
    except courses.CourseError as err:
        raise MakeError(str(err)) from None
    for other in courses.courses().values():
        if other.id == c.id:
            continue
        clash = set(other.lessons) & set(c.lessons)
        if clash:
            raise MakeError(f"The lesson id {sorted(clash)[0]} is already used by {other.title}; lesson ids must be unique across courses (start them with the course id).")
    folder = config.data_dir() / "courses"
    try:
        path = _file(folder, c.id)
    except courses.CourseError as err:
        raise MakeError(str(err)) from None
    folder.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({**data, "id": c.id}, ensure_ascii=False, indent=1), encoding="utf-8")
    return {**c.entry(), "file": str(path), "first": c.order()[0]}


def remove(course_id: str) -> dict:
    c = courses.get(course_id)
    if c.origin != "yours":
        raise MakeError(f"{c.title} is one of FormLingo's own courses; only courses you made or added can be removed.")
    for p in (config.data_dir() / "courses").glob("*.json"):
        try:
            if json.loads(p.read_text(encoding="utf-8")).get("id") == course_id:
                p.unlink()
        except (OSError, ValueError):
            continue
    return {"removed": course_id, "title": c.title}


def preview(data: dict) -> list[dict]:
    return [{"id": lz["id"], "title": lz["title"], "items": [{"id": i["id"], "text": i["text"], "meaning": i["meaning"]} for i in lz["items"]], "sentences": lz["sentences"]} for u in data["units"] for lz in u["lessons"]]


def source_name(path: str) -> str:
    return Path(path).name
