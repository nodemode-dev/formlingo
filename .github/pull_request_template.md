# [type(scope): what this changes (x.y.z)]

## Summary

What changes for the person using FormLingo, and for developers.

## Commits

One line per commit, in order.

## Version

The version, and every version site moved (only for a release commit).

## Checks

What you ran and what it printed:

- `./formlingo doctor`
- `npm run typecheck` and `npm run build` in `frontend/`
- `python formlingo_engine.py --selfcheck` in `backend/`
- `./formlingo agents sync --check`
- `python3 skills/formlingo-harness/scripts/mcp_smoke.py --root .`
- For a window change: the layout shift measured under 4x CPU and network throttling

Not run:

- What you could not run, and why.

## Merging

Merge with a merge commit. Do not squash.
