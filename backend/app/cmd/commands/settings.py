from app.cmd.registry import CommandError, Param, command
from app.models.languages import LANGUAGES

KEYS = {
    "native": "The language you speak best; word cards and lessons explain things in it.",
    "target": "The language Translate translates into when you have not chosen one.",
    "speech": "The speech model to hear you with: a model id such as whisper-base or whisper-small, or auto for the smallest installed.",
    "tutor": "Where the Talk tutor runs: local (Gemma 4 E2B on this computer), ollama or ollama:MODEL, provider (the provider chosen in Preferences, Providers) or provider:ID, or auto (this computer first, then Ollama, then the chosen provider).",
}
DEFAULTS = {"native": "en", "target": "es", "speech": "auto", "tutor": "auto"}


def _speech(value: str) -> str:
    from app.models.catalog import MODELS
    ids = [m.id for m in MODELS if m.kind == "speech"]
    if value != "auto" and value not in ids:
        raise CommandError("The speech setting takes auto or one of %s." % ", ".join(ids))
    return value


def current(doc) -> dict:
    return {**DEFAULTS, **{k: v for k, v in doc.data["settings"].items() if k in KEYS}}


@command("settings.get", "Show Settings", "Show FormLingo's settings kept with your data: the language you speak and the one you translate into.", read_only=True)
def get_settings(doc) -> dict:
    return {"settings": current(doc), "about": KEYS}


@command(
    "settings.set",
    "Change Setting",
    "Change one of FormLingo's settings: native (the language you speak), target (the default translation language) or speech (the speech model).",
    params=(
        Param("key", "string", "native, target, speech or tutor.", True, 20),
        Param("value", "string", "A language code such as en or es; for speech, a model id or auto; for tutor, auto, local, ollama, ollama:MODEL, provider or provider:ID.", True, 80),
    ),
)
def set_setting(doc, key: str, value: str) -> dict:
    if key not in KEYS:
        raise CommandError("FormLingo has no setting %s; it has %s." % (key, ", ".join(KEYS)))
    code = value.strip().lower()
    if key == "speech":
        code = _speech(code)
    elif key == "tutor":
        code = value.strip()
        if not (code in ("auto", "local", "ollama", "provider") or code.startswith(("ollama:", "provider:"))):
            raise CommandError("The tutor setting takes auto, local, ollama, ollama:MODEL, provider or provider:ID.")
    elif code not in LANGUAGES:
        raise CommandError("FormLingo does not know the language code %s." % value)
    doc.data["settings"] = {**doc.data["settings"], key: code}
    return {"settings": current(doc)}
