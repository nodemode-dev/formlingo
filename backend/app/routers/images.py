import os
import tempfile

from fastapi import APIRouter, HTTPException, Query, Request
from fastapi.concurrency import run_in_threadpool

from app.cmd.commands import images
from app.cmd.registry import CommandError
from app.doc.document import document

router = APIRouter(prefix="/image", tags=["images"])
MAX_BYTES = 20 * 1024 * 1024
SUFFIX = {"image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp", "image/gif": ".gif", "image/bmp": ".bmp"}


def _run(path: str, to: str, src: str) -> dict:
    try:
        return images.run(document(), path, to, src)
    except CommandError as err:
        raise HTTPException(422, str(err)) from None
    finally:
        try:
            os.unlink(path)
        except OSError:
            pass


@router.post("/read")
async def read(request: Request, to: str = Query("", max_length=8), source: str = Query("auto", alias="from", max_length=8)) -> dict:
    kind = (request.headers.get("content-type") or "").split(";")[0].strip()
    if kind not in SUFFIX:
        raise HTTPException(415, "Send a PNG, JPEG, WebP, GIF or BMP image.")
    body = await request.body()
    if not body:
        raise HTTPException(400, "The image was empty.")
    if len(body) > MAX_BYTES:
        raise HTTPException(413, "That image is larger than 20 MB.")
    fd, path = tempfile.mkstemp(prefix="formlingo-", suffix=SUFFIX[kind])
    with os.fdopen(fd, "wb") as f:
        f.write(body)
    return await run_in_threadpool(_run, path, to, source)
