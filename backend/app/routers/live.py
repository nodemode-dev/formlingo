import asyncio
import json

from fastapi import APIRouter, WebSocket

from app.doc.document import DataFileError, document

router = APIRouter(tags=["live"])
MAX_CLIENTS = 32
MAX_WAITING = 512
SEND_SECONDS = 5.0
CLOSE_SECONDS = 1.0
TOO_SLOW = 4408


class Client:
    def __init__(self, socket: WebSocket) -> None:
        self.socket = socket
        self.waiting: asyncio.Queue = asyncio.Queue(MAX_WAITING)
        self.lost = asyncio.Event()

    def give(self, message: dict) -> None:
        try:
            self.waiting.put_nowait(message)
        except asyncio.QueueFull:
            self.lost.set()

    async def write(self) -> None:
        while True:
            message = await self.waiting.get()
            await asyncio.wait_for(self.socket.send_json(message), SEND_SECONDS)

    async def read(self) -> None:
        while True:
            text = await self.socket.receive_text()
            try:
                said = json.loads(text)
            except ValueError:
                continue
            if isinstance(said, dict) and said.get("type") == "ping":
                self.give({"type": "pong", "n": said.get("n")})

    async def serve(self) -> None:
        parts = [asyncio.ensure_future(work) for work in (self.read(), self.write(), self.lost.wait())]
        try:
            await asyncio.wait(parts, return_when=asyncio.FIRST_COMPLETED)
        finally:
            hub.clients.discard(self)
            for part in parts:
                part.cancel()
            await asyncio.gather(*parts, return_exceptions=True)
        try:
            await asyncio.wait_for(self.socket.close(TOO_SLOW), CLOSE_SECONDS)
        except Exception:
            pass


class Hub:
    def __init__(self) -> None:
        self.clients: set[Client] = set()
        self.loop: asyncio.AbstractEventLoop | None = None

    def bind(self, loop: asyncio.AbstractEventLoop) -> None:
        self.loop = loop

    def publish(self, message: dict) -> None:
        loop = self.loop
        if loop is None or loop.is_closed() or not self.clients:
            return
        loop.call_soon_threadsafe(self.send, message)

    def send(self, message: dict) -> None:
        for client in list(self.clients):
            client.give(message)


hub = Hub()


@router.websocket("/live")
async def live(socket: WebSocket) -> None:
    if len(hub.clients) >= MAX_CLIENTS:
        await socket.close(code=4429)
        return
    try:
        document()
    except DataFileError:
        await socket.close(code=4503)
        return
    await socket.accept()
    client = Client(socket)
    hub.clients.add(client)
    client.give({"type": "doc", "revision": document().revision})
    await client.serve()
