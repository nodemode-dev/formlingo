import atexit
import base64
import json
import os
import re
import threading
import urllib.error
import urllib.request
from dataclasses import dataclass
from pathlib import Path

from app import __version__
from app.core import config
from app.models import runtimes, store
from app.models.catalog import get

OLLAMA_DEFAULT = os.environ.get("FORMLINGO_OLLAMA", "http://127.0.0.1:11434").rstrip("/")
LOCAL_ID = "gemma-4-e2b"
VISION_ID = "gemma-4-e2b-vision"
CONTEXT = 4096
AGENT = f"FormLingo/{__version__}"
ANTHROPIC_VERSION = "2023-06-01"
PLAIN_ID = re.compile(r"^[A-Za-z0-9-]{1,48}$")
LOOPBACK = re.compile(r"^http://(127\.0\.0\.1|localhost|\[::1\])(:|/|$)")
OPENCODE_OPENAI = "https://opencode.ai/inference/openai/v1"
OPENCODE_MESSAGES = "https://opencode.ai/inference/anthropic/v1/messages"
OPENCODE_MODELS = "https://opencode.ai/inference/v1/models"
KEYS_FILE = "provider-keys.sealed"
SEAL_FILE = "provider-keys.seal"
ANDROID_ALIAS = "formlingo-provider-keys"


class TutorError(RuntimeError):
    pass


@dataclass(frozen=True)
class Preset:
    id: str
    name: str
    base_url: str
    local: bool


PRESETS = (
    Preset("opencode-zen", "OpenCode", OPENCODE_OPENAI, False),
    Preset("opencode-go", "OpenCode Go", "https://opencode.ai/zen/go/v1", False),
    Preset("anthropic", "Anthropic", "https://api.anthropic.com/v1", False),
    Preset("openai", "OpenAI", "https://api.openai.com/v1", False),
    Preset("xai", "xAI", "https://api.x.ai/v1", False),
    Preset("google", "Google", "https://generativelanguage.googleapis.com/v1beta/openai", False),
    Preset("openrouter", "OpenRouter", "https://openrouter.ai/api/v1", False),
    Preset("ollama", "Ollama", "http://127.0.0.1:11434/v1", True),
    Preset("lmstudio", "LM Studio", "http://127.0.0.1:1234/v1", True),
)


def preset(pid: str) -> Preset | None:
    return next((p for p in PRESETS if p.id == pid), None)


def key_ref(pid: str) -> str:
    return f"provider:{pid}"


def _entry(p: Preset, base: str = "", model: str = "") -> dict:
    return {"id": p.id, "kind": "preset", "name": p.name, "base_url": base or p.base_url, "model": model, "key_ref": key_ref(p.id)}


def is_local(p: dict) -> bool:
    known = preset(str(p.get("id")))
    return p.get("kind") == "custom" or bool(known and known.local)


def allowed(base: str, local: bool) -> bool:
    return base.startswith("https://") or (local and base.startswith("http://"))


def _migrated(settings: dict) -> dict:
    tutor = str(settings.get("tutor") or "")
    model = tutor.partition(":")[2] if tutor.startswith("ollama:") else ""
    rows = [_entry(p, OLLAMA_DEFAULT + "/v1" if p.id == "ollama" else "", model if p.id == "ollama" else "") for p in PRESETS]
    return {"active": PRESETS[0].id, "list": rows}


