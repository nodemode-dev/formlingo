from app.learn import grade
from app.speech import audio, stt

CLEAR = 0.6


def _align(want: list[str], heard: list[dict]) -> list[dict]:
    n, m = len(want), len(heard)
    cost = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        cost[i][0] = i
    for j in range(1, m + 1):
        cost[0][j] = j
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            same = grade.bare(want[i - 1]) == grade.bare(heard[j - 1]["word"])
            cost[i][j] = min(cost[i - 1][j] + 1, cost[i][j - 1] + 1, cost[i - 1][j - 1] + (0 if same else 1))
    out: list[dict] = []
    i, j = n, m
    while i > 0 or j > 0:
        if i > 0 and j > 0 and cost[i][j] == cost[i - 1][j - 1] + (0 if grade.bare(want[i - 1]) == grade.bare(heard[j - 1]["word"]) else 1):
            h = heard[j - 1]
            match = grade.bare(want[i - 1]) == grade.bare(h["word"])
            status = ("clear" if h["p"] >= CLEAR else "unclear") if match else "different"
            out.append({"word": want[i - 1], "heard": h["word"], "status": status, "p": h["p"], "start": h["start"], "end": h["end"]})
            i, j = i - 1, j - 1
        elif j > 0 and (i == 0 or cost[i][j] == cost[i][j - 1] + 1):
            j -= 1
        else:
            out.append({"word": want[i - 1], "heard": "", "status": "missed", "p": 0.0})
            i -= 1
    return list(reversed(out))


def check(path: str, expected: str, language: str) -> dict:
    m = stt.choose()
    model = stt._model(m)
    samples = audio.load(path)
    if len(samples) < audio.RATE // 4:
        raise stt.SpeechError("That recording is too short to hear anything in it.")
    segments, _ = model.transcribe(samples, language=language or None, beam_size=5, word_timestamps=True, vad_filter=True, condition_on_previous_text=False)
    heard = [{"word": w.word.strip(), "p": round(float(w.probability), 2), "start": round(w.start, 2), "end": round(w.end, 2)} for s in segments for w in (s.words or []) if grade.plain(w.word)]
    want = [w for w in grade.plain(expected).split() if w]
    words = _align(want, heard)
    clear = sum(1 for w in words if w["status"] == "clear")
    score = round(clear / max(1, len(want)), 2)
    tips = [w["word"] for w in words if w["status"] != "clear"]
    return {
        "expected": expected, "heard": " ".join(h["word"] for h in heard), "words": words, "score": score,
        "said": "Every word came through clearly." if not tips else f"Listen again and try: {', '.join(tips[:5])}.",
        "model": m.id,
    }
