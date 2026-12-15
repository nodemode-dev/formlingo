from app.core import config
from app.models import store
from app.models.catalog import MODELS, Model
from app.models.languages import LANGUAGES

PIVOT = "en"


def _installed_translators() -> list[Model]:
    return [m for m in MODELS if m.kind == "translate" and store.installed(m)]


def _direct(src: str, tgt: str, pool: list[Model]) -> Model | None:
    for m in pool:
        if (src, tgt) in m.pairs:
            return m
    return None


def _any(src: str, tgt: str, pool: list[Model]) -> Model | None:
    for m in pool:
        if not m.pairs and src in m.languages and tgt in m.languages:
            return m
    return None


def plan(src: str, tgt: str, prefer: str = "") -> list[tuple[Model, str, str]]:
    pool = _installed_translators()
    if prefer:
        chosen = [m for m in pool if m.id == prefer]
        if chosen:
            m = chosen[0]
            if (src, tgt) in m.pairs or (not m.pairs and src in m.languages and tgt in m.languages):
                return [(m, src, tgt)]
    direct = _direct(src, tgt, pool)
    if direct:
        return [(direct, src, tgt)]
    wide = _any(src, tgt, pool)
    if wide:
        return [(wide, src, tgt)]
    if src != PIVOT and tgt != PIVOT:
        first = _direct(src, PIVOT, pool) or _any(src, PIVOT, pool)
        second = _direct(PIVOT, tgt, pool) or _any(PIVOT, tgt, pool)
        if first and second:
            return [(first, src, PIVOT), (second, PIVOT, tgt)]
    return []


def needs(src: str, tgt: str) -> str:
    a, b = LANGUAGES.get(src, (src,))[0], LANGUAGES.get(tgt, (tgt,))[0]
    if config.is_android():
        return f"FormLingo for Android cannot translate {a} to {b}: its translation models need a runtime that does not run on Android. Lessons, review, your phrasebook and the Talk tutor with a provider work here."
    pair = [m for m in MODELS if m.kind == "translate" and (src, tgt) in m.pairs]
    if pair:
        return f"No installed model translates {a} to {b}. Download {pair[0].title}, or M2M100 for every pair, from Models."
    return f"No installed model translates {a} to {b}. Download M2M100 (any to any) from Models."


def pairs() -> dict:
    pool = _installed_translators()
    out = {"models": [m.id for m in pool], "any": [], "pairs": []}
    for m in pool:
        if m.pairs:
            out["pairs"].extend([list(p) for p in m.pairs])
        else:
            out["any"] = sorted(set(out["any"]) | set(m.languages))
    return out
