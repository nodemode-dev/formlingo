from fastapi import APIRouter, HTTPException
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field

from app.tutor import providers as lm

router = APIRouter(tags=["providers"])


class KeyBody(BaseModel):
    id: str = Field(min_length=1, max_length=48, pattern=r"^[A-Za-z0-9-]+$")
    key: str = Field("", max_length=4096)


def _entry(pid: str) -> dict:
    entry = lm.find(lm.stored(), pid)
    if entry is None:
        raise HTTPException(status_code=404, detail=f"There is no provider {pid}.")
    return entry


@router.put("/providers/key")
def set_key(body: KeyBody) -> dict:
    _entry(body.id)
    try:
        lm.key_set(body.id, body.key)
    except lm.TutorError as err:
        raise HTTPException(status_code=422, detail=str(err))
    return {"id": body.id, "key": lm.key_views(lm.stored())[body.id]}


@router.get("/providers/models/{pid}")
async def list_models(pid: str) -> dict:
    entry = _entry(pid)
    try:
        return {"id": pid, "models": await run_in_threadpool(lm.models, entry)}
    except lm.TutorError as err:
        raise HTTPException(status_code=502, detail=str(err))
