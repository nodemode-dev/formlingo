import importlib
import logging
import os
import socket
import threading
import time
from pathlib import Path

START_LIMIT = 90.0
_HELD: dict = {}


def _free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:
        probe.bind(("127.0.0.1", 0))
        return probe.getsockname()[1]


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


def start(home: str, secret_key=None) -> str:
    """secret_key: the data key FormSecretKey.load unwrapped with the Android Keystore. It stays in
    this process; it is never put in os.environ or handed to another program."""
    if _HELD.get("address"):
        return _HELD["address"]
    if secret_key is None:
        raise RuntimeError("the app gave the engine no data key from the Android Keystore, so saved keys cannot be opened")
    port = _free_port()
    data = _environment(home, port)

    import uvicorn

    log = logging.getLogger("formlingo")
    from app.core import guard, keys

    keys.start(android_key=bytes(secret_key))
    from app.main import app

    server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=port, loop="asyncio", http="h11", ws="wsproto",
                                           lifespan="on", log_level="info", access_log=False))
    failure: list[BaseException] = []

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
            raise RuntimeError(f"the engine stopped before it served: {failure[0] if failure else 'no reason given'}")
        if time.monotonic() > deadline:
            raise RuntimeError(f"the engine did not start within {int(START_LIMIT)} seconds")
        time.sleep(0.05)
    log.info("android engine serving on 127.0.0.1:%s with data in %s", port, data)
    _HELD.update(server=server, thread=thread, address=f"http://127.0.0.1:{port}\n{guard.TOKEN}")
    return _HELD["address"]


def alive() -> bool:
    thread = _HELD.get("thread")
    server = _HELD.get("server")
    return bool(thread and thread.is_alive() and server and not server.should_exit)


def stop() -> None:
    server = _HELD.get("server")
    if server is not None:
        server.should_exit = True
