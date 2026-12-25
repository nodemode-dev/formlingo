import json
import os
import sys
import tempfile
import urllib.error
import urllib.request

EXIT_OK, EXIT_FAILED, EXIT_USAGE = 0, 1, 2
HELP = """usage: formlingo-engine <command> [options]

  commands [FILTER]                  print the command catalogue as JSON
  run NAME [PARAMS]                  run a command; PARAMS is a JSON object, or key=value words
  translate TO [from=XX] TEXT|-      translate text (or standard input) into TO, offline
  hear FILE [TO]                     write down what a recording says, and translate it into TO
  read IMAGE [TO]                    read the text in an image, and translate each line into TO
  lesson FILE [TITLE]                make a lesson pack from a document, recording or image
  quests                             today's three quests and how far along each is
  doc                                print the collections and the revision
  undo [N]                           undo the last N changes (1 when omitted)
  redo [N]                           redo N changes undo took back
  mcp [--connect HOST:PORT|auto] [--headless]
                                     MCP server on standard input and output: a bridge to the
                                     running engine when one answers, else headless

shared: --settings-dir DIR (empty means a throwaway folder), --compact, --version, --help
Each command prints one JSON object. When the engine is running the command goes through it,
so the window shows the change; otherwise it runs here on the same data folder.
exit codes: 0 success, 1 a command failed, 2 usage error
"""


class Usage(Exception):
    pass


class Failed(Exception):
    pass


def err(text: str) -> None:
    sys.stderr.write(text + "\n")
    sys.stderr.flush()


def out(obj, compact: bool = False) -> None:
    text = json.dumps(obj, separators=(",", ":") if compact else None, indent=None if compact else 2, ensure_ascii=False)
    try:
        sys.stdout.write(text + "\n")
        sys.stdout.flush()
    except BrokenPipeError:
        pass


def split(argv: list, valued: tuple = ("--settings-dir", "--connect"), flags: tuple = ("--compact", "--headless")) -> tuple[list, dict]:
    pos, opts = [], {}
    i = 0
    while i < len(argv):
        token = argv[i]
        name, eq, inline = token.partition("=")
        if token == "--":
            pos.extend(argv[i + 1:])
            break
        if name in valued:
            if eq:
                opts[name] = inline
            else:
                i += 1
                if i >= len(argv):
                    raise Usage("The option %s needs a value." % name)
                opts[name] = argv[i]
        elif token in flags:
            opts[token] = True
        elif token.startswith("--"):
            raise Usage("Unknown option %s." % name)
        else:
            pos.append(token)
        i += 1
    return pos, opts


def settings_dir(opts: dict) -> None:
    given = opts.get("--settings-dir")
    if given is None:
        return
    if given == "":
        given = tempfile.mkdtemp(prefix="formlingo-cli-")
    os.environ["FORMLINGO_DATA_DIR"] = given


def params_of(words: list) -> dict:
    if not words:
        return {}
    if len(words) == 1 and words[0].lstrip().startswith("{"):
        try:
            value = json.loads(words[0])
        except ValueError as exc:
            raise Usage("PARAMS is not JSON: %s." % exc)
        if not isinstance(value, dict):
            raise Usage("PARAMS is a JSON object.")
        return value
    found = {}
    for word in words:
        key, eq, raw = word.partition("=")
        if not eq or not key:
            raise Usage("Write each parameter as key=value, or give one JSON object.")
        try:
            found[key] = json.loads(raw)
        except ValueError:
            found[key] = raw
    return found


