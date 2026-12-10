import time
from pathlib import Path

from app.cmd.registry import CommandError, Param, command
from app.doc import events
from app.vision.read import ImageError, read

KEEP = 200


def run(doc, path: str, to: str = "", src: str = "auto", keep: bool = True, name: str = "") -> dict:
    def line(i: int, text: str) -> None:
        events.publish({"type": "image", "i": i, "text": text})
    try:
        out = read(path, to, src, on_line=line)
    except ImageError as err:
        raise CommandError(str(err)) from None
    finally:
        events.publish({"type": "image", "done": True})
    if keep and out.get("translated"):
        doc.record("history", {
            "id": doc.new_id("h"), "at": int(time.time()), "from": out["language"], "to": out["to"],
            "source": out["text"], "target": "\n".join(r["translation"] for r in out["lines"]), "models": out.get("models", []), "image": name or Path(path).name,
        }, 500, lambda r: r["source"] == out["text"] and r["to"] == out["to"])
    return out


@command(
    "image.read",
    "Read Image",
    "Read the text in a photo or screenshot (.png, .jpg, .webp, .gif, .bmp) on this computer, line by line, and translate each line when to is given. Kept in History when translated.",
    params=(
        Param("path", "string", "The image's full path.", True, 2000),
        Param("to", "string", "A language code to translate the lines into; leave out to only read.", False, 8),
        Param("from", "string", "The language of the text, or auto.", False, 8),
    ),
    undoable=False,
)
def read_image(doc, path: str, to: str = "", **rest) -> dict:
    p = Path(path).expanduser()
    if not p.is_absolute() or not p.is_file():
        raise CommandError(f"There is no image at {path}; give its full path.")
    return run(doc, str(p), to.strip().lower(), rest.get("from", "auto"))
