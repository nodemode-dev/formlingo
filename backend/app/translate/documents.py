from pathlib import Path

from app.core import config
from app.services import outbox
from app.translate.service import TranslateError, resolve_source, translate

KINDS = {".txt": "text", ".md": "text", ".docx": "word", ".pdf": "pdf"}
MAX_BYTES = 50 * 1024 * 1024


def _out_path(src: Path, lang: str, suffix: str) -> Path:
    if config.is_android():
        src = outbox.place(src.name)
    base = src.with_name(f"{src.stem}.{lang}{suffix}")
    n = 2
    while base.exists():
        base = src.with_name(f"{src.stem}.{lang} ({n}){suffix}")
        n += 1
    return base


def _text_of(path: Path, kind: str) -> list[str]:
    if kind == "text":
        return path.read_text(encoding="utf-8", errors="replace").split("\n")
    if kind == "word":
        import docx
        return [p.text for p in docx.Document(str(path)).paragraphs]
    import pypdf
    reader = pypdf.PdfReader(str(path))
    out: list[str] = []
    for page in reader.pages:
        out.extend((page.extract_text() or "").split("\n"))
        out.append("")
    return out


def _chunks(lines: list[str], size: int = 6000) -> list[list[int]]:
    groups: list[list[int]] = [[]]
    count = 0
    for i, line in enumerate(lines):
        if count + len(line) > size and groups[-1]:
            groups.append([])
            count = 0
        groups[-1].append(i)
        count += len(line) + 1
    return groups


def _translate_lines(lines: list[str], src: str, tgt: str, progress=None) -> tuple[list[str], str]:
    sample = "\n".join(lines)[:4000]
    source, _ = resolve_source(sample, src)
    out = list(lines)
    groups = _chunks(lines)
    for n, group in enumerate(groups):
        block = "\n".join(lines[i] for i in group)
        if block.strip():
            done = translate(block, source, tgt)["text"].split("\n")
            for j, i in enumerate(group):
                out[i] = done[j] if j < len(done) else ""
        if progress:
            progress(n + 1, len(groups))
    return out, source


def translate_file(path: str, tgt: str, src: str = "auto", progress=None) -> dict:
    p = Path(path).expanduser()
    if not p.is_absolute():
        raise TranslateError("Give the document's full path.")
    if not p.is_file():
        raise TranslateError(f"There is no file at {p}.")
    kind = KINDS.get(p.suffix.lower())
    if not kind:
        raise TranslateError(f"FormLingo translates .txt, .md, .docx and .pdf files; {p.name} is not one of them.")
    if p.stat().st_size > MAX_BYTES:
        raise TranslateError(f"{p.name} is larger than 50 MB.")
    if kind == "word":
        import docx
        document = docx.Document(str(p))
        paragraphs = [para for para in document.paragraphs]
        for table in document.tables:
            for row in table.rows:
                for cell in row.cells:
                    paragraphs.extend(cell.paragraphs)
        lines = [para.text for para in paragraphs]
        done, source = _translate_lines(lines, src, tgt, progress)
        for para, text in zip(paragraphs, done):
            if para.text == text or not para.runs:
                continue
            para.runs[0].text = text
            for run in para.runs[1:]:
                run.text = ""
        out = _out_path(p, tgt, ".docx")
        document.save(str(out))
    else:
        lines = _text_of(p, kind)
        done, source = _translate_lines(lines, src, tgt, progress)
        if kind == "pdf":
            import docx
            document = docx.Document()
            for line in done:
                document.add_paragraph(line)
            out = _out_path(p, tgt, ".docx")
            document.save(str(out))
        else:
            out = _out_path(p, tgt, p.suffix)
            out.write_text("\n".join(done), encoding="utf-8")
    return {"input": str(p), "output": str(out), "from": source, "to": tgt, "lines": sum(1 for line in lines if line.strip())}
