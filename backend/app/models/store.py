import hashlib
import json
import os
import shutil
import threading
from pathlib import Path

from app.core import config
from app.models.catalog import BY_ID, Model

_lock = threading.Lock()
ACCEPT_FILE = "licences.json"


def models_dir() -> Path:
    raw = os.environ.get("FORMLINGO_MODELS_DIR")
    path = Path(raw).expanduser() if raw else config.data_dir() / "models"
    path.mkdir(parents=True, exist_ok=True)
    return path


def model_dir(model: Model) -> Path:
    return models_dir() / model.id


def partial_path(model: Model, rel: str) -> Path:
    return model_dir(model) / (rel + ".part")


def file_path(model: Model, rel: str) -> Path:
    return model_dir(model) / rel


def installed(model: Model) -> bool:
    for f in model.pin["files"]:
        p = file_path(model, f["path"])
        if not p.is_file() or p.stat().st_size != f["size"]:
            return False
    return True


def on_disk(model: Model) -> int:
    folder = model_dir(model)
    if not folder.is_dir():
        return 0
    return sum(p.stat().st_size for p in folder.rglob("*") if p.is_file())


def sha256_of(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def verify(model: Model) -> list[str]:
    bad = []
    for f in model.pin["files"]:
        p = file_path(model, f["path"])
        if not p.is_file() or p.stat().st_size != f["size"] or sha256_of(p) != f["sha256"]:
            bad.append(f["path"])
    return bad


def remove(model: Model) -> int:
    folder = model_dir(model)
    size = on_disk(model)
    if folder.is_dir():
        shutil.rmtree(folder)
    return size


def _accepts_path() -> Path:
    return models_dir() / ACCEPT_FILE


def accepted() -> dict:
    try:
        data = json.loads(_accepts_path().read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except (OSError, ValueError):
        return {}


def accept(model: Model) -> None:
    with _lock:
        data = accepted()
        data[model.id] = {"licence": model.licence, "revision": model.pin["revision"]}
        _accepts_path().write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def is_accepted(model: Model) -> bool:
    got = accepted().get(model.id) or {}
    return got.get("licence") == model.licence


def free_space() -> int:
    return shutil.disk_usage(models_dir()).free


def state(model_id: str) -> dict:
    m = BY_ID[model_id]
    return {"installed": installed(m), "onDisk": on_disk(m), "accepted": is_accepted(m)}
