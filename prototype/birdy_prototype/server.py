"""Serves the viewer on this computer only."""

from __future__ import annotations

import json
import threading
import time
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from .analyse import image_path

WEB = Path(__file__).resolve().parent.parent / "web"
TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8"}
KINDS = {"thumb", "preview", "full"}


class Marks:
    """Every change is appended, so nothing Derek marks is ever overwritten. The last entry per photo counts."""

    def __init__(self, path: Path) -> None:
        self._path = path
        self._lock = threading.Lock()

    def current(self) -> dict[str, object]:
        if not self._path.exists():
            return {}
        entries = [json.loads(line) for line in self._path.read_text(encoding="utf-8").splitlines() if line]
        return {e["path"]: e["mark"] for e in entries}

    def add(self, path: str, mark: object, shown: object) -> None:
        line = json.dumps({"at": time.time(), "path": path, "mark": mark, "shown": shown}, ensure_ascii=False)
        with self._lock, self._path.open("a", encoding="utf-8") as f:
            f.write(line + "\n")


def make_server(work: Path, port: int) -> ThreadingHTTPServer:
    library = (work / "library.json").read_bytes()
    photos = [str(p["path"]) for p in json.loads(library)["photos"]]
    marks = Marks(work / "marks.jsonl")

    class Handler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def log_message(self, format: str, *args: object) -> None:
            return

        def _local(self) -> bool:
            """Refuses other web sites that point their own host name at this computer."""
            return self.headers.get("Host") in {f"{name}:{self.connection.getsockname()[1]}" for name in ("127.0.0.1", "localhost")}

        def _send(self, status: HTTPStatus, body: bytes = b"", kind: str = "application/json", cache: str = "no-store") -> None:
            self.send_response(status)
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", cache)
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self) -> None:
            if not self._local():
                return self._send(HTTPStatus.FORBIDDEN)
            parts = self.path.split("?")[0].strip("/").split("/")
            if parts == ["api", "library"]:
                return self._send(HTTPStatus.OK, library)
            if parts == ["api", "marks"]:
                return self._send(HTTPStatus.OK, json.dumps(marks.current(), ensure_ascii=False).encode())
            if len(parts) == 3 and parts[0] == "image" and parts[1] in KINDS and parts[2].isdigit() and int(parts[2]) < len(photos):
                file = image_path(work, parts[1], photos[int(parts[2])])
                return self._send(HTTPStatus.OK, file.read_bytes(), "image/jpeg", "max-age=3600")
            page = WEB / (parts[0] or "index.html")
            if len(parts) == 1 and page.parent == WEB and page.suffix in TYPES and page.is_file():
                return self._send(HTTPStatus.OK, page.read_bytes(), TYPES[page.suffix])
            self._send(HTTPStatus.NOT_FOUND)

        def do_POST(self) -> None:
            if not self._local() or self.headers.get("Content-Type") != "application/json" or self.path != "/api/marks":
                return self._send(HTTPStatus.FORBIDDEN)
            body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))))
            if body.get("path") not in photos:
                return self._send(HTTPStatus.BAD_REQUEST)
            marks.add(body["path"], body.get("mark"), body.get("shown"))
            self._send(HTTPStatus.OK, b"{}")

    return ThreadingHTTPServer(("127.0.0.1", port), Handler)
