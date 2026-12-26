"""Edge width at the eye, in photo pixels: lower is sharper. Same measure as the eye-sharpness review test."""

from __future__ import annotations

import math
from collections.abc import Sequence

import numpy as np
from numpy.typing import NDArray
from PIL import Image

Plane = NDArray[np.float32]
SX = [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]]
SY = [[-1, -2, -1], [0, 0, 0], [1, 2, 1]]
BLUR = [[1 / 16, 2 / 16, 1 / 16], [2 / 16, 4 / 16, 2 / 16], [1 / 16, 2 / 16, 1 / 16]]


def edge_width(photo: Image.Image, x: float, y: float, eye_width: float) -> float:
    """Local brightness step divided by the steepest slope around pixel (x, y)."""
    half = max(12.0, eye_width)
    box = (max(0, int(x - half)), max(0, int(y - half)),
           min(photo.width, int(x + half)), min(photo.height, int(y + half)))
    grey = np.asarray(photo.crop(box).convert("L"), np.float32)
    smooth = convolve(grey, BLUR)
    slope = np.hypot(convolve(smooth, SX), convolve(smooth, SY)) / 8
    steepest = np.sort(slope.ravel())[-max(5, int(slope.size * 0.02)):]
    step = float(np.percentile(smooth, 98) - np.percentile(smooth, 2))
    return step / max(float(np.median(steepest)), 1e-6) if math.isfinite(step) else math.inf


def convolve(a: Plane, kernel: Sequence[Sequence[float]]) -> Plane:
    out = np.zeros((a.shape[0] - 2, a.shape[1] - 2), np.float32)
    for i in range(3):
        for j in range(3):
            if kernel[i][j]:
                out += kernel[i][j] * a[i:a.shape[0] - 2 + i, j:a.shape[1] - 2 + j]
    return out
