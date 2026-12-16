"""Maku up close: a 32x32 bust in three views (front, 3/4, side) and four moods.

    python3 maku-bust.py out.json   # rows of palette letters per mood and view
"""

import json, math, sys
N = 32
PAL = {'o': '#2e1b0e', 'f': '#a56b3a', 'F': '#83522a', 'L': '#c4875a', 'm': '#efdcbc', 'M': '#d6bd96',
       'e': '#1a100a', 'w': '#ffffff', 'n': '#3a2112', 'p': '#e0a08a', 'h': '#2f4a8c', 'H': '#1f3168',
       'j': '#4766ad', 'g': '#1d1f24', 'G': '#cfe8ff', 'k': '#162447', 's': '#3b5aa3'}

def ell(cx, cy, rx, ry):
    return {(x, y) for y in range(N) for x in range(N) if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1}

def ring(cx, cy, rx, ry, t=1.0):
    a = ell(cx, cy, rx, ry); b = ell(cx, cy, max(rx - t, .1), max(ry - t, .1))
    return a - b

def poly_rows(rows):  # rows: {y: (x0, x1)}
    return {(x, y) for y, (a, b) in rows.items() for x in range(a, b + 1)}

class Canvas:
    def __init__(self): self.g = {}
    def layer(self, mask, ch, outline=True):
        if outline:
            for (x, y) in mask:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    q = (x + dx, y + dy)
                    if q not in mask and 0 <= q[0] < N and 0 <= q[1] < N: self.g[q] = 'o'
        for p in mask: self.g[p] = ch(p) if callable(ch) else ch
    def put(self, pts, ch):
        for p in pts:
            if 0 <= p[0] < N and 0 <= p[1] < N: self.g[p] = ch
    def rows(self):
        return [''.join(self.g.get((x, y), '.') for x in range(N)) for y in range(N)]

def shade(mask, base, dark, light, lx=-1, ly=-1):
    """Light from the top-left: rim of the far side dark, a band near the top light."""
    xs = [p[0] for p in mask]; ys = [p[1] for p in mask]
    def f(p):
        x, y = p
        right = (x + 1, y) not in mask or (x + 2, y) not in mask
        below = (x, y + 1) not in mask
        if (right and x > (min(xs) + max(xs)) / 2) or (below and y > (min(ys) + max(ys)) / 2): return dark
        if (x, y - 1) not in mask or (x, y - 2) not in mask:
            if x < (min(xs) + max(xs)) / 2 + 3: return light
        return base
    return f

def jinbei(c, body, vx, lean=0, side=False):
    """Indigo jinbei over the shoulders; vx = x of the V's bottom point."""
    top = min(p[1] for p in body)
    def col(p):
        x, y = p
        if (x + 1, y) not in body and x > vx: return 'H'
        if (x - 1, y) not in body and x < vx and not side: return 'H'
        if y >= N - 2: return 'H'
        return 's' if (x % 3 == 1 and y > top + 2) else 'h'
    c.layer(body, col)

