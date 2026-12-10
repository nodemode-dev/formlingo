import copy
import json
import os
import threading
from pathlib import Path

from app.core import config
from app.doc import events

FILE_NAME = "formlingo.json"
HISTORY_NAME = "undo.json"
FORMAT = "formlingo-doc"
HISTORY = 200
COLLECTIONS = ("phrasebook", "history", "decks", "words", "courses", "progress", "lessons", "settings")
RECORDED = ("history", "progress", "words")


def empty() -> dict:
    return {name: ({} if name in ("progress", "settings") else []) for name in COLLECTIONS}


class Document:
    def __init__(self, path: Path) -> None:
        self.path = path
        self.lock = threading.RLock()
        self.data: dict = empty()
        self.revision = 0
        self.next_id = 1
        self.undo_stack: list[tuple[str, dict, dict]] = []
        self.redo_stack: list[tuple[str, dict, dict]] = []
        self.load()

    def load(self) -> None:
        try:
            data = json.loads(self.path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return
        if not isinstance(data, dict) or data.get("format") != FORMAT:
            return
        stored = data.get("data")
        if isinstance(stored, dict):
            for name, blank in empty().items():
                value = stored.get(name)
                if isinstance(value, type(blank)):
                    self.data[name] = value
        self.revision = int(data.get("revision") or 0)
        self.next_id = max(int(data.get("next") or 1), 1)
        try:
            steps = json.loads(self.history_path().read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return
        if isinstance(steps, dict) and steps.get("revision") == self.revision:
            self.undo_stack = [tuple(s) for s in steps.get("undo", []) if isinstance(s, list) and len(s) == 3]
            self.redo_stack = [tuple(s) for s in steps.get("redo", []) if isinstance(s, list) and len(s) == 3]

    def history_path(self) -> Path:
        return self.path.with_name(HISTORY_NAME)

    def _write(self, path: Path, body: dict) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        part = path.with_name(path.name + f".part-{os.getpid()}")
        part.write_text(json.dumps(body, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        os.replace(part, path)

    def save(self) -> None:
        self._write(self.path, {"format": FORMAT, "version": 1, "revision": self.revision, "next": self.next_id, "data": self.data})
        self._write(self.history_path(), {"revision": self.revision, "undo": self.undo_stack, "redo": self.redo_stack})

    def snapshot(self) -> dict:
        with self.lock:
            return {"data": copy.deepcopy(self.data), "revision": self.revision}

    def new_id(self, prefix: str = "n") -> str:
        value = f"{prefix}{self.next_id}"
        self.next_id += 1
        return value

    def _changed(self) -> None:
        self.revision += 1
        self.save()
        events.publish({"type": "doc", "revision": self.revision})

    def change(self, label: str, work):
        with self.lock:
            before = copy.deepcopy(self.data)
            try:
                result = work(self)
            except BaseException:
                self.data = before
                raise
            if self.data != before:
                self.undo_stack.append((label, before, copy.deepcopy(self.data)))
                del self.undo_stack[:-HISTORY]
                self.redo_stack.clear()
                self._changed()
            return result

    def record(self, collection: str, row: dict, keep: int = 0, replaces=None) -> dict:
        with self.lock:
            rows = self.data[collection]
            if replaces is not None:
                rows[:] = [r for r in rows if not replaces(r)]
            rows.insert(0, row)
            if keep and len(rows) > keep:
                del rows[keep:]
            self._changed()
            return row

    def put(self, collection: str, change) -> object:
        with self.lock:
            result = change(self.data[collection])
            self._changed()
            return result

    def drop(self, collection: str, keep) -> int:
        with self.lock:
            before = len(self.data[collection])
            self.data[collection] = [r for r in self.data[collection] if keep(r)]
            gone = before - len(self.data[collection])
            if gone:
                self._changed()
            return gone

    def history(self) -> dict:
        with self.lock:
            return {"undo": [s[0] for s in reversed(self.undo_stack)], "redo": [s[0] for s in reversed(self.redo_stack)]}

    def _step(self, source: list, target: list, index: int, steps: int) -> dict:
        labels: list[str] = []
        with self.lock:
            for _ in range(max(1, steps)):
                if not source:
                    break
                step = source.pop()
                restored = copy.deepcopy(step[index])
                for name in RECORDED:
                    restored[name] = self.data[name]
                self.data = restored
                target.append(step)
                labels.append(step[0])
            if labels:
                self._changed()
            return {"revision": self.revision, "labels": labels, "label": labels[-1] if labels else ""}

    def undo(self, steps: int = 1) -> dict:
        return self._step(self.undo_stack, self.redo_stack, 1, steps)

    def redo(self, steps: int = 1) -> dict:
        return self._step(self.redo_stack, self.undo_stack, 2, steps)


_doc: dict = {"value": None}
_doc_lock = threading.Lock()


def document() -> Document:
    with _doc_lock:
        if _doc["value"] is None:
            _doc["value"] = Document(config.data_dir() / FILE_NAME)
        return _doc["value"]
