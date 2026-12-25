import re
import threading
import time

from app.learn import grade
from app.models.languages import LANGUAGES
from app.tutor import providers

MAX_TURNS = 24
LEVELS = {
    "new": "a complete beginner who knows about twenty words: use very short sentences, the present tense, and the most common words",
    "early": "a beginner with a few hundred words: short sentences, common words, present and simple past",
    "growing": "an intermediate learner: natural everyday sentences, but avoid rare words and idioms",
}
ASIDE = re.compile(r"\s*\([^)]*\)")
LINE = re.compile(r"^\s*(REPLY|CORRECTION|EXPLAIN|MEANING)\s*:\s*(.*)$", re.I)


def level_for(words: int) -> str:
    return "new" if words < 40 else "early" if words < 300 else "growing"


def system_prompt(scene: dict, lang: str, native: str, level: str) -> str:
    target, own = LANGUAGES[lang][0], LANGUAGES[native][0]
    return (
        f"You are {scene['role']} in a role play for someone learning {target}. Scene: {scene['setting']}. "
        f"The learner is {LEVELS[level]}. Stay in the scene and speak only {target} in REPLY, in one to three short sentences, "
        f"and end most replies with a question that keeps the conversation going.\n"
        f"Answer in exactly this form, each on its own line:\n"
        f"REPLY: your answer in {target}\n"
        f"MEANING: your answer in {own}\n"
        f"CORRECTION: the learner's own last message with only its mistakes fixed (keep their words and order; fix spelling, accents and grammar), or NONE if it had no mistakes or there was no message\n"
        f"EXPLAIN: one short sentence in {own} about the correction, or NONE\n"
        f"Be warm and encouraging. Never correct names, punctuation or capital letters."
    )


def is_fix(said: str, fixed: str) -> bool:
    a, b = grade.plain(said), grade.plain(fixed)
    if not b or a == b:
        return False
    if grade.unspaced(b):
        return min(grade.likeness(a, b), grade.likeness(b, a)) >= 0.6
    mine, theirs = grade.bare(said).split(), grade.bare(fixed).split()
    shared = sum(1 for w in mine if w in theirs)
    return shared / max(1, len(mine)) >= 0.6 and shared / max(1, len(theirs)) >= 0.6


def parse(text: str) -> dict:
    out = {"reply": "", "meaning": "", "correction": "", "explain": ""}
    current = ""
    for raw in text.splitlines():
        m = LINE.match(raw)
        if m:
            current = m.group(1).lower()
            out[current] = m.group(2).strip()
        elif current and raw.strip():
            out[current] = (out[current] + " " + raw.strip()).strip()
    if not out["reply"]:
        out["reply"] = text.strip().split("\n")[0]
    out["correction"] = ASIDE.sub("", out["correction"]).strip()
    for k in ("correction", "explain", "meaning"):
        if out[k].strip().upper().rstrip(".") in ("NONE", "N/A", ""):
            out[k] = ""
    return out


class Chat:
    def __init__(self, cid: str, scene: dict, lang: str, native: str, level: str, choice: str) -> None:
        self.id = cid
        self.scene = scene
        self.lang = lang
        self.native = native
        self.level = level
        self.choice = choice
        self.turns: list[dict] = []
        self.lock = threading.Lock()
        self.started = time.time()

    def messages(self) -> list[dict]:
        msgs = [{"role": "system", "content": system_prompt(self.scene, self.lang, self.native, self.level)}]
        for t in self.turns[-MAX_TURNS:]:
            if t["who"] == "learner":
                msgs.append({"role": "user", "content": t["text"]})
            else:
                msgs.append({"role": "assistant", "content": f"REPLY: {t['text']}\nMEANING: {t.get('meaning', '')}\nCORRECTION: NONE\nEXPLAIN: NONE"})
        if not self.turns:
            msgs.append({"role": "user", "content": f"(The scene begins. {self.scene['opening']})"})
        return msgs

    def say(self, text: str, on_token=None) -> dict:
        with self.lock:
            if text:
                self.turns.append({"who": "learner", "text": text})
            p = providers.provider(self.choice)
            started = time.perf_counter()
            raw = p.chat(self.messages(), on_token)
            out = parse(raw)
            if text and out["correction"] and not is_fix(text, out["correction"]):
                out["correction"], out["explain"] = "", ""
            self.turns.append({"who": "tutor", "text": out["reply"], "meaning": out["meaning"]})
            return {**out, "by": p.label(), "ms": round((time.perf_counter() - started) * 1000)}
