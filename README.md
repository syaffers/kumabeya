# kumabeya (クマ部屋)

A Claude Code mod: Maku, a young developer bear in an indigo jinbei, lives in a
pixel-art Edo nagaya room in a pane above your prompt, and does a job around the
room for whatever Claude is doing.

![Maku reading, investigating, typing and cooking along with a Claude Code session, slipping up when a test fails and bowing when the turn is done](docs/maku.gif)

<sub>Rendered from the mod's own engine, cell for cell as it draws in the pane
(`docs/demo` has the script).</sub>

| Claude is… | Maku… |
|---|---|
| running a shell command | cooks at the stove (chops, on a combo of 3+) |
| running ssh, scp, rsync or ansible | is on the phone |
| reading or searching files | reads at the low table |
| editing a file | types on his laptop |
| writing a new file | does calligraphy |
| working through a to-do list or plan | trims the bonsai |
| searching or fetching the web | turns detective: deerstalker, pipe, magnifier |
| calling a connector (MCP) tool | feeds the goldfish |
| running a subagent | folds paper cranes |
| thinking | has tea |
| waiting on you | holds up a YOUR TURN? sign |
| nothing, for two minutes | naps on the futon |

A failed tool call makes him jump (and drop the ladle), a finished turn gets a
bow, compaction gets the papers wrapped in a furoshiki, and every 300 points
there's a sumo-style level up. The score is kept across sessions.

The room is drawn with half-block characters, two pixels per cell, in 80 × 20
cells, so it works in any terminal with true colour.

## Install

At the prompt of a terminal session:

```
/plugin install kumabeya --marketplace syaffers/kumabeya
```

From a shell:

```
claude plugin install kumabeya --marketplace syaffers/kumabeya
```

## Use

- `/kuma on` shows the pane, `/kuma off` hides it. While it's hidden, the status
  line says what Maku is up to.
- The pane opens by itself on terminals 110+ columns wide; on a narrower one,
  run `/kuma on`.

## Development

`hooks/engine.ts` draws the room and Maku (80 × 40 pixels per frame);
`hooks/register.tsx` maps Claude Code events to his actions and repaints the
pane. Run `claude plugin validate .` and `claude plugin test .` from this folder.

## License

MIT, see [LICENSE](LICENSE).
