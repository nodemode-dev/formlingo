import os
import tempfile

from fastapi import APIRouter, HTTPException, Query, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse

from app.cmd.commands import images
from app.cmd.registry import CommandError
from app.doc.document import document

router = APIRouter(prefix="/image", tags=["images"])
MAX_BYTES = 20 * 1024 * 1024
SUFFIX = {"image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp", "image/gif": ".gif", "image/bmp": ".bmp"}


def _run(path: str, to: str, src: str) -> dict:
    try:
        return images.run(document(), path, to, src, name="Pasted image")
    except CommandError as err:
        raise HTTPException(422, str(err)) from None
    finally:
        try:
            os.unlink(path)
        except OSError:
            pass


@router.get("/file")
def file(path: str = Query(..., max_length=4096)) -> FileResponse:
    full = os.path.abspath(os.path.expanduser(path))
    ext = os.path.splitext(full)[1].lower()
    kind = next((k for k, v in SUFFIX.items() if v == ext or (ext == ".jpeg" and v == ".jpg")), "")
    if not kind:
        raise HTTPException(415, "That is not a picture FormLingo can show.")
    if not os.path.isfile(full):
        raise HTTPException(404, "That picture is no longer there.")
    if os.path.getsize(full) > MAX_BYTES:
        raise HTTPException(413, "That image is larger than 20 MB.")
    return FileResponse(full, media_type=kind)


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