def call(url: str, method: str, path: str, body=None) -> dict:
    from app.automation import stdio

    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url + path, data=data, method=method)
    req.add_header("X-FormLingo-Token", stdio.window_key())
    if data is not None:
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=60) as res:
            return json.loads(res.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        try:
            detail = json.loads(exc.read().decode("utf-8")).get("detail")
        except (ValueError, AttributeError):
            detail = None
        raise Failed(detail if isinstance(detail, str) else "The engine answered %d." % exc.code)
    except (urllib.error.URLError, OSError) as exc:
        raise Failed("The engine stopped answering: %s." % exc)


def engine() -> str | None:
    from app.automation import stdio

    url = stdio.running_engine()
    if not url:
        return None
    try:
        found = stdio.same_folder(url)
    except stdio.OtherFolder as exc:
        raise Failed(str(exc))
    if found and found.get("restart"):
        err(stdio.RESTART)
    return url


def cmd_commands(pos: list, opts: dict) -> dict:
    if len(pos) > 1:
        raise Usage("commands takes at most one filter.")
    from app.cmd import registry

    items = registry.catalogue()
    word = pos[0].lower() if pos else ""
    if word:
        items = [i for i in items if word in i["name"].lower() or word in i["title"].lower() or word in i["summary"].lower()]
    return {"commands": items}


def cmd_run(pos: list, opts: dict) -> dict:
    if not pos:
        raise Usage("run needs a command name.")
    name, params = pos[0], params_of(pos[1:])
    from app.cmd import registry, runner

    entry = registry.resolve(name)
    if entry is not None and entry.window_only:
        raise Failed(entry.window_only_refusal())
    url = engine()
    if url:
        return call(url, "POST", "/api/commands/run", {"name": name, "params": params})

    try:
        return runner.run(name, params)
    except (LookupError, registry.CommandError) as exc:
        raise Failed(str(exc))


def cmd_doc(pos: list, opts: dict) -> dict:
    if pos:
        raise Usage("doc takes no arguments.")
    url = engine()
    if url:
        return call(url, "GET", "/api/doc")
    from app.doc.document import document

    return document().snapshot()


def steps_of(pos: list) -> int:
    if len(pos) > 1:
        raise Usage("Give at most one step count.")
    try:
        steps = int(pos[0]) if pos else 1
    except ValueError:
        raise Usage("The step count is a whole number.")
    if not 1 <= steps <= 200:
        raise Usage("The step count is between 1 and 200.")
    return steps


def history(kind: str):
    def handler(pos: list, opts: dict) -> dict:
        steps = steps_of(pos)
        url = engine()
        if url:
            return call(url, "POST", "/api/" + kind, {"steps": steps})
        from app.cmd import runner

        return getattr(runner, kind)(steps)

    return handler


def cmd_mcp(pos: list, opts: dict) -> int:
    if pos:
        raise Usage("mcp takes no positional arguments.")
    from app.automation import stdio

    connect = opts.get("--connect")
    if connect is not None and opts.get("--headless"):
        raise Usage("--connect and --headless cannot be used together.")
    if connect is not None:
        if not connect:
            raise Usage("--connect needs HOST:PORT or auto; it never falls back to headless.")
        try:
            stdio.engine_url(connect)
        except RuntimeError as exc:
            raise Usage(str(exc))
        return stdio.serve_bridge(connect)
    if not opts.get("--headless") and engine():
        return stdio.serve_bridge()
    return stdio.serve_headless(watch=not opts.get("--headless"))


def cmd_translate(pos: list, opts: dict) -> dict:
    if len(pos) < 2:
        raise Usage("translate needs a language and some text: translate es Where is the station?")
    to, words = pos[0], pos[1:]
    src = "auto"
    if words and words[0].startswith("from="):
        src, words = words[0][5:], words[1:]
    text = " ".join(words)
    if text == "-":
        text = sys.stdin.read()
    if not text.strip():
        raise Usage("translate needs some text, or - to read it from standard input.")
    return cmd_run(["translate.text", json.dumps({"text": text, "to": to, "from": src})], opts)


def cmd_hear(pos: list, opts: dict) -> dict:
    if not pos:
        raise Usage("hear needs a recording: hear /path/to/voice.m4a [TO]")
    path = os.path.abspath(os.path.expanduser(pos[0]))
    if len(pos) > 1:
        return cmd_run(["speech.turn", json.dumps({"path": path, "to": pos[1]})], opts)
    return cmd_run(["speech.transcribe", json.dumps({"path": path})], opts)


def cmd_read(pos: list, opts: dict) -> dict:
    if not pos:
        raise Usage("read needs an image: read /path/to/sign.jpg [TO]")
    params = {"path": os.path.abspath(os.path.expanduser(pos[0]))}
    if len(pos) > 1:
        params["to"] = pos[1]
    return cmd_run(["image.read", json.dumps(params)], opts)


def cmd_lesson(pos: list, opts: dict) -> dict:
    if not pos:
        raise Usage("lesson needs a file: lesson /path/to/text.docx [TITLE]")
    params = {"path": os.path.abspath(os.path.expanduser(pos[0]))}
    if len(pos) > 1:
        params["title"] = " ".join(pos[1:])
    return cmd_run(["lesson.make_file", json.dumps(params)], opts)


def cmd_quests(pos: list, opts: dict) -> dict:
    return cmd_run(["quests.today", "{}"], opts)


COMMANDS = {"commands": cmd_commands, "run": cmd_run, "doc": cmd_doc, "undo": history("undo"), "redo": history("redo"), "translate": cmd_translate, "hear": cmd_hear, "read": cmd_read, "lesson": cmd_lesson, "quests": cmd_quests}


def main(argv: list) -> int:
    if argv and argv[0] == "cli":
        argv = argv[1:] or ["help"]
    if not argv or argv[0] in ("--help", "-h", "help"):
        sys.stdout.write(HELP)
        return EXIT_OK if argv else EXIT_USAGE
    if argv[0] == "--version":
        from app import __version__

        out({"app": "formlingo", "version": __version__}, True)
        return EXIT_OK
    name = argv[0]
    if name != "mcp" and name not in COMMANDS:
        err("Unknown command %s. Run formlingo-engine --help." % name)
        return EXIT_USAGE
    try:
        pos, opts = split(argv[1:])
        settings_dir(opts)
        if name == "mcp":
            return cmd_mcp(pos, opts)
        out(COMMANDS[name](pos, opts), bool(opts.get("--compact")))
        return EXIT_OK
    except Usage as exc:
        err("formlingo-engine %s: %s" % (name, exc))
        return EXIT_USAGE
    except (Failed, RuntimeError) as exc:
        if name == "mcp":
            err(str(exc))
        else:
            out({"ok": False, "error": str(exc)}, True)
        return EXIT_FAILED
    except KeyboardInterrupt:
        return 130
