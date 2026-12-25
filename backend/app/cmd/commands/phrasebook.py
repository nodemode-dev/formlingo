from app.cmd.registry import CommandError, Param, command
from app.models import languages

TEXT_MAX = 2000


def _lang(code: str) -> str:
    value = (code or "").strip().lower()
    if value not in languages.LANGUAGES:
        raise CommandError("FormLingo does not know the language code %s." % code)
    return value


@command(
    "phrase.save",
    "Save Phrase",
    "Save a phrase and its translation to the phrasebook.",
    params=(
        Param("source", "string", "The phrase as written.", True, TEXT_MAX),
        Param("target", "string", "Its translation.", True, TEXT_MAX),
        Param("from", "string", "Language code of the phrase, for example en.", True, 8),
        Param("to", "string", "Language code of the translation, for example es.", True, 8),
    ),
)
def save(doc, source: str, target: str, **langs) -> dict:
    first, second = source.strip(), target.strip()
    if not first or not second:
        raise CommandError("A phrase needs both its text and its translation.")
    pair = (_lang(langs.get("from", "")), _lang(langs.get("to", "")))
    for row in doc.data["phrasebook"]:
        if row["source"] == first and row["target"] == second and (row["from"], row["to"]) == pair:
            return {"phrase": row, "existing": True}
    row = {"id": doc.new_id("p"), "source": first, "target": second, "from": pair[0], "to": pair[1]}
    doc.data["phrasebook"].append(row)
    return {"phrase": row}


@command(
    "phrase.remove",
    "Remove Phrase",
    "Remove a phrase from the phrasebook by its id.",
    params=(Param("id", "string", "The id of the phrase, as phrase.list gives it.", True, 40),),
)
def remove(doc, id: str) -> dict:
    kept = [p for p in doc.data["phrasebook"] if p["id"] != id]
    if len(kept) == len(doc.data["phrasebook"]):
        raise CommandError("There is no phrase %s." % id)
    doc.data["phrasebook"] = kept
    return {"removed": id}


@command(
    "phrase.list",
    "List Phrases",
    "List the phrasebook, optionally only rows that contain some text.",
    params=(Param("filter", "string", "Words to look for in either side.", False, 200),),
    read_only=True,
)
def listing(doc, filter: str = "") -> dict:
    word = (filter or "").strip().lower()
    rows = doc.data["phrasebook"]
    if word:
        rows = [p for p in rows if word in p["source"].lower() or word in p["target"].lower()]
    return {"phrases": rows, "count": len(rows)}


@command(
    "phrase.export",
    "Export Phrasebook",
    "Write the phrasebook to a CSV file (source, translation, from, to) that spreadsheets and flashcard apps open.",
    params=(Param("path", "string", "Full path of the .csv file to write; an existing file is replaced.", True, 2000),),
    read_only=True,
    writes=True,
)
def export(doc, path: str) -> dict:
    import csv
    from pathlib import Path

    p = Path(path).expanduser()
    if not p.is_absolute() or p.suffix.lower() != ".csv":
        raise CommandError("Give the full path of a .csv file to write.")
    if not p.parent.is_dir():
        raise CommandError(f"There is no folder {p.parent}.")
    rows = doc.data["phrasebook"]
    with p.open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["source", "translation", "from", "to"])
        for r in rows:
            w.writerow([r["source"], r["target"], r["from"], r["to"]])
    return {"path": str(p), "count": len(rows), "said": f"Wrote {len(rows)} phrase{'' if len(rows) == 1 else 's'} to {p.name}."}


@command("phrase.clear", "Clear Phrasebook", "Remove every phrase from the phrasebook.")
def clear(doc) -> dict:
    count = len(doc.data["phrasebook"])
    doc.data["phrasebook"] = []
    return {"removed": count}
