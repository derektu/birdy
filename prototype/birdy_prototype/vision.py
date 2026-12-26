"""Finds birds with RF-DETR and their eyes with eye-pose-v0. Both run locally through ONNX Runtime."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image

from .eye_weights import Weights, read_eye_weights

EYE_GRAPH = Path(__file__).with_name("eye-graph.onnx")
COCO_BIRD = 16
BIRD_INPUT = 512
BIRD_SCORE = 0.4
POSE_SCORE = 0.25
EYE_VISIBLE = 0.5
MEAN = np.array([0.485, 0.456, 0.406], np.float32)
STD = np.array([0.229, 0.224, 0.225], np.float32)

Box = list[float]


@dataclass(frozen=True)
class Bird:
    box: Box
    score: float


@dataclass(frozen=True)
class Head:
    """Points in 0-to-1 photo coordinates, each with the model's visibility."""
    eyes: list[tuple[float, float, float]]
    beak: tuple[float, float, float]

    def best_eye(self) -> tuple[float, float, float] | None:
        eye = max(self.eyes, key=lambda e: e[2])
        return eye if eye[2] >= EYE_VISIBLE else None


class BirdFinder:
    def __init__(self, model: Path, threads: int) -> None:
        self._session = session(model, threads)

    def find(self, photo: Image.Image, focus: tuple[float, float] | None) -> list[Bird]:
        """Whole frame first, then a closer look at the focus point; tiles only when both find nothing."""
        w, h = photo.size
        regions = [(0, 0, w, h)]
        if focus is not None:
            regions.append(window(focus[0] * w, focus[1] * h, w // 3, h // 3, w, h))
        found = [b for r in regions for b in self._detect(photo, r)]
        if not found:
            cw, ch = int(w * 0.4), int(h * 0.6)
            for cx in (0.2, 0.5, 0.8):
                for cy in (0.3, 0.7):
                    found += self._detect(photo, window(cx * w, cy * h, cw, ch, w, h))
        return merge(found)

    def _detect(self, photo: Image.Image, region: tuple[int, int, int, int]) -> list[Bird]:
        x0, y0, x1, y1 = region
        small = photo.resize((BIRD_INPUT, BIRD_INPUT), Image.Resampling.BILINEAR, box=region, reducing_gap=2.0)
        pixels = (np.asarray(small, np.float32) / 255 - MEAN) / STD
        boxes, logits = self._session.run(["pred_boxes", "logits"], {"pixel_values": pixels.transpose(2, 0, 1)[None]})
        scores = 1 / (1 + np.exp(-logits[0][:, COCO_BIRD]))
        w, h = photo.size
        birds = []
        for (cx, cy, bw, bh), score in zip(boxes[0], scores):
            if score >= BIRD_SCORE:
                birds.append(Bird([float(v) for v in (
                    (x0 + (cx - bw / 2) * (x1 - x0)) / w, (y0 + (cy - bh / 2) * (y1 - y0)) / h,
                    bw * (x1 - x0) / w, bh * (y1 - y0) / h)], float(score)))
        return birds


class HeadFinder:
    SIZE = 640

    def __init__(self, checkpoint: Path, threads: int) -> None:
        self._session = session(EYE_GRAPH, threads, read_eye_weights(checkpoint))

    def find(self, photo: Image.Image, bird: Box) -> Head | None:
        w, h = photo.size
        pad = 0.15 * max(bird[2] * w, bird[3] * h)
        x0, y0 = max(0, int(bird[0] * w - pad)), max(0, int(bird[1] * h - pad))
        x1 = min(w, int((bird[0] + bird[2]) * w + pad))
        y1 = min(h, int((bird[1] + bird[3]) * h + pad))
        scale = self.SIZE / max(x1 - x0, y1 - y0)
        size = max(1, round((x1 - x0) * scale)), max(1, round((y1 - y0) * scale))
        left, top = (self.SIZE - size[0]) // 2, (self.SIZE - size[1]) // 2
        canvas = Image.new("RGB", (self.SIZE, self.SIZE), (114, 114, 114))
        canvas.paste(photo.resize(size, Image.Resampling.BILINEAR, box=(x0, y0, x1, y1), reducing_gap=2.0), (left, top))
        pixels = np.asarray(canvas, np.float32).transpose(2, 0, 1)[None] / 255
        rows = self._session.run(None, {self._session.get_inputs()[0].name: pixels})[0][0].T
        best = rows[int(np.argmax(rows[:, 4]))]
        if best[4] < POSE_SCORE:
            return None
        points = [((float(x) - left) / scale + x0, (float(y) - top) / scale + y0, float(v))
                  for x, y, v in best[5:].reshape(-1, 3)]
        beak, left_eye, right_eye = [(x / w, y / h, v) for x, y, v in points[:3]]
        return Head([left_eye, right_eye], beak)


def session(model: Path, threads: int, weights: Weights | None = None) -> ort.InferenceSession:
    options = ort.SessionOptions()
    if weights is not None:
        options.add_external_initializers(list(weights), [ort.OrtValue.ortvalue_from_numpy(np.ascontiguousarray(w)) for w in weights.values()])
    options.intra_op_num_threads = threads
    return ort.InferenceSession(str(model), options, providers=["CPUExecutionProvider"])


def window(cx: float, cy: float, cw: int, ch: int, w: int, h: int) -> tuple[int, int, int, int]:
    x0 = int(min(max(cx - cw / 2, 0), w - cw))
    y0 = int(min(max(cy - ch / 2, 0), h - ch))
    return x0, y0, x0 + cw, y0 + ch


def merge(birds: list[Bird]) -> list[Bird]:
    """Drops repeats of one bird, including a part seen by the closer look."""
    kept: list[Bird] = []
    for bird in sorted(birds, key=lambda b: -b.box[2] * b.box[3] * b.score):
        if all(overlap(bird.box, k.box) < 0.6 for k in kept):
            kept.append(bird)
    return sorted(kept, key=lambda b: -b.score)


def overlap(a: Box, b: Box) -> float:
    """Shared area as a share of the smaller box."""
    w = min(a[0] + a[2], b[0] + b[2]) - max(a[0], b[0])
    h = min(a[1] + a[3], b[1] + b[3]) - max(a[1], b[1])
    if w <= 0 or h <= 0:
        return 0.0
    return w * h / max(1e-12, min(a[2] * a[3], b[2] * b[3]))


def main_bird(birds: list[Bird], focus: tuple[float, float] | None) -> int | None:
    if not birds:
        return None
    if focus is not None:
        x, y = focus
        for i, b in enumerate(birds):
            if b.box[0] <= x <= b.box[0] + b.box[2] and b.box[1] <= y <= b.box[1] + b.box[3]:
                return i
    return 0
