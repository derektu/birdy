"""Reads camera metadata and embedded JPEGs through ExifTool. Only read options are ever passed."""

from __future__ import annotations

import datetime
import json
import re
import subprocess
from dataclasses import dataclass
from pathlib import Path

RAW_SUFFIXES = {".cr3"}
BURST_GAP_SECONDS = 0.5
FULL_FRAME = {"Canon EOS R5m2": (8192, 5464), "Canon EOS R5 Mark II": (8192, 5464)}
TAGS = [
    "-Model", "-SubSecDateTimeOriginal", "-ISO", "-ImageWidth", "-ImageHeight", "-Orientation#",
    "-AFImageWidth", "-AFImageHeight", "-AFAreaXPositions", "-AFAreaYPositions", "-AFAreaWidths",
    "-AFAreaHeights", "-AFPointsInFocus", "-AFTrackingArea", "-AFTrackingTarget",
]

Box = list[float]


@dataclass(frozen=True)
class Shot:
    path: str
    seconds: float
    iso: int
    width: int
    height: int
    orientation: int
    af_boxes: list[Box]
    tracked: str
    tracking_box: Box | None


def raw_files(root: Path) -> list[Path]:
    return sorted(p.relative_to(root) for p in root.rglob("*")
                  if p.suffix.lower() in RAW_SUFFIXES and not p.name.startswith("."))


def read_shots(exiftool: Path, root: Path, paths: list[Path]) -> list[Shot]:
    if not paths:
        return []
    names = "\n".join(f"./{p.as_posix()}" for p in paths)
    done = subprocess.run([str(exiftool), "-j", *TAGS, "-@", "-"], input=names, cwd=root,
                          capture_output=True, text=True, check=False)
    if not done.stdout:
        raise RuntimeError(done.stderr or "ExifTool 沒有輸出")
    return [parse_shot(row) for row in json.loads(done.stdout)]


def embedded_jpeg(exiftool: Path, raw: Path) -> bytes:
    done = subprocess.run([str(exiftool), "-b", "-JpgFromRaw", str(raw)], capture_output=True, check=False)
    if not done.stdout:
        raise RuntimeError(f"{raw.name}: 沒有內嵌的原尺寸 JPEG")
    return done.stdout


def parse_shot(row: dict[str, object]) -> Shot:
    width, height = int(str(row["ImageWidth"])), int(str(row["ImageHeight"]))
    tracked = str(row.get("AFTrackingTarget", "None"))
    return Shot(
        path=str(row["SourceFile"]).removeprefix("./"),
        seconds=to_seconds(str(row["SubSecDateTimeOriginal"])),
        iso=int(float(str(row.get("ISO", 0)))),
        width=width,
        height=height,
        orientation=int(str(row.get("Orientation", 1))),
        af_boxes=af_boxes(row),
        tracked=tracked,
        tracking_box=tracking_box(row, width, height),
    )


def numbers(value: object) -> list[float]:
    return [float(n) for n in re.findall(r"-?\d+(?:\.\d+)?", str(value))]


def af_boxes(row: dict[str, object]) -> list[Box]:
    """In-focus AF boxes as [left, top, width, height], 0 to 1. Canon counts from the centre with Y upwards."""
    if "AFImageWidth" not in row:
        return []
    w, h = float(str(row["AFImageWidth"])), float(str(row["AFImageHeight"]))
    columns = [numbers(row.get(k, "")) for k in
               ("AFAreaXPositions", "AFAreaYPositions", "AFAreaWidths", "AFAreaHeights")]
    focused = {int(n) for n in numbers(row.get("AFPointsInFocus", ""))}
    boxes = []
    for i, (x, y, bw, bh) in enumerate(zip(*columns)):
        if i in focused and bw > 0 and bh > 0:
            boxes.append([0.5 + (x - bw / 2) / w, 0.5 - (y + bh / 2) / h, bw / w, bh / h])
    return boxes


def tracking_box(row: dict[str, object], width: int, height: int) -> Box | None:
    """The tracked area. Canon stores its centre in full-frame pixels, also for cropped photos."""
    values = numbers(row.get("AFTrackingArea", ""))
    if len(values) < 4 or str(row.get("AFTrackingTarget", "None")) == "None":
        return None
    full_w, full_h = FULL_FRAME.get(str(row.get("Model")), (width, height))
    x, y = values[0] - (full_w - width) / 2, values[1] - (full_h - height) / 2
    if not (0 < x < width and 0 < y < height):
        return None
    w, h = values[2], values[3]
    return [(x - w / 2) / width, (y - h / 2) / height, w / width, h / height]


def to_seconds(text: str) -> float:
    match = re.match(r"(\d+):(\d+):(\d+) (\d+):(\d+):(\d+(?:\.\d+)?)", text)
    if match is None:
        raise ValueError(f"看不懂的拍攝時間：{text}")
    year, month, day, hour, minute = (int(g) for g in match.groups()[:5])
    day_number = datetime.date(year, month, day).toordinal()
    return day_number * 86400 + hour * 3600 + minute * 60 + float(match.group(6))


def split_bursts(shots: list[Shot]) -> list[list[Shot]]:
    bursts: list[list[Shot]] = []
    for shot in sorted(shots, key=lambda s: (str(Path(s.path).parent), s.seconds, s.path)):
        previous = bursts[-1][-1] if bursts else None
        same = (previous is not None and Path(previous.path).parent == Path(shot.path).parent
                and shot.seconds - previous.seconds < BURST_GAP_SECONDS)
        if same:
            bursts[-1].append(shot)
        else:
            bursts.append([shot])
    return bursts
