"""Turns one flat, redrawn pet frame into a furry one. Used by build-pets.py.

The frame arrives as a map of palette colours at 576px. From it this makes:
- soft shading: the flat colour steps become gradients, and the outlines become creases;
- a coat: thousands of tapered hairs, each coloured by the drawing at its root, lying away from the
  face and down the body, gathered into tufts, and overhanging the edge so the outline is fur;
- details that stay bare: glossy eyes, noses, inner ears, beaks and feet. Frogs and turtles get
  dappled, shiny skin instead of hair.

Hairs keep their identity from frame to frame and ride along with the head and body, so the coat
moves with the pet instead of flickering.
"""
import cv2
import numpy as np

EYE = "06040a"
# Per pet: `line` the outline colours, `bare` colours that never grow hair, and the coat itself
# (`lift` brightens it to make up for the shadows between hairs).
# Lengths are in the pack's pixels (a pet is about 40 tall). `stiff` hairs clump and bend less.
NOSE = "1a0e16 3a2430 5a3a48 7a5464 "
PINK = "9a5068 f0a0b0 ffc8d4 ffe8ee "
COATS = {
    "bunny": dict(line="0c0814 4a4060 5a5070 5a5470", bare=PINK, long=3.0, stiff=0.1, lift=1.1),
    "cat": dict(line="3a1a24 5a4050", bare=PINK + NOSE, long=2.8, stiff=0.3, lift=1.05),
    "duckling": dict(line="5a1e10 6a3a2a", bare="a0401a ff9a30 ffc060 ffe4a0", long=2.4, stiff=0.0, lift=1.05),
    "fox": dict(line="3a1422 544454", bare=NOSE, long=3.2, stiff=0.3, lift=1.05),
    "hamster": dict(line="0c0814 3a1a1e 5a4a5a 5a5070", bare=PINK, long=2.7, stiff=0.1, lift=1.06),
    "hedgehog": dict(line="1c1428 1a0e16", bare="3a2430 5a3a48 7a5464", long=2.0, stiff=0.4, lift=1.05, eye=12,
                     spines="3e2224 5a3a3a 8a5e44 b48662 dcb48e 1e1018"),
    "piglet": dict(line="0c0814 5a2a40 5a5070", bare=PINK + NOSE, long=1.5, stiff=0.5, lift=1.04),
    "puppy": dict(line="3a1c22 5e4448", bare=NOSE, long=2.8, stiff=0.2, lift=1.05),
    "frog": dict(line="1a0810 1a2a28", bare="", long=0),
    "turtle": dict(line="122028 1a0810 1c3c34 1e3028", bare="", long=0, shell="3e8a4a 6cb45a 1c3c34"),
}
U = 8  # our pixels per pack pixel
SIZE = 72 * U  # the pack's 64px frame with 4px of room on every side
STEP = 3.4  # spacing of hair roots
MARGIN = 96  # room for roots to ride along on big hops


def blur(x, s):
    if s >= 12:  # wide blurs look the same at a quarter of the size, and are far quicker
        w = cv2.resize(x, None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA)
        return cv2.resize(cv2.GaussianBlur(w, (0, 0), s / 4, borderType=cv2.BORDER_REPLICATE), x.shape[1::-1], interpolation=cv2.INTER_LINEAR)
    return cv2.GaussianBlur(x, (0, 0), s, borderType=cv2.BORDER_REPLICATE)


