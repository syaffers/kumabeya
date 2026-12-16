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
big for "small". The close-ups are drawn at 32 for design, then tightened to 20.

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

### Small: a square in the corner, a tight side profile

- A small square near the bottom-right corner, close to the prompt: **20 × 20 pixels**
  (20 × 10 cells).
- One tight side-profile shot of Maku, with every action acted out in that framing:
  tasting from the ladle, typing, sipping tea, on the phone, the startled face, the
  nap bubble, the magnifying glass. Not the whole head: eye, glasses, snout, an ear
  tip and the prop are what matter.
- **Seam ripping**, a first experiment (`docs/closeup/shots.py`): draw the shot at
  full detail (the 32 × 32 side view plus the prop), then remove whole columns and
  rows that carry least (plain fur, the back of the head, the jinbei), never one
  with the eye, glasses, nose, an ear or the prop, until it fits. Then crop around
  those if it still doesn't. Results:
  - at 20 × 20 every shot keeps its eye, glasses, snout and prop, and still reads;
  - at 16 × 16 the props get cut off (the bubble, the glass): 16 needs shots drawn
    with the prop overlapping the face, or drawn by hand at that size;
  - ripping chops outlines (the jaw, the glasses' arm) in places, so the engine
    would rip once per shot, offline, and a person tidies the result; it is not a
    per-frame effect.
  ![Small-view shots, seam-ripped to 20 × 20](closeup/shots-20.png)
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
  `docs/closeup/heads.py` has them placed pixel by pixel (round 3), with four moods
  that swap only the eyes and brows. `maku_bust.py` is the older generated version
  that `shots.py` still uses. The storyboard (Board 11) has
  them with expressions, the small-view shots, and a side-profile mood board.

  ![Maku up close: front, ¾, side](closeup/turnaround.png)
- One engine, three cameras: the room stays the single source of truth, and each size
  is a different crop or close-up of it.
- A setting for the size and side, and `/kuma small|medium|large` (alongside
  `/kuma on|off`).
