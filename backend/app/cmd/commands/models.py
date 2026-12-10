from app.cmd.registry import CommandError, Param, command
from app.models import download, runtimes, store
from app.models.catalog import KINDS, MODELS, get
from app.models.languages import COURSES, entries


def _model(model_id: str):
    m = get(model_id)
    if m is None:
        raise CommandError("There is no model %s. models.list names every model." % model_id)
    return m


def row(m) -> dict:
    j = download.job(m.id)
    out = {**m.entry(), **store.state(m.id), "runtimeReady": runtimes.ready(m.runtime), "runtimeNote": runtimes.sentence(m.runtime)}
    out["job"] = j.entry() if j else None
    return out


@command("models.list", "List Models", "List every model FormLingo can use: what it does, its size, its licence, and whether it is installed.", read_only=True)
def list_models(doc) -> dict:
    return {"models": [row(m) for m in MODELS], "kinds": KINDS, "folder": str(store.models_dir()), "free": store.free_space()}


@command("languages.list", "List Languages", "List the languages FormLingo offers, and the first courses.", read_only=True)
def list_languages(doc) -> dict:
    return {"languages": entries(), "courses": COURSES}