def front(mood='open'):
    c = Canvas()
    body = poly_rows({y: (max(0, 7 - (y - 22) * 2), min(31, 24 + (y - 22) * 2)) for y in range(22, 32)})
    jinbei(c, body, 16)
    # V of chest fur and the lapel band (viewer's upper right to lower left)
    v = poly_rows({y: (12 + (y - 22) // 2, 19 - (y - 22) // 2) for y in range(21, 29)})
    c.layer(v, lambda p: 'L' if p[1] < 24 else 'f', outline=False)
    lap = set()
    for y in range(21, 32):
        a = 19 - (y - 21) // 2 + (0 if y < 29 else 0)
        lap |= {(a, y), (a + 1, y)}
        if y < 29: lap |= {(12 + (y - 21) // 2 - 1, y)}
    c.put(lap, 'j')
    c.put({(11 + (y - 21) // 2 - 1, y) for y in range(21, 29)}, 'H')
    for e in ((7.5, 5.5), (24.5, 5.5)):
        c.layer(ell(e[0], e[1], 3.4, 3.4), 'f')
        c.put(ell(e[0], e[1] + .3, 1.7, 1.7), 'p')
    head = ell(16, 13.5, 11.6, 9.6)
    c.layer(head, shade(head, 'f', 'F', 'L'))
    c.put({(15, 3), (16, 3), (16, 2), (17, 1)}, 'f'); c.put({(14, 3), (15, 2), (16, 1), (17, 0), (18, 1), (17, 2)}, 'o')
    muz = ell(16, 17.6, 5.6, 3.9)
    c.layer(muz, lambda p: 'M' if p[1] >= 20 or p[0] >= 20 else 'm', outline=False)
    c.put({(14, 15), (15, 15), (16, 15), (17, 15), (15, 16), (16, 16)}, 'n'); c.put({(15, 15)}, 'L')
    c.put({(16, 17), (15, 17), (14, 18), (13, 18), (17, 18), (18, 18)}, 'n')
    eyes(c, mood, [(11, 12), (20, 12)])
    for gx in (11.5, 20.5):
        c.put(ring(gx, 12.5, 3.6, 3.3), 'g'); c.put({(int(gx) - 2, 11)}, 'G')
    c.put({(15, 12), (16, 12)}, 'g')
    c.put({(6, 11), (5, 10), (26, 11), (27, 10)}, 'g')
    c.put({(9, 8), (10, 8), (11, 8), (20, 8), (21, 8), (22, 8)}, 'F')  # brows
    return c.rows()

def eyes(c, mood, pts, side=False):
    for (x, y) in pts:
        if mood in ('blink', 'sleep'):
            c.put({(x, y + 1), (x + 1, y + 1)}, 'e')
        elif mood == 'happy':
            c.put({(x, y + 1), (x + 1, y), (x + 2, y + 1)} if not side else {(x, y + 1), (x + 1, y)}, 'e')
        elif mood == 'shock':
            c.put({(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1)}, 'w'); c.put({(x, y + 1) if not side else (x + 1, y + 1)}, 'e')
        else:
            c.put({(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1)} if not side else {(x, y), (x, y + 1)}, 'e')
            c.put({(x, y)}, 'w')

def threeq(mood='open'):
    c = Canvas()
    body = poly_rows({y: (max(0, 6 - (y - 22) * 2), min(31, 23 + (y - 22) * 2)) for y in range(22, 32)})
    jinbei(c, body, 19)
    v = poly_rows({y: (15 + (y - 22) // 2, 22 - (y - 22) // 2) for y in range(21, 29)})
    c.layer(v, lambda p: 'L' if p[1] < 24 else 'f', outline=False)
    c.put({(a, y) for y in range(21, 32) for a in (22 - (y - 21) // 2, 23 - (y - 21) // 2)}, 'j')
    c.put({(14 + (y - 21) // 2, y) for y in range(21, 29)}, 'H')
    c.layer(ell(23.5, 4.8, 2.9, 3.0), 'F')  # far ear, behind
    c.put(ell(23.5, 5.0, 1.3, 1.4), 'p')
    c.layer(ell(7, 5.6, 3.5, 3.5), 'f'); c.put(ell(7, 5.9, 1.7, 1.7), 'p')
    head = ell(15, 13.5, 11.2, 9.6)
    c.layer(head, shade(head, 'f', 'F', 'L'))
    snout = ell(22.5, 16.8, 5.4, 4.0)
    c.layer(snout - head, 'f', outline=False)
    for p in snout:
        q = (p[0] + 1, p[1]); 
        if q not in snout and q not in head: c.put({q}, 'o')
    for p in snout:
        q = (p[0], p[1] + 1)
        if q not in snout and q not in head: c.put({q}, 'o')
    muz = ell(22.3, 17.8, 4.9, 3.3)
    c.layer(muz, lambda p: 'M' if p[1] >= 20 else 'm', outline=False)
    c.put({(24, 15), (25, 15), (26, 15), (25, 16), (26, 16)}, 'n'); c.put({(24, 15)}, 'L')
    c.put({(25, 17), (24, 18), (23, 18), (22, 18), (26, 18)}, 'n')
    c.put({(14, 3), (15, 3), (15, 2), (16, 1)}, 'f'); c.put({(13, 3), (14, 2), (15, 1), (16, 0), (17, 1), (16, 2)}, 'o')
    eyes(c, mood, [(11, 12)]); eyes(c, mood, [(20, 12)], side=True)
    c.put(ring(11.5, 12.5, 3.6, 3.3), 'g'); c.put({(9, 11)}, 'G')
    c.put(ring(20.6, 12.5, 2.3, 3.3), 'g'); c.put({(20, 11)}, 'G')
    c.put({(15, 12), (16, 12), (17, 12)}, 'g'); c.put({(7, 11), (6, 10), (5, 10)}, 'g')
    c.put({(9, 8), (10, 8), (11, 8), (19, 8), (20, 8), (21, 8)}, 'F')
    return c.rows()

def side(mood='open'):
    c = Canvas()
    body = poly_rows({y: (max(2, 6 - (y - 22)), min(29, 21 + (y - 22))) for y in range(22, 32)})
    jinbei(c, body, 31, side=True)
    c.put({(min(29, 21 + (y - 22)) - k, y) for y in range(22, 32) for k in (1, 2)}, 'j')
    c.put(poly_rows({y: (17, min(29, 21 + (y - 22)) - 3) for y in range(21, 24)}), 'L')
    c.layer(ell(9.5, 4.8, 3.5, 3.5), 'f'); c.put(ell(10, 5.0, 1.6, 1.8), 'p')
    head = ell(13, 13.3, 10.6, 9.4)
    snout = ell(21.6, 16.4, 5.6, 4.4)
    whole = head | snout
    c.layer(whole, shade(whole, 'f', 'F', 'L'))
    muz = ell(22.6, 17.9, 4.8, 3.1) & whole
    c.layer(muz, lambda p: 'M' if p[1] >= 19 else 'm', outline=False)
    c.put({(25, 14), (26, 14), (25, 15), (26, 15), (24, 14)}, 'n'); c.put({(24, 14)}, 'L')
    c.put({(25, 16), (25, 17), (24, 18), (23, 18), (22, 18), (21, 18)}, 'n')
    c.put({(7, 23), (8, 24), (9, 25), (10, 26), (10, 27)}, 'H')  # sleeve seam
    c.put({(12, 4), (13, 4), (13, 3), (14, 2)}, 'f'); c.put({(11, 4), (12, 3), (13, 2), (14, 1), (15, 2), (14, 3)}, 'o')
    eyes(c, mood, [(20, 12)], side=True)
    c.put(ring(21.0, 12.5, 2.0, 3.3), 'g'); c.put({(21, 11)}, 'G')
    c.put({(18, 11), (17, 10), (16, 10), (15, 10), (14, 9), (13, 9), (12, 9)}, 'g')
    c.put({(19, 8), (20, 8), (21, 8)}, 'F')
    return c.rows()

if __name__ == '__main__':
    out = {}
    for mood in ('open', 'blink', 'happy', 'shock'):
        out[mood] = {'front': front(mood), 'threeq': threeq(mood), 'side': side(mood)}
    json.dump({'pal': PAL, 'views': out}, open(sys.argv[1], 'w'))
