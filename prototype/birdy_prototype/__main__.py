from __future__ import annotations

import argparse
import webbrowser
from pathlib import Path

from .analyse import analyse
from .server import make_server


def main() -> None:
    parser = argparse.ArgumentParser(prog="birdy_prototype")
    parser.add_argument("command", choices=["analyse", "serve"])
    parser.add_argument("--work", type=Path, required=True, help="放分析結果與標記的資料夾")
    parser.add_argument("--photos", type=Path, help="照片資料夾，只讀取")
    parser.add_argument("--exiftool", type=Path)
    parser.add_argument("--models", type=Path)
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--open", action="store_true", help="用預設瀏覽器打開")
    a = parser.parse_args()
    if a.command == "analyse":
        if a.work.resolve().is_relative_to(a.photos.resolve()):
            parser.error("--work 不能放在照片資料夾裡")
        analyse(a.photos.resolve(), a.work.resolve(), a.exiftool.resolve(), a.models.resolve(), a.workers,
                lambda text: print(text, flush=True))
        return
    server = make_server(a.work.resolve(), a.port)
    url = f"http://127.0.0.1:{a.port}/"
    print(f"Birdy 在 {url}，關掉這個視窗就會停止", flush=True)
    if a.open:
        webbrowser.open(url)
    server.serve_forever()


main()
