import base64
import time
from pathlib import Path

from app.translate import detect
from app.translate.service import TranslateError, translate
from app.tutor import providers

KINDS = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".bmp": "image/bmp"}
MAX_BYTES = 20 * 1024 * 1024
PROMPT = "Copy every line of text in this image exactly as written, in reading order, one line per line. Keep accents and punctuation. Output only the text. If there is no text, output NONE."


class ImageError(ValueError):
    pass


def uri_of(path: str) -> str:
    p = Path(path)
    kind = KINDS.get(p.suffix.lower())
    if not kind:
        raise ImageError(f"FormLingo reads .png, .jpg, .webp, .gif and .bmp images; {p.name} is not one of them.")
    data = p.read_bytes()
    if len(data) > MAX_BYTES:
        raise ImageError(f"{p.name} is larger than 20 MB.")
    return f"data:{kind};base64,{base64.b64encode(data).decode()}"


def _lines(on_line):
    if on_line is None:
        return None
    buf = [""]
    count = [0]

    def feed(delta: str) -> None:
        buf[0] += delta
        while "\n" in buf[0]:
            line, buf[0] = buf[0].split("\n", 1)
            line = line.strip()
            if line and line.upper() != "NONE":
                on_line(count[0], line)
                count[0] += 1
    return feed


def read(path: str, to: str = "", src: str = "auto", on_line=None) -> dict:
    started = time.perf_counter()
    reader = providers.reader()
    try:
        raw = reader.look(uri_of(path), PROMPT, on_token=_lines(on_line))
    except providers.TutorError as err:
        raise ImageError(str(err)) from None
    lines = [ln.strip() for ln in raw.splitlines() if ln.strip() and ln.strip().upper() != "NONE"]
    text = "\n".join(lines)
    found = detect.detect(text) if text and src in ("", "auto") else None
    language = (found or {}).get("language") or (src if src not in ("", "auto") else "")
    out = {"lines": [{"text": ln, "translation": ""} for ln in lines], "text": text, "language": language, "detected": found, "translated": False, "readMs": round((time.perf_counter() - started) * 1000)}
    if to and text and language and language != to:
        try:
            t = translate(text, language, to)
        except TranslateError as err:
            out["note"] = str(err)
            return out
        done = t["text"].split("\n")
        for i, row in enumerate(out["lines"]):
            row["translation"] = done[i] if i < len(done) else ""
        out.update(translated=True, to=to, models=t["models"])
    return out
