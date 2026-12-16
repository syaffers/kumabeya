"""Compose Maku's head from its bare template and layers (templates.py), for any mood.

    python3 compose.py out.json   # rows of palette letters per mood and view
"""
PAL = {'o': '#2e1b0e', 'O': '#5c3519', 'f': '#a56b3a', 'F': '#83522a', 'L': '#c4875a', 'K': '#6a4020',
       'm': '#efdcbc', 'M': '#d6bd96', 'd': '#6b4226', 'e': '#1a100a', 'w': '#ffffff', 'n': '#3a2112', 'N': '#7a5642',
       'p': '#e0a08a', 'P': '#c07c68', 'h': '#2f4a8c', 'H': '#1f3168', 'j': '#4766ad', 's': '#3b5aa3',
       'g': '#1d1f24', 'G': '#cfe8ff', 'b': '#a9c4d8'}
import templates as T
VIEWS = {'front': T.FRONT, 'threeq': T.THREEQ, 'side': T.SIDE}
EYES = {'front': [(9, 11, 2), (21, 11, 2)], 'threeq': [(14, 11, 2), (24, 11, 1)], 'side': [(21, 11, 2)]}
MOODS = ['open', 'blink', 'happy', 'shock']
def eye_sprite(kind, w):
    """Pixels relative to the eye's top-left, for eyes 2 (near) or 1 (far, in 3/4) wide."""
    if kind == 'blink': return {(i, 1): 'e' for i in range(w)}
    if kind == 'happy': return {(0, 1): 'e', (1, 0): 'e', (2, 1): 'e'} if w == 2 else {(0, 0): 'e', (1, 1): 'e'}
    if kind == 'down': return {**{(i, 0): 'F' for i in range(w)}, **{(i, 1): 'e' for i in range(w)}}
    if kind == 'shock': return {**{(i, j): 'w' for i in range(w) for j in range(3)}, (w - 1, 1): 'e'}
# startled, as in the room's slip-up: an open mouth with a pink tongue
MOUTH_SHOCK = {
  'front': {**{p: 'n' for p in [(14, 18), (15, 18), (16, 18), (17, 18), (13, 19), (14, 19), (17, 19), (18, 19), (14, 20), (15, 20), (16, 20), (17, 20)]}, (15, 19): 'p', (16, 19): 'p'},
  'threeq': {**{p: 'n' for p in [(23, 19), (24, 19), (25, 19), (26, 19), (22, 20), (23, 20), (26, 20), (24, 21), (25, 21)]}, (24, 20): 'p', (25, 20): 'p'},
  'side': {**{p: 'n' for p in [(24, 18), (25, 18), (26, 18), (27, 18), (23, 19), (24, 19), (27, 19), (24, 20), (25, 20), (26, 20)]}, (25, 19): 'p', (26, 19): 'p'},
}
def layer_pixels(rows): return {(x, y): c for y, r in enumerate(rows) for x, c in enumerate(r) if c != '.'}
def layers(view, kind='open'):
    L = {k: layer_pixels(v) for k, v in VIEWS[view].items() if k != 'base'}
    if kind != 'open':
        L['eyes'] = {}
        for x, y, w in EYES[view]:
            for (i, j), c in eye_sprite(kind, w).items(): L['eyes'][(x + i, y + j)] = c
    if kind == 'shock':                         # glasses jump up, glints go white; brows up; mouth opens
        L['glasses'] = {(x, y - 1): ('w' if c == 'G' else c) for (x, y), c in L['glasses'].items()}
        L['brows'] = {(x, y - 1): c for (x, y), c in L['brows'].items()}
        L['mouth'] = MOUTH_SHOCK[view]
    return L
def compose(view, kind='open', extra=(), skip=()):
    g = [list(r) for r in VIEWS[view]['base']]
    L = layers(view, kind)
    for k in T.ORDER[1:]:
        if k in skip: continue
        for (x, y), c in L[k].items(): g[y][x] = c
    for lay in extra:
        for (x, y), c in lay.items(): g[y][x] = c
    return [''.join(r) for r in g]
def mood(view, kind='open'): return compose(view, kind)

if __name__ == '__main__':
    import json, sys
    json.dump({'pal': PAL, 'views': {m: {v: mood(v, m) for v in VIEWS} for m in MOODS}}, open(sys.argv[1], 'w'))
