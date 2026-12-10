import re

ENDS = re.compile(r"(?<=[.!?。！？؟।])[\"'”’»)\]]*\s+(?=\S)|(?<=[。！？])(?=\S)")
ABBREV = {"mr", "mrs", "ms", "dr", "st", "sr", "jr", "vs", "etc", "e.g", "i.e", "p.ej", "sra", "sr", "dra", "z.b", "bzw", "usw", "m", "mme", "mlle"}
MAX_CHARS = 400


def _abbrev(piece: str) -> bool:
    words = piece.rstrip().rstrip(".").split()
    return bool(words) and words[-1].lower().rstrip(".") in ABBREV


def sentences(text: str) -> list[str]:
    parts: list[str] = []
    start = 0
    for m in ENDS.finditer(text):
        piece = text[start:m.start()]
        if _abbrev(piece):
            continue
        parts.append(text[start:m.end()])
        start = m.end()
    if start < len(text):
        parts.append(text[start:])
    out: list[str] = []
    for p in parts:
        while len(p) > MAX_CHARS:
            cut = p.rfind(",", 0, MAX_CHARS) + 1
            if cut <= MAX_CHARS // 3:
                cut = p.rfind(" ", 0, MAX_CHARS)
            if cut <= 0:
                cut = MAX_CHARS
            out.append(p[:cut])
            p = p[cut:]
        if p:
            out.append(p)
    return out


def split(text: str) -> list[dict]:
    units: list[dict] = []
    for line in text.split("\n"):
        if not line.strip():
            units.append({"kind": "break", "text": line})
            continue
        lead = line[: len(line) - len(line.lstrip())]
        if lead:
            units.append({"kind": "space", "text": lead})
        for s in sentences(line.strip()):
            body = s.rstrip()
            units.append({"kind": "sentence", "text": body, "tail": s[len(body):]})
        units.append({"kind": "break", "text": ""})
    if units and units[-1]["kind"] == "break" and not text.endswith("\n"):
        units.pop()
    return units


def join(units: list[dict], translated: dict[int, str]) -> str:
    out: list[str] = []
    for i, u in enumerate(units):
        if u["kind"] == "sentence":
            out.append(translated.get(i, u["text"]) + (" " if u.get("tail") else ""))
        elif u["kind"] == "space":
            out.append(u["text"])
        else:
            out.append(u["text"] + "\n")
    return "".join(out).rstrip(" ")