def normalised(raw: object, settings: dict | None = None) -> dict:
    if not isinstance(raw, dict):
        return _migrated(settings or {})
    seen: list[str] = []
    out: list[dict] = []
    for p in raw.get("list") or []:
        if not isinstance(p, dict):
            continue
        pid = str(p.get("id") or "")
        known = preset(pid)
        if not PLAIN_ID.match(pid) or pid in seen or (p.get("kind") != "custom" and not known):
            continue
        seen.append(pid)
        row = {"id": pid, "kind": "custom", "name": str(p.get("name") or "").strip()[:80], "base_url": str(p.get("base_url") or "").strip().rstrip("/"),
               "model": str(p.get("model") or "").strip()[:200], "key_ref": key_ref(pid)}
        if known:
            row["kind"], row["name"] = "preset", known.name
            if not known.local or not row["base_url"]:
                row["base_url"] = known.base_url
        out.append(row)
    order = {p.id: i for i, p in enumerate(PRESETS)}
    out.extend(_entry(p) for p in PRESETS if p.id not in seen)
    out.sort(key=lambda e: (e["kind"] != "preset", order.get(e["id"], 0)))
    active = str(raw.get("active") or "")
    return {"active": active if any(e["id"] == active for e in out) else PRESETS[0].id, "list": out}


def check(data: dict) -> None:
    for p in data["list"]:
        if p["base_url"] and not allowed(p["base_url"], is_local(p)):
            raise TutorError(f"{p['name']}'s address must start with https:// (or http:// for a provider on your own network).")
        if p["kind"] == "custom" and not p["name"]:
            raise TutorError("A provider of your own needs a name.")


def find(data: dict, pid: str | None = None) -> dict | None:
    want = pid or data.get("active")
    return next((p for p in data["list"] if p["id"] == want), None)


def stored() -> dict:
    from app.doc.document import document

    settings = document().data.get("settings") or {}
    return normalised(settings.get("providers"), settings)


_keys_lock = threading.Lock()


