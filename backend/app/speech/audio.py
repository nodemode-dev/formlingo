from __future__ import annotations

RATE = 16000


def _resample(data: np.ndarray, rate: int) -> np.ndarray:
    import numpy as np
    if rate == RATE or not len(data):
        return data.astype(np.float32)
    count = int(round(len(data) * RATE / rate))
    old = np.arange(len(data), dtype=np.float64) / rate
    new = np.arange(count, dtype=np.float64) / RATE
    return np.interp(new, old, data).astype(np.float32)


def _mono(data: np.ndarray) -> np.ndarray:
    return data.mean(axis=1) if data.ndim == 2 else data


def _with_soundfile(path: str) -> np.ndarray:
    import soundfile
    data, rate = soundfile.read(path, dtype="float32", always_2d=False)
    return _resample(_mono(data), rate)


def _with_av(path: str) -> np.ndarray:
    import av
    import numpy as np
    chunks: list[np.ndarray] = []
    with av.open(path) as box:
        stream = next(s for s in box.streams if s.type == "audio")
        resampler = av.AudioResampler(format="flt", layout="mono", rate=RATE)
        for frame in box.decode(stream):
            for out in resampler.resample(frame):
                chunks.append(out.to_ndarray().reshape(-1))
        for out in resampler.resample(None):
            chunks.append(out.to_ndarray().reshape(-1))
    return np.concatenate(chunks).astype(np.float32) if chunks else np.zeros(0, np.float32)


def load(path: str) -> np.ndarray:
    try:
        return _with_soundfile(path)
    except Exception:
        return _with_av(path)
