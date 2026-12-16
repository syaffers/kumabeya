"""Maku up close: a 32x32 bust in three views (front, 3/4, side) and four moods.

    python3 maku_bust.py out.json   # rows of palette letters per mood and view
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


LENS_F = ['.ggggg.', 'g.....g', 'g.....g', 'g.....g', 'g.....g', '.ggggg.']
LENS_N = ['.ggg.', 'g...g', 'g...g', 'g...g', 'g...g', '.ggg.']      # far lens in 3/4
LENS_S = ['.g.', 'g.g', 'g.g', 'g.g', 'g.g', '.g.']                  # edge-on in profile

def stamp(c, spr, x0, y0, ch=None):
    for j, row in enumerate(spr):
        for i, k in enumerate(row):
            if k != '.': c.put({(x0 + i, y0 + j)}, ch or k)

def ear(c, cx, cy, r=3.3, far=False):
    c.layer(ell(cx, cy, r, r), 'F' if far else 'f')
    c.put(ell(cx, cy + .4, r * .45, r * .5), 'p')

def cowlick(c, x):
    c.put({(x, 3), (x + 1, 2)}, 'f'); c.put({(x - 1, 3), (x, 2), (x + 1, 1), (x + 2, 2)}, 'o')

def eye(c, x, y, mood, narrow=False):
    if mood in ('blink', 'sleep'): c.put({(x, y + 1)} | (set() if narrow else {(x + 1, y + 1)}), 'e'); return
    if mood == 'happy': c.put({(x, y + 1), (x + 1, y)} | (set() if narrow else {(x + 2, y + 1)}), 'e'); return
    pts = {(x, y), (x, y + 1)} | (set() if narrow else {(x + 1, y), (x + 1, y + 1)})
    if mood == 'shock':
        c.put(pts, 'w'); c.put({(x + (0 if narrow else 1), y + 1)}, 'e'); return
    c.put(pts, 'e'); c.put({(x, y)}, 'w')

def front(mood='open'):
    c = Canvas()
    body = poly_rows({y: (max(0, 7 - (y - 22) * 2), min(31, 24 + (y - 22) * 2)) for y in range(22, 32)})
    jinbei(c, body, 16)
    v = poly_rows({y: (12 + (y - 22) // 2, 19 - (y - 22) // 2) for y in range(21, 29)})
    c.layer(v, lambda p: 'L' if p[1] < 24 else 'f', outline=False)
    c.put({(a, y) for y in range(21, 32) for a in (19 - (y - 21) // 2, 20 - (y - 21) // 2)}, 'j')
    c.put({(11 + (y - 21) // 2, y) for y in range(21, 29)}, 'H')
    ear(c, 7.5, 5.5); ear(c, 24.5, 5.5)
    head = ell(16, 13.5, 11.6, 9.6)
    c.layer(head, shade(head, 'f', 'F', 'L'))
    cowlick(c, 16)
    muz = ell(16, 17.8, 5.2, 3.6)
    c.layer(muz, lambda p: 'M' if p[1] >= 20 else 'm', outline=False)
    c.put({(14, 15), (15, 15), (16, 15), (17, 15), (15, 16), (16, 16)}, 'n'); c.put({(14, 15)}, 'L')
    c.put({(15, 17), (16, 17), (14, 18), (17, 18)}, 'n')
    stamp(c, LENS_F, 7, 10); stamp(c, LENS_F, 18, 10)
    c.put({(14, 12), (15, 12), (16, 12), (17, 12)}, 'g')
    c.put({(8, 11)}, 'G'); c.put({(19, 11)}, 'G')
    shift = -1 if mood == 'shock' else 0
    if shift:  # glasses pop up a pixel
        pass
    eye(c, 10, 12, mood); eye(c, 20, 12, mood)
    c.put({(9, 8), (10, 8), (11, 8), (20, 8), (21, 8), (22, 8)}, 'F')
    return c.rows()

def threeq(mood='open'):
    c = Canvas()
    body = poly_rows({y: (max(0, 5 - (y - 22) * 2), min(31, 22 + (y - 22) * 2)) for y in range(22, 32)})
    jinbei(c, body, 18)
    v = poly_rows({y: (15 + (y - 22) // 2, 21 - (y - 22) // 2) for y in range(21, 28)})
    c.layer(v, lambda p: 'L' if p[1] < 24 else 'f', outline=False)
    c.put({(a, y) for y in range(21, 32) for a in (21 - (y - 21) // 2, 22 - (y - 21) // 2)}, 'j')
    c.put({(14 + (y - 21) // 2, y) for y in range(21, 28)}, 'H')
    ear(c, 23.6, 5.0, 3.0)                  # far ear, half behind the head
    ear(c, 7.0, 5.4, 3.4)
    head = ell(15.4, 13.5, 11.4, 9.6)
    snout = ell(20.6, 17.0, 5.2, 3.9)
    whole = head | snout
    c.layer(whole, shade(whole, 'f', 'F', 'L'))
    cowlick(c, 15)
    muz = ell(20.4, 17.6, 4.7, 3.1) & whole
    c.layer(muz, lambda p: 'M' if p[1] >= 20 or p[0] <= 16 else 'm', outline=False)
    c.put({(21, 15), (22, 15), (23, 15), (22, 16), (23, 16)}, 'n'); c.put({(21, 15)}, 'L')
    c.put({(22, 17), (21, 18), (20, 18), (23, 18)}, 'n')
    stamp(c, LENS_F, 6, 10); stamp(c, LENS_N, 18, 10)
    c.put({(13, 12), (14, 12), (15, 12), (16, 12), (17, 12)}, 'g'); c.put({(5, 11), (4, 10)}, 'g')
    c.put({(7, 11)}, 'G'); c.put({(19, 11)}, 'G')
    eye(c, 9, 12, mood); eye(c, 20, 12, mood, narrow=True)
    c.put({(8, 8), (9, 8), (10, 8), (19, 8), (20, 8), (21, 8)}, 'F')
    return c.rows()

def side(mood='open'):
    c = Canvas()
    body = poly_rows({y: (max(2, 6 - (y - 22)), min(29, 21 + (y - 22))) for y in range(22, 32)})
    jinbei(c, body, 31, side=True)
    c.put({(min(29, 21 + (y - 22)) - k, y) for y in range(22, 32) for k in (1, 2)}, 'j')
    c.put(poly_rows({y: (17, min(29, 21 + (y - 22)) - 3) for y in range(21, 24)}), 'L')
    c.put({(7, 23), (8, 24), (9, 25), (10, 26), (10, 27)}, 'H')
    ear(c, 8.6, 4.2, 3.3)
    head = ell(13, 13.3, 10.6, 9.4)
    snout = ell(21.6, 16.4, 5.6, 4.4)
    whole = head | snout
    c.layer(whole, shade(whole, 'f', 'F', 'L'))
    cowlick(c, 13)
    muz = ell(22.6, 17.9, 4.8, 3.1) & whole
    c.layer(muz, lambda p: 'M' if p[1] >= 19 else 'm', outline=False)
    c.put({(24, 14), (25, 14), (26, 14), (25, 15), (26, 15)}, 'n'); c.put({(24, 14)}, 'L')
    c.put({(25, 16), (25, 17), (24, 18), (23, 18), (22, 18)}, 'n')
    # glasses edge-on: the lens is a thin bracket in front of the eye, the arm runs back to the ear
    c.put({(23, y) for y in range(10, 15)} | {(22, 10), (22, 14)}, 'g')
    c.put({(x, 11) for x in range(15, 22)}, 'g')
    c.put({(23, 11)}, 'G')
    if mood in ('blink', 'sleep'): c.put({(19, 13), (20, 13), (21, 13)}, 'e')
    elif mood == 'happy': c.put({(19, 13), (20, 12), (21, 13)}, 'e')
    elif mood == 'shock':
        c.put({(19, 12), (20, 12), (19, 13), (20, 13), (19, 14), (20, 14)}, 'w'); c.put({(20, 13)}, 'e')
    else:
        c.put({(20, 12), (21, 12), (20, 13), (21, 13)}, 'e'); c.put({(21, 12)}, 'w')
    brow_y = 7 if mood == 'shock' else 8
    c.put({(19, brow_y), (20, brow_y), (21, brow_y)}, 'F')
    return c.rows()

if __name__ == '__main__':
    out = {m: {'front': front(m), 'threeq': threeq(m), 'side': side(m)} for m in ('open', 'blink', 'happy', 'shock')}
    json.dump({'pal': PAL, 'views': out}, open(sys.argv[1], 'w'))
