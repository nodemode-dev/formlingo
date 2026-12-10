import json
from dataclasses import dataclass, field
from pathlib import Path

from app.models.languages import LANGUAGES

PINS = json.loads((Path(__file__).with_name("pins.json")).read_text(encoding="utf-8"))
M2M_LANGS = sorted(LANGUAGES)


@dataclass(frozen=True)
class Model:
    id: str
    kind: str
    title: str
    summary: str
    licence: str
    licence_url: str
    runtime: str
    pairs: tuple[tuple[str, str], ...] = ()
    languages: tuple[str, ...] = ()
    recommended: bool = False
    extra: dict = field(default_factory=dict)

    @property
    def pin(self) -> dict:
        return PINS[self.id]

    @property
    def size(self) -> int:
        return sum(f["size"] for f in self.pin["files"])

    def source_url(self) -> str:
        return f"https://huggingface.co/{self.pin['repo']}/tree/{self.pin['revision']}"

    def file_url(self, path: str) -> str:
        return f"https://huggingface.co/{self.pin['repo']}/resolve/{self.pin['revision']}/{path}"

    def entry(self) -> dict:
        return {
            "id": self.id, "kind": self.kind, "title": self.title, "summary": self.summary, "licence": self.licence, "licenceUrl": self.licence_url,
            "runtime": self.runtime, "size": self.size, "source": self.source_url(), "repo": self.pin["repo"], "revision": self.pin["revision"],
            "pairs": [list(p) for p in self.pairs], "languages": list(self.languages), "recommended": self.recommended,
            "files": [{"path": f["path"], "size": f["size"]} for f in self.pin["files"]],
        }


def _opus(src: str, tgt: str) -> Model:
    return Model(
        f"opus-{src}-{tgt}", "translate", f"OPUS-MT {LANGUAGES[src][0]} to {LANGUAGES[tgt][0]}",
        f"A small, fast model for one direction only, {LANGUAGES[src][0]} to {LANGUAGES[tgt][0]}, from the University of Helsinki's OPUS-MT.",
        "Apache-2.0", "https://huggingface.co/Helsinki-NLP", "ctranslate2", pairs=((src, tgt),),
    )


MODELS: list[Model] = [
    Model(
        "m2m100-418m", "translate", "M2M100 (any to any)",
        "Translates directly between any two of a hundred languages. The one to start with: every course and every pair works with it.",
        "MIT", "https://huggingface.co/facebook/m2m100_418M", "ctranslate2", languages=tuple(M2M_LANGS), recommended=True,
    ),
    _opus("es", "en"), _opus("fr", "en"), _opus("de", "en"), _opus("en", "de"), _opus("it", "en"), _opus("ja", "en"),
    Model(
        "whisper-base", "speech", "Whisper base",
        "Turns speech into text in 99 languages. Quick on any computer; good for practice and conversation.",
        "MIT", "https://github.com/openai/whisper", "faster-whisper", languages=tuple(LANGUAGES), recommended=True,
    ),
    Model(
        "whisper-small", "speech", "Whisper small",
        "The same in 99 languages, more accurate, about three times slower than base.",
        "MIT", "https://github.com/openai/whisper", "faster-whisper", languages=tuple(LANGUAGES),
    ),
    Model(
        "kokoro-82m", "voice", "Kokoro voices",
        "Natural voices for English, Spanish, French, Italian, Portuguese and Japanese. Other languages use your computer's own voices where it has one.",
        "Apache-2.0", "https://huggingface.co/hexgrad/Kokoro-82M", "voice", languages=("en", "es", "fr", "it", "pt", "ja"), recommended=True,
    ),
    Model(
        "minilm-meaning", "meaning", "Meaning matcher",
        "Checks whether two sentences mean the same, in 50 languages, so an answer in your own words can count as right.",
        "Apache-2.0", "https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2", "onnx", recommended=True,
    ),
    Model(
        "gemma-4-e2b", "tutor", "Gemma 4 E2B tutor",
        "Google's small Gemma 4 model, 4-bit, run on this computer: the Talk tutor that chats in your new language, plays scenes and explains mistakes. Needs about 4 GB of free memory.",
        "Apache-2.0", "https://ai.google.dev/gemma/docs/gemma_4_license", "llama", languages=tuple(LANGUAGES), recommended=True,
    ),
    Model(
        "gemma-4-e2b-vision", "vision", "Gemma 4 E2B image reader",
        "Lets the Gemma 4 E2B tutor read photos and screenshots: menus, signs, pages. Adds 0.56 GB to the tutor, which it needs.",
        "Apache-2.0", "https://ai.google.dev/gemma/docs/gemma_4_license", "llama", languages=tuple(LANGUAGES),
    ),
]

BY_ID = {m.id: m for m in MODELS}
KINDS = {
    "translate": "Translation",
    "speech": "Speech to text",
    "voice": "Text to speech",
    "meaning": "Meaning",
    "tutor": "Tutor",
    "vision": "Reading images",
}


def get(model_id: str) -> Model | None:
    return BY_ID.get(model_id)
