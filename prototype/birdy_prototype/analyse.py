"""Builds everything the viewer needs under the work folder. Photos themselves are only read."""

from __future__ import annotations

import io
import json
import math
import os
import statistics
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import TypedDict

from PIL import Image

from .metadata import Shot, embedded_jpeg, raw_files, read_shots, split_bursts
from .sharpness import MEASURE, head_sharpness
from .vision import BirdFinder, HeadFinder, main_bird

VERSION = 1
MIN_EYE_PIXELS = 10.0
EYE_TO_BEAK = 0.35
SIZES = {"preview": 1620, "thumb": 320}


class SeenBird(TypedDict):
    box: list[float]
    score: float


class SeenHead(TypedDict):
    eyes: list[tuple[float, float, float]]
    beak: tuple[float, float, float]
    eye: tuple[float, float, float] | None


class Seen(TypedDict):
    """What the models found in one photo. The stamp ties it to that version of the file."""
    stamp: list[int]
    size: tuple[int, int]
    birds: list[SeenBird]
    main_bird: int | None
    head: SeenHead | None


def file_state(root: Path, paths: list[Path]) -> dict[str, tuple[int, int]]:
    return {p.as_posix(): ((root / p).stat().st_size, (root / p).stat().st_mtime_ns) for p in paths}


def image_path(work: Path, kind: str, path: str) -> Path:
    return work / "images" / kind / f"{path}.jpg"


