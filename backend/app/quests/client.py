import json
import time
import urllib.error
import urllib.request

from app.quests import relay, state

BATCH = 200


class SendError(RuntimeError):
    pass


def _post(path: str, key: str, body: dict) -> dict:
    url = relay.server_url(relay.cached_index()).rstrip("/") + path
    req = urllib.request.Request(url, data=json.dumps(body).encode(), method="POST", headers={"Content-Type": "application/json", "X-Quest-Key": key, "User-Agent": "FormLingo"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.loads(r.read(1024 * 1024))
    except urllib.error.HTTPError as err:
        try:
            msg = json.loads(err.read(65536)).get("error") or err.reason
        except ValueError:
            msg = err.reason
        raise SendError(f"formai.quest said: {msg}") from None
    except (OSError, urllib.error.URLError, ValueError) as err:
        raise SendError(f"formai.quest could not be reached: {getattr(err, 'reason', err)}.") from None


def send() -> dict:
    d = state.load()
    if not d["on"]:
        raise SendError("Quests is off.")
    if not d["outbox"]:
        return {"sent": 0, "skipped": 0, "points": d["points"], "said": "Nothing is waiting to be sent."}
    sent = skipped = 0
    finished: list[str] = []
    points = d["points"]
    answers = d["answers"]
    gone: set[str] = set()
    error = ""
    for i in range(0, len(d["outbox"]), BATCH):
        chunk = d["outbox"][i:i + BATCH]
        try:
            out = _post("/api/answers", d["key"], {"name": d["name"], "answers": [{k: v for k, v in a.items() if k != "at"} for a in chunk]})
        except SendError as err:
            error = str(err)
            break
        sent += out.get("accepted", 0)
        skipped += len(out.get("skipped", []))
        finished += out.get("finished", [])
        points, answers = out.get("points", points), out.get("answers", answers)
        gone.update(f"{a['item']}:{a['kind']}" for a in chunk)

    def fn(s: dict) -> None:
        s["outbox"] = [a for a in s["outbox"] if f"{a['item']}:{a['kind']}" not in gone]
        s["points"], s["answers"] = points, answers
        s["sent"] += sent
        s["lastSend"] = int(time.time()) if gone else s["lastSend"]
        s["lastError"] = error
    state.change(fn)
    if error and not gone:
        raise SendError(error)
    said = f"Sent {sent} answer{'s' if sent != 1 else ''} to formai.quest."
    if finished:
        said += f" {len(finished)} sentence{'s were' if len(finished) != 1 else ' was'} finished with your help."
    if error:
        said += f" The rest wait: {error}"
    return {"sent": sent, "skipped": skipped, "finished": len(finished), "points": points, "said": said}


def report(item: str, reason: str) -> dict:
    d = state.load()
    if not d["key"]:
        raise SendError("Join Quests first.")
    return _post("/api/reports", d["key"], {"item": item, "reason": reason})
