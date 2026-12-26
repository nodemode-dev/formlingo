import re
import secrets
import shutil
from collections.abc import AsyncIterator
from pathlib import Path

from app.core import config

LIMIT = 200 * 1024 * 1024
NAME_BYTES = 180
UNSAFE = re.compile(r'[\x00-\x1f\x7f/\\:*?"<>|]+')


class TooBig(ValueError):
    pass


def root() -> Path:
    return config.data_dir() / "Outbox"


def clear() -> None:
    shutil.rmtree(root(), ignore_errors=True)


def _safe(raw: str) -> str:
    given = Path(UNSAFE.sub("_", raw).strip(" .") or "FormLingo file")
    suffix = re.sub(r"[^A-Za-z0-9.]", "", given.suffix)[:16]
    stem = given.stem.encode("utf-8", "ignore")[:NAME_BYTES].decode("utf-8", "ignore").strip(" .")
    return f"{stem or 'FormLingo file'}{suffix}"


def place(name: str) -> Path:
    home = root() / secrets.token_hex(8)
    home.mkdir(parents=True)
    return home / _safe(name)


async def put(name: str, chunks: AsyncIterator[bytes]) -> Path:
    target = place(name)
    size = 0
    try:
        with target.open("xb") as out:
            async for chunk in chunks:
                size += len(chunk)
                if size > LIMIT:
                    raise TooBig(f"{target.name} is larger than {LIMIT // (1024 * 1024)} MB.")
                out.write(chunk)
    except BaseException:
        shutil.rmtree(target.parent, ignore_errors=True)
        raise
    return target
