import json
import os
import secrets
import threading
import time
from pathlib import Path

from app.core import config

_lock = threading.Lock()
OUTBOX_KEEP = 2000
ANSWERED_KEEP = 20000


def folder() -> Path:
    return config.data_dir() / "quests"


def _path() -> Path:
    return folder() / "state.json"


def _blank() -> dict:
    return {"on": False, "joined": 0, "name": "", "key": "", "outbox": [], "answered": [], "points": 0, "answers": 0, "sent": 0, "lastSend": 0, "lastError": ""}


def load() -> dict:
    with _lock:
        try:
            data = json.loads(_path().read_text(encoding="utf-8"))
        except (OSError, ValueError):
            data = {}
    out = _blank()
    out.update({k: v for k, v in data.items() if k in out})
    return out


def save(data: dict) -> None:
    with _lock:
        folder().mkdir(parents=True, exist_ok=True)
        tmp = _path().with_suffix(".tmp")
        tmp.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
        try:
            os.chmod(tmp, 0o600)
        except OSError:
            pass
        os.replace(tmp, _path())


def change(fn) -> dict:
    data = load()
    fn(data)
    data["outbox"] = data["outbox"][-OUTBOX_KEEP:]
    data["answered"] = data["answered"][-ANSWERED_KEEP:]
    save(data)
    return data


def is_on() -> bool:
    return bool(load()["on"])


def join(name: str) -> dict:
    def fn(d: dict) -> None:
        d["on"] = True
        d["joined"] = d["joined"] or int(time.time())
        d["name"] = name
        if not d["key"]:
            d["key"] = secrets.token_urlsafe(32)
    return change(fn)


def leave(forget: bool) -> dict:
    def fn(d: dict) -> None:
        d["on"] = False
        if forget:
            d.update(_blank())
    return change(fn)


def public(d: dict) -> dict:
    return {k: v for k, v in d.items() if k not in ("key", "outbox", "answered")} | {"waiting": len(d["outbox"]), "done": len(d["answered"])}
