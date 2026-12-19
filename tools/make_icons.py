"""Génère les icônes PNG de l'appli (sans dépendance) : soleil synthwave + escalier de notes.

Usage : python tools/make_icons.py
"""
import math
import os
import struct
import zlib

OUT = os.path.join(os.path.dirname(__file__), '..', 'icons')

NOTE_COLORS = ['#ff9eb1', '#ffc097', '#ffe58f', '#b2f0a0', '#8ff0de', '#98c9ff', '#cfa8ff']


def hex2rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def mix(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def over(dst, src, alpha):
    return tuple(dst[i] * (1 - alpha) + src[i] * alpha for i in range(3))


BG_TOP, BG_BOT = hex2rgb('#140c2c'), hex2rgb('#43206a')
SUN = [hex2rgb('#ffe7a3'), hex2rgb('#ffa3c7'), hex2rgb('#c79bff')]
GRID = hex2rgb('#8fe9ff')
INK = hex2rgb('#1d1238')
BARS = [hex2rgb(c) for c in NOTE_COLORS]
STEPS = [0, 2, 4, 5, 7, 9, 11]
STRIPES = [(0.475, 0.488), (0.515, 0.533), (0.558, 0.582), (0.602, 0.634)]


def scene(x, y):
    """Couleur au point (x, y) dans [0,1]², repère du dessin."""
    c = mix(BG_TOP, BG_BOT, min(1, max(0, y)))
    # halo du soleil
    cx, cy, r = 0.5, 0.42, 0.25
    d = math.hypot(x - cx, y - cy)
    if r < d < r + 0.14:
        c = over(c, hex2rgb('#ff9bd2'), 0.32 * (1 - (d - r) / 0.14) ** 2)
    # soleil rayé
    if d <= r and not any(a <= y <= b for a, b in STRIPES):
        t = (y - (cy - r)) / (2 * r)
        col = mix(SUN[0], SUN[1], t / 0.55) if t < 0.55 else mix(SUN[1], SUN[2], (t - 0.55) / 0.45)
        c = col
    # grille en perspective
    hy = 0.66
    if y > hy:
        k = (y - hy) / (1 - hy)
        line = False
        for i in range(1, 9):
            ly = hy + (1 - hy) * (i / 8) ** 1.8
            if abs(y - ly) < 0.0035 + 0.002 * k:
                line = True
        for i in range(-8, 9):
            lx = 0.5 + i * 0.07 * (0.15 + k * 1.6)
            if abs(x - lx) < 0.003 + 0.002 * k:
                line = True
        if line:
            c = over(c, GRID, 0.35 + 0.35 * k)
    # escalier de la gamme
    left, w, gap, base = 0.18, 0.082, 0.012, 0.86
    for i, s in enumerate(STEPS):
        x0 = left + i * (w + gap)
        h = 0.08 + s * 0.022
        top = base - h
        if x0 - 0.006 <= x <= x0 + w + 0.006 and top - 0.006 <= y <= base + 0.006:
            inner = x0 <= x <= x0 + w and top <= y <= base
            rr = 0.016
            # coins arrondis en haut
            if inner and y < top + rr:
                for corner in (x0 + rr, x0 + w - rr):
                    if (x < x0 + rr and corner == x0 + rr) or (x > x0 + w - rr and corner == x0 + w - rr):
                        if math.hypot(x - corner, y - (top + rr)) > rr:
                            inner = False
            c = BARS[i] if inner else over(c, INK, 0.9)
    return c


def render(size, scale=1.0):
    ss = 2
    rows = []
    for py in range(size):
        row = bytearray([0])
        for px in range(size):
            acc = [0, 0, 0]
            for sy in range(ss):
                for sx in range(ss):
                    u = (px + (sx + 0.5) / ss) / size
                    v = (py + (sy + 0.5) / ss) / size
                    u = 0.5 + (u - 0.5) / scale
                    v = 0.5 + (v - 0.5) / scale
                    col = scene(u, v) if 0 <= u <= 1 and 0 <= v <= 1 else mix(BG_TOP, BG_BOT, min(1, max(0, v)))
                    for i in range(3):
                        acc[i] += col[i]
            row += bytes(int(max(0, min(1, a / (ss * ss))) * 255 + 0.5) for a in acc)
        rows.append(bytes(row))
    return b''.join(rows)


def write_png(path, size, raw):
    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0))
    png += chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(png)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    big = render(512)
    write_png(os.path.join(OUT, 'icon-512.png'), 512, big)
    write_png(os.path.join(OUT, 'icon-192.png'), 192, render(192))
    write_png(os.path.join(OUT, 'icon-maskable-512.png'), 512, render(512, scale=0.78))
    print('Icônes écrites dans', os.path.abspath(OUT))
