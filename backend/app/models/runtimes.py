import importlib.util

from app.core import config

RUNTIMES = {
    "ctranslate2": ("Translation runtime", ("ctranslate2", "sentencepiece")),
    "faster-whisper": ("Speech runtime", ("faster_whisper", "ctranslate2")),
    "onnx": ("Meaning runtime", ("onnxruntime", "tokenizers", "numpy")),
    "voice": ("Voice runtime", ("onnxruntime", "numpy")),
    "llama": ("Tutor runtime", ("llama_cpp",)),
}
BLOCKED = {
    "voice": "Kokoro voices need a phonemizer, and the only one that covers its languages (espeak-ng) is GPL, which FormLingo does not ship. FormLingo speaks with your computer's own voices instead.",
}


def missing(runtime: str) -> list[str]:
    _, modules = RUNTIMES.get(runtime, ("", ()))
    return [m for m in modules if importlib.util.find_spec(m) is None]


def ready(runtime: str) -> bool:
    return not missing(runtime) and runtime not in BLOCKED


def entries() -> list[dict]:
    return [{"id": rid, "title": title, "ready": ready(rid), "missing": missing(rid) or ([BLOCKED[rid]] if rid in BLOCKED else [])} for rid, (title, _) in RUNTIMES.items()]


def sentence(runtime: str) -> str:
    if runtime in BLOCKED and not missing(runtime):
        return BLOCKED[runtime]
    gone = missing(runtime)
    if not gone:
        return ""
    title = RUNTIMES[runtime][0]
    if config.is_android():
        return f"The {title.lower()} does not run on Android, so models that need it are not available in FormLingo for Android."
    return f"The {title.lower()} is not installed ({', '.join(gone)}). Install it from Models, or run ./formlingo install-models."
