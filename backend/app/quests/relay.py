import base64
import hashlib
import json
import os
import time
import urllib.error
import urllib.request
from pathlib import Path

from app.quests import ed25519, state

DEFAULT_RELAY = "https://raw.githubusercontent.com/nodemode-dev/formlingo-relay/main/"
DEFAULT_SERVER = "https://formai.quest"
RELAY_KEYS: tuple[str, ...] = ()
MAX_INDEX = 1024 * 1024
MAX_PACK = 256 * 1024
REFRESH_EVERY = 3600
PACK_FORMAT = "formlingo-quest-pack"
INDEX_FORMAT = "formlingo-relay-index"


class RelayError(RuntimeError):
    pass


def relay_url() -> str:
    return os.environ.get("FORMLINGO_RELAY", DEFAULT_RELAY)


def keys() -> list[bytes]:
    out = [base64.b64decode(k) for k in RELAY_KEYS]
    extra = os.environ.get("FORMLINGO_RELAY_KEY", "").strip()
    if extra:
        out.append(base64.b64decode(extra))
    return out


def server_url(index: dict | None = None) -> str:
    return os.environ.get("FORMLINGO_QUEST_SERVER") or (index or {}).get("server") or DEFAULT_SERVER


def _fetch(rel: str, limit: int) -> bytes:
    base = relay_url()
    if base.startswith(("http://", "https://")):
        url = base.rstrip("/") + "/" + rel
        req = urllib.request.Request(url, headers={"User-Agent": "FormLingo"})
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                data = r.read(limit + 1)
        except urllib.error.HTTPError as err:
            raise RelayError(f"The relay answered {err.code} for {rel}.") from None
        except (OSError, urllib.error.URLError) as err:
            raise RelayError(f"The relay could not be reached: {getattr(err, 'reason', err)}.") from None
    else:
        root = Path(base.removeprefix("file://")).expanduser()
        p = (root / rel).resolve()
        if root.resolve() not in p.parents:
            raise RelayError(f"{rel} is outside the relay folder.")
        try:
            data = p.read_bytes()
        except OSError as err:
            raise RelayError(f"The relay file {rel} could not be read: {err.strerror}.") from None
    if len(data) > limit:
        raise RelayError(f"{rel} is larger than FormLingo accepts.")
    return data


def _cache() -> Path:
    return state.folder() / "relay"


def cached_index() -> dict | None:
    try:
        return json.loads((_cache() / "index.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


def refresh(force: bool = False) -> dict:
    trusted = keys()
    if not trusted:
        raise RelayError("This FormLingo carries no relay key yet: formai.quest has not published its first packs.")
    old = cached_index()
    if old and not force and time.time() - old.get("_fetched", 0) < REFRESH_EVERY:
        return old
    raw = _fetch("index.json", MAX_INDEX)
    try:
        sig = base64.b64decode(_fetch("index.json.sig", 4096).strip())
    except ValueError:
        raise RelayError("The relay's signature is not readable.") from None
    if not any(ed25519.verify(k, raw, sig) for k in trusted):
        raise RelayError("The relay's index is not signed by formai.quest, so FormLingo ignored it.")
    try:
        index = json.loads(raw)
    except ValueError:
        raise RelayError("The relay's index is not valid JSON.") from None
    if index.get("format") != INDEX_FORMAT or index.get("version") != 1:
        raise RelayError("The relay's index is a format this FormLingo does not read; a newer FormLingo may.")
    index["_fetched"] = int(time.time())
    _cache().mkdir(parents=True, exist_ok=True)
    (_cache() / "index.json").write_text(json.dumps(index), encoding="utf-8")
    return index


def pack(entry: dict) -> dict:
    digest = entry.get("sha256", "")
    if len(digest) != 64:
        raise RelayError(f"Pack {entry.get('id')} has no fingerprint.")
    path = _cache() / "packs" / f"{digest}.json"
    if path.exists():
        data = path.read_bytes()
    else:
        data = _fetch(entry["path"], MAX_PACK)
        if hashlib.sha256(data).hexdigest() != digest:
            raise RelayError(f"Pack {entry.get('id')} does not match its fingerprint in the signed index.")
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    p = json.loads(data)
    if p.get("format") != PACK_FORMAT or p.get("version") != 1:
        raise RelayError(f"Pack {entry.get('id')} is a format this FormLingo does not read.")
    return p


def packs_for(index: dict, src: str, dst: str) -> list[dict]:
    return [e for e in index.get("packs", []) if e.get("from") == src and e.get("to") == dst]


def prune(index: dict) -> None:
    keep = {e.get("sha256") for e in index.get("packs", [])}
    folder = _cache() / "packs"
    if folder.is_dir():
        for p in folder.glob("*.json"):
            if p.stem not in keep:
                p.unlink(missing_ok=True)
