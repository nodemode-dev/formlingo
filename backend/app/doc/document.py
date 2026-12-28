import copy
import json
import logging
import os
import threading
import time
from contextlib import contextmanager
from pathlib import Path

from app.core import config
from app.doc import events

FILE_NAME = "formlingo.json"
HISTORY_NAME = "undo.json"
GATE_NAME = "document.lock"
GATE_WAIT = 10.0
FORMAT = "formlingo-doc"
VERSION = 1
HISTORY = 200
HISTORY_SIZE = 4_000_000
COLLECTIONS = ("phrasebook", "history", "decks", "words", "courses", "progress", "lessons", "settings")
RECORDED = ("history", "progress", "words")


def empty() -> dict:
    return {name: ({} if name in ("progress", "settings") else []) for name in COLLECTIONS}


def _number(value) -> int:
    return value if isinstance(value, int) else 0


def _way_back(now, before):
    if not isinstance(now, list):
        return before
    short = min(len(now), len(before))
    at = next((i for i in range(short) if now[i] != before[i]), short)
    tail = next((i for i in range(short - at) if now[-1 - i] != before[-1 - i]), short - at)
    return [at, len(now) - at - tail, before[at:len(before) - tail]]


def _go_back(now, held) -> tuple:
    if not isinstance(now, list):
        return held, now
    at, drop, rows = held
    return now[:at] + rows + now[at + drop:], [at, len(rows), now[at:at + drop]]


def _steps(rows) -> list[tuple[str, dict]]:
    blank = {name: value for name, value in empty().items() if name not in RECORDED}

    def fits(name: str, held) -> bool:
        if isinstance(blank.get(name), list):
            return isinstance(held, list) and [type(x) for x in held] == [int, int, list]
        return name in blank and isinstance(held, dict)
    return [
        (s[0], s[1]) for s in (rows if isinstance(rows, list) else [])
        if isinstance(s, list) and len(s) == 2 and isinstance(s[1], dict) and all(fits(name, held) for name, held in s[1].items())
    ]


