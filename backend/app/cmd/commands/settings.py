from app.cmd.registry import CommandError, Param, command
from app.models.languages import LANGUAGES

KEYS = {
    "native": "The language you speak best; word cards and lessons explain things in it.",
    "target": "The language Translate translates into when you have not chosen one.",
}
DEFAULTS = {"native": "en", "target": "es"}


def current(doc) -> dict:
    return {**DEFAULTS, **{k: v for k, v in doc.data["settings"].items() if k in KEYS}}


@command("settings.get", "Show Settings", "Show FormLingo's settings kept with your data: the language you speak and the one you translate into.", read_only=True)
def get_settings(doc) -> dict:
    return {"settings": current(doc), "about": KEYS}


@command(
    "settings.set",
    "Change Setting",
    "Change one of FormLingo's settings: native (the language you speak) or target (the default translation language).",
    params=(
        Param("key", "string", "native or target.", True, 20),
        Param("value", "string", "A language code, for example en or es.", True, 8),
    ),
)
def set_setting(doc, key: str, value: str) -> dict:
    if key not in KEYS:
        raise CommandError("FormLingo has no setting %s; it has %s." % (key, " and ".join(KEYS)))
    code = value.strip().lower()
    if code not in LANGUAGES:
        raise CommandError("FormLingo does not know the language code %s." % value)
    doc.data["settings"] = {**doc.data["settings"], key: code}
    return {"settings": current(doc)}
