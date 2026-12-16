# Ideas for the next versions

Notes, not commitments. Nothing here is built yet.

## Three sizes: small, medium, large

The person picks one, and also which side (left or right) where that applies.

### How big each one is

A terminal cell is about twice as tall as it is wide, and each cell holds two pixels
stacked, so N × N pixels is a square on screen: N columns × N/2 rows.

| Size | Pixels | Cells (columns × rows) | Share of the large view |
|---|---|---|---|
| Large | 80 × 40 | 80 × 20 | all of it |
| Medium | 40 × 40 | 40 × 20 | half |
| Small | 20 × 20 | 20 × 10 | an eighth |
| (Maku in the room) | about 14 × 25 | | |

A 32 × 32 close-up would be 32 × 16 cells, 80% of the large view's height: far too
big for "small". The heads are designed at 32; the small view gets its own drawing at 20.

### Large: today's room

The whole room in a pane above the prompt: 80 × 20 cells (80 × 40 pixels).

### Medium: a square slice of the room that follows Maku

- Same height as the large view (40 pixels), half the width: a square slice of the
  room, 40 × 20 cells. No scaling and no taller room needed.
- The **camera follows Maku**: as he walks to the stove, the laptop or the bonsai,
  the slice pans with him and keeps him in frame.
- Engine work:
  - render the full room as now, then crop a 40-pixel window around Maku;
  - `drive()` has to report where Maku is each frame (the pose's x, and the walk
    position while he's moving);
  - ease the camera towards him instead of jumping, and clamp it at the room's edges.
- Where it goes, given Claude Code's limits:
  - In the fullscreen layout from 110 columns, a pane docks beside the transcript and
    the conversation wraps in the other column, which is the point. `$.ui.open`
    takes `columns` for the dock's width (at least 24, at most 45% of the terminal),
    so 40 + its frame fits from 110 columns up.
  - Anywhere else (including an 80-column terminal) the pane sits inline above the
    prompt and takes whole rows: a 40-wide slice there saves no height, just leaves
    the right half empty. Medium only pays off in the dock.
  - Whether the dock can go on the left is an open question.

### Small: a square in the corner, a tight close-up

- A small square near the bottom-right corner, close to the prompt: **20 × 20 or
  24 × 24 pixels** (20 × 10 or 24 × 12 cells).
- A tight close-up of Maku, with every action acted out in that framing: tasting from
  the ladle, typing, sipping tea, on the phone, the startled face, the nap bubble, the
  magnifying glass. Not the whole head: eyes, glasses, snout and the prop are what
  matter.
- Action close-ups, composed on the templates and cropped by hand (`docs/closeup/actions.py`): each
  action picks the angle that shows its prop best, not only the side. Eight so far, at
  24 × 24: front (edit, slip-up, bonsai), ¾ (tea, web search, phone), side (cook, nap).

  ![Action close-ups](closeup/actions.png)
- Squeezing the 32 × 32 drawings down automatically ("seam ripping") was tried and
  dropped: the results were not good enough.
- Claude Code's limits: the `BesidePrompt` site can float a box over the transcript
  near the right edge, just above the prompt, which is the corner we want. But that
  site only takes `Box`, `Text`, `Client` and (in the terminal) `Image`, **not**
  `Raster`. So the small view needs one of:
  - `Image` (real pixels; kitty, Ghostty, iTerm2 3.5+, fullscreen only, with a
    fallback elsewhere);
  - coloured half-block `Text`, if `Text` takes a background colour per span;
  - a tiny `Pane` instead of a floating box.
  Repaints there go through a redraw, not `$.ui.blit`, so the frame rate may be lower.
  On the desktop app a pane can open as a `widget` anchored bottom-right, which is
  this view exactly.

### Shared pieces

- Detailed views of Maku (front, ¾, side) at 32 × 32 pixels, for his facial structure:
  `docs/closeup/templates.py` has a bare head per view (no face) and the layers that go
  on it (muzzle, mouth, eyes, brows, glasses, nose); `compose.py` stacks them in a fixed
  order for each mood, and `actions.py` adds props and crops.

  ![Templates and layers](closeup/layers.png) The storyboard (Board 11) has
  them with expressions, the reference, and a side-profile mood board.

  ![Maku up close: front, ¾, side](closeup/turnaround.png)
- One engine, three cameras: the room stays the single source of truth, and each size
  is a different crop or close-up of it.
- A setting for the size and side, and `/kuma small|medium|large` (alongside
  `/kuma on|off`).
