import time

from app.models.languages import LANGUAGES
from app.translate import detect, engines, route, segment

MAX_TEXT = 20000
BATCH = 16


class TranslateError(ValueError):
    pass


def _code(value: str, field: str) -> str:
    code = (value or "").strip().lower()
    if code not in LANGUAGES:
        raise TranslateError(f"FormLingo does not know the language code {value!r} for {field}.")
    return code


def resolve_source(text: str, src: str) -> tuple[str, dict | None]:
    if (src or "auto").strip().lower() in ("", "auto"):
        found = detect.detect(text)
        if not found["language"]:
            raise TranslateError("FormLingo could not tell which language this is. Choose the language it is written in.")
        return found["language"], found
    return _code(src, "from"), None


def _run_plan(steps, sentences: list[str], alternatives: int) -> list[list[str]]:
    current = [[s] for s in sentences]
    for i, (model, a, b) in enumerate(steps):
        last = i == len(steps) - 1
        eng = engines.engine(model)
        flat = [opts[0] for opts in current]
        out: list[list[str]] = []
        for start in range(0, len(flat), BATCH):
            out.extend(eng.run(flat[start:start + BATCH], a, b, alternatives if last else 1))
        current = out
    return current


def translate(text: str, src: str, tgt: str, alternatives: int = 1, prefer: str = "") -> dict:
    if not text or not text.strip():
        raise TranslateError("There is nothing to translate.")
    if len(text) > MAX_TEXT:
        raise TranslateError(f"That text is {len(text)} characters; translate at most {MAX_TEXT} at a time, or open it as a document.")
    source, found = resolve_source(text, src)
    target = _code(tgt, "to")
    started = time.perf_counter()
    if source == target:
        return {"text": text, "from": source, "to": target, "detected": found, "models": [], "sentences": [], "ms": 0, "same": True}
    steps = route.plan(source, target, prefer)
    if not steps:
        raise TranslateError(route.needs(source, target))
    units = segment.split(text)
    index = [i for i, u in enumerate(units) if u["kind"] == "sentence"]
    try:
        results = _run_plan(steps, [units[i]["text"] for i in index], max(1, min(5, alternatives)))
    except engines.EngineError as err:
        raise TranslateError(str(err)) from None
    done = {i: r[0] for i, r in zip(index, results)}
    gaps: dict[int, str] = {}
    for n, i in enumerate(index):
        stop = index[n + 1] if n + 1 < len(index) else len(units)
        gap = " " if units[i].get("tail") else ""
        for u in units[i + 1:stop]:
            gap += u["text"] + ("\n" if u["kind"] == "break" else "")
        gaps[i] = gap if n + 1 < len(index) else gap.rstrip(" ")
    return {
        "text": segment.join(units, done),
        "from": source,
        "to": target,
        "detected": found,
        "models": [m.id for m, _, _ in steps],
        "sentences": [{"source": units[i]["text"], "target": r[0], "alternatives": r[1:], "after": gaps[i]} for i, r in zip(index, results)],
        "ms": round((time.perf_counter() - started) * 1000),
    }
