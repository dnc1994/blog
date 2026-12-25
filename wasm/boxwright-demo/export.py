"""Packs a Boxwright checkpoint into the 5-bit format src/lib.rs reads.

    python export.py <boxwright repo> checkpoint.pt out.bin

Attention and MLP matrices: groups of 32 weights at 5 bits, each group with an 8-bit
scale relative to its row's largest weight. Everything else stays float32.
"""

import sys

import numpy as np
import torch

sys.path.insert(0, sys.argv[1])
from boxwright import tokenizer as tok  # noqa: E402

GROUP, LEVELS = 32, 15


def pack(w: np.ndarray) -> bytes:
    rows, cols = w.shape
    row_max = np.abs(w).max(1).astype("<f4")
    g = w.reshape(rows, cols // GROUP, GROUP)
    peak = np.abs(g).max(-1)
    best_err = np.full(peak.shape, np.inf)
    best_rel = np.zeros(peak.shape, np.uint8)
    best_val = np.zeros(g.shape, np.int8)
    for clip in np.linspace(0.8, 1.0, 9):
        rel = np.clip(np.ceil(peak * clip / row_max[:, None] * 255), 1, 255)
        step = (rel / 255 * row_max[:, None] / LEVELS)[..., None]
        val = np.clip(np.round(g / step), -LEVELS, LEVELS)
        err = ((val * step - g) ** 2).sum(-1)
        better = err < best_err
        best_err = np.where(better, err, best_err)
        best_rel = np.where(better, rel, best_rel).astype(np.uint8)
        best_val = np.where(better[..., None], val, best_val).astype(np.int8)
    codes = (best_val.reshape(-1, GROUP) + 16).astype(np.uint8)
    bits = np.unpackbits(codes[..., None], axis=-1, bitorder="little")[..., :5]
    packed = np.packbits(bits.reshape(len(codes), -1), axis=-1, bitorder="little")
    return row_max.tobytes() + best_rel.tobytes() + packed.tobytes()


def main() -> None:
    ckpt = torch.load(sys.argv[2], map_location="cpu")
    cfg, sd = ckpt["config"], {k: v.float().numpy() for k, v in ckpt["model"].items()}
    want = dict(d_model=384, n_layers=12, n_heads=6, d_ff=1024, rope="2d", rope_base=100.0)
    assert all(cfg[k] == v for k, v in want.items()), cfg
    assert (tok.BOS, tok.BUCKET0, tok.TILES) == (8, 11, "# @$.*+")
    f32 = lambda k: sd[k].astype("<f4").tobytes()  # noqa: E731
    out = [b"BOXW5B01", f32("embed.weight"), f32("head.weight"), f32("norm.weight")]
    for i in range(cfg["n_layers"]):
        b = f"blocks.{i}."
        out += [f32(b + k + ".weight") for k in ("attn_norm", "attn.q_norm", "attn.k_norm", "mlp_norm")]
        out += [pack(sd[b + k + ".weight"]) for k in ("attn.qkv", "attn.proj", "mlp.gate_up", "mlp.down")]
    data = b"".join(out)
    open(sys.argv[3], "wb").write(data)
    print(f"{sys.argv[3]}: {len(data) / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
