"""Maku up close: front, 3/4 and side heads, every pixel placed by hand: round glasses, the cowlick.

Each row is written as runs: '5.' is five background pixels, 'o' one outline pixel.
    python3 heads.py out.json   # rows of palette letters per mood and view
"""
import re
PAL = {'o': '#2e1b0e', 'O': '#5c3519', 'f': '#a56b3a', 'F': '#83522a', 'L': '#c4875a', 'K': '#6a4020',
       'm': '#efdcbc', 'M': '#d6bd96', 'd': '#6b4226', 'e': '#1a100a', 'w': '#ffffff', 'n': '#3a2112', 'N': '#7a5642',
       'p': '#e0a08a', 'P': '#c07c68', 'h': '#2f4a8c', 'H': '#1f3168', 'j': '#4766ad', 's': '#3b5aa3',
       'g': '#1d1f24', 'G': '#cfe8ff', 'b': '#a9c4d8'}
def R(spec, W=32):
    row = ''.join(ch * int(n or 1) for n, ch in re.findall(r'(\d*)(\D)', spec.replace(' ', '')))
    assert len(row) == W, (spec, len(row))
    return row
def grid(specs, W=32): return [R(s, W) for s in specs]
def stripes(g, top, skip='jHoFfLgG'):
    g = [list(r) for r in g]
    for y in range(top, len(g)):
        for x in range(len(g[y])):
            if g[y][x] == 'h' and x % 3 == 1: g[y][x] = 's'
    return [''.join(r) for r in g]
def poke(g, pts, ch):
    g = [list(r) for r in g]
    for x, y in pts: g[y][x] = ch
    return [''.join(r) for r in g]

# the cowlick, on top of the head in every view (shifted left 2 in 3/4)
COWLICK = [(17, 0, 'o'), (16, 1, 'o'), (17, 1, 'L'), (18, 1, 'o'), (15, 2, 'o'), (16, 2, 'L'), (17, 2, 'f'), (18, 2, 'o'), (15, 3, 'L'), (16, 3, 'f'), (17, 3, 'f')]

# ---- side ----
HEAD5 = [
 "7. 4o 21.",                       # 0  ear
 "5. 2o 2L 2f 2o 19.",              # 1
 "4. o L 3p P f F o 7O 12.",        # 2  crown
 "4. o f p 2P 2F K 8L 2o 10.",      # 3
 "4. o 2F 4K 6L 5f o 9.",           # 4  ear base
 "4. o 2L 16f o 8.",                # 5
 "3. o L 18f o 8.",                 # 6
 "3. o L 16f 3F o 7.",              # 7  brow
 "3. o L 19f o g 6.",               # 8  lens
 "3. o L 10f 4K 6g G g 5.",         # 9  arm
 "3. o 17f e w 2f b g 5.",          # 10 eye
 "3. o 17f 2e 2f b g 2o 3.",        # 11
 "3. o 21f g L m n N n .",          # 12 nose
 "3. o 19f 5m 4n",                  # 13
 "4. o 17f 6m 4n",                  # 14
 "4. o 17f 7m 2n .",                # 15
 "5. o 15f 7m d o 2.",              # 16
 "5. o 14f F 2m d 3m d m o 2.",     # 17 mouth
 "6. o 12f 2F 3m 3d m o 3.",        # 18
 "7. o 9f 3F 7M o 4.",              # 19 chin
 "8. o 6f 6F 4M 2o 5.",             # 20
 "9. 2o 9F 5o 7.",                  # 21
]
SIDE_BODY = [
 "8. o H 6h 2j F o 12.", "6. o 10h 2j 2f o 10.", "4. o 13h 2j 2f o 9.", "3. o 15h 2j 2f o 8.",
 "2. o 17h 2j 2F o 7.", "2. o 18h 2j 2h o 6.", "2. o 19h 2j 2h o 5.", "2. o 20h 2j 2h o 4.",
 "2. o 21H 2j 2H o 3.", "2. o 22H 2j 2H o 2."]

HEAD = [
 "7. 4o 21.",                       # 0  ear, standing up above the crown
 "5. 2o 2L 2f 2o 19.",              # 1
 "4. o L f 3p P F o 19.",           # 2
 "4. o f 3p 2P F O 7O 12.",         # 3  crown
 "4. o 2F 5O 8L 2o 10.",            # 4  ear's lower edge over the head
 "4. o 7L 10f o 9.",                # 5
] + HEAD5[5:]
SIDE = poke(stripes(grid(HEAD + SIDE_BODY[:-1]), 25), [(7, 25), (8, 26), (8, 27), (9, 28), (9, 29), (10, 30)], 'H')
SIDE = [''.join(r) for r in [[c for c in row] for row in SIDE]]
for _x, _y, _c in COWLICK: SIDE[_y] = SIDE[_y][:_x] + _c + SIDE[_y][_x + 1:]

