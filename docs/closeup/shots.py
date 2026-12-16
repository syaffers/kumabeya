from heads import PAL, mood
def ell(*a): return set()
"""Small-view shots: the side head plus a prop, tightened to 20x20 / 16x16 by seam ripping.

    python3 shots.py out.json   # per shot: the full drawing, a plain crop, ripped to 20 and to 16
"""
import json, sys

PAL.update({'c': '#7f9f6e', 'C': '#5c7a50', 'r': '#e9e1cc', 'v': '#f7f3ea', 'b': '#d8ecfa', 'B': '#8fb3d3',
            'y': '#d4a843', 'Y': '#9c7428', 'z': '#2a2d33', 'Z': '#4a4f58', 'l': '#9fd3f5', 'u': '#8a5a33', 'U': '#5e3b1f',
            '!': '#e8553d', 'q': '#6fb0e8', 'W': '#c9b48c', 'X': '#a8946f'})
W, H = 44, 32
PROTECT = set('ewgGnpNdb' 'cCrvB' 'yYzZlquU!')  # face features and every prop colour

def base(m):
    return [list(r) + ['.'] * (W - 32) for r in mood('side', m)]
DX = 0
def put(g, pts, ch):
    for x, y in pts:
        x += DX
        if 0 <= x < W and 0 <= y < H: g[y][x] = ch
def box(x0, y0, x1, y1): return {(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)}
def paw(g, x, y):
    put(g, box(x - 1, y - 1, x + 2, y + 2), 'o'); put(g, box(x, y, x + 1, y + 1), 'f'); put(g, {(x, y)}, 'L')

def tea(g):
    put(g, box(24, 15, 31, 24), 'o'); put(g, box(25, 16, 30, 23), 'c'); put(g, box(29, 16, 30, 23), 'C')
    put(g, box(25, 16, 30, 16), 'r'); put(g, {(26, 18), (26, 19)}, 'r')
    for x, y in ((27, 13), (28, 12), (28, 11), (27, 10), (27, 9), (30, 13), (31, 12), (31, 11), (30, 10)): put(g, {(x, y)}, 'v')
    paw(g, 24, 23)
def cook(g):
    put(g, box(25, 17, 31, 20), 'o'); put(g, box(26, 18, 30, 19), 'y'); put(g, box(26, 18, 30, 18), 'r')
    for i in range(8): put(g, {(25 - i, 21 + i)}, 'U'); put(g, {(24 - i, 21 + i)}, 'o')
    for x, y in ((28, 15), (29, 14), (29, 13), (28, 12), (31, 15), (32, 14), (32, 13)): put(g, {(x, y)}, 'v')
    paw(g, 20, 26)
    put(g, box(28, 27, 43, 31), 'Z'); put(g, box(28, 27, 43, 27), 'z')
