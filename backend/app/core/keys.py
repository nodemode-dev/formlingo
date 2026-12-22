"""Provider keys through the family's shared store (app/core/form_secrets.py, CONTRACTS.md C5).

start() runs once when the engine starts, before any key is read. It configures the store, then moves
each key an earlier 0.15 build kept in provider-keys.sealed (AES-GCM with its key in provider-keys.seal
beside it) into the store with migrate_plain, and drops an entry from the old file only after that
returned. When the old file has nothing left, it and its key file are removed. A key that cannot be
opened or moved stays in the old file and is reported when read, never treated as absent.
"""

import base64
import json
import os

from app.core import config, form_secrets, key_index

APP_ID = "formlingo"
OLD_FILE = "provider-keys.sealed"
OLD_KEY = "provider-keys.seal"
CANNOT_OPEN = "This key was saved by an earlier FormLingo 0.15 build and cannot be opened here. It was kept as it is; enter the key again to replace it."
SecretsError = form_secrets.SecretsError
_failed: dict[str, str] = {}
_started = {"done": False}


def _old_map() -> dict:
    try:
        got = json.loads((config.data_dir() / OLD_FILE).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return {k: v for k, v in got.items() if isinstance(k, str) and isinstance(v, str)} if isinstance(got, dict) else {}


def _old_value(token: str) -> str | None:
    kind, _, rest = token.partition(":")
    nonce, _, body = rest.partition(":")
    if kind != "f1":
        return None
    try:
        key = (config.data_dir() / OLD_KEY).read_bytes()
        from cryptography.hazmat.primitives.ciphers.aead import AESGCM

        return AESGCM(key).decrypt(base64.b64decode(nonce), base64.b64decode(body), None).decode("utf-8")
    except Exception:
        return None


def _old_write(items: dict) -> None:
    folder = config.data_dir()
    if not items:
        for name in (OLD_FILE, OLD_KEY):
            try:
                (folder / name).unlink()
            except FileNotFoundError:
                pass
        return
    part = folder / f".{OLD_FILE}.{os.getpid()}.tmp"
    with os.fdopen(os.open(part, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w", encoding="utf-8") as fh:
        json.dump(items, fh, sort_keys=True)
    os.replace(part, folder / OLD_FILE)


def migrate() -> None:
    _failed.clear()
    items = _old_map()
    if not items:
        if not (config.data_dir() / OLD_FILE).exists():
            _old_write({})
        return
    for name, token in list(items.items()):
        value = _old_value(token)
        if value is None:
            _failed[name] = CANNOT_OPEN
            continue
        try:
            form_secrets.migrate_plain(name, value)
        except SecretsError as err:
            _failed[name] = str(err)
            continue
        items.pop(name)
    _old_write(items)


def start(android_key=None) -> None:
    form_secrets.configure(APP_ID, config.data_dir(), android_key=android_key)
    _started["done"] = True
    migrate()


def started() -> bool:
    return _started["done"]


def _ready() -> None:
    """The headless CLI and stdio MCP run commands without the engine's lifespan; on a computer they
    start the store here, once. On Android only formlingo_android.start may, with the Keystore's key."""
    if not _started["done"] and not config.is_android():
        start()


def adopt() -> None:
    _ready()
    key_index.adopt()


def get(name: str) -> str:
    adopt()
    value = key_index.get(name)
    if value is None and name in _failed:
        raise SecretsError(_failed[name])
    return value or ""


def summary(name: str) -> tuple[bool, str, str]:
    """For a status line: whether a key is kept, its last four characters and what is wrong with it, without opening the keychain."""
    try:
        _ready()
    except SecretsError as err:
        return False, "", str(err)
    present, last4 = key_index.summary(name)
    return present, last4, "" if present else _failed.get(name, "")


def put(name: str, value: str) -> None:
    """Store a value, or delete it when empty. An old entry that could not be moved is removed
    only here, when the person replaces or forgets that same key."""
    adopt()
    if value:
        key_index.put(name, value)
    else:
        key_index.delete(name)
    if _failed.pop(name, None) is not None:
        items = _old_map()
        items.pop(name, None)
        _old_write(items)