# ---- front ----
LEFT = [
 "16.",                         # 0
 "4. 4o 8.",                    # 1  ear
 "3. o 2L 2f o 7.",             # 2
 "2. o L f 2p f F o . 5O",      # 3  crown
 "2. o f p 2P p F 2O 5L",       # 4
 "2. o f p P p F K 7L",         # 5
 "2. o 2F 4O 2L 5f",            # 6  ear's lower edge
 "3. o L 11f",                  # 7
 "3. o L 3f 3F 5f",             # 8  brow
 "2. o L 4f 3g 5f",             # 9  round lens top
 "2. o 4f g G 2f g 4f",         # 10
 "2. o 3f g 2f w e f g 3g",     # 11 eye, bridge
 "2. o 3f g 2f 2e f g 3m",      # 12 muzzle starts between the lenses
 "2. o 3f g 5f g m 2n",         # 13 nose
 "2. o 4f g 3f g m 3n",         # 14
 "2. o 5f 3g 3m 2n",            # 15 round lens bottom
 "2. o 5f 7m n",                # 16
 "2. o 5f 7m d",                # 17 philtrum
 "3. o 4f 5m 2d m",             # 18 mouth
 "3. o 5f 7m",                  # 19
 "4. o 5f 6M",                  # 20
 "5. o 6f 4M",                  # 21
 "7. 2o 7F",                    # 22
 "10. 6o",                      # 23 chin
 "5. 2o 4h 2j 3L",              # 24 collar
 "3. 2o 7h 2j 2L",              # 25
 ". 2o 10h 2j f",               # 26
 "o 13h 2j",                    # 27
 "o 14h j",                     # 28
 "o 15h",                       # 29
 "o 15H",                       # 30
 "16H",                         # 31
]
def build():
    half = [R(s, 16) for s in LEFT]
    g = [list(h + h[::-1]) for h in half]
    for y in range(32):
        for x in range(16, 32):
            c = g[y][x]
            if c == 'O': g[y][x] = 'o'
            elif c == 'L' and y < 24: g[y][x] = 'f'
            elif c in 'wGN': g[y][x] = 'f' if c != 'w' else 'e'
    # glints and eye highlights sit top-left in both eyes (one light)
    g[10][21] = 'G'; g[11][21] = 'w'; g[11][22] = 'e'
    g[17][12] = 'd'; g[17][19] = 'd'           # mouth corners turn up
    g[13][14] = 'N'; g[13][15] = 'N'
    # shadow side: fur near the right edge darkens
    for y in range(5, 24):
        for x in range(16, 32):
            if g[y][x] == 'f' and any(g[y][x + k] == 'o' for k in (1, 2) if x + k < 32): g[y][x] = 'F'
    # jinbei: left panel crosses over the right
    for y, x in ((28, 16), (29, 17), (30, 18), (31, 19)): g[y][x] = 'j'
    for y, x in ((28, 17), (29, 18), (30, 19), (31, 20)): g[y][x] = 'j'
    for x, y, c in COWLICK: g[y][x] = c
    return stripes([''.join(r) for r in g], 26)
FRONT = build()

# ---- 3/4 ----
ROWS = [
 "32.",                                              # 0
 "4. 4o 11. 4o 9.",                                  # 1  ears
 "3. o 2L 2f o 9. o 2f F p o 8.",                     # 2
 "2. o L 2f 2p F o . 6O o f 2F p P o 8.",             # 3  crown
 "2. o 2f p 2P p 2O 6L K 3F p P 2o 7.",             # 4
 "2. o F f p P p K 7L f 6O f o 7.",                  # 5
 "2. o 2F 4O 2L 14f o 6.",                           # 6
 "3. o L 20f o 6.",                                  # 7
 "3. o L 8f 4F 7f 2F o 5.",                          # 8  brows; the far one at the edge
 "2. o L 9f 3g 8f 3g 5.",                            # 9  round lens tops; the far lens crosses the outline
 "2. o 9f g G 2f g 6f g G F o g 4.",                 # 10
 "2. o f 4K 3g g 2f w e f g 5g g e F o g 4.",        # 11 near eye mid-face, far eye at the edge
 "2. o 8f g 2f 2e f g 2f 3m g e F o g 4.",           # 12 the muzzle runs up between the eyes
 "2. o 8f g 5f g f 4m g 2m o g 4.",                  # 13
 "2. o 9f g 3f g f 5m g m 4n 3.",                    # 14 nose, under the far eye, over the far lens
 "2. o 10f 3g 8m 6n 2.",                             # 15
 "2. o 11f 11m 4n o 2.",                             # 16
 "3. o 10f 12m 2n m o 2.",                           # 17
 "3. o 9f 8m d 4m d m d o 2.",                       # 18 mouth
 "4. o 8f 9m 4d m d o 3.",                           # 19
 "5. o 7f F 12M o 5.",                               # 20
 "6. 2o 6F 9M 2o 7.",                                # 21
 "8. 3o 9F 2o 10.",                                  # 22
 "11. 9o 12.",                                       # 23 chin
 "5. 2o 8h 2j 3L 2j 3h 2o 5.",                       # 24 collar
 "3. 2o 11h 2j L 2j 6h 2o 3.",                       # 25
 ". 2o 14h 3j 9h 2o .",                              # 26
 "o 18h 2j 9h o .",                                  # 27
 "o 19h 2j 9h o",                                    # 28
 "o 20h 2j 9h",                                      # 29
 "o 21H 2j 8H",                                      # 30
 "o 22H 2j 7H",                                      # 31
]
def build():
    g = [list(r) for r in grid(ROWS)]
    g[14][26] = 'N'; g[15][25] = 'N'
    for x, y, c in COWLICK: g[y][x - 2] = c
    for y in range(5, 24):                       # far side in shadow
        for x in range(19, 31):
            if g[y][x] == 'f' and any(x + k < 32 and g[y][x + k] == 'o' for k in (1, 2)): g[y][x] = 'F'
    return stripes([''.join(r) for r in g], 25)
