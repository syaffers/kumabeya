"""Action close-ups: a composed head (compose.py), props drawn round it, then a 24 x 24 crop by hand.

    python3 actions.py out.json   # rows of palette letters per shot
"""
from compose import PAL, mood
PAL.update({'c': '#7f9f6e', 'C': '#5c7a50', 'r': '#e9e1cc', 'v': '#f7f3ea', 'a': '#d8ecfa', 'A': '#8fb3d3',
            'y': '#d4a843', 'Y': '#9c7428', 'z': '#2a2d33', 'Z': '#4a4f58', 'l': '#bfe6ff', 'q': '#6fb0e8',
            '!': '#e8553d', 'u': '#c9a46a', 'U': '#8a6a3a', 'x': '#c3c8d0', 'X': '#8b919b', 'i': '#6a9a48', 'I': '#3f6a2a',
            'B': '#e9e4d6'})
W, H, OX, OY = 44, 38, 6, 2
def canvas(view, m):
    g = [['.'] * W for _ in range(H)]
    for y, row in enumerate(mood(view, m)):
        for x, c in enumerate(row):
            if c != '.': g[y + OY][x + OX] = c
    return g
def stamp(g, spr, x, y):
    for j, row in enumerate(spr):
        for i, c in enumerate(row):
            if c != '.' and 0 <= x + i < W and 0 <= y + j < H: g[y + j][x + i] = c
def put(g, pts, c):
    for x, y in pts:
        if 0 <= x < W and 0 <= y < H: g[y][x] = c
