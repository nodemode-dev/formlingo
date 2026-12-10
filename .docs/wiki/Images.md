# Images

Read the text in a photo, sign, menu or screenshot on the computer, then translate it line by line. Where it runs, its speed and limits: `docs/images.md`.

| Path | What lives there |
| --- | --- |
| `backend/app/vision/read.py` | `read()`: the reader copies the lines out, the text is detected and translated with the usual translator, and lines are streamed as they finish |
| `backend/app/tutor/providers.py` | `Local.look()` (Gemma 4 E2B with its mmproj projector through `Gemma4ChatHandler`) and `Ollama.look()` |
| `backend/app/cmd/commands/images.py` | `image.read {path, to?, from?}`; History rows marked `image` |
| `backend/app/routers/images.py` | `POST /api/image/read` for bytes from the window (a temp file, deleted after); `GET /api/image/file` to show a chosen picture |
| `frontend/src/ui/image-panel.ts` | Translate, Image: choose, paste or drop, then lines appear as they are read, with Listen, Save, Save All, Copy and Make a Lesson |

## How a read goes

1. The picture reaches the engine: a path from Choose Image or the CLI, or bytes from paste or drop.
2. Gemma is asked for the text only, one line per line, in reading order.
3. Each finished line is published as an `image` live event, so rows appear while reading continues.
4. The lines are translated together, and line `i` of the output stays beside line `i` of the input.

On a 2-core CPU a six-line menu takes about 30 seconds.

## Contract

- **Gemma reads; the translator translates.** Do not ask the image model for translations: one translation path keeps quality and routing consistent.
- **Formats** are PNG, JPEG, WebP, GIF and BMP, up to 20 MB, checked in the engine.
- **The image reader needs the tutor model.** When either is missing, the error names both and points to Models, or to Ollama.
- Untested in the build environment: the Ollama image path.
