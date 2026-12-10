import os
import tempfile

from fastapi import APIRouter, HTTPException, Query, Request
from fastapi.concurrency import run_in_threadpool

from app.cmd.registry import CommandError
from app.cmd.commands import speech
from app.doc.document import document

router = APIRouter(prefix="/speech", tags=["speech"])
MAX_BYTES = 40 * 1024 * 1024
SUFFIX = {"audio/wav": ".wav", "audio/x-wav": ".wav", "audio/webm": ".webm", "audio/ogg": ".ogg", "audio/mpeg": ".mp3", "audio/mp4": ".m4a"}


async def _saved(request: Request) -> str:
    kind = (request.headers.get("content-type") or "audio/wav").split(";")[0].strip()
    body = await request.body()
    if not body:
        raise HTTPException(400, "The recording was empty.")
    if len(body) > MAX_BYTES:
        raise HTTPException(413, "That recording is larger than 40 MB.")
    fd, path = tempfile.mkstemp(prefix="formlingo-", suffix=SUFFIX.get(kind, ".wav"))
    with os.fdopen(fd, "wb") as f:
        f.write(body)
    return path


def _run(fn, path: str):
    try:
        return fn()
    except CommandError as err:
        raise HTTPException(422, str(err)) from None
    finally:
        try:
            os.unlink(path)
        except OSError:
            pass


@router.post("/transcribe")
async def transcribe(request: Request, language: str = Query("", max_length=8)) -> dict:
    path = await _saved(request)
    return await run_in_threadpool(_run, lambda: speech.hear(path, language), path)


@router.post("/pronounce")
async def pronounce(request: Request, expected: str = Query(..., max_length=500), language: str = Query(..., max_length=8)) -> dict:
    path = await _saved(request)
    return await run_in_threadpool(_run, lambda: speech.pronounce(path, expected, language), path)


@router.post("/turn")
async def turn(request: Request, to: str = Query(..., max_length=8), source: str = Query("", alias="from", max_length=8)) -> dict:
    path = await _saved(request)
    return await run_in_threadpool(_run, lambda: speech.turn(document(), path, source, to), path)
