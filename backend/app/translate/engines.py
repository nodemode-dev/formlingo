import os
import threading
from collections import OrderedDict

from app.models import runtimes, store
from app.models.catalog import Model

KEEP = 2
_lock = threading.Lock()
_loaded: "OrderedDict[str, Engine]" = OrderedDict()


class EngineError(RuntimeError):
    pass


def _threads() -> int:
    return max(1, min(8, (os.cpu_count() or 2) - 1))


class Engine:
    def __init__(self, model: Model) -> None:
        import ctranslate2
        import sentencepiece

        self.model = model
        folder = str(store.model_dir(model))
        self.translator = ctranslate2.Translator(folder, device="cpu", compute_type="int8", inter_threads=1, intra_threads=_threads())
        self.lock = threading.Lock()
        if model.id.startswith("m2m100"):
            self.family = "m2m100"
            sp = sentencepiece.SentencePieceProcessor(model_file=str(store.file_path(model, "sentencepiece.bpe.model")))
            self.source_sp = self.target_sp = sp
        else:
            self.family = "marian"
            self.source_sp = sentencepiece.SentencePieceProcessor(model_file=str(store.file_path(model, "source.spm")))
            self.target_sp = sentencepiece.SentencePieceProcessor(model_file=str(store.file_path(model, "target.spm")))

    def run(self, sentences: list[str], src: str, tgt: str, alternatives: int = 1) -> list[list[str]]:
        if not sentences:
            return []
        tokens = [self.source_sp.encode(s, out_type=str) + ["</s>"] for s in sentences]
        prefix = None
        if self.family == "m2m100":
            tokens = [[f"__{src}__"] + t for t in tokens]
            prefix = [[f"__{tgt}__"]] * len(tokens)
        hyps = max(1, alternatives)
        with self.lock:
            results = self.translator.translate_batch(
                tokens, target_prefix=prefix, beam_size=max(4, hyps), num_hypotheses=hyps,
                max_decoding_length=512, repetition_penalty=1.1,
            )
        out: list[list[str]] = []
        for r in results:
            texts: list[str] = []
            for h in r.hypotheses:
                if self.family == "m2m100" and h and h[0].startswith("__") and h[0].endswith("__"):
                    h = h[1:]
                text = self.target_sp.decode(h).strip()
                if text and text not in texts:
                    texts.append(text)
            out.append(texts or [""])
        return out


def engine(model: Model) -> Engine:
    if not store.installed(model):
        raise EngineError(f"{model.title} is not installed. Download it from Models.")
    gone = runtimes.missing(model.runtime)
    if gone:
        raise EngineError(runtimes.sentence(model.runtime))
    with _lock:
        e = _loaded.get(model.id)
        if e is not None:
            _loaded.move_to_end(model.id)
            return e
    made = Engine(model)
    with _lock:
        _loaded[model.id] = made
        while len(_loaded) > KEEP:
            _loaded.popitem(last=False)
    return made


def unload(model_id: str) -> None:
    with _lock:
        _loaded.pop(model_id, None)


def loaded() -> list[str]:
    with _lock:
        return list(_loaded)
