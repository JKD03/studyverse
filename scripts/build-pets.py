"""Builds public/pets from the Frakassets Free Pets Pack (CC BY 4.0).

    python scripts/build-pets.py <path to the unzipped pack> [--only cat,fox] [--proof <folder for PNG proofs>]

Needs numpy, scipy, opencv-python and pillow. The pack's largest art is 64px pixel art. This redraws it:

1. Smooth shapes. Every colour becomes a soft mask at 8x and the strongest mask wins at each point,
   so edges come out as clean curves.
2. In-between frames. Motion between two drawings is measured, both sets of masks are moved part of
   the way and blended *before* the strongest wins, so in-betweens are as crisp as the originals.
   Where a pet turns or spins too far to follow, the original drawing is simply held.
3. Fur, skin and eyes (pet_fur.py), over a soft contact shadow.

For each pet it writes <id>.webp (324px frames), <id>-small.webp (162px frames) and
<id>-still.webp (the four portrait frames, 396px). The layout must match src/lib/pet-sprites.ts.
"""
import argparse
import os
from multiprocessing import Pool
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, label

import pet_fur

PETS = {
    "bunny": "bunny-white", "cat": "cat-orange", "duckling": "duckling-yellow", "fox": "fox-red", "frog": "frog-green",
    "hamster": "hamster-golden", "hedgehog": "hedgehog-brown", "piglet": "piglet-pink", "puppy": "puppy-shiba", "turtle": "turtle-green",
}
ART, PAD = 64, 4  # the pack's frame, and room we add on every side for fur to stick out
FRAME, UP, OUT, COLUMNS, SLEEP_FRAMES = ART + 2 * PAD, 8, 4, 16, 16  # UP: working size; OUT: size for measuring motion
FULL, SMALL, STILL = 324, 162, 396
# In-betweens whose two sides disagree by more than this (the pet turned or spun) are dropped, and
# the artist's drawing is held for that beat instead. Found by eye: above it, faces start to double.
# Side views have less face to go wrong, the hedgehog's spines always
# disagree a little, and the turtle is so smooth that a small disagreement already shows.
MAX_DOUBT = {"South": 4.2, "East": 5.0, "West": 5.0}
LEEWAY = {"hedgehog": 1.5, "turtle": 0.9}
# Our rows, in order, and the pack's row for each (Happy, Idle, Sleep, Walk x South, East, North, West).
ROWS = {"idle_South": 4, "idle_East": 5, "idle_West": 7, "happy_South": 0, "sleep_South": 8, "walk_East": 13, "walk_West": 15}
STILLS = [("idle_South", 0), ("sleep_South", 0), ("happy_South", 2), ("happy_South", 3)]
ROOT = Path(__file__).resolve().parent.parent
BIG = FRAME * UP


def load(pack: Path, src: str):
    layer = lambda k: np.array(Image.open(pack / src / f"{src}_64px_scroller_{k}.png").convert("RGBA"))
    lit, shine, shadow = layer("outline_lit"), layer("outline_shine"), layer("shadow")
    a = shine[..., 3:] / 255
    body = np.dstack([np.round(lit[..., :3] * (1 - a) + shine[..., :3] * a).astype(np.uint8), np.where(lit[..., 3] < 128, 0, 255)])
    body[body[..., 3] == 0] = 0
    colours, index = np.unique(body.reshape(-1, 4), axis=0, return_inverse=True)
    return colours, index.reshape(body.shape[:2]), shadow[..., 3] > 0


def epx(p):
    """One pass of Scale2x: rounds staircase edges without inventing colours."""
    q = np.pad(p, 1, mode="edge")
    a, b, c, d = q[:-2, 1:-1], q[1:-1, 2:], q[1:-1, :-2], q[2:, 1:-1]
    o = np.repeat(np.repeat(p, 2, 0), 2, 1)
    o[::2, ::2] = np.where((c == a) & (c != d) & (a != b), a, p)
    o[::2, 1::2] = np.where((a == b) & (a != c) & (b != d), b, p)
    o[1::2, ::2] = np.where((d == c) & (d != b) & (c != a), c, p)
    o[1::2, 1::2] = np.where((b == d) & (b != a) & (d != c), b, p)
    return o