def edit(g):
    for i in range(12): put(g, {(33 - i // 4, 15 + i), (34 - i // 4, 15 + i)}, 'z')
    put(g, box(22, 27, 34, 28), 'Z'); put(g, box(22, 27, 34, 27), 'z')
    for y in range(15, 27): put(g, {(32 - (y - 15) // 4, y)}, 'l')
    paw(g, 24, 25)
    put(g, {(23, 11), (23, 12)}, 'l')
def phone(g):
    put(g, box(11, 9, 15, 21), 'o'); put(g, box(12, 10, 14, 20), 'z'); put(g, box(12, 10, 12, 20), 'Z')
    paw(g, 13, 19)
    put(g, box(29, 3, 40, 9), 'o'); put(g, box(30, 4, 39, 8), 'v'); put(g, {(29, 10), (28, 11)}, 'o')
    for x in (32, 34, 36): put(g, {(x, 6)}, 'n')
def nap(g):
    bub = ell(31.5, 15.5, 4.6, 4.6)
    put(g, {(x, y) for x in range(W) for y in range(H) if ((x + .5 - 31.5) / 4.6) ** 2 + ((y + .5 - 15.5) / 4.6) ** 2 <= 1}, 'B')
    put(g, {(x, y) for x in range(W) for y in range(H) if ((x + .5 - 31.5) / 3.7) ** 2 + ((y + .5 - 15.5) / 3.7) ** 2 <= 1}, 'b')
    put(g, {(30, 13), (29, 14)}, 'v')
    for x, y in ((24, 3), (25, 3), (26, 3), (25, 4), (24, 5), (25, 5), (26, 5), (29, 0), (30, 0), (30, 1), (29, 2), (30, 2)): put(g, {(x, y)}, 'q')
def slip(g):
    put(g, {(26, 6), (27, 6), (26, 7), (27, 7), (25, 8), (26, 8), (27, 8), (26, 9)}, 'q'); put(g, {(26, 7)}, 'v')
    put(g, box(30, 4, 31, 9), '!'); put(g, box(30, 11, 31, 12), '!')
    put(g, {(9, 2), (11, 1), (5, 6)}, 'o')
def detective(g):
    ring = {(x, y) for x in range(W) for y in range(H) if 3.4 ** 2 <= (x + .5 - 30) ** 2 + (y + .5 - 12) ** 2 <= 4.6 ** 2}
    put(g, {(x, y) for x in range(W) for y in range(H) if (x + .5 - 30) ** 2 + (y + .5 - 12) ** 2 < 3.4 ** 2}, 'b')
    put(g, ring, 'y'); put(g, {p for p in ring if p[0] > 30 and p[1] > 12}, 'Y')
    put(g, {(28, 10), (27, 11)}, 'v')
    for i in range(6): put(g, {(26 - i, 17 + i), (27 - i, 17 + i)}, 'U')
    paw(g, 21, 22)

SHOTS = [('tea', 'blink', tea, 'Tea: eyes closed over the rim'), ('cook', 'happy', cook, 'Cook: tasting from the ladle'),
         ('edit', 'open', edit, 'Edit: lit by the laptop'), ('phone', 'open', phone, 'Phone: an ssh call'),
         ('nap', 'blink', nap, 'Nap: the nose bubble'), ('slip', 'shock', slip, 'Slip-up: startled'),
         ('detective', 'open', detective, 'Web search: the magnifying glass')]

def rip(g, tw, th):
    """Remove the cheapest whole columns and rows until the content fits tw x th."""
    xs = [x for x in range(W) if any(g[y][x] != '.' for y in range(H))]
    g = [row[min(xs):max(xs) + 1] for row in g]
    ys = [y for y in range(len(g)) if any(ch != '.' for ch in g[y])]
    g = g[min(ys):max(ys) + 1]
    def ccost(g, x):
        c = 0
        for y in range(len(g)):
            ch = g[y][x]
            if ch in PROTECT: c += 100
            left = g[y][x - 1] if x > 0 else '.'
            if ch != left: c += 1
        return c + (3 if x in (0, len(g[0]) - 1) else 0)
    while len(g[0]) > tw:
        x = min(range(len(g[0])), key=lambda x: ccost(g, x))
        if ccost(g, x) >= 100: break
        g = [r[:x] + r[x + 1:] for r in g]
    T = [list(r) for r in zip(*g)]
    while len(T[0]) > th:
        y = min(range(len(T[0])), key=lambda y: ccost(T, y) + (0 if y > len(T[0]) * .6 else 2))
        if ccost(T, y) >= 100: break
        T = [r[:y] + r[y + 1:] for r in T]
    g = [list(r) for r in zip(*T)]
    # still too big: crop around the protected pixels; then pad to the square
    def crop1(n, size, keep):
        lo, hi = min(keep), max(keep)
        a = max(0, min(lo, (lo + hi + 1) // 2 - size // 2)); a = min(a, max(0, n - size))
        return a
    keepx = [x for y in range(len(g)) for x in range(len(g[0])) if g[y][x] in PROTECT]
    keepy = [y for y in range(len(g)) for x in range(len(g[0])) if g[y][x] in PROTECT]
    if len(g[0]) > tw: a = crop1(len(g[0]), tw, keepx); g = [r[a:a + tw] for r in g]
    if len(g) > th: a = crop1(len(g), th, keepy); g = g[a:a + th]
    out = [['.'] * tw for _ in range(th)]
    ox = tw - len(g[0]); oy = th - len(g)   # sit him bottom-right
    for y, r in enumerate(g):
        for x, ch in enumerate(r): out[y + oy][x + ox] = ch
    return [''.join(r) for r in out]

def crop_only(g, x0, y0, n):
    return [''.join(r[x0:x0 + n]) for r in g[y0:y0 + n]]


if __name__ == '__main__':
    import json, sys
    out = {}
    for name, m, fn, cap in SHOTS:
        g = base(m)
        DX = 0 if name == 'phone' else 3
        fn(g)
        DX = 0
        out[name] = {'cap': cap, 'full': [''.join(r) for r in g], 'r20': rip(g, 20, 20), 'r16': rip(g, 16, 16), 'c20': crop_only(g, 14, 3, 20)}
    json.dump({'pal': PAL, 'shots': out}, open(sys.argv[1], 'w'))
