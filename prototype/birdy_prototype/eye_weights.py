"""Reads the published eye-pose-v0 weights as plain numbers. Nothing stored in the file is ever run."""

from __future__ import annotations

import io
import pickle
import zipfile
from pathlib import Path

import numpy as np
from numpy.typing import NDArray

BATCH_NORM_EPSILON = 1e-3
STORAGES = {"HalfStorage": np.float16, "FloatStorage": np.float32, "LongStorage": np.int64}

Weights = dict[str, NDArray[np.float32]]


class Part:
    """Stands in for every model class in the file, and only keeps its fields."""
    fields: dict[str, object]

    def __init__(self, *_: object) -> None:
        self.fields = {}

    def __setstate__(self, state: dict[str, object]) -> None:
        self.fields = state


def read_eye_weights(checkpoint: Path) -> Weights:
    with zipfile.ZipFile(checkpoint) as archive:
        entry = next(n for n in archive.namelist() if n.endswith("/data.pkl"))
        root = entry.removesuffix("data.pkl")

        class Reader(pickle.Unpickler):
            def find_class(self, module: str, name: str) -> object:
                if name in STORAGES:
                    return STORAGES[name]
                if (module, name) == ("torch._utils", "_rebuild_tensor_v2"):
                    return rebuild
                if (module, name) == ("torch._utils", "_rebuild_parameter"):
                    return lambda data, *_: data
                if (module, name) == ("collections", "OrderedDict"):
                    return dict
                if name in {"set", "Size"}:
                    return {"set": set, "Size": tuple}[name]
                if module.startswith(("torch.nn.modules.", "ultralytics.nn.")):
                    return Part
                raise pickle.UnpicklingError(f"模型檔裡有不認得的內容：{module}.{name}")

            def persistent_load(self, pid: tuple[str, type[np.generic], str, str, int]) -> NDArray[np.generic]:
                return np.frombuffer(archive.read(f"{root}data/{pid[2]}"), pid[1])

        saved = Reader(io.BytesIO(archive.read(entry))).load()
    model = saved.get("ema") or saved["model"]
    out: Weights = {}
    collect(model, "", out)
    return out


def rebuild(storage: NDArray[np.generic], offset: int, size: tuple[int, ...], stride: tuple[int, ...], *_: object) -> NDArray[np.generic]:
    steps = [s * storage.itemsize for s in stride]
    return np.lib.stride_tricks.as_strided(storage[offset:], size, steps).copy()


def collect(part: Part, name: str, out: Weights) -> None:
    """Folds each batch normalisation into its convolution, as the exported graph expects."""
    children = part.fields.get("_modules")
    if not isinstance(children, dict):
        return
    if "conv" in children and "bn" in children:
        conv, norm = children["conv"].fields["_parameters"], children["bn"].fields
        scale = norm["_parameters"]["weight"].astype(np.float32) / np.sqrt(norm["_buffers"]["running_var"].astype(np.float32) + BATCH_NORM_EPSILON)
        mean = norm["_buffers"]["running_mean"].astype(np.float32)
        out[f"{name}conv.weight"] = conv["weight"].astype(np.float32) * scale[:, None, None, None]
        out[f"{name}conv.bias"] = norm["_parameters"]["bias"].astype(np.float32) - mean * scale
        return
    for key, child in children.items():
        own = child.fields.get("_parameters")
        if isinstance(own, dict):
            for kind in ("weight", "bias"):
                if own.get(kind) is not None:
                    out[f"{name}{key}.{kind}"] = own[kind].astype(np.float32)
        collect(child, f"{name}{key}.", out)