def _write_private(path: Path, data: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_name(path.name + f".part-{os.getpid()}")
    with os.fdopen(os.open(part, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "wb") as fh:
        fh.write(data)
    os.replace(part, path)
    try:
        os.chmod(path, 0o600)
    except OSError:
        pass


def _android_cipher(iv: bytes | None):
    from java import jclass

    keys = jclass("java.security.KeyStore").getInstance("AndroidKeyStore")
    keys.load(None)
    if not keys.containsAlias(ANDROID_ALIAS):
        props = jclass("android.security.keystore.KeyProperties")
        spec = jclass("android.security.keystore.KeyGenParameterSpec$Builder")(ANDROID_ALIAS, props.PURPOSE_ENCRYPT | props.PURPOSE_DECRYPT)
        spec = spec.setBlockModes([props.BLOCK_MODE_GCM]).setEncryptionPaddings([props.ENCRYPTION_PADDING_NONE]).build()
        maker = jclass("javax.crypto.KeyGenerator").getInstance(props.KEY_ALGORITHM_AES, "AndroidKeyStore")
        maker.init(spec)
        maker.generateKey()
    cipher_class = jclass("javax.crypto.Cipher")
    cipher = cipher_class.getInstance("AES/GCM/NoPadding")
    secret = keys.getKey(ANDROID_ALIAS, None)
    if iv is None:
        cipher.init(cipher_class.ENCRYPT_MODE, secret)
    else:
        cipher.init(cipher_class.DECRYPT_MODE, secret, jclass("javax.crypto.spec.GCMParameterSpec")(128, iv))
    return cipher


def _file_key() -> bytes:
    path = config.data_dir() / SEAL_FILE
    try:
        got = path.read_bytes()
        if len(got) == 32:
            return got
    except OSError:
        pass
    made = os.urandom(32)
    _write_private(path, made)
    return made


def _b64(data: bytes) -> str:
    return base64.b64encode(data).decode("ascii")


def _seal(plain: str) -> str:
    raw = plain.encode("utf-8")
    if config.is_android():
        cipher = _android_cipher(None)
        sealed = bytes(cipher.doFinal(raw))
        return f"k1:{_b64(bytes(cipher.getIV()))}:{_b64(sealed)}"
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM

    nonce = os.urandom(12)
    return f"f1:{_b64(nonce)}:{_b64(AESGCM(_file_key()).encrypt(nonce, raw, None))}"


def _unseal(token: str) -> str:
    try:
        kind, nonce, body = token.split(":", 2)
        iv, data = base64.b64decode(nonce), base64.b64decode(body)
        if kind == "k1" and config.is_android():
            return bytes(_android_cipher(iv).doFinal(data)).decode("utf-8")
        if kind == "f1":
            from cryptography.hazmat.primitives.ciphers.aead import AESGCM

            return AESGCM(_file_key()).decrypt(iv, data, None).decode("utf-8")
    except Exception:
        return ""
    return ""


def _sealed() -> dict:
    try:
        got = json.loads((config.data_dir() / KEYS_FILE).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return {k: v for k, v in got.items() if isinstance(k, str) and isinstance(v, str)} if isinstance(got, dict) else {}


def key_set(pid: str, value: str) -> None:
    if not PLAIN_ID.match(pid):
        raise TutorError(f"{pid!r} is not a provider.")
    value = value.strip()
    if value and (any(c.isspace() for c in value) or len(value) > 4096):
        raise TutorError("That does not look like an API key.")
    with _keys_lock:
        items = _sealed()
        if value:
            try:
                items[key_ref(pid)] = _seal(value)
            except Exception as err:
                raise TutorError(f"FormLingo could not seal the key: {err}") from None
        elif items.pop(key_ref(pid), None) is None:
            return
        _write_private(config.data_dir() / KEYS_FILE, json.dumps(items, sort_keys=True).encode("utf-8"))


def key_of(pid: str) -> str:
    with _keys_lock:
        token = _sealed().get(key_ref(pid))
    return _unseal(token) if token else ""


def key_views(data: dict) -> dict:
    with _keys_lock:
        held = _sealed()
    out = {}
    for p in data["list"]:
        key = _unseal(held[p["key_ref"]]) if p["key_ref"] in held else ""
        out[p["id"]] = {"present": bool(key), "last4": key[-4:] if len(key) >= 8 else ""}
    return out


def _endpoint(base: str, path: str) -> str:
    if base == OPENCODE_OPENAI:
        if path == "/models":
            return OPENCODE_MODELS
        if path == "/messages":
            return OPENCODE_MESSAGES
    return base + path


def request(p: dict, method: str, path: str, body: dict | None = None, timeout: float = 120) -> dict:
    base = p.get("base_url") or ""
    if not base or not allowed(base, is_local(p)):
        raise TutorError(f"{p['name']} has no usable address. Set it in Preferences, Providers.")
    key = key_of(p["id"])
    if key and not base.startswith("https://") and not LOOPBACK.match(base):
        raise TutorError(f"FormLingo sends {p['name']}'s key only over https or to this device. Change its address to https://.")
    headers = {"Content-Type": "application/json", "Accept": "application/json", "User-Agent": AGENT}
    if p["id"] == "anthropic" or path == "/messages":
        headers["anthropic-version"] = ANTHROPIC_VERSION
    if key:
        if p["id"] == "anthropic":
            headers["x-api-key"] = key
        else:
            headers["Authorization"] = f"Bearer {key}"
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(_endpoint(base, path), data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            text = r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode("utf-8", "replace")
        try:
            parsed = json.loads(raw)
            err = parsed.get("error") if isinstance(parsed, dict) else None
            message = err.get("message") if isinstance(err, dict) else err
        except ValueError:
            message = None
        raise TutorError(f"{p['name']} answered {exc.code}: {message or raw[:240]}") from None
    except (urllib.error.URLError, OSError) as exc:
        raise TutorError(f"{p['name']} could not be reached: {getattr(exc, 'reason', exc)}") from None
    try:
        return json.loads(text)
    except ValueError as exc:
        raise TutorError(f"{p['name']} answered with something that is not JSON ({exc}).") from None


_models: dict[str, list[dict]] = {}


def _says_anthropic(entry: dict) -> bool:
    api = entry.get("api")
    if entry.get("recommended_api") == "messages" or (isinstance(api, dict) and "messages" in api):
        return True
    return any("anthropic" in str(entry.get(k) or "").lower() for k in ("owned_by", "provider", "type", "format", "api_format"))


def models(p: dict) -> list[dict]:
    body = request(p, "GET", "/models", timeout=20)
    rows = body.get("data") or body.get("models") or []
    out = {}
    for m in rows if isinstance(rows, list) else []:
        if not isinstance(m, dict):
            continue
        mid = str(m.get("id") or m.get("name") or "").removeprefix("models/")
        if mid:
            out[mid] = {"id": mid, "messages": p["id"] == "anthropic" or _says_anthropic(m)}
    listed = sorted(out.values(), key=lambda m: m["id"])
    _models[p["base_url"]] = listed
    return listed


def wire(p: dict, model: str) -> str:
    if p["id"] == "anthropic":
        return "messages"
    if p["id"] != "opencode-zen":
        return "chat-completions"
    if model.startswith("gpt-"):
        return "responses"
    listed = _models.get(p["base_url"])
    if listed is None:
        try:
            listed = models(p)
        except TutorError:
            listed = []
    return "messages" if any(m["id"] == model and m["messages"] for m in listed) else "chat-completions"


def _text_of(parts) -> str:
    if isinstance(parts, str):
        return parts
    return "".join(str(c.get("text") or "") for c in parts or [] if isinstance(c, dict))


class Remote:
    name = "provider"

    def __init__(self, entry: dict) -> None:
        self.p = entry

    def ready(self) -> str:
        p = self.p
        if not p.get("base_url") or not allowed(p["base_url"], is_local(p)):
            return f"{p['name']} has no usable address. Set it in Preferences, Providers."
        if not p.get("model"):
            return f"Choose a model for {p['name']} in Preferences, Providers."
        if not is_local(p) and not key_of(p["id"]):
            return f"{p['name']} needs its API key. Add it in Preferences, Providers."
        return ""

    def label(self) -> str:
        return f"{self.p.get('model') or 'no model'} at {self.p['name']}"

    def _ask(self, system: str, turns: list[dict], max_tokens: int, temperature: float | None) -> str:
        why = self.ready()
        if why:
            raise TutorError(why)
        p, model = self.p, self.p["model"]
        way = wire(p, model)
        if way == "messages":
            body = {"model": model, "max_tokens": max_tokens, "messages": turns}
            if system:
                body["system"] = system
            if temperature is not None:
                body["temperature"] = temperature
            reply = request(p, "POST", "/messages", body)
            return _text_of([c for c in reply.get("content") or [] if isinstance(c, dict) and c.get("type") == "text"]).strip()
        if way == "responses":
            body = {"model": model, "input": turns, "max_output_tokens": max(max_tokens, 64)}
            if system:
                body["instructions"] = system
            reply = request(p, "POST", "/responses", body)
            parts = [c for o in reply.get("output") or [] if isinstance(o, dict) and o.get("type") == "message" for c in o.get("content") or []]
            return _text_of(parts).strip()
        msgs = ([{"role": "system", "content": system}] if system else []) + turns
        body = {"model": model, "messages": msgs, "max_tokens": max_tokens}
        if temperature is not None:
            body["temperature"] = temperature
        reply = request(p, "POST", "/chat/completions", body)
        message = ((reply.get("choices") or [{}])[0]).get("message") or {}
        return _text_of(message.get("content")).strip()

    def chat(self, messages: list[dict], on_token=None, max_tokens: int = 220, temperature: float = 0.7) -> str:
        system = "\n\n".join(m["content"] for m in messages if m.get("role") == "system")
        turns = [{"role": m["role"], "content": m["content"]} for m in messages if m.get("role") in ("user", "assistant")]
        text = self._ask(system, turns, max_tokens, temperature)
        if on_token and text:
            on_token(text)
        return text

    def look(self, image_uri: str, prompt: str, max_tokens: int = 600, on_token=None) -> str:
        kind, _, data = image_uri.partition(";base64,")
        way = wire(self.p, self.p.get("model") or "")
        if way == "messages":
            content = [{"type": "image", "source": {"type": "base64", "media_type": kind.removeprefix("data:"), "data": data}}, {"type": "text", "text": prompt}]
        elif way == "responses":
            content = [{"type": "input_image", "image_url": image_uri}, {"type": "input_text", "text": prompt}]
        else:
            content = [{"type": "image_url", "image_url": {"url": image_uri}}, {"type": "text", "text": prompt}]
        text = self._ask("", [{"role": "user", "content": content}], max_tokens, 0)
        if on_token and text:
            on_token(text + "\n")
        return text


def ollama_url() -> str:
    try:
        entry = find(stored(), "ollama") or {}
    except Exception:
        entry = {}
    base = str(entry.get("base_url") or OLLAMA_DEFAULT).rstrip("/")
    return base[:-3] if base.endswith("/v1") else base


class Local:
    name = "local"

    def __init__(self) -> None:
        self._llm = None
        self._sees = False
        self._lock = threading.Lock()

    def ready(self) -> str:
        if config.is_android():
            return "The tutor that runs on a computer is not available on Android. Choose a provider, or Ollama by its address, in Preferences, Providers."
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
        self.url = ollama_url()
        self.model = model or str((find(stored(), "ollama") or {}).get("model") or "")

    def models(self) -> list[str]:
        try:
            with urllib.request.urlopen(f"{self.url}/api/tags", timeout=1.5) as r:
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
            return f"Ollama is not answering at {self.url}. Start Ollama, change its address in Preferences, Providers, or use the tutor on this computer."
        return "" if self.pick() else "Ollama has no model. Run: ollama pull gemma4:e2b"

    def label(self) -> str:
        return f"{self.pick()} in Ollama"

    def chat(self, messages: list[dict], on_token=None, max_tokens: int = 220, temperature: float = 0.7) -> str:
        why = self.ready()
        if why:
            raise TutorError(why)
        body = json.dumps({"model": self.pick(), "messages": messages, "stream": True, "options": {"num_predict": max_tokens, "temperature": temperature}}).encode()
        req = urllib.request.Request(f"{self.url}/api/chat", data=body, headers={"Content-Type": "application/json"})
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
        req = urllib.request.Request(f"{self.url}/api/chat", data=body, headers={"Content-Type": "application/json"})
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


def chosen(pid: str = ""):
    data = stored()
    entry = find(data, pid or None)
    if entry is None:
        raise TutorError(f"There is no provider {pid}. Preferences, Providers lists them.")
    return Ollama(entry["model"]) if entry["id"] == "ollama" else Remote(entry)


def _first_ready(*makers):
    for make in makers:
        try:
            p = make()
        except TutorError:
            continue
        if not p.ready():
            return p
    return None


def reader():
    if _local.can_see() and not _local.ready():
        return _local
    return _first_ready(Ollama, chosen) or _local


def provider(choice: str = "auto"):
    if choice.startswith("ollama"):
        return Ollama(choice.partition(":")[2])
    if choice == "local":
        return _local
    if choice == "provider" or choice.startswith("provider:"):
        return chosen(choice.partition(":")[2])
    if not _local.ready():
        return _local
    return _first_ready(Ollama, chosen) or _local


def status() -> dict:
    o = Ollama()
    data = stored()
    active = find(data) or {}
    try:
        why = chosen().ready()
    except TutorError as err:
        why = str(err)
    return {
        "local": {"ready": not _local.ready(), "note": _local.ready()},
        "ollama": {"ready": not o.ready(), "note": o.ready(), "models": o.models(), "url": o.url},
        "provider": {"ready": not why, "note": why, "id": active.get("id", ""), "name": active.get("name", ""), "model": active.get("model", "")},
    }
