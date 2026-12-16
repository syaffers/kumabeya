# Ideas for the next versions

Notes, not commitments. Nothing here is built yet.

## Three sizes: small, medium, large

The person picks one, and also which side (left or right) where that applies.

### Large: today's room

The whole room in a pane above the prompt: 80 × 20 cells (80 × 40 pixels).

### Medium: a tall pane that follows Maku

- A vertical pane beside the transcript, so the conversation keeps flowing in the
  other column.
- It shows a slice of the room, and the **camera follows Maku**: as he walks to the
  stove, the laptop or the bonsai, the slice pans with him and keeps him in frame.
- Engine work:
  - render the full room as now, then crop a window around Maku;
  - `drive()` has to report where Maku is each frame (the pose's x, and the walk
    position while he's moving);
  - ease the camera towards him instead of jumping, and clamp it at the room's edges;
  - the room is only 40 pixels tall, so a tall pane either scales it up (each pixel
    becomes several cells) or draws a taller room (ceiling and floor).
- Claude Code's limits: a pane docks beside the transcript only in the fullscreen
  layout and from 110 columns; the dock is at least 24 and at most 45% of the
  terminal's columns. Below that, the pane sits inline above the prompt instead.
  Whether the dock can go on the left is an open question.

### Small: a square in the corner, a tight side profile

- A small square near the bottom-right corner, close to the prompt.
- One tight side-profile shot of Maku (head, shoulders, hands), with every action
  acted out in that framing: tasting from the ladle, typing, sipping tea, on the
  phone, the startled face, the nap bubble…
- Size: a terminal cell is about twice as tall as it is wide, and each cell holds two
  pixels stacked. So a square is N columns × N/2 rows for N × N pixels:

  | Pixels | Cells (columns × rows) |
  |---|---|
  | 16 × 16 | 16 × 8 |
  | 20 × 20 | 20 × 10 |
  | 24 × 24 | 24 × 12 |
  | 32 × 32 | 32 × 16 |

  At 16 or 20 pixels, Maku's head alone is most of the frame: the art has to be redrawn
  for that size, not shrunk.
- Claude Code's limits: the `BesidePrompt` site can float a box over the transcript
  near the right edge, just above the prompt, which is the corner we want. But that
  site only takes `Box`, `Text`, `Client` and (in the terminal) `Image`, **not**
  `Raster`. So the small view needs one of:
  - `Image` (real pixels; kitty, Ghostty, iTerm2 3.5+, fullscreen only, with a
    fallback elsewhere);
  - coloured half-block `Text`, if `Text` takes a background colour per span;
  - a tiny `Pane` instead of a floating box.
  Repaints there go through a redraw, not `$.ui.blit`, so the frame rate may be lower.

### Shared pieces

- Detailed views of Maku (front, ¾, side) at 32 × 32 pixels: `docs/closeup/` has the
  drawing code and a turnaround. The storyboard (Board 11) has them with expressions
  and a side-profile mood board. They feed the small view.

  ![Maku up close: front, ¾, side](closeup/turnaround.png)
- One engine, three cameras: the room stays the single source of truth, and each size
  is a different crop or close-up of it.
- A setting for the size and side, and `/kuma small|medium|large` (alongside
  `/kuma on|off`).
