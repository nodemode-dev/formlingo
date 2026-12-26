import importlib
import logging
import os
import socket
import threading
import time
from pathlib import Path

START_LIMIT = 90.0
_HELD: dict = {}


def _free_port(port: int = 0) -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:
        if port:
            probe.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        probe.bind(("127.0.0.1", port))
        return probe.getsockname()[1]


def _steady_port(folder: Path) -> int:
    folder.mkdir(parents=True, exist_ok=True)
    kept = folder / "window-port.txt"
    try:
        port = int(kept.read_text(encoding="utf-8"))
        if 1024 <= port <= 65535:
            return _free_port(port)
    except (OSError, ValueError):
        pass
    port = _free_port()
    try:
        kept.write_text(str(port), encoding="utf-8")
    except OSError:
        pass
    return port


def _environment(home: str, port: int) -> Path:
    data = Path(home) / "FormLingo"
    data.mkdir(parents=True, exist_ok=True)
    os.environ["HOME"] = home
    os.environ["FORMLINGO_DATA_DIR"] = str(data)
    os.environ["FORMLINGO_PORT"] = str(port)
    os.environ["FORMLINGO_PLATFORM"] = "android"
    os.environ["FORMLINGO_DESKTOP"] = "1"
    os.environ["FORMLINGO_WINDOW_KEY_STDOUT"] = "1"
    dist = Path(importlib.import_module("formlingo_res").__file__).resolve().parent / "frontend_dist"
    if not (dist / "index.html").is_file():
        raise RuntimeError("the window's files are not in this build")
    os.environ["FORMLINGO_DIST"] = str(dist)
    return data


def _noting(app, failure: list[BaseException]):
    async def noted(scope, receive, send):
        try:
            await app(scope, receive, send)
        except BaseException as err:
            if scope["type"] == "lifespan":
                failure.append(err)
            raise

    return noted


def _reason(failure: list[BaseException], port: int) -> str:
    if not failure:
        return "no reason given"
    if isinstance(failure[0], SystemExit):
        return f"exit code {failure[0].code}, most likely because port {port} could not be opened"
    return f"{type(failure[0]).__name__}: {failure[0]}"


def start(home: str, secret_key=None) -> str:
    """secret_key: the data key FormSecretKey.load unwrapped with the Android Keystore. It stays in
    this process; it is never put in os.environ or handed to another program."""
    if alive():
        return _HELD["address"]
    if _HELD.get("thread"):
        _HELD["thread"].join(10)
    _HELD.clear()
    if secret_key is None:
        raise RuntimeError("the app gave the engine no data key from the Android Keystore, so saved keys cannot be opened")
    port = _steady_port(Path(home) / "FormLingo")
    data = _environment(home, port)

    import uvicorn

    log = logging.getLogger("formlingo")
    from app.core import guard, keys

    keys.start(android_key=bytes(secret_key))
    from app.main import app

    failure: list[BaseException] = []
    server = uvicorn.Server(uvicorn.Config(_noting(app, failure), host="127.0.0.1", port=port, loop="asyncio", http="h11", ws="wsproto",
                                           lifespan="on", log_level="warning", access_log=False, timeout_graceful_shutdown=3))

    def serve() -> None:
        try:
            server.run()
        except BaseException as err:
            failure.append(err)
            log.exception("the engine stopped on an error")

    thread = threading.Thread(target=serve, name="formlingo-engine", daemon=True)
    thread.start()
    deadline = time.monotonic() + START_LIMIT
    while not server.started:
        if failure or not thread.is_alive():
            thread.join(5)
            raise RuntimeError(f"the engine stopped before it served: {_reason(failure, port)}")
        if time.monotonic() > deadline:
            server.should_exit = True
            raise RuntimeError(f"the engine did not start within {int(START_LIMIT)} seconds")
        time.sleep(0.05)
    log.info("android engine serving on 127.0.0.1:%s with data in %s", port, data)
    _HELD.update(server=server, thread=thread, data=data, address=f"http://127.0.0.1:{port}\n{guard.TOKEN}")
    return _HELD["address"]


def window_script() -> str:
    if not _HELD.get("address"):
        return ""
    from app.services import window_store

    return window_store.script(_HELD["data"], _HELD["address"].split("\n", 1)[0])


def alive() -> bool:
    thread = _HELD.get("thread")
    server = _HELD.get("server")
    return bool(thread and thread.is_alive() and server and not server.should_exit)


def stop() -> None:
    server = _HELD.get("server")
    if server is not None:
        server.should_exit = True
    _HELD.pop("address", None)
