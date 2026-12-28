import asyncio
import importlib
import mimetypes
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.core import config, guard, keys, runtime
from app.doc.document import DataFileError
from app.routers.live import hub
from app.services import consent, outbox, terminal

mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/javascript", ".mjs")
mimetypes.add_type("text/css", ".css")

ROUTERS = [
    ("app.routers.system", "/api"),
    ("app.routers.window_store", "/api"),
    ("app.routers.live", "/api"),
    ("app.routers.commands", "/api/commands"),
    ("app.routers.doc", "/api"),
    ("app.routers.files", "/api"),
    ("app.routers.speech", "/api"),
    ("app.routers.images", "/api"),
    ("app.routers.outbox", "/api"),
    ("app.routers.terminal", "/api"),
    ("app.routers.agents", "/api"),
    ("app.routers.providers", "/api"),
    ("app.routers.chat", "/api/agent/claude"),
    ("app.routers.mcp", ""),
]


@asynccontextmanager
async def lifespan(_: FastAPI):
    data = config.data_dir()
    runtime.start_logging(data)
    if not config.is_android() and not keys.started():
        keys.start()
    guard.write_token(data)
    if config.is_android():
        outbox.clear()
    loop = asyncio.get_running_loop()
    hub.bind(loop)
    terminal.bind(loop)
    yield
    consent.withdraw_all()
    terminal.close_all()
    runtime.stop_logging()
    runtime.release(data)


def register(app: FastAPI) -> None:
    for path, prefix in ROUTERS:
        try:
            module = importlib.import_module(path)
        except ModuleNotFoundError as err:
            if err.name == path:
                continue
            raise
        app.include_router(module.router, prefix=prefix)


class Frontend(StaticFiles):
    async def get_response(self, path, scope):
        response = await super().get_response(path, scope)
        target = getattr(response, "path", None)
        if target and os.path.basename(str(target)) == "index.html":
            html = Path(target).read_text(encoding="utf-8")
            key = guard.page_token()
            if key is not None:
                meta = f'<meta name="formlingo-token" content="{key}">'
                html = html.replace("</head>", meta + "</head>", 1) if "</head>" in html else meta + html
            return HTMLResponse(html, headers={"Cache-Control": "no-store"})
        return response


async def data_file_refusal(_, err: DataFileError) -> JSONResponse:
    return JSONResponse({"detail": str(err)}, status_code=503)


def create_app() -> FastAPI:
    open_docs = os.environ.get("FORMLINGO_API_DOCS") == "1"
    app = FastAPI(
        title=config.APP_NAME,
        version=config.VERSION,
        lifespan=lifespan,
        docs_url="/docs" if open_docs else None,
        redoc_url=None,
        openapi_url="/openapi.json" if open_docs else None,
    )
    app.add_middleware(importlib.import_module("app.services.agent_feed").AgentFeed)
    app.add_middleware(CORSMiddleware, allow_origins=config.cors_origins(), allow_methods=["*"], allow_headers=["*"])
    app.add_middleware(guard.Guard, origins=config.allowed_origins())
    app.add_exception_handler(DataFileError, data_file_refusal)
    register(app)
    dist = config.dist_dir()
    if dist is not None:
        app.mount("/", Frontend(directory=str(dist), html=True), name="frontend")
    return app


app = create_app()
