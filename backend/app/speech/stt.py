import os
import threading
import time

from app.models import runtimes, store
from app.speech import audio
from app.models.catalog import MODELS, Model, get

_lock = threading.Lock()
_loaded: dict[str, object] = {}
MAX_SECONDS = 15 * 60


class SpeechError(RuntimeError):
    pass


def choose(prefer: str = "") -> Model:
    pool = [m for m in MODELS if m.kind == "speech" and store.installed(m)]
    if prefer:
        m = get(prefer)
        if m is None or m.kind != "speech":
            raise SpeechError(f"There is no speech model {prefer}.")
        if m not in pool:
            raise SpeechError(f"{m.title} is not installed. Download it from Models.")
        return m
    if not pool:
        raise SpeechError("No speech model is installed. Download Whisper base from Models to turn speech into text.")
    return sorted(pool, key=lambda m: m.size)[0]


def _model(m: Model):
    gone = runtimes.missing(m.runtime)
    if gone:
        raise SpeechError(runtimes.sentence(m.runtime))
    with _lock:
        if m.id not in _loaded:
            from faster_whisper import WhisperModel
            threads = max(1, min(8, (os.cpu_count() or 2) - 1))
            _loaded.clear()
            _loaded[m.id] = WhisperModel(str(store.model_dir(m)), device="cpu", compute_type="int8", cpu_threads=threads)
        return _loaded[m.id]


def transcribe(path: str, language: str = "", prefer: str = "") -> dict:
    m = choose(prefer)
    model = _model(m)
    started = time.perf_counter()
    try:
        samples = audio.load(path)
    except Exception as err:
        raise SpeechError(f"FormLingo could not read that recording: {err}") from None
    if len(samples) > MAX_SECONDS * audio.RATE:
        raise SpeechError(f"That recording is {round(len(samples) / audio.RATE / 60)} minutes long; FormLingo transcribes up to 15 minutes at a time.")
    if len(samples) < audio.RATE // 4:
        raise SpeechError("That recording is too short to hear anything in it.")
    try:
        segments, info = model.transcribe(
            samples, language=language or None, beam_size=5, vad_filter=True,
            vad_parameters={"min_silence_duration_ms": 400}, condition_on_previous_text=False,
        )
        parts = [{"start": round(s.start, 2), "end": round(s.end, 2), "text": s.text.strip()} for s in segments]
    except SpeechError:
        raise
    except Exception as err:
        raise SpeechError(f"The recording could not be read: {err}") from None
    return {
        "text": " ".join(p["text"] for p in parts if p["text"]).strip(),
        "language": info.language,
        "confidence": round(info.language_probability, 2),
        "duration": round(info.duration, 2),
        "segments": parts,
        "model": m.id,
        "ms": round((time.perf_counter() - started) * 1000),
    }
