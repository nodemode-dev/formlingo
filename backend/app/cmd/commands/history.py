from app.cmd.registry import CommandError, Param, command


@command(
    "history.list",
    "List History",
    "List past translations, newest first, optionally only those containing some words.",
    params=(
        Param("filter", "string", "Words to look for on either side.", False, 200),
        Param("limit", "integer", "At most this many rows; 50 when omitted.", False),
    ),
    read_only=True,
)
def list_history(doc, filter: str = "", limit: int = 50) -> dict:
    word = (filter or "").strip().lower()
    rows = doc.data["history"]
    if word:
        rows = [r for r in rows if word in r["source"].lower() or word in r["target"].lower()]
    return {"history": rows[: max(1, min(500, limit))], "count": len(rows)}


@command(
    "history.remove",
    "Remove From History",
    "Remove one translation from History by its id.",
    params=(Param("id", "string", "The id of the row, as history.list gives it.", True, 40),),
    undoable=False,
)
def remove_history(doc, id: str) -> dict:
    if not doc.drop("history", lambda r: r["id"] != id):
        raise CommandError("There is no translation %s in History." % id)
    return {"removed": id}


@command("history.clear", "Clear History", "Remove every translation from History. This cannot be undone.", undoable=False)
def clear_history(doc) -> dict:
    return {"removed": doc.drop("history", lambda r: False)}
