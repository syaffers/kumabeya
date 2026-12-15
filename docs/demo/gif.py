"""Draws frames.js's output as a terminal window and writes an animated GIF.

    osascript -l JavaScript frames.js ../../hooks/engine.ts > frames.json
    python3 gif.py frames.json ../maku.gif      # needs Pillow

The room is drawn the way the mod sends it: 80 x 20 cells, each a half-block
(two square pixels), with the pane's text set in cells on top.
"""
import json
import sys

from PIL import Image, ImageDraw, ImageFont

CW, CH = 8, 16          # one terminal cell, px; a half-block pixel is 8 x 8
COLS = 82               # an 82-column terminal: the pane body is 80 wide
PAD, BAR = 12, 28       # window padding and title bar
TRANSCRIPT = 9          # transcript rows shown above the pane
ROWS = TRANSCRIPT + 1 + 22 + 3 + 1
W, H = COLS * CW + 2 * PAD, ROWS * CH + BAR + 2 * PAD - 4

BG, FG, DIM, FAINT = '#1b1b1f', '#e8e6e3', '#8b8b93', '#55555c'
GREEN, RED, ORANGE, GOLD = '#4eba65', '#ff6b80', '#d77757', '#f2c14e'
FONT = ImageFont.truetype('/System/Library/Fonts/Menlo.ttc', 13)
BOLD = ImageFont.truetype('/System/Library/Fonts/Menlo.ttc', 13, index=1)
SYMBOLS = ImageFont.truetype('/System/Library/Fonts/Apple Symbols.ttf', 15)
SPIN = '·✢✶✻✽✻✶✢'


def main(src, out):
    data = json.load(open(src))
    colors = data['colors']
    images = [draw(f, colors, i) for i, f in enumerate(data['frames'])]
    # One shared palette: every colour here is exact (text is not anti-aliased).
    used = set()
    for im in images:
        used.update(c for _, c in im.getcolors(1 << 16))
    used = sorted(used)
    assert len(used) <= 256, f'{len(used)} colours'
    pal = Image.new('P', (1, 1))
    pal.putpalette([v for c in used for v in c] + [0] * 3 * (256 - len(used)))
    frames = [im.quantize(palette=pal, dither=Image.Dither.NONE) for im in images]
    frames[0].save(out, save_all=True, append_images=frames[1:], duration=90, loop=0, optimize=False, disposal=1)
    print(out, len(frames), 'frames', len(used), 'colours')


def text(d, col, row, s, color, font=FONT, bg=None):
    y0 = BAR + PAD + row * CH
    for k, ch in enumerate(s):
        x = PAD + (col + k) * CW
        if x >= PAD + COLS * CW:
            break
        if bg:
            d.rectangle([x, y0, x + CW - 1, y0 + CH - 1], fill=bg)
        if ch != ' ':
            f = SYMBOLS if ch == '⎿' else font
            d.text((x, y0 + (0 if f is SYMBOLS else 1)), ch, fill=color, font=f)


def draw(f, colors, i):
    im = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(im)
    d.fontmode = '1'
    # Title bar
    d.rectangle([0, 0, W, BAR - 1], fill='#2b2b31')
    for k, c in enumerate(('#ff5f57', '#febc2e', '#28c840')):
        d.ellipse([12 + k * 20, 9, 22 + k * 20, 19], fill=c)
    title = 'claude — ~/projects/uploader'
    d.text(((W - len(title) * CW) // 2, 7), title, fill=DIM, font=FONT)

    # Transcript: the last rows that fit
    rows = []
    for kind, s in f['lines']:
        if kind == 'prompt':
            rows.append([(0, '> ' + s, DIM, FONT)])
        elif kind.startswith('tool'):
            dot = {'toolok': GREEN, 'toolerr': RED}.get(kind, FG if i % 8 < 4 else FAINT)
            name, _, rest = s.partition('(')
            rows.append([(0, '●', dot, FONT), (2, name, FG, BOLD), (2 + len(name), '(' + rest, FG, FONT)])
        elif kind in ('run', 'dim', 'err'):
            rows.append([(2, '⎿', DIM, FONT), (5, s, RED if kind == 'err' else DIM, FONT)])
        elif kind == 'answer':
            rows.append([(0, '●', FG, FONT), (2, s, FG, FONT)])
        elif kind == 'text':
            rows.append([(2, s, FG, FONT)])
        else:
            rows.append([])
    rows = rows[-TRANSCRIPT:]
    for r, parts in enumerate(rows):
        for col, s, color, font in parts:
            text(d, col, r, s, color, font)

    # Spinner while Claude works
    if f['busy']:
        text(d, 0, TRANSCRIPT, SPIN[(i // 2) % len(SPIN)], ORANGE)
        text(d, 2, TRANSCRIPT, f['busy'] + '…', ORANGE)
        text(d, 4 + len(f['busy']), TRANSCRIPT, '(esc to interrupt)', DIM)

    # The pane: frame, title, then the room
    top = TRANSCRIPT + 1
    label = ' kumabeya · Maku '
    text(d, 0, top, '╭─' + label + '─' * (COLS - 4 - len(label)) + '╮', FAINT)
    text(d, 2, top, label, DIM)
    for r in range(20):
        text(d, 0, top + 1 + r, '│', FAINT)
        text(d, COLS - 1, top + 1 + r, '│', FAINT)
    text(d, 0, top + 21, '╰' + '─' * (COLS - 2) + '╯', FAINT)
    px = [colors[int(v)] for v in f['px'].split(',')]
    x0, y0 = PAD + CW, BAR + PAD + (top + 1) * CH
    for y in range(40):
        for x in range(80):
            c = px[y * 80 + x]
            d.rectangle([x0 + x * CW, y0 + y * 8, x0 + x * CW + CW - 1, y0 + y * 8 + 7], fill=c)
    for x, y, s, color, bg in f['texts']:
        for k, ch in enumerate(s):
            cx = x + k
            if 0 <= cx < 80 and 0 <= y < 40:
                under = bg or px[y * 80 + cx]
                text(d, 1 + cx, top + 1 + y // 2, ch, color, BOLD, bg=under)

    # Prompt box and the hint under it
    p = top + 22
    text(d, 0, p, '─' * COLS, FAINT)
    text(d, 0, p + 1, '> ', DIM)
    text(d, 2, p + 1, f['typed'], FG)
    cur = PAD + (2 + len(f['typed'])) * CW
    if i % 10 < 6:
        d.rectangle([cur, BAR + PAD + (p + 1) * CH + 1, cur + CW - 1, BAR + PAD + (p + 2) * CH - 2], fill=FG)
    text(d, 0, p + 2, '─' * COLS, FAINT)
    text(d, 1, p + 3, '? for shortcuts', FAINT)
    return im


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