def masks(f, colours):
    clear = int(np.flatnonzero(colours[:, 3] == 0)[0])
    # Tiny marks (eye glints, pupils) get extra weight so smoothing doesn't swallow them.
    weight = np.ones(f.shape, np.float32)
    for c in np.unique(f):
        if c != clear:
            parts, _ = label(f == c, structure=np.ones((3, 3)))
            size = np.bincount(parts.ravel())
            weight[(parts > 0) & (size[parts] <= 2)] = 1.6
    weight = np.repeat(np.repeat(weight, UP, 0), UP, 1)
    up = np.repeat(np.repeat(epx(f), UP // 2, 0), UP // 2, 1)
    # Dark colours are the one-pixel outlines: a small bias keeps them unbroken.
    luma = colours[:, :3] @ np.array([0.3, 0.59, 0.11]) / 255
    bias = np.where(colours[:, 3] == 0, 1, 1 + 0.18 * np.clip(1 - luma * 2.2, 0, 1))
    m = np.zeros((len(colours), BIG, BIG), np.float32)
    for c in np.unique(up):
        m[c] = gaussian_filter((up == c) * weight, 0.45 * UP) * bias[c]
    return m


def render(m, colours):
    """Strongest mask wins, then average down for smooth edges (premultiplied)."""
    win = colours[m.argmax(0)].astype(np.float32)
    win[..., :3] *= win[..., 3:] / 255
    q = UP // OUT
    return win.reshape(BIG // q, q, BIG // q, q, 4).mean((1, 3))


def shift(img, t):
    return cv2.warpAffine(img, np.float32([[1, 0, t[0]], [0, 1, t[1]]]), img.shape[1::-1], borderMode=cv2.BORDER_REPLICATE)


def best_shift(a, b):
    """The whole-pet move from a to b, so big hops start the motion search in the right place."""
    small = lambda g: cv2.resize(g, (FRAME, FRAME), interpolation=cv2.INTER_AREA).astype(np.float32)
    a, b = small(a), small(b)
    cost = {(x, y): np.abs(shift(a, (x, y)) - b).mean() for x in range(-9, 10) for y in range(-14, 15)}
    x, y = min(cost, key=cost.get)
    return x * OUT, y * OUT


def flow(a, b, t):
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    dis.setFinestScale(1)
    dis.setPatchSize(12)
    dis.setPatchStride(3)
    dis.setVariationalRefinementAlpha(40)
    f = dis.calc(shift(a, t), b, None)
    f = cv2.GaussianBlur(shift(f, (-t[0], -t[1])), (0, 0), 3)
    return f + np.float32(t)


def warp(img, f):
    h, w = img.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    return cv2.remap(img, x + f[..., 0], y + f[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def grey(pm):
    g = (pm[..., :3] + 110 * (1 - pm[..., 3:] / 255)) @ np.array([0.4, 0.4, 0.2])
    return cv2.GaussianBlur(g.astype(np.uint8), (5, 5), 1)


def between(ma, mb, ia, ib, at, colours):
    """The drawing a fraction `at` of the way from a to b, and how well the two warps agree."""
    ga, gb = grey(ia), grey(ib)
    best = None
    for t in {(0, 0), best_shift(ga, gb)}:
        f, g = flow(ga, gb, t), flow(gb, ga, (-t[0], -t[1]))
        # Flow is known at a's (or b's) pixels; carry it to where those pixels are at time `at`.
        fa, fb = -f * at, -g * (1 - at)
        for _ in range(3):
            fa, fb = -warp(f, fa) * at, -warp(g, fb) * (1 - at)
        err = float(np.abs(warp(ga, fa).astype(np.float32) - warp(gb, fb)).mean())
        if best is None or err < best[0]:
            best = err, fa, fb
    err, fa, fb = best
    grow = lambda v: cv2.resize(v, (BIG, BIG), interpolation=cv2.INTER_LINEAR) * (UP / OUT)
    fa, fb = grow(fa), grow(fb)
    m = np.zeros_like(ma)
    for c in range(len(ma)):
        if ma[c].any() or mb[c].any():
            m[c] = warp(ma[c], fa) * (1 - at) + warp(mb[c], fb) * at
    return m.argmax(0), err


def with_shadow(body, shadow):
    """The contact shadow at the pack's 20%, softened, under the pet. Takes straight colour, returns premultiplied."""
    # Drawn a little smaller and off the bottom edge, or the soft rim would be cut off by the frame.
    ys, xs = np.nonzero(shadow > 0.5)
    cx, cy, k = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2, 0.88
    lift = max(0.0, cy + (ys.max() - cy) * k - (FRAME - 4.5))
    grid = np.float32([[k * UP, 0, (cx * (1 - k) + 0.5) * UP], [0, k * UP, (cy * (1 - k) + 0.5 - lift) * UP]])
    s = cv2.warpAffine(shadow, grid, (BIG, BIG), flags=cv2.INTER_LINEAR)
    s = np.clip(cv2.GaussianBlur(s, (0, 0), 1.1 * UP), 0, 1) * 51
    a = body[..., 3:] / 255
    return np.dstack([body[..., :3] * a, body[..., 3:] + s[..., None] * (1 - a)]).astype(np.float32)


def sized(pm, size):
    """Shrinks a premultiplied frame and returns straight 8-bit colour."""
    pm = cv2.resize(pm, (size, size), interpolation=cv2.INTER_AREA)
    a = pm[..., 3:]
    return np.dstack([np.where(a > 0, pm[..., :3] * 255 / np.maximum(a, 1e-3), 0), a]).round().clip(0, 255).astype(np.uint8)


def packed(sheet, path, quality):
    """Saves as WebP. Transparency is most of the size of a furry picture, so it gets fewer levels: fine
    ones for the soft shadow, eight for the hair. The file then keeps those exactly, without banding."""
    a = sheet[..., 3].astype(int)
    sheet[..., 3] = np.where(a <= 54, a // 3 * 3, 54 + np.round((a - 54) / 201 * 7) * 201 / 7)
    Image.fromarray(sheet).save(path, quality=quality, alpha_quality=100, method=4)


def build_row(job):
    pack, pet, key = job
    cv2.setNumThreads(1)
    colours, index, shadows = load(pack, PETS[pet])
    coat, side = pet_fur.Coat(pet, colours), key.split("_")[1]
    clear = int(np.flatnonzero(colours[:, 3] == 0)[0])
    cells = [np.s_[ROWS[key] * ART:(ROWS[key] + 1) * ART, c * ART:(c + 1) * ART] for c in range(12)]
    n = max(c + 1 for c in range(12) if colours[index[cells[c]]][..., 3].any())
    m = [masks(np.pad(index[cells[c]], PAD, constant_values=clear), colours) for c in range(n)]
    flat = [render(x, colours) for x in m]
    shade = [np.pad(shadows[cells[c]], PAD).astype(np.float32) for c in range(n)]
    asleep = key.startswith("sleep")
    lids = coat.lids([x.argmax(0) for x in m]) if asleep else None
    total = SLEEP_FRAMES if asleep else n * 2
    frames, stills, held, rest, last = [], {}, [], None, None
    for i in range(total):
        at = i * n / total
        a, frac = int(at), at % 1
        b = (a + 1) % n
        hold = False
        if frac == 0:
            idx = m[a].argmax(0)
        else:
            idx, err = between(m[a], m[b], flat[a], flat[b], frac, colours)
            hold = err > MAX_DOUBT[side] * LEEWAY.get(pet, 1)
            if hold:
                held.append((round(err, 1), key, i))
                idx = m[a].argmax(0)
        fur, rest = (last, rest) if hold else coat.draw(idx, side, rest, lids)
        last = fur
        done = with_shadow(fur, shade[a] * (1 - frac) + shade[b] * frac)
        frames.append((sized(done, FULL), sized(done, SMALL)))
        if (key, a) in STILLS and frac == 0:
            stills[key, a] = sized(done, STILL)
    return pet, key, frames, stills, held


def save(pet, rows, proof):
    out = ROOT / "public" / "pets"
    for k, (size, name) in enumerate(((FULL, pet), (SMALL, f"{pet}-small"))):
        sheet = np.zeros((len(ROWS) * size, COLUMNS * size, 4), np.uint8)
        for r, key in enumerate(ROWS):
            for i, f in enumerate(rows[key][0]):
                sheet[r * size:(r + 1) * size, i * size:(i + 1) * size] = f[k]
        packed(sheet, out / f"{name}.webp", 74 if k == 0 else 72)
        if proof and not k:
            Image.fromarray(sheet).save(Path(proof) / f"proof-{pet}.png", compress_level=1)
    stills = {k: v for r in rows.values() for k, v in r[1].items()}
    packed(np.hstack([stills[s] for s in STILLS]), out / f"{pet}-still.webp", 82)


if __name__ == "__main__":
    args = argparse.ArgumentParser()
    args.add_argument("pack", type=Path)
    args.add_argument("--only", default=",".join(PETS))
    args.add_argument("--proof")
    args = args.parse_args()
    jobs = [(args.pack, p, key) for p in args.only.split(",") for key in ROWS]
    done = {}
    with Pool(max(1, (os.cpu_count() or 4) * 3 // 4)) as pool:
        for pet, key, frames, stills, held in pool.imap_unordered(build_row, jobs):
            rows = done.setdefault(pet, {})
            rows[key] = frames, stills, held
            if len(rows) == len(ROWS):
                pool.apply_async(save, (pet, rows, args.proof), error_callback=print)
                print(f"{pet}: held {sum((r[2] for r in done.pop(pet).values()), [])}", flush=True)
        pool.close()
        pool.join()
