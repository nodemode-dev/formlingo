import importlib.util

RUNTIMES = {
    "ctranslate2": ("Translation runtime", ("ctranslate2", "sentencepiece")),
    "faster-whisper": ("Speech runtime", ("faster_whisper", "ctranslate2")),
    "onnx": ("Meaning runtime", ("onnxruntime", "tokenizers", "numpy")),
    "voice": ("Voice runtime", ("onnxruntime", "numpy")),
}


def missing(runtime: str) -> list[str]:
    _, modules = RUNTIMES.get(runtime, ("", ()))
    return [m for m in modules if importlib.util.find_spec(m) is None]


def ready(runtime: str) -> bool:
    return not missing(runtime)


def entries() -> list[dict]:
    return [{"id": rid, "title": title, "ready": ready(rid), "missing": missing(rid)} for rid, (title, _) in RUNTIMES.items()]


def sentence(runtime: str) -> str:
    gone = missing(runtime)
    if not gone:
        return ""
    title = RUNTIMES[runtime][0]
    return f"The {title.lower()} is not installed ({', '.join(gone)}). Install it from Models, or run ./formlingo install-models."
