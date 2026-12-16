from app.cmd.registry import CommandError, Param, command
from app.tutor import providers as lm


def _data(doc) -> dict:
    settings = doc.data["settings"]
    return lm.normalised(settings.get("providers"), settings)


def view(data: dict) -> dict:
    keys = lm.key_views(data)
    rows = [{**{k: v for k, v in p.items() if k != "key_ref"}, "local": lm.is_local(p), "key": keys[p["id"]]} for p in data["list"]]
    return {"active": data["active"], "list": rows}


def _forget(pid: str) -> None:
    try:
        lm.key_set(pid, "")
    except lm.TutorError as err:
        raise CommandError(str(err)) from None


def _keep(doc, data: dict) -> None:
    try:
        lm.check(data)
    except lm.TutorError as err:
        raise CommandError(str(err)) from None
    doc.data["settings"] = {**doc.data["settings"], "providers": data}


@command("providers.list", "List Providers", "List the language model providers FormLingo can use for the Talk tutor and for reading images: the presets, your own, which one is chosen, its model, and whether a key is kept (never the key itself).", read_only=True)
def list_providers(doc) -> dict:
    return view(_data(doc))


@command(
    "providers.set",
    "Change Provider",
    "Change a provider's model or address, add one of your own (an OpenAI-compatible service) with id new, or choose which provider the tutor uses. A changed address forgets that provider's key.",
    params=(
        Param("id", "string", "The provider's id from providers.list, or new for one of your own.", True, 48),
        Param("name", "string", "The name of a provider of your own.", False, 80),
        Param("address", "string", "The base address, for example https://example.com/v1; only Ollama, LM Studio and your own can change it.", False, 300),
        Param("model", "string", "The model to use, as the provider names it.", False, 200),
        Param("use", "boolean", "True to make this the provider the tutor uses.", False),
    ),
)
def set_provider(doc, id: str, name: str | None = None, address: str | None = None, model: str | None = None, use: bool = False) -> dict:
    data = _data(doc)
    if id == "new":
        taken = {p["id"] for p in data["list"]}
        n = 1
        while f"custom-{n}" in taken:
            n += 1
        entry = {"id": f"custom-{n}", "kind": "custom", "name": "", "base_url": "", "model": "", "key_ref": lm.key_ref(f"custom-{n}")}
        data["list"].append(entry)
    else:
        entry = lm.find(data, id)
        if entry is None:
            raise CommandError(f"There is no provider {id}; providers.list names them.")
    fixed = entry["kind"] == "preset" and not lm.is_local(entry)
    if name is not None and entry["kind"] == "custom":
        entry["name"] = name.strip()[:80]
    forgot = False
    if address is not None:
        base = address.strip().rstrip("/")
        if fixed and base != entry["base_url"]:
            raise CommandError(f"{entry['name']}'s address is fixed.")
        if base != entry["base_url"]:
            try:
                forgot = bool(lm.key_of(entry["id"]))
            except lm.TutorError as err:
                raise CommandError(str(err)) from None
            entry["base_url"] = base
    if model is not None:
        entry["model"] = model.strip()[:200]
    if use:
        data["active"] = entry["id"]
    _keep(doc, data)
    if forgot:
        _forget(entry["id"])
    return {**view(data), "id": entry["id"], "forgotKey": forgot}


@command(
    "providers.remove",
    "Remove Provider",
    "Remove a provider of your own, and forget its key. The presets stay.",
    params=(Param("id", "string", "The id of a provider of your own.", True, 48),),
)
def remove_provider(doc, id: str) -> dict:
    data = _data(doc)
    entry = lm.find(data, id)
    if entry is None or entry["kind"] != "custom":
        raise CommandError("Only a provider of your own can be removed.")
    data["list"] = [p for p in data["list"] if p["id"] != id]
    if data["active"] == id:
        data["active"] = lm.PRESETS[0].id
    _keep(doc, data)
    _forget(id)
    return view(data)