def ramp(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Coat:
    """One pet's coat: fixed hairs, drawn onto any of its frames."""

    def __init__(self, pet, colours):
        self.style = COATS[pet]
        self.rgb = colours[:, :3].astype(np.float32)
        self.solid = colours[:, 3] > 0
        names = ["%02x%02x%02x" % tuple(c) for c in colours[:, :3].astype(int)]
        pick = lambda s: np.array([n in s.split() and bool(a) for n, a in zip(names, self.solid)])
        self.line, self.bare, self.eye = pick(self.style["line"]), pick(self.style["bare"]), pick(EYE)
        self.spiny = pick(self.style.get("spines", ""))
        self.white, self.shell = pick("ffffff"), pick(self.style.get("shell", ""))
        rng = np.random.default_rng(7)
        g = np.arange(-MARGIN, SIZE + MARGIN, STEP)
        x, y = np.meshgrid(g, g)
        self.root = np.stack([x, y], -1).reshape(-1, 2) + rng.uniform(-STEP / 2, STEP / 2, (x.size, 2))
        n = len(self.root)
        self.light, self.length, self.turn = rng.normal(0, 1, n), rng.uniform(0.6, 1.2, n), rng.normal(0, 1, n)
        self.fat = rng.random(n)
        # Tufts: each hair leans to the middle of its cell of a coarse, jittered grid.
        cell = 20
        k = np.floor((self.root + MARGIN) / cell).astype(int)
        w = int((SIZE + 2 * MARGIN) / cell) + 3
        jit = rng.uniform(0.2, 0.8, (w, w, 2))
        self.tuft = (k + jit[k[:, 1].clip(0), k[:, 0].clip(0)]) * cell - MARGIN
        self.tuft_light = rng.normal(0, 1, (w, w))[k[:, 1].clip(0), k[:, 0].clip(0)]
        noise = lambda s: (lambda z: z / z.std())(blur(rng.normal(0, 1, (SIZE + 2 * MARGIN,) * 2).astype(np.float32), s))
        self.grain, self.dapple = noise(1.6), noise(9)
        rough = noise(3.2)
        self.bumps = cv2.Sobel(rough, cv2.CV_32F, 1, 0) + cv2.Sobel(rough, cv2.CV_32F, 0, 1)
        self.bumps /= self.bumps.std()
        self.plates = self.scutes(rng) if self.shell.any() else np.zeros_like(self.grain)

    @staticmethod
    def scutes(rng):
        """The plates of a shell: 0 on the seams, 1 in the middle of each plate."""
        n, w = SIZE + 2 * MARGIN, 62
        g = [(x * w + (y % 2) * w / 2, y * w * 0.8) for y in range(-1, 15) for x in range(-1, 14)]
        g = np.array(g) + rng.uniform(-6, 6, (len(g), 2))
        yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
        first = second = np.full((n, n), 1e6, np.float32)
        for x, y in g:
            d = np.hypot(xx - x, yy - y).astype(np.float32)
            first, second = np.minimum(first, d), np.minimum(second, np.maximum(first, d))
        return ramp(second - first, 1.5, 26)

    @staticmethod
    def pose(alpha):
        """Where the head and the body are: the middles of the top and bottom parts of the outline."""
        ys, xs = np.nonzero(alpha > 0.5)
        top, bottom = np.percentile(ys, [1, 99])
        cut = top + (bottom - top) * 0.5
        head, body = ys < cut, ys >= cut
        return np.array([[xs[head].mean(), ys[head].mean()], [xs[body].mean(), ys[body].mean()], [top, bottom]])

    def carry(self, p, pose, rest):
        """Moves points from the resting pose to this one, head and body each by their own shift."""
        w = ramp(p[..., 1], *(rest[2, 0] + (rest[2, 1] - rest[2, 0]) * np.array([0.3, 0.75])))[..., None]
        return p + (pose[0] - rest[0]) * (1 - w) + (pose[1] - rest[1]) * w

    def shade(self, idx):
        """Smooth colour everywhere, plus the masks for what lies on top."""
        alpha = blur(self.solid[idx].astype(np.float32), 1.2)
        eye = self.eye[idx].astype(np.float32)
        reach = self.style.get("eye", 0)
        near_eye = cv2.dilate(eye, np.ones((9 + 2 * reach,) * 2))
        if reach and eye.any():  # a mere dot in the art: give it a round eye
            _, _, _, mid = cv2.connectedComponentsWithStats(cv2.dilate(eye, np.ones((7, 7))).astype(np.uint8))
            for x, y in mid[1:]:
                cv2.circle(eye, (round(x), round(y)), reach, 1, -1)
        glint = self.white[idx] & (near_eye > 0)
        line = self.line[idx].astype(np.float32)
        fill = (self.solid[idx] & ~self.line[idx] & ~self.eye[idx] & ~glint).astype(np.float32)
        raw = self.rgb[idx]
        # Two widths: a tight one for detail, a wide one to reach under lines and past the edge.
        colour = np.zeros_like(raw)
        got = np.zeros_like(fill)
        for s, trust in ((3.4 if not self.style["long"] else 4.5, 1.0), (14, 0.03), (40, 0.0005)):
            w = blur(fill, s) * trust
            colour += blur(raw * fill[..., None], s) * trust
            got += w
        colour /= np.maximum(got, 1e-6)[..., None]
        inside = ramp(blur(alpha, 7), 0.45, 0.95)
        crease = np.clip(blur(line * inside, 3.2 if self.style["long"] else 2.2) * 1.5, 0, 1)
        eye = ramp(blur(eye if reach else np.maximum(eye, glint), 2.2), 0.35, 0.65)
        # An outline belongs to the bare part it surrounds, so beaks and feet don't grow a fringe.
        bald = self.bare[idx].astype(np.float32)
        bald = np.maximum(bald, line * (blur(bald, 5) > blur(fill * (1 - bald), 5)))
        bare = ramp(blur(bald, 2.5), 0.3, 0.7)
        spiny = ramp(blur(self.spiny[idx].astype(np.float32), 9), 0.35, 0.6) if self.spiny.any() else np.zeros_like(alpha)
        return alpha, colour, crease, eye, bare, spiny

    def lie(self, alpha, eye, side):
        """Which way the coat lies: out from the middle, down, and back from the face. It is the slope
        of one height field, which is returned too: drawing hairs from high to low overlaps them properly."""
        yy, xx = np.mgrid[0:SIZE, 0:SIZE].astype(np.float32)
        h = 0.55 * yy - 260 * blur(alpha, 26)
        if side != "South":
            h += xx * (-0.75 if side == "East" else 0.75)
        elif eye.sum() > 60:
            cx, cy = (xx * eye).sum() / eye.sum(), (yy * eye).sum() / eye.sum() + 22
            h += 140 * np.tanh(np.hypot(xx - cx, yy - cy) / 95)
        h = blur(h, 6)
        d = np.dstack([np.gradient(h, axis=1), np.gradient(h, axis=0)])
        return d / (np.linalg.norm(d, axis=2, keepdims=True) + 1e-6), h

    def lids(self, frames):
        """Where a sleeping pet's two closed eyes go, from every sleeping drawing together. The art leaves
        them as slits of a pixel or two that come and go, so they are drawn as steady curves instead."""
        rest = self.pose(self.solid[frames[0]].astype(np.float32))
        spots = []
        for idx in frames:
            ys, xs = np.nonzero(self.eye[idx])
            move = self.pose(self.solid[idx].astype(np.float32))[0] - rest[0]
            spots.append(np.stack([xs, ys], 1) - move)
        spots = np.concatenate(spots).astype(np.float32)
        stop = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, 0.1)
        return cv2.kmeans(spots, 2, None, stop, 5, cv2.KMEANS_PP_CENTERS)[2]

    def draw(self, idx, side, rest=None, lids=None):
        """The furry frame as straight RGBA floats at 576px, and its pose (pass the first one back as `rest`)."""
        alpha, colour, crease, eye, bare, spiny = self.shade(idx)
        if lids is not None:
            eye = np.zeros_like(eye)
        pose = self.pose(alpha)
        rest = pose if rest is None else rest
        rim = 1 - ramp(blur(alpha, 9), 0.5, 0.98)
        light = 1 - 0.42 * crease - 0.16 * rim
        yy, xx = np.mgrid[0:SIZE, 0:SIZE].astype(np.float32)
        # The noise fields ride along with the pet too (this inverse is close enough for small moves).
        back = np.stack([xx, yy], -1)
        back = back - (self.carry(back, pose, rest) - back)
        ride = lambda f: cv2.remap(f, (back[..., 0] + MARGIN).astype(np.float32), (back[..., 1] + MARGIN).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        under = colour * light[..., None]
        if self.style["long"]:
            canvas = np.dstack([under * 0.86, alpha * 255]).clip(0, 255).astype(np.uint8)
            canvas = self.hairs(canvas, colour, light, alpha, eye, bare, spiny, *self.lie(alpha, eye, side), pose, rest)
            canvas = canvas.astype(np.float32)
        else:
            canvas = np.dstack([self.skin(under, alpha, crease, idx, ride), alpha * 255])
        # Bare parts: smooth, a little lit from the top left.
        dome = blur(bare, 5)
        lit = (cv2.Sobel(dome, cv2.CV_32F, 1, 0) + cv2.Sobel(dome, cv2.CV_32F, 0, 1)) * 0.5
        smooth = colour * (1 - 0.3 * crease)[..., None] * (1 + np.clip(lit, -0.15, 0.25))[..., None]
        k = (bare * 0.88)[..., None]
        canvas[..., :3] = canvas[..., :3] * (1 - k) + smooth * k
        self.eyes(canvas, eye)
        if lids is not None:
            shut = np.zeros((SIZE, SIZE), np.uint8)
            for x, y in lids + (pose[0] - rest[0]):
                cv2.ellipse(shut, (int(x * 16), int((y - 5) * 16)), (15 * 16, 10 * 16), 0, 20, 160, 255, 5, cv2.LINE_AA, 4)
            k = blur(shut.astype(np.float32) / 255, 0.8)[..., None]
            soft = blur(k[..., 0], 5)[..., None] * 0.5
            canvas[..., :3] = canvas[..., :3] * (1 - soft) * (1 - k) + np.float32([34, 20, 26]) * k
        return canvas.clip(0, 255), rest

    def hairs(self, canvas, colour, light, alpha, eye, bare, spiny, lie, height, pose, rest):
        p = self.carry(self.root, pose, rest)
        t = self.carry(self.tuft, pose, rest)
        ij = np.round(p).astype(int)
        ok = ((ij >= 0) & (ij < SIZE)).all(1)
        ij = ij.clip(0, SIZE - 1)
        at = lambda f: f[ij[:, 1], ij[:, 0]]
        ok &= (at(alpha) > 0.55) & (at(eye) < 0.2) & (at(bare) < 0.4)
        near_eye = blur(eye, 7)
        spike = at(spiny)
        # Shorter on the face, near the eyes and bare parts; much longer for spines.
        ln = self.style["long"] * U * self.length * (1 - 0.75 * np.clip(at(near_eye) * 3, 0, 1)) * (1 - 0.4 * np.clip(at(blur(bare, 8)) * 2, 0, 1))
        ln = ln * (1 - spike) + 5.4 * U * self.length * spike
        d = at(lie).astype(np.float64)
        lean = 0.10 * self.turn
        c, s = np.cos(lean * (2 - spike)), np.sin(lean * (2 - spike))
        d = np.stack([d[:, 0] * c - d[:, 1] * s, d[:, 0] * s + d[:, 1] * c], 1)
        tip = p + d * ln[:, None]
        pull = (0.42 * (1 - self.style["stiff"]) * (1 - spike))[:, None]
        tip = tip * (1 - pull) + (t + d * ln[:, None]) * pull
        # Paws stay on the ground and nothing pokes out of the frame.
        low = np.array([np.full(len(p), 5.0), 5 + 5 * self.fat]).T
        high = np.array([np.full(len(p), SIZE - 6.0), np.minimum(np.nonzero(alpha.max(1) > 0.5)[0].max() - 4 + 11 * self.fat, SIZE - 6)]).T
        way = tip - p
        room = np.where(way > 0, high - p, p - low) / np.maximum(np.abs(way), 1e-3)
        tip = p + way * np.clip(room.min(1), 0.12, 1)[:, None]
        mid = (p + tip) / 2 + np.stack([-d[:, 1], d[:, 0]], 1) * (self.turn * 0.07 * ln)[:, None]
        base = at(colour) * at(light)[:, None] * self.style["lift"]
        tone = 1 + (0.075 + 0.13 * spike) * self.light + 0.06 * self.tuft_light
        # Outer and lower hairs first, so the coat overlaps like shingles.
        order = np.flatnonzero(ok)
        order = order[np.argsort(-at(height)[order], kind="stable")]
        q = 16
        P, M, T = (np.round(v * q).astype(int).tolist() for v in (p, mid, tip))
        shades = lambda f: np.hstack([(base * f[:, None]).clip(0, 255), np.full((len(base), 1), 255.0)]).tolist()
        dark, body, bright = shades(tone * (0.79 - 0.35 * spike)), shades(tone * (1 - 0.12 * spike)), shades(tone * (1.09 + 0.36 * spike))
        thick = (1 + (self.fat > 0.55) + (spike > 0.5)).astype(int).tolist()
        aa = cv2.LINE_AA
        for i in order.tolist():
            a, m, b, w = P[i], M[i], T[i], thick[i]
            cv2.line(canvas, (a[0] + q, a[1] + q), (m[0] + q + 8, m[1] + q), dark[i], w, aa, 4)
            cv2.line(canvas, a, m, body[i], w, aa, 4)
            cv2.line(canvas, m, b, bright[i], 1 if w < 3 else 2, aa, 4)
        return canvas

    def skin(self, under, alpha, crease, idx, ride):
        """Smooth, damp skin: dapples, small bumps, shell plates, and a sheen where it faces the light."""
        dapple, grain, bumps = ride(self.dapple), ride(self.grain), ride(self.bumps)
        shell = np.zeros_like(alpha)
        if self.shell.any():  # the wide blur takes in the highlight on top of the shell
            is_shell = self.shell[idx].astype(np.float32)
            shell = np.maximum(blur(is_shell, 4), ramp(blur(is_shell, 17) / (blur(alpha, 17) + 0.02), 0.42, 0.62))
        spots = ramp(dapple, 0.65, 1.25) * (1 - shell)
        out = under * (1 - 0.2 * spots + 0.022 * grain + 0.036 * bumps * (1 - shell))[..., None]
        plates = ride(self.plates)
        edge = np.clip(cv2.Sobel(plates, cv2.CV_32F, 1, 0) + cv2.Sobel(plates, cv2.CV_32F, 0, 1), -0.5, 0.5)
        out *= (1 + shell * (0.3 * plates - 0.27 + 0.3 * edge))[..., None]
        lum = blur(under.mean(2), 5)
        facing = ramp(lum, np.percentile(lum[alpha > 0.5], 80), np.percentile(lum[alpha > 0.5], 99.5))
        sheen = facing * (0.13 + 0.07 * np.clip(bumps, -1, 2)) * (1 - 0.5 * shell)
        return out + (255 - out) * np.clip(sheen, 0, 0.5)[..., None]

    @staticmethod
    def eyes(canvas, eye):
        """Deep, glossy eyes: a warm glow at the bottom, a big glint top left and a small one opposite."""
        solid = (eye > 0.5).astype(np.uint8)
        halo = blur(eye, 3.5) * (1 - eye) * 0.55
        canvas[..., :3] *= (1 - halo)[..., None]
        n, parts, stats, mid = cv2.connectedComponentsWithStats(solid)
        ink = np.zeros((SIZE, SIZE, 3), np.float32) + np.float32([16, 11, 18])
        yy, xx = np.mgrid[0:SIZE, 0:SIZE].astype(np.float32)
        for k in range(1, n):
            x, y, w, h, area = stats[k]
            if area < 120:
                continue
            u, v = (xx - x - w / 2) / (w / 2), (yy - y - h / 2) / (h / 2)
            mine = cv2.dilate((parts == k).astype(np.uint8), np.ones((5, 5)))[..., None]
            glow = np.exp(-((u / 0.75) ** 2 + ((v - 0.62) / 0.42) ** 2))
            ink += mine * glow[..., None] * np.float32([92, 58, 40])
            for (gu, gv, r, a) in ((-0.32, -0.38, 0.30, 1.0), (0.34, 0.34, 0.13, 0.6)):
                g = 1 - ramp(np.hypot((u - gu) * w, (v - gv) * h) / max(w, h), r * 0.8, r * 1.15)
                ink += mine * (g * a)[..., None] * (255 - ink)
        canvas[..., :3] = canvas[..., :3] * (1 - eye[..., None]) + ink * eye[..., None]
        canvas[..., 3] = np.maximum(canvas[..., 3], eye * 255)
