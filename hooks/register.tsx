import type { EngineInterface, Register } from 'claude-code'

import { kumaEngine } from './engine'

// kumabeya (クマ部屋): a pane where Maku the bear does a job around his room
// for whatever Claude is doing. First look: flat shading, glasses on,
// half-block pixels, Edo nagaya room, detective for web search.

const PANE = 'kumabeya'
const KEY = 'room'
const ROWS = 20 // 40 pixels, two per cell
const TICK = 90 // ms per frame, as on the storyboard
const MIN_DWELL = 25 // frames an action plays before Maku moves on
const AFTERGLOW = 30 // frames a finished tool's action lingers
const NAP_AFTER = Math.round(120_000 / TICK) // idle for 2 minutes
const BG = 0x1d130c
const RETRY = 11 // frames to wait after a refused repaint (about a second)
const STORE_KEY = 'score'
const FLEET = /(^|[\s;&|(])(ssh|scp|rsync|mosh|ansible|ansible-playbook)\s/

// Actions that give way at once to anything more interesting.
const BACKGROUND = new Set(['idle', 'tea', 'wait', 'nap'])
const WORDS: Record<string, string> = {
  idle: 'stretching', cook: 'cooking', combo: 'on a roll', surprise: 'oops',
  study: 'reading', edit: 'typing', write: 'brush writing', bonsai: 'trimming the bonsai',
  web: 'at the telescope', detective: 'investigating', fish: 'feeding the fish',
  cranes: 'folding cranes', phone: 'on the phone', tea: 'having tea',
  wait: 'waiting for you', nap: 'napping', pack: 'tidying up', bow: 'bowing',
  sumo: 'LEVEL UP',
}

// Adds to the stored total (not this session's copy), so two sessions open
// at once both count; answers the new total, or undefined if it never landed.
async function bank($: EngineInterface, n: number): Promise<number | undefined> {
  for (let tries = 0; tries < 5; tries++) {
    try {
      const held = await $.store.get(STORE_KEY, { isVersioned: true })
      const total = ((held.value as { score?: number } | undefined)?.score ?? 0) + n
      const { isSet } = await $.store.set(STORE_KEY, { score: total }, { ifVersion: held.version })
      if (isSet) return total
    } catch {
      return undefined // never let the score get in the way of a tool call
    }
  }
  return undefined
}

type Frame = { px: (string | null | undefined)[]; texts: { x: number; y: number; text: string; color: string; bg?: string }[]; lt: number }

export const register: Register = on => {
  const engine = kumaEngine({ room: 'nagaya', shade: 'flat', hud: true })

  let t = 0
  let shown = 'idle'
  let lt = 0
  let status: 'busy' | 'waiting' | 'idle' = 'idle'
  let idleSince = 0
  const running = new Map<string, string>() // tool_use_id -> action
  let afterglow: { name: string; until: number } | null = null
  const shots: { name: string; len: number }[] = [] // one-off reactions, in order

  let score = 0
  let combo = 0
  let level = 1

  let columns = 80
  // Whether the pane is open and drawn, as far as the mod knows. A refused
  // repaint does not clear it: the pane may be between a close and a reopen,
  // or not mounted yet, so the timer waits a moment and tries again.
  let isShown = false
  let misses = 0 // repaints refused in a row
  let retryAt = 0
  let epoch = 0 // bumped on every draw and close; older answers are ignored
  let isBlitting = false
  let lastCells = ''
  let lastWord = ''
  let frame: Frame | null = null

  // The pane is back: repaint from scratch. Claude Code reuses the last drawing
  // when a pane reopens unchanged, so this is not left to the render hook.
  function showing() {
    isShown = true
    misses = 0
    retryAt = 0
    epoch++
    lastCells = ''
    lastWord = ''
  }

  function toolAction(e: { tool: string; command?: unknown }): string {
    const tool = e.tool
    if (tool === 'Bash') {
      const cmd = typeof e.command === 'string' ? e.command : ''
      if (FLEET.test(cmd)) return 'phone'
      return combo >= 3 ? 'combo' : 'cook'
    }
    if (tool === 'Read' || tool === 'Grep' || tool === 'Glob' || tool === 'LS') return 'study'
    if (tool === 'Edit' || tool === 'MultiEdit' || tool === 'NotebookEdit') return 'edit'
    if (tool === 'Write') return 'write'
    if (tool === 'WebSearch' || tool === 'WebFetch') return 'detective'
    if (tool === 'Agent' || tool === 'Task') return 'cranes'
    if (/^(TodoWrite|Task(Create|Update|List|Get)|EnterPlanMode|ExitPlanMode)$/.test(tool)) return 'bonsai'
    if (tool.startsWith('mcp__')) return 'fish'
    return 'cook'
  }

  function wanted(): string {
    const shot = shots[0]
    if (shot) return shot.name
    if (running.size) return [...running.values()].pop() as string
    if (afterglow && t < afterglow.until) return afterglow.name
    if (status === 'waiting') return 'wait'
    if (status === 'busy') return 'tea'
    if (idleSince && t - idleSince > NAP_AFTER) return 'nap'
    return 'idle'
  }

  // The score is kept across sessions in the mod's store (see bank).
  function setScore(total: number) {
    score = total
    const next = 1 + Math.floor(score / 300)
    if (next > level) shots.push({ name: 'sumo', len: 56 })
    level = next
  }
  function addPoints(n: number, total?: number) {
    setScore(total === undefined ? score + n : Math.max(score, total))
  }

  const colors = new Map<string, number>()
  function rgb(c: string | null | undefined): number {
    if (!c) return BG
    let v = colors.get(c)
    if (v === undefined) {
      v = parseInt(c.slice(1, 7), 16)
      if (Number.isNaN(v)) v = BG
      colors.set(c, v)
    }
    return v
  }

  // Two pixels per cell: ▀ in the top pixel's colour over the bottom one's.
  function encode(f: Frame): string {
    const cols = columns
    const off = Math.floor((80 - cols) / 2)
    const words = new Uint32Array(cols * ROWS * 3)
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 3
        words[i] = 0x2580
        words[i + 1] = rgb(f.px[2 * y * 80 + x + off])
        words[i + 2] = rgb(f.px[(2 * y + 1) * 80 + x + off])
      }
    }
    for (const s of f.texts) {
      const y = Math.floor(s.y / 2)
      if (y < 0 || y >= ROWS) continue
      for (let k = 0; k < s.text.length; k++) {
        const x = s.x + k - off
        if (x < 0 || x >= cols) continue
        const i = (y * cols + x) * 3
        const code = s.text.charCodeAt(k)
        const under = words[i + 1] ?? BG
        words[i] = code >= 0x20 && code <= 0x7e ? code : 0x3f
        words[i + 1] = rgb(s.color)
        words[i + 2] = s.bg ? rgb(s.bg) : under
      }
    }
    return (new Uint8Array(words.buffer) as unknown as { toBase64(): string }).toBase64()
  }

  function step(): Frame {
    t++
    const shot = shots[0]
    if (shot && shown === shot.name && lt >= shot.len) shots.shift()
    const next = wanted()
    // Never turn round mid-walk; let a job play a moment before the next.
    if (next !== shown && lt >= 0 && (lt >= MIN_DWELL || BACKGROUND.has(shown) || shots.some(s => s.name === next))) {
      shown = next
    }
    const f = engine.drive(shown, t, { hud: `LV${level}  ${score}pt`, combo }) as unknown as Frame
    lt = f.lt
    return f
  }

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'kuma',
      description: 'kumabeya: /kuma on or /kuma off shows or hides Maku',
    })
    void $.ui.open({ id: PANE, title: 'kumabeya · Maku', rows: ROWS })
    const banked = (await $.store.get(STORE_KEY)) as { score?: number } | undefined
    score = 0
    level = 1
    setScore(banked?.score ?? 0)
    shots.length = 0 // no level-up fanfare for points already earned

    $.clock.every(TICK, () => {
      frame = step()
      const word = WORDS[shown] ?? shown
      const isHidden = !isShown || misses >= 3
      if (isHidden && word !== lastWord) $.ui.status(`Maku: ${word} · LV${level} ${score}pt`)
      lastWord = isHidden ? word : ''
      // A pane can come back by other roads than /kuma on (a wider terminal,
      // its tab picked): look every two seconds while it counts as hidden.
      if (!isShown && t % 22 === 0) {
        void $.ui.panes().then(list => {
          const pane = list.find(one => one.id === PANE)
          if (!isShown && pane?.isPlaced && pane.isShown) {
            showing()
            $.ui.status(undefined)
          }
        })
      }
      if (!isShown || isBlitting || t < retryAt) return
      const cells = encode(frame)
      if (cells === lastCells) return
      lastCells = cells
      isBlitting = true
      const sent = epoch
      const miss = () => {
        if (sent !== epoch) return
        misses++
        lastCells = ''
        retryAt = t + RETRY
      }
      $.ui
        .blit({ requestId: PANE, key: KEY, cells, columns, rows: ROWS })
        .then(r => {
          if (r.deny) return miss()
          if (sent === epoch && misses >= 3) $.ui.status(undefined)
          if (sent === epoch) misses = 0
        })
        .catch(miss)
        .finally(() => {
          isBlitting = false
        })
    })

    return next(e)
  })

  on('command.run', { command: 'kuma' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()
    if (arg !== 'on' && arg !== 'off') return { text: 'Usage: /kuma on or /kuma off' }
    if (arg === 'off') {
      await $.ui.close({ id: PANE })
      isShown = false
      epoch++
      return { text: 'Maku steps out. /kuma on brings him back.' }
    }
    const opened = await $.ui.open({ id: PANE, title: 'kumabeya · Maku', rows: ROWS })
    if (opened.isPlaced) {
      showing()
      $.ui.status(undefined)
      $.ui.invalidate('ui.render')
    }
    return { text: opened.isPlaced ? 'Maku is in.' : `Maku could not get a seat: ${opened.reason}` }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    if (e.surface !== 'terminal') {
      const { Text } = $.ui.resolve(e)
      return <Text dimColor>Maku lives in the terminal.</Text>
    }
    const { Raster } = $.ui.resolve(e)
    columns = Math.max(16, Math.min(80, e.props.bodyColumns || 80))
    showing()
    $.ui.status(undefined)
    const cells = encode(frame ?? step())
    return <Raster key={KEY} columns={columns} rows={ROWS} cells={cells} />
  })

  on('tool.call', async ($, e, next) => {
    const id = e.tool_use_id ?? `${t}`
    const action = toolAction(e as { tool: string; command?: unknown })
    running.set(id, action)
    idleSince = 0
    try {
      const ran = await next(e)
      if ('deny' in ran && ran.deny !== undefined) return ran
      if (ran.isError) {
        combo = 0
        shots.push({ name: 'surprise', len: 40 })
      } else {
        combo++
        addPoints(1, await bank($, 1))
      }
      afterglow = { name: action, until: t + AFTERGLOW }
      return ran
    } finally {
      running.delete(id)
    }
  })

  on('session.state', async ($, e, next) => {
    status = e.status
    idleSince = e.status === 'idle' ? t || 1 : 0
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    if (e.reason === 'answer') {
      addPoints(10, await bank($, 10))
      shots.unshift({ name: 'bow', len: 28 })
    }
    return done
  })

  on('session.compact', async ($, e, next) => {
    if (e.trigger === 'manual' || e.trigger === 'auto') shots.push({ name: 'pack', len: 40 })
    return next(e)
  })
}
