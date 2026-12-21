import sys

from fastapi import APIRouter, Body

from app.core import config, runtime, window_flags

router = APIRouter(tags=["system"])


@router.get("/window/flags")
def flags() -> dict:
    return window_flags.read()


@router.put("/window/flags")
def set_flags(body: dict = Body(...)) -> dict:
    return window_flags.write(body)


@router.get("/health")
def health() -> dict:
    return {"ok": True, "app": config.APP_ID, "version": config.VERSION, "started": int(runtime.STARTED), "restart": runtime.code_changed(), "data": config.data_mark()}


@router.get("/capabilities")
def capabilities() -> dict:
    return {
        "version": config.VERSION,
        "platform": sys.platform,
        "dataDir": str(config.data_dir()),
        "dataDirSource": config.data_dir_source(),
        "desktop": config.is_desktop(),
    }
