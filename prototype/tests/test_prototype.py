from __future__ import annotations

import http.client
import json
import subprocess
import threading
from pathlib import Path

import pytest

from birdy_prototype.analyse import file_state
from birdy_prototype.metadata import RAW_SUFFIXES, parse_shot, read_shots, split_bursts, embedded_jpeg
from birdy_prototype.server import make_server

ROW: dict[str, object] = {
    "SourceFile": "./2026-11-14/A.CR3", "Model": "Canon EOS R5m2", "SubSecDateTimeOriginal": "2026:11:14 10:00:00.00+08:00",
    "ISO": 800, "ImageWidth": 8192, "ImageHeight": 5464, "Orientation": 1, "AFImageWidth": 8192, "AFImageHeight": 5464,
    "AFAreaXPositions": "-2048", "AFAreaYPositions": "1366", "AFAreaWidths": "192", "AFAreaHeights": "192",
    "AFPointsInFocus": "0", "AFTrackingArea": "2048 1366 40 40", "AFTrackingTarget": "Eye",
}


def test_af_box_above_the_centre_has_positive_canon_y() -> None:
    left, top, width, height = parse_shot(ROW).af_boxes[0]
    assert left + width / 2 == pytest.approx(0.25)
    assert top + height / 2 == pytest.approx(0.25)


def test_tracking_area_of_a_cropped_photo_counts_from_the_full_frame() -> None:
    box = parse_shot({**ROW, "ImageWidth": 5088, "ImageHeight": 3392, "AFTrackingArea": "4096 2732 40 40"}).tracking_box
    assert box is not None
    assert box[0] + box[2] / 2 == pytest.approx(0.5)
    assert box[1] + box[3] / 2 == pytest.approx(0.5)


def test_an_area_without_a_tracked_subject_is_not_a_tracking_box() -> None:
    assert parse_shot({**ROW, "AFTrackingTarget": "None"}).tracking_box is None


def test_half_a_second_starts_a_new_burst_and_folders_never_share_one() -> None:
    def shot(name: str, second: str) -> dict[str, object]:
        return {**ROW, "SourceFile": f"./{name}", "SubSecDateTimeOriginal": f"2026:11:14 10:00:{second}+08:00"}
    rows = [shot("a/1.CR3", "00.00"), shot("a/2.CR3", "00.49"), shot("a/3.CR3", "00.99"), shot("b/4.CR3", "01.00")]
    assert [[s.path for s in b] for b in split_bursts([parse_shot(r) for r in rows])] == [["a/1.CR3", "a/2.CR3"], ["a/3.CR3"], ["b/4.CR3"]]


def test_exiftool_only_ever_gets_read_options(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    calls: list[list[str]] = []

    def run(command: list[str], **_: object) -> subprocess.CompletedProcess[object]:
        calls.append(command)
        return subprocess.CompletedProcess(command, 0, b"jpeg" if "-b" in command else json.dumps([ROW]), "")
    monkeypatch.setattr(subprocess, "run", run)
    read_shots(Path("exiftool"), tmp_path, [Path("A.CR3")])
    embedded_jpeg(Path("exiftool"), tmp_path / "A.CR3")
    options = [word for call in calls for word in call[1:] if word.startswith("-")]
    assert not [o for o in options if "=" in o or "<" in o or o in {"-o", "-w", "-W", "-overwrite_original", "-tagsFromFile"}]


@pytest.fixture
def port(tmp_path: Path) -> object:
    (tmp_path / "library.json").write_text(json.dumps({"root": "data", "photos": [{"path": "A.CR3"}]}))
    server = make_server(tmp_path, 0)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield server.server_address[1]
    server.shutdown()


def ask(port: int, method: str, path: str, body: object = None, **headers: str) -> tuple[int, bytes]:
    link = http.client.HTTPConnection("127.0.0.1", port)
    link.request(method, path, None if body is None else json.dumps(body), headers)
    reply = link.getresponse()
    return reply.status, reply.read()


def test_the_last_mark_counts_and_every_change_is_kept(port: int, tmp_path: Path) -> None:
    kind = {"Content-Type": "application/json"}
    for choice in ("keep", "reject"):
        assert ask(port, "POST", "/api/marks", {"path": "A.CR3", "mark": {"choice": choice}, "shown": {}}, **kind)[0] == 200
    assert json.loads(ask(port, "GET", "/api/marks")[1]) == {"A.CR3": {"choice": "reject"}}
    assert len((tmp_path / "marks.jsonl").read_text().splitlines()) == 2


def test_other_sites_cannot_read_or_mark(port: int) -> None:
    assert ask(port, "GET", "/api/library", Host="evil.example")[0] == 403
    assert ask(port, "POST", "/api/marks", {"path": "A.CR3"}, **{"Content-Type": "text/plain"})[0] == 403


@pytest.mark.parametrize("path", ["/../requirements.txt", "/image/full/..%2f..", "/image/full/9", "/image/raw/0"])
def test_only_listed_files_are_served(port: int, path: str) -> None:
    assert ask(port, "GET", path)[0] == 404


def test_a_changed_original_is_noticed(tmp_path: Path) -> None:
    photo = tmp_path / f"A{next(iter(RAW_SUFFIXES))}"
    photo.write_bytes(b"one")
    before = file_state(tmp_path, [Path(photo.name)])
    photo.write_bytes(b"three")
    assert file_state(tmp_path, [Path(photo.name)]) != before