TQ = build()

# ---- moods ----
VIEWS = {'front': (FRONT, [(9, 11, 2), (21, 11, 2)]),
         'threeq': (TQ, [(14, 11, 2), (24, 11, 1)]),
         'side': (SIDE, [(21, 11, 2)])}
BROWS = {'front': [(8, 8, 3), (21, 8, 3)], 'threeq': [(13, 8, 4), (24, 8, 2)], 'side': [(21, 8, 3)]}
def mood(view, kind):
    rows, eyes = VIEWS[view]
    g = [list(r) for r in rows]
    if kind == 'open': return rows
    for x, y, w in eyes:
        for yy in (y, y + 1):
            for xx in range(x, x + w): g[yy][xx] = 'f'
        if kind == 'blink':
            for xx in range(x, x + w): g[y + 1][xx] = 'e'
        elif kind == 'happy':
            if w == 2: pts = [(x, y + 1), (x + 1, y), (x + 2, y + 1)]
            else: pts = [(x, y), (x + 1, y + 1)]
            for p in pts: g[p[1]][p[0]] = 'e'
        elif kind == 'down':
            for xx in range(x, x + w): g[y + 1][xx] = 'e'; g[y][xx] = 'F'
        elif kind == 'shock':
            for yy in (y, y + 1, y + 2):
                for xx in range(x, x + w): g[yy][xx] = 'w'
            g[y + 1][x + w - 1] = 'e'
    if kind == 'shock':      # brows jump up a row
        for x, y, w in BROWS[view]:
            for xx in range(x, x + w):
                if g[y][xx] == 'F': g[y][xx] = 'f'; g[y - 1][xx] = 'F'
    if kind == 'shock':
        for (x, y), c in MOUTH_SHOCK[view]: g[y][x] = c
        pop_glasses(g)
    return [''.join(r) for r in g]

# startled, as in the room's slip-up: the mouth opens (dark, pink tongue),
# the glasses jump up a pixel and their glints go white
def _m(clear, n, p): return [(q, c) for qs, c in ((clear, 'm'), (n, 'n'), (p, 'p')) for q in qs]
MOUTH_SHOCK = {
  'front': _m([(12, 17), (19, 17), (13, 18), (14, 18), (17, 18), (18, 18)],
              [(14, 18), (15, 18), (16, 18), (17, 18), (13, 19), (14, 19), (17, 19), (18, 19), (14, 20), (15, 20), (16, 20), (17, 20)],
              [(15, 19), (16, 19)]),
  'threeq': _m([(21, 18), (28, 18), (22, 19), (23, 19), (24, 19), (25, 19), (27, 19)],
               [(23, 19), (24, 19), (25, 19), (26, 19), (22, 20), (23, 20), (26, 20), (24, 21), (25, 21)],
               [(24, 20), (25, 20)]),
  'side': _m([(23, 18), (27, 18), (24, 19), (25, 19), (26, 19)],
             [(24, 18), (25, 18), (26, 18), (27, 18), (23, 19), (24, 19), (27, 19), (24, 20), (25, 20), (26, 20)],
             [(25, 19), (26, 19)]),
}
GLASS = set('gGb')
def pop_glasses(g):
    pts = [(x, y) for y in range(7, 17) for x in range(len(g[0])) if g[y][x] in GLASS]
    keep = {p: g[p[1]][p[0]] for p in pts}
    for x, y in pts:                      # what was under the frame: the first pixel below that isn't glasses
        yy = y + 1
        while yy < len(g) and g[yy][x] in GLASS: yy += 1
        g[y][x] = g[yy][x] if g[yy][x] not in 'oe' else 'f'
    for (x, y), c in keep.items():
        g[y - 1][x] = 'w' if c == 'G' else c
MOODS = ['open', 'blink', 'happy', 'shock']

if __name__ == '__main__':
    import json, sys
    json.dump({'pal': PAL, 'views': {m: {v: mood(v, m) for v in VIEWS} for m in MOODS}}, open(sys.argv[1], 'w'))
