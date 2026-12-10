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


@command(
    "models.download",
    "Download Model",
    "Download a model from the address the catalogue pins, check every file against its SHA-256, and install it. Its licence must be accepted first.",
    params=(
        Param("id", "string", "The model's id, as models.list gives it.", True, 60),
        Param("acceptLicence", "boolean", "True to accept the model's licence, which models.list names with its address.", False),
    ),
    undoable=False,
)
def download_model(doc, id: str, acceptLicence: bool = False) -> dict:
    m = _model(id)
    if store.installed(m):
        return {"model": row(m), "said": f"{m.title} is already installed."}
    if acceptLicence:
        store.accept(m)
    if not store.is_accepted(m):
        raise CommandError(f"{m.title} is under the {m.licence} licence ({m.licence_url}). Accept it to download: run models.download with acceptLicence true.")
    try:
        job = download.start(m)
    except OSError as err:
        raise CommandError(str(err)) from None
    return {"model": row(m), "job": job.entry(), "said": f"Downloading {m.title} ({m.size // 1_000_000} MB) from {m.pin['repo']}."}


@command("models.cancel", "Stop Download", "Stop a model's download. What arrived is kept, so the next download goes on from there.", params=(Param("id", "string", "The model's id.", True, 60),), undoable=False)
def cancel_download(doc, id: str) -> dict:
    m = _model(id)
    if not download.cancel(m.id):
        raise CommandError(f"{m.title} is not downloading.")
    return {"said": f"Stopping {m.title}."}


@command("models.remove", "Remove Model", "Delete a model's files from this computer. It can be downloaded again later.", params=(Param("id", "string", "The model's id.", True, 60),), undoable=False)
def remove_model(doc, id: str) -> dict:
    m = _model(id)
    download.cancel(m.id)
    freed = store.remove(m)
    if not freed:
        raise CommandError(f"{m.title} is not on this computer.")
    return {"freed": freed, "said": f"Removed {m.title}; {freed // 1_000_000} MB are free again."}


@command("models.verify", "Check Model", "Check every file of an installed model against its pinned SHA-256.", params=(Param("id", "string", "The model's id.", True, 60),), read_only=True)
def verify_model(doc, id: str) -> dict:
    m = _model(id)
    if not store.installed(m):
        raise CommandError(f"{m.title} is not installed.")
    bad = store.verify(m)
    return {"ok": not bad, "bad": bad, "said": f"{m.title}: every file matches." if not bad else f"{m.title}: {', '.join(bad)} do not match; remove and download it again."}


@command("runtimes.list", "List Runtimes", "List the model runtimes (translation, speech, voice, meaning) and which Python packages each still needs.", read_only=True)
def list_runtimes(doc) -> dict:
    return {"runtimes": runtimes.entries(), "jobs": download.jobs()}


@command("languages.list", "List Languages", "List the languages FormLingo offers, and the first courses.", read_only=True)
def list_languages(doc) -> dict:
    return {"languages": entries(), "courses": COURSES}
