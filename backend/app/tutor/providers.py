import atexit
import json
import os
import threading
import urllib.error
import urllib.request

from app.models import runtimes, store
from app.models.catalog import get

OLLAMA = os.environ.get("FORMLINGO_OLLAMA", "http://127.0.0.1:11434")
LOCAL_ID = "gemma-4-e2b"
VISION_ID = "gemma-4-e2b-vision"
CONTEXT = 4096


class TutorError(RuntimeError):
    pass


class Local:
    name = "local"

    def __init__(self) -> None:
        self._llm = None
        self._sees = False
        self._lock = threading.Lock()

    def ready(self) -> str:
        m = get(LOCAL_ID)
        if m is None or not store.installed(m):
            return "The Gemma 4 E2B tutor is not installed. Download it from Models."
        return runtimes.sentence(m.runtime)

    def can_see(self) -> bool:
        v = get(VISION_ID)
        return v is not None and store.installed(v)

    def _model(self):
        sees = self.can_see()
        if self._llm is None or self._sees != sees:
            from llama_cpp import Llama
            m = get(LOCAL_ID)
            path = store.file_path(m, m.pin["files"][0]["path"])
            handler = None
            if sees:
                from llama_cpp.llama_chat_format import Gemma4ChatHandler
                v = get(VISION_ID)
                handler = Gemma4ChatHandler(clip_model_path=str(store.file_path(v, v.pin["files"][0]["path"])), verbose=False)
            self._llm = None
            self._llm = Llama(model_path=str(path), chat_handler=handler, n_ctx=CONTEXT, n_threads=max(1, min(8, (os.cpu_count() or 2))), verbose=False)
            self._sees = sees
        return self._llm

    def look(self, image_uri: str, prompt: str, max_tokens: int = 600, on_token=None) -> str:
        why = self.ready()
        if why:
            raise TutorError(why)
        if not self.can_see():
            raise TutorError("Reading images needs the Gemma 4 E2B image reader. Download it from Models, or start Ollama with a model that sees images.")
        out = []
        with self._lock:
            for part in self._model().create_chat_completion(
                messages=[{"role": "user", "content": [{"type": "image_url", "image_url": {"url": image_uri}}, {"type": "text", "text": prompt}]}],
                max_tokens=max_tokens, temperature=0, stream=True,
            ):
                delta = part["choices"][0].get("delta", {}).get("content") or ""
                if delta:
                    out.append(delta)
                    if on_token:
                        on_token(delta)
        return "".join(out).strip()

    def label(self) -> str:
        return "Gemma 4 E2B on this computer"

    def chat(self, messages: list[dict], on_token=None, max_tokens: int = 220, temperature: float = 0.7) -> str:
        why = self.ready()
        if why:
            raise TutorError(why)
        with self._lock:
            llm = self._model()
            out = []
            for part in llm.create_chat_completion(messages=messages, max_tokens=max_tokens, temperature=temperature, stream=True):
                delta = part["choices"][0].get("delta", {}).get("content") or ""
                if delta:
                    out.append(delta)
                    if on_token:
                        on_token(delta)
            return "".join(out).strip()

    def unload(self) -> None:
        with self._lock:
            llm, self._llm = self._llm, None
        if llm is not None:
            try:
                llm.close()
            except Exception:
                pass


class Ollama:
    name = "ollama"

    def __init__(self, model: str = "") -> None:
        self.model = model

    @staticmethod
    def models() -> list[str]:
        try:
            with urllib.request.urlopen(f"{OLLAMA}/api/tags", timeout=1.5) as r:
                return [m["name"] for m in json.loads(r.read().decode()).get("models", [])]
        except (OSError, ValueError, urllib.error.URLError):
            return []

    def pick(self) -> str:
        names = self.models()
        if self.model and self.model in names:
            return self.model
        for want in ("gemma4", "gemma3", "gemma"):
            for n in names:
                if n.startswith(want):
                    return n
        return names[0] if names else ""

    def ready(self) -> str:
        if not self.models():
            return f"Ollama is not answering at {OLLAMA}. Start Ollama, or use the tutor on this computer."
        return "" if self.pick() else "Ollama has no model. Run: ollama pull gemma4:e2b"

    def label(self) -> str:
        return f"{self.pick()} in Ollama"

    def chat(self, messages: list[dict], on_token=None, max_tokens: int = 220, temperature: float = 0.7) -> str:
        why = self.ready()
        if why:
            raise TutorError(why)
        body = json.dumps({"model": self.pick(), "messages": messages, "stream": True, "options": {"num_predict": max_tokens, "temperature": temperature}}).encode()
        req = urllib.request.Request(f"{OLLAMA}/api/chat", data=body, headers={"Content-Type": "application/json"})
        out = []
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                for line in r:
                    if not line.strip():
                        continue
                    msg = json.loads(line.decode())
                    delta = msg.get("message", {}).get("content", "")
                    if delta:
                        out.append(delta)
                        if on_token:
                            on_token(delta)
                    if msg.get("done"):
                        break
        except (OSError, urllib.error.URLError) as err:
            raise TutorError(f"Ollama stopped answering: {err}") from None
        return "".join(out).strip()

    def look(self, image_uri: str, prompt: str, max_tokens: int = 600, on_token=None) -> str:
        why = self.ready()
        if why:
            raise TutorError(why)
        data = image_uri.partition("base64,")[2]
        msg = {"role": "user", "content": prompt, "images": [data]}
        body = json.dumps({"model": self.pick(), "messages": [msg], "stream": False, "options": {"num_predict": max_tokens, "temperature": 0}}).encode()
        req = urllib.request.Request(f"{OLLAMA}/api/chat", data=body, headers={"Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                text = json.loads(r.read().decode()).get("message", {}).get("content", "").strip()
        except (OSError, ValueError, urllib.error.URLError) as err:
            raise TutorError(f"Ollama could not read the image: {err}") from None
        if on_token and text:
            on_token(text + "\n")
        return text


_local = Local()
atexit.register(_local.unload)


def reader():
    if _local.can_see() and not _local.ready():
        return _local
    o = Ollama()
    return o if not o.ready() else _local


def provider(choice: str = "auto"):
    if choice.startswith("ollama"):
        return Ollama(choice.partition(":")[2])
    if choice == "local":
        return _local
    if not _local.ready():
        return _local
    o = Ollama()
    return o if not o.ready() else _local


def status() -> dict:
    o = Ollama()
    return {
        "local": {"ready": not _local.ready(), "note": _local.ready()},
        "ollama": {"ready": not o.ready(), "note": o.ready(), "models": o.models(), "url": OLLAMA},
    }
