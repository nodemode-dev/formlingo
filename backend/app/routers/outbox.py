from fastapi import APIRouter, HTTPException, Query, Request

from app.core import config
from app.services import outbox

router = APIRouter(prefix="/android", tags=["android"])


@router.post("/outbox")
async def put(request: Request, name: str = Query("", max_length=500)) -> dict:
    if not config.is_android():
        raise HTTPException(404, "Not Found")
    try:
        return {"path": str(await outbox.put(name, request.stream()))}
    except outbox.TooBig as err:
        raise HTTPException(413, str(err)) from None
