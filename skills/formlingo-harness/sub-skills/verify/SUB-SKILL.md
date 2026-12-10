---
name: verify
description: Proves a FormLingo change with the checks that already exist, cheapest first, and mirrors CI. Use for doctor, compile, selfcheck, typecheck, the window build, the health probe, the MCP smoke, agents sync --check and the Form App Contract check.
---

# Verify

The owner forbids self-written tests until asked: no test file, harness, fixture runner or `tests/` folder. Verification is the set of checks that already exist, run for real, with what they printed reported.

## Tiers, cheapest first

1. Toolchain: `./formlingo doctor`. Exit 0 means no FAIL line.
2. Compile: from `backend/`, `venv/bin/python -m compileall -q app formlingo_engine.py`.
3. Selfcheck: `backend/venv/bin/python backend/formlingo_engine.py --selfcheck`. It prints one JSON object (the version, the routers it mounted, the command count) and exits 0 only when every router imports. Run it right after adding a router or a command module. CI installs only `backend/requirements.txt`, without the model runtimes, so also run it once in a venv made from that file alone (`python3 -m venv /tmp/core && /tmp/core/bin/pip install -r backend/requirements.txt && cd backend && /tmp/core/bin/python formlingo_engine.py --selfcheck`). Optional packages (numpy, fsrs, ctranslate2, faster_whisper, llama_cpp, onnxruntime, soundfile, av, docx, pypdf) are imported inside the function that needs them, never at the top of a module.
4. Boot and probe: `./formlingo backend` (or the whole app), then `python3 skills/formlingo-harness/scripts/health_probe.py --wait 30`.
5. Window: from `frontend/`, `npm run typecheck` and `npm run build`. For a change to the window also reload it under 4x CPU and network throttling in a real browser and watch the first frame (law 2); say what you saw, or say it was not run.
6. MCP: `python3 skills/formlingo-harness/scripts/mcp_smoke.py --root .` lists the tools, saves a phrase, undoes it and checks the document is back where it was.
7. Catalogue drift: `./formlingo agents sync --check` exits 1 when `agents/manifest.json`, the generated references or the skill mirrors no longer match the catalogue and the `skills/` folder. Run `./formlingo agents sync` after adding a command or a sub-skill, then check again.
8. The contract: `python3 -I [kit]/tools/formapp.py validate .` from FormAnything's kit reports every MUST clause that failed with its file and line and a sentence on what to change, and exits 0 when none did. A SHOULD that does not hold is reported and stops nothing. `validate . --explain [clause]` prints the clause's whole text, what the checker read and what it found here.
9. Text: no U+2014 in markdown and no emoji in any text file; shell scripts parse with `bash -n` and keep their executable bit.

## What CI runs

`.github/workflows/ci.yml` runs on pull requests and on pushes to `main` and `compile_v*`: the window's install, typecheck and build, the engine's compile and selfcheck, the agents drift check and the text checks. Match these locally before calling a change verified.

## Reporting

Say which tiers ran and which did not, with the literal exit codes and the lines you relied on. A tier you could not run (no browser for the throttling check, no macOS or Windows computer, no WebKitGTK for a desktop build) is reported as not run, never as passed.
