import os
from pathlib import Path

from fastapi import APIRouter, HTTPException

from app.core import config

router = APIRouter(prefix="/fs", tags=["files"])

PLACES = ("Desktop", "Documents", "Downloads", "Music", "Movies", "Videos")


def _resolve(raw: str | None) -> Path:
    if not raw:
        return Path.home()
    p = Path(os.path.expanduser(raw))
    if not p.is_absolute():
        raise HTTPException(400, "Paths must be absolute.")
    return p


@router.get("/roots")
def roots() -> dict:
    places = [{"name": "Home", "path": str(Path.home())}, {"name": "FormLingo", "path": str(config.data_dir())}]
    for name in PLACES:
        p = Path.home() / name
        if p.is_dir():
            places.append({"name": name, "path": str(p)})
    return {"places": places, "home": str(Path.home()), "sep": os.sep}


@router.get("/list")
def listing(path: str | None = None) -> dict:
    p = _resolve(path)
    if not p.is_dir():
        raise HTTPException(404, f"{p} is not a folder.")
    entries = []
    try:
        with os.scandir(p) as it:
            for e in it:
                if e.name.startswith("."):
                    continue
                try:
                    is_dir = e.is_dir()
                    st = e.stat()
                except OSError:
                    continue
                entries.append({"name": e.name, "path": str(p / e.name), "dir": is_dir, "size": 0 if is_dir else st.st_size, "mtime": st.st_mtime})
    except PermissionError:
        raise HTTPException(403, f"FormLingo cannot read {p}.") from None
    entries.sort(key=lambda x: (not x["dir"], x["name"].lower()))
    return {"path": str(p), "parent": str(p.parent) if p.parent != p else None, "entries": entries}