def analyse(root: Path, work: Path, exiftool: Path, models: Path, workers: int, say: Callable[[str], None]) -> None:
    paths = raw_files(root)
    before = file_state(root, paths)
    snapshot = json.dumps([VERSION, MEASURE, str(root), before])
    done = work / "analysed.json"
    if done.exists() and done.read_text() == snapshot and (work / "library.json").exists():
        say("沒有新照片")
        return
    say(f"{len(paths)} 張照片，讀取拍攝資訊…")
    bursts = split_bursts(read_shots(exiftool, root, paths))
    threads = max(1, (os.cpu_count() or 4) // workers)
    birds = BirdFinder(models / "bird.onnx", threads)
    heads = HeadFinder(models / "eye.pt", threads)

    def look(shot: Shot) -> Seen:
        record = work / "seen" / f"{shot.path}.json"
        stamp = [VERSION, *before[shot.path]]
        if record.exists():
            saved: Seen = json.loads(record.read_text())
            if saved["stamp"] == stamp:
                return saved
        result = find(root, work, exiftool, shot, birds, heads, stamp)
        write_atomic(record, json.dumps(result))
        return result

    shots = [s for burst in bursts for s in burst]
    seen: dict[str, Seen] = {}
    with ThreadPoolExecutor(workers) as pool:
        for n, (shot, result) in enumerate(zip(shots, pool.map(look, shots)), 1):
            seen[shot.path] = result
            if n % 25 == 0 or n == len(shots):
                say(f"找鳥與鳥眼 {n}/{len(shots)}")

        def measure(job: tuple[int, list[Shot]]) -> list[dict[str, object]]:
            return measure_burst(work, *job, seen)

        photos = [p for group in pool.map(measure, enumerate(bursts, 1)) for p in group]
    write_atomic(work / "library.json", json.dumps({"root": root.name, "measure": MEASURE, "photos": photos}, ensure_ascii=False))
    if file_state(root, raw_files(root)) != before:
        raise RuntimeError("原始檔在分析期間有變動，請確認是不是其他程式改的")
    write_atomic(done, snapshot)
    say("完成。原始檔的數量、大小與修改時間都沒有變")


def find(root: Path, work: Path, exiftool: Path, shot: Shot,
         birds: BirdFinder, heads: HeadFinder, stamp: list[int]) -> Seen:
    full = image_path(work, "full", shot.path)
    if not full.exists():
        write_atomic(full, embedded_jpeg(exiftool, root / shot.path))
    with Image.open(full) as opened:
        profile = opened.info.get("icc_profile")
        photo = opened.convert("RGB")
    for kind, width in SIZES.items():
        small = photo.resize((width, round(width * photo.height / photo.width)), Image.Resampling.LANCZOS, reducing_gap=3.0)
        buffer = io.BytesIO()
        small.save(buffer, "JPEG", quality=88, icc_profile=profile)
        write_atomic(image_path(work, kind, shot.path), buffer.getvalue())
    focus = focus_point(shot)
    found = birds.find(photo, focus)
    chosen = main_bird(found, focus)
    head = heads.find(photo, found[chosen].box) if chosen is not None else None
    return {
        "stamp": stamp,
        "size": (photo.width, photo.height),
        "birds": [{"box": b.box, "score": b.score} for b in found],
        "main_bird": chosen,
        "head": None if head is None else {"eyes": head.eyes, "beak": head.beak, "eye": head.best_eye()},
    }


def focus_point(shot: Shot) -> tuple[float, float] | None:
    box = shot.tracking_box or (shot.af_boxes[0] if shot.af_boxes else None)
    return None if box is None else (box[0] + box[2] / 2, box[1] + box[3] / 2)


def measure_burst(work: Path, number: int, burst: list[Shot], seen: dict[str, Seen]) -> list[dict[str, object]]:
    """One patch size for the whole burst, so its frames stay comparable."""
    tracked = [max(s.tracking_box[2] * s.width, s.tracking_box[3] * s.height)
               for s in burst if s.tracked == "Eye" and s.tracking_box]
    guessed = [w for w in (guess_eye_width(seen[s.path]) for s in burst) if w]
    width = statistics.median(tracked or guessed or [0.0])
    out = []
    for shot in burst:
        result = seen[shot.path]
        w, h = result["size"]
        camera = focus_point(shot) if shot.tracked == "Eye" else None
        model = result["head"]["eye"] if result["head"] else None
        eye = camera or ((model[0], model[1]) if model else None)
        value = None
        if eye and width >= MIN_EYE_PIXELS:
            with Image.open(image_path(work, "full", shot.path)) as photo:
                value = head_sharpness(photo, eye[0] * w, eye[1] * h, width)
        out.append({
            "path": shot.path, "folder": Path(shot.path).parent.as_posix(), "burst": number,
            "width": w, "height": h, "iso": shot.iso,
            "af": shot.af_boxes, "tracked": shot.tracked, "tracking": shot.tracking_box,
            "birds": result["birds"], "main_bird": result["main_bird"], "head": result["head"],
            "eye": eye, "eye_from": "camera" if camera else "model" if eye else None,
            "eyes_agree": agree(camera, result, w, h), "eye_px": round(width, 1), "sharpness": None if value is None else round(value, 5),
        })
    return out


def guess_eye_width(result: Seen) -> float | None:
    head = result["head"]
    if not head or not head["eye"]:
        return None
    return EYE_TO_BEAK * eye_beak_distance(head["eye"], head["beak"], *result["size"])


def eye_beak_distance(eye: tuple[float, float, float], beak: tuple[float, float, float], w: int, h: int) -> float:
    return math.hypot((eye[0] - beak[0]) * w, (eye[1] - beak[1]) * h)


def agree(camera: tuple[float, float] | None, result: Seen, w: int, h: int) -> bool | None:
    """Whether camera and model point at the same eye, within the distance from eye to beak."""
    head = result["head"]
    if camera is None or not head or not head["eye"]:
        return None
    eye = head["eye"]
    distance = math.hypot((eye[0] - camera[0]) * w, (eye[1] - camera[1]) * h)
    return distance <= eye_beak_distance(eye, head["beak"], w, h)


def write_atomic(path: Path, data: str | bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    partial = path.with_name(f"{path.name}.partial")
    partial.write_bytes(data.encode() if isinstance(data, str) else data)
    partial.replace(path)
