import hashlib
import os
import threading
import time
import urllib.error
import urllib.request

from app.doc import events
from app.models import store
from app.models.catalog import Model

CHUNK = 1 << 20
TIMEOUT = 60
PROGRESS_EVERY = 0.25


class Job:
    def __init__(self, model: Model) -> None:
        self.model = model
        self.total = model.size
        self.done = 0
        self.state = "queued"
        self.message = ""
        self.cancel = threading.Event()
        self.thread: threading.Thread | None = None
        self.last = 0.0
        self.started = time.time()

    def entry(self) -> dict:
        return {"id": self.model.id, "state": self.state, "done": self.done, "total": self.total, "message": self.message}

    def tell(self, force: bool = False) -> None:
        now = time.monotonic()
        if force or now - self.last >= PROGRESS_EVERY:
            self.last = now
            events.publish({"type": "model", **self.entry()})


_jobs: dict[str, Job] = {}
_lock = threading.Lock()


def jobs() -> list[dict]:
    with _lock:
        return [j.entry() for j in _jobs.values()]


def job(model_id: str) -> Job | None:
    with _lock:
        return _jobs.get(model_id)


def _fetch(job: Job, f: dict) -> None:
    final = store.file_path(job.model, f["path"])
    if final.is_file() and final.stat().st_size == f["size"]:
        job.done += f["size"]
        return
    part = store.partial_path(job.model, f["path"])
    part.parent.mkdir(parents=True, exist_ok=True)
    have = part.stat().st_size if part.is_file() else 0
    if have > f["size"]:
        part.unlink()
        have = 0
    digest = hashlib.sha256()
    if have:
        with part.open("rb") as handle:
            for chunk in iter(lambda: handle.read(CHUNK), b""):
                digest.update(chunk)
    job.done += have
    if have < f["size"]:
        req = urllib.request.Request(job.model.file_url(f["path"]), headers={"User-Agent": "FormLingo", **({"Range": f"bytes={have}-"} if have else {})})
        with urllib.request.urlopen(req, timeout=TIMEOUT) as res:
            if have and res.status != 206:
                job.done -= have
                have = 0
                digest = hashlib.sha256()
            with part.open("ab" if have else "wb") as out:
                while True:
                    if job.cancel.is_set():
                        raise InterruptedError
                    chunk = res.read(CHUNK)
                    if not chunk:
                        break
                    out.write(chunk)
                    digest.update(chunk)
                    job.done += len(chunk)
                    job.tell()
    if part.stat().st_size != f["size"]:
        raise OSError(f"{f['path']} arrived with {part.stat().st_size} bytes, not {f['size']}; press Download again to fetch the rest")
    if digest.hexdigest() != f["sha256"]:
        part.unlink()
        raise OSError(f"{f['path']} does not match its pinned SHA-256, so it was deleted and nothing was installed")
    os.replace(part, final)


def _run(job: Job) -> None:
    job.state = "downloading"
    job.tell(True)
    try:
        for f in job.model.pin["files"]:
            _fetch(job, f)
        job.state = "installed"
        job.message = f"{job.model.title} is installed and checked."
    except InterruptedError:
        job.state = "cancelled"
        job.message = "Stopped. What arrived is kept, so Download goes on from there."
    except (OSError, urllib.error.URLError) as err:
        job.state = "failed"
        job.message = str(getattr(err, "reason", None) or err)
    job.tell(True)


def start(model: Model) -> Job:
    with _lock:
        current = _jobs.get(model.id)
        if current and current.state in ("queued", "downloading"):
            return current
        need = model.size - store.on_disk(model)
        if need > store.free_space():
            raise OSError(f"{model.title} needs {need // 1_000_000} MB more than this disk has free.")
        j = Job(model)
        _jobs[model.id] = j
        j.thread = threading.Thread(target=_run, args=(j,), name=f"download-{model.id}", daemon=True)
        j.thread.start()
        return j


def cancel(model_id: str) -> bool:
    j = job(model_id)
    if not j or j.state not in ("queued", "downloading"):
        return False
    j.cancel.set()
    return True
