"""Detail around the eye and head, after noise and contrast are taken out: higher is sharper.

Same measure as the eye-sharpness review test, chosen on 90 photos Derek labelled.
"""

from __future__ import annotations

import math
from collections.abc import Sequence

import numpy as np
from numpy.typing import NDArray
from PIL import Image

MEASURE = "head-tenengrad-1"
Plane = NDArray[np.float32]
SX = [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]]
SY = [[-1, -2, -1], [0, 0, 0], [1, 2, 1]]
BLUR = [[1 / 16, 2 / 16, 1 / 16], [2 / 16, 4 / 16, 2 / 16], [1 / 16, 2 / 16, 1 / 16]]
NOISE = [[1, -2, 1], [-2, 4, -2], [1, -2, 1]]


def head_sharpness(photo: Image.Image, x: float, y: float, eye_width: float) -> float | None:
    """None when the area has no contrast to judge."""
    noise = noise_sigma(grey_around(photo, x, y, max(96.0, 3 * eye_width)))
    head = grey_around(photo, x, y, max(12.0, 2.5 * eye_width))
    edges = float((convolve(head, SX) ** 2 + convolve(head, SY) ** 2).mean() - 24 * noise ** 2)
    smooth = convolve(head, BLUR)
    contrast = float(np.percentile(smooth, 98) - np.percentile(smooth, 2))
    return math.log1p(max(0.0, edges) / contrast ** 2) if contrast > 0 else None


def grey_around(photo: Image.Image, x: float, y: float, half: float) -> Plane:
    box = (max(0, int(x - half)), max(0, int(y - half)), min(photo.width, int(x + half)), min(photo.height, int(y + half)))
    return np.asarray(photo.crop(box).convert("L"), np.float32)


def noise_sigma(grey: Plane) -> float:
    """Immerkaer's estimate from the calmest 32-pixel blocks."""
    a = np.abs(convolve(grey, NOISE))
    h, w = a.shape[0] // 32 * 32, a.shape[1] // 32 * 32
    calm = float(np.percentile(a[:h, :w].reshape(h // 32, 32, w // 32, 32).mean((1, 3)), 10)) if h and w else float(a.mean())
    return calm * math.sqrt(math.pi / 2) / 6


def convolve(a: Plane, kernel: Sequence[Sequence[float]]) -> Plane:
    out = np.zeros((a.shape[0] - 2, a.shape[1] - 2), np.float32)
    for i in range(3):
        for j in range(3):
            if kernel[i][j]:
                out += kernel[i][j] * a[i:a.shape[0] - 2 + i, j:a.shape[1] - 2 + j]
    return out