def disc(cx, cy, r): return {(x, y) for x in range(W) for y in range(H) if (x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r}
def H_(x, y): return x + OX, y + OY          # head coordinates -> canvas
def crop(g, x, y, n): return [''.join(r[x:x + n]) for r in g[y:y + n]]

PAW = [".ooo.", "oLffo", "offFo", ".ooo."]
CUP = [".ooooo.", "orrrrro", "occccCo", "ocrccCo", "ocrccCo", "occccCo", ".occCo.", "..ooo.."]
STEAM = [".v...", "v..v.", ".v..v", "..v.v", ".v.v.", "...v."]
BANG = [".ooooo.", "o!!w!!o", "o!!w!!o", "o!!w!!o", "o!!!!!o", "o!!w!!o", ".ooooo."]
DROP = [".q", "qq", "qv"]
ZED = ["qqqq", "..q.", ".q..", "qqqq"]
BUBBLE = [".ooooooo.", "owwwwwwwo", "ownwnwnwo", "owwwwwwwo", ".ooo.ooo.", "...oo...."]

def edit():        # front: the screen in his glasses, the lid of the laptop in the foreground
    g = canvas('front', 'open')
    for (x, y) in [(8, 10), (9, 10), (10, 10), (20, 10), (21, 10), (22, 10), (7, 12), (19, 12), (11, 13), (23, 13)]:
        put(g, [H_(x, y)], 'l')
    lid = [["o"] * 26] + [["o"] + ["X" if j < 2 else "x" for _ in range(24)] + ["o"] for j in range(6)]
    for j, row in enumerate(lid): stamp(g, [''.join(row)], OX + 3, OY + 22 + j)
    stamp(g, ["pp", "pp"], OX + 15, OY + 25)
    stamp(g, PAW, OX + 3, OY + 20); stamp(g, PAW, OX + 24, OY + 20)
    return crop(g, OX + 4, OY + 5, 24)
def tea():         # 3/4: cup up to the muzzle, steam fogging the far lens
    g = canvas('threeq', 'blink')
    stamp(g, CUP, OX + 20, OY + 16); stamp(g, PAW, OX + 18, OY + 22); stamp(g, STEAM, OX + 22, OY + 9)
    for p in [(24, 10), (24, 12), (25, 13)]: put(g, [H_(*p)], 'v')
    return crop(g, OX + 6, OY + 4, 24)
def cook():        # side: tasting from the ladle
    g = canvas('side', 'happy')
    x0, y0 = OX + 27, OY + 17
    stamp(g, ["oooooooo", "oyyyyyyo", ".oxxxxo.", "..oooo.."], x0, y0)
    for i in range(9): put(g, [(x0 - 1 - i, y0 + 2 + i)], 'X'); put(g, [(x0 - 1 - i, y0 + 3 + i)], 'o')
    stamp(g, PAW, x0 - 9, y0 + 8)
    stamp(g, STEAM, x0 + 2, y0 - 7)
    return crop(g, OX + 10, OY + 3, 24)
def startled():    # front: the slip-up
    g = canvas('front', 'shock')
    stamp(g, BANG, OX + 20, OY + 2)
    for x, y in [(4, 8), (5, 14), (26, 13), (25, 19)]: stamp(g, DROP, OX + x, OY + y)
    return crop(g, OX + 4, OY + 2, 24)
def detective():   # 3/4: the magnifying glass in front of the near eye, eye enlarged
    g = canvas('threeq', 'open')
    cx, cy = OX + 15, OY + 12
    ring = disc(cx, cy, 6.2) - disc(cx, cy, 4.8)
    inner = disc(cx, cy, 4.8)
    for (x, y) in inner:
        if g[y][x] in 'gGeKw': g[y][x] = 'f'
    put(g, inner & {(x, y) for x in range(W) for y in range(H) if y < cy - 2 and x < cx - 1}, 'a')
    big = ["..oooo..", ".oweeeo.", "oweeeeeo", "oeeeeeeo", ".oeeeeo.", "..oooo.."]
    stamp(g, big, cx - 3, cy - 3)
    put(g, ring, 'y'); put(g, {p for p in ring if p[0] > cx and p[1] > cy}, 'Y')
    put(g, (disc(cx, cy, 7.2) - disc(cx, cy, 6.2)), 'o')
    for i in range(6): put(g, [(cx + 5 + i, cy + 5 + i), (cx + 6 + i, cy + 5 + i)], 'U'); put(g, [(cx + 5 + i, cy + 6 + i)], 'o')
    stamp(g, PAW, cx + 8, cy + 8)
    return crop(g, OX + 5, OY + 3, 24)
def nap():         # side: the nose bubble
    g = canvas('side', 'blink')
    cx, cy = OX + 35.5, OY + 16.5
    put(g, disc(cx, cy, 5.2), 'A'); put(g, disc(cx, cy, 4.3), 'a'); put(g, [(int(cx) - 2, int(cy) - 2), (int(cx) - 3, int(cy) - 1)], 'w')
    stamp(g, ZED, OX + 25, OY + 6); stamp(g, ["qqq", ".q.", "qqq"], OX + 31, OY + 3)
    return crop(g, OX + 14, OY + 3, 24)
def phone():       # 3/4: phone at the near cheek, a word bubble
    g = canvas('threeq', 'happy')
    stamp(g, [".oooo.", "ozzzzo", "ozZzzo", "ozzzzo", "ozzzzo", "ozzzzo", "ozzzzo", "ozzzzo", ".oooo."], OX + 1, OY + 9)
    stamp(g, PAW, OX + 1, OY + 15)
    stamp(g, BUBBLE, OX + 17, OY + 1)
    return crop(g, OX + 1, OY + 1, 24)
def bonsai():      # front: looking down at the tree, snipping a tuft
    g = canvas('front', 'down')
    tree = ["......oooo.....oooo...",
            "....ooiiiioo.ooiiiioo.",
            "...oiiiiiiiioiiiiiiiio",
            "..oiiIIiiiIIoiiIIiiIo.",
            "...ooIIIIIoo.ooIIIoo..",
            ".....oooUoo..oUUoo....",
            "........oUo.oUo.......",
            ".........oUUUo........",
            "..........oUo........."]
    stamp(g, tree, OX + 4, OY + 23)
    scissors = ["oo.....", "oxo....", ".oxo.oo", "..oxoxo", "...oXo.", "..oUoUo", ".oUo.oUo", ".oo...oo"]
    stamp(g, scissors, OX + 20, OY + 20)
    stamp(g, PAW, OX + 22, OY + 26)
    put(g, [(OX + 18, OY + 22), (OX + 17, OY + 20)], 'i')
    return crop(g, OX + 4, OY + 8, 24)
SHOTS = [('edit', 'Front · edit', edit), ('tea', '¾ · tea', tea), ('cook', 'Side · cook', cook), ('startled', 'Front · slip-up', startled),
         ('detective', '¾ · web search', detective), ('nap', 'Side · nap', nap), ('phone', '¾ · phone', phone), ('bonsai', 'Front · bonsai (plan)', bonsai)]

if __name__ == '__main__':
    import json, sys
    json.dump({'pal': PAL, 'shots': {k: {'caption': cap, 'rows': fn()} for k, cap, fn in SHOTS}}, open(sys.argv[1], 'w'))