def _hold(gate) -> bool:
    try:
        if os.name == "nt":
            import msvcrt

            gate.seek(0)
            msvcrt.locking(gate.fileno(), msvcrt.LK_NBLCK, 1)
        else:
            import fcntl

            fcntl.flock(gate, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except (BlockingIOError, PermissionError):
        return False
    except OSError:
        return True
    return True


def _let_go(gate) -> None:
    if os.name == "nt":
        import msvcrt

        gate.seek(0)
        try:
            msvcrt.locking(gate.fileno(), msvcrt.LK_UNLCK, 1)
        except OSError:
            return


class DataFileError(RuntimeError):
    pass


class Document:
    def __init__(self, path: Path) -> None:
        self.path = path
        self.lock = threading.RLock()
        self.data: dict = empty()
        self.revision = 0
        self.next_id = 1
        self.undo_stack: list[tuple[str, dict]] = []
        self.redo_stack: list[tuple[str, dict]] = []
        self.stepped = 1
        self.mark: tuple[int, int] | None = None
        self.busy = False
        self.load()

    def _stamp(self, path: Path) -> tuple[int, int] | None:
        try:
            found = path.stat()
        except OSError:
            return None
        return found.st_mtime_ns, found.st_size

    def follow(self) -> None:
        if self.busy or not self.lock.acquire(blocking=False):
            return
        try:
            if self._stamp(self.path) not in (None, self.mark):
                self.load()
                events.publish({"type": "doc", "revision": self.revision})
        finally:
            self.lock.release()

    @contextmanager
    def _writing(self):
        with self.lock:
            if self.busy:
                yield
                return
            self.path.parent.mkdir(parents=True, exist_ok=True)
            with self.path.with_name(GATE_NAME).open("a+b") as gate:
                until = time.monotonic() + GATE_WAIT
                while not _hold(gate):
                    if time.monotonic() > until:
                        raise DataFileError("Another FormLingo is writing the data file and does not finish, so nothing was changed. Close it, then try again.")
                    time.sleep(0.01)
                self.follow()
                self.busy = True
                try:
                    yield
                finally:
                    self.busy = False
                    _let_go(gate)

    def load(self) -> None:
        mark = self._stamp(self.path)
        try:
            raw = self.path.read_bytes()
        except FileNotFoundError:
            return
        except OSError as err:
            raise DataFileError(f"FormLingo could not read its data file {self.path} ({err.strerror or err}), so nothing was changed. Close any other program that holds the file, or make it readable, then try again.") from None
        try:
            data = json.loads(raw)
        except ValueError:
            data = {}
        if not isinstance(data, dict) or data.get("format") != FORMAT:
            data = {}
        if _number(data.get("version")) > VERSION:
            raise DataFileError(f"The data file {self.path} was written by a newer FormLingo, so this one left it as it is. Install the newest FormLingo to open it.")
        blank, stored = empty(), data.get("data")
        rows = stored if isinstance(stored, dict) else {}
        good = {name: rows[name] for name in blank if isinstance(rows.get(name), type(blank[name]))}
        damaged = stored is not rows or any(name in rows and name not in good for name in blank)
        if self.mark is not None and (damaged or _number(data.get("revision")) < self.revision):
            self._set_aside(self.path)
            self._changed(True)
            return
        self.data = {**blank, **good}
        self.revision = _number(data.get("revision"))
        self.next_id = max(_number(data.get("next")), self.next_id)
        if damaged:
            self._set_aside(self.history_path(), self.path)
            self._changed(True)
            return
        self.mark = mark
        self.undo_stack.clear()
        self.redo_stack.clear()
        self.stepped = _number(data.get("undo")) or self.revision + 1
        if self.stepped > self.revision:
            return
        try:
            steps = json.loads(self.history_path().read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return
        if isinstance(steps, dict) and steps.get("revision") == self.stepped:
            self.undo_stack.extend(_steps(steps.get("undo")))
            self.redo_stack.extend(_steps(steps.get("redo")))

    def history_path(self) -> Path:
        return self.path.with_name(HISTORY_NAME)

    def _set_aside(self, *paths: Path) -> None:
        stamp = time.strftime("%Y%m%d-%H%M%S")
        for path in paths:
            target, n = path.with_name(f"{path.stem}.broken-{stamp}.json"), 1
            while target.exists():
                n += 1
                target = path.with_name(f"{path.stem}.broken-{stamp}-{n}.json")
            try:
                os.replace(path, target)
            except FileNotFoundError:
                continue
            except OSError as err:
                raise DataFileError(f"FormLingo could not use its data file {self.path} and could not move it aside ({err.strerror or err}), so nothing was changed.") from None
        logging.getLogger("formlingo").warning("%s", self.notice())

    def notice(self) -> str:
        kept = sorted(self.path.parent.glob(f"{self.path.stem}.broken-*.json"))
        if not kept:
            return ""
        return f"FormLingo found a data file it could not use and kept it as {kept[-1].name} in {self.path.parent}. Words, lessons or phrases missing here may still be in that file."

    def _write(self, path: Path, body: dict) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        part = path.with_name(path.name + f".part-{os.getpid()}")
        with part.open("w", encoding="utf-8") as out:
            out.write(json.dumps(body, indent=2 if path == self.path else None, ensure_ascii=False) + "\n")
            if path == self.path:
                out.flush()
                os.fsync(out.fileno())
        mark = self._stamp(part)
        if path == self.path and self._stamp(path) not in (None, self.mark):
            part.unlink()
            raise DataFileError("Another FormLingo wrote the data file at the same moment, so this change was not kept. Try it again.")
        until = time.monotonic() + 1
        while True:
            try:
                os.replace(part, path)
                break
            except PermissionError:
                if os.name != "nt" or time.monotonic() > until:
                    raise
                time.sleep(0.02)
        if path == self.path:
            self.mark = mark

    def save(self) -> None:
        self._write(self.path, {"format": FORMAT, "version": VERSION, "revision": self.revision, "undo": self.stepped, "next": self.next_id, "data": self.data})
        if self.stepped == self.revision:
            self._write(self.history_path(), {"revision": self.stepped, "undo": self.undo_stack, "redo": self.redo_stack})

    def snapshot(self) -> dict:
        with self.lock:
            notice = self.notice()
            return {"data": copy.deepcopy(self.data), "revision": self.revision, **({"notice": notice} if notice else {})}

    def new_id(self, prefix: str = "n") -> str:
        with self.lock:
            self.follow()
            value = f"{prefix}{self.next_id}"
            self.next_id += 1
            return value

    def _changed(self, step: bool = False) -> None:
        self.revision += 1
        if step:
            self.stepped = self.revision
        self.save()
        events.publish({"type": "doc", "revision": self.revision})

    def _trim(self) -> None:
        del self.undo_stack[:-HISTORY]
        room = HISTORY_SIZE
        for i in range(len(self.undo_stack) - 1, 0, -1):
            room -= len(json.dumps(self.undo_stack[i][1], ensure_ascii=False))
            if room < 0:
                del self.undo_stack[:i]
                return

    def change(self, label: str, work):
        with self._writing():
            before = copy.deepcopy(self.data)
            try:
                result = work(self)
            except BaseException:
                self.data = before
                raise
            changed = [name for name in before if self.data[name] != before[name]]
            if changed:
                self.undo_stack.append((label, {name: _way_back(self.data[name], before[name]) for name in changed if name not in RECORDED}))
                self.redo_stack.clear()
                self._trim()
                self._changed(True)
            return result

    def record(self, collection: str, row: dict, keep: int = 0, replaces=None) -> dict:
        with self._writing():
            rows = self.data[collection]
            if replaces is not None:
                rows[:] = [r for r in rows if not replaces(r)]
            rows.insert(0, row)
            if keep and len(rows) > keep:
                del rows[keep:]
            self._changed()
            return row

    def put(self, collection: str, change) -> object:
        with self._writing():
            before = json.dumps(self.data[collection])
            result = change(self.data[collection])
            if json.dumps(self.data[collection]) != before:
                self._changed()
            return result

    def drop(self, collection: str, keep) -> int:
        with self._writing():
            before = len(self.data[collection])
            self.data[collection] = [r for r in self.data[collection] if keep(r)]
            gone = before - len(self.data[collection])
            if gone:
                self._changed()
            return gone

    def history(self) -> dict:
        with self.lock:
            return {"undo": [s[0] for s in reversed(self.undo_stack)], "redo": [s[0] for s in reversed(self.redo_stack)]}

    def _step(self, source: list, target: list, steps: int) -> dict:
        labels: list[str] = []
        with self._writing():
            for _ in range(max(1, steps)):
                if not source:
                    break
                label, held = source.pop()
                back = {name: _go_back(self.data[name], value) for name, value in held.items()}
                self.data.update({name: value for name, (value, _) in back.items()})
                target.append((label, {name: value for name, (_, value) in back.items()}))
                labels.append(label)
            if labels:
                self._changed(True)
            return {"revision": self.revision, "labels": labels, "label": labels[-1] if labels else ""}

    def undo(self, steps: int = 1) -> dict:
        return self._step(self.undo_stack, self.redo_stack, steps)

    def redo(self, steps: int = 1) -> dict:
        return self._step(self.redo_stack, self.undo_stack, steps)


_doc: dict = {"value": None}
_doc_lock = threading.Lock()


def document() -> Document:
    with _doc_lock:
        if _doc["value"] is None:
            _doc["value"] = Document(config.data_dir() / FILE_NAME)
        doc = _doc["value"]
    doc.follow()
    return doc
